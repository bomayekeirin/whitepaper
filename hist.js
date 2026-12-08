// ホワイトペーパー hist.js 第2版（2026-12-08）  ※第2版：開催探しで 477 が続く場が先頭に居座り、毎回そこで止まって全体が進まなかった。失敗中の場は10分あけ、一時的な失敗も12回で飛ばす
// 競輪の過去結果DB。AI は使わない。
//   土台：ボンバイエから受け取った Brain の CSV（brain_races_2024-08_all.csv、25,477レース）を管理画面から取り込む（src='csv'）
//   補足：CSV に無いレースを WinTicket から取る（src='wt'）。無い期間（2024-10〜2025-05、2026-06-16 以降）、ガールズ、8・9車立ての二分戦など
//         CSV のレースには 2車複・ワイドの払戻を足す（CSV に無いため）
//   取り方：
//     ①開催探し … 開催コードは「初日の日付8桁＋場ID」（CSV の cupId 25,477件すべてで確認）。場ごとに日付を前へ進め、
//        cups/{日付+場ID} を見る。あれば日程の最終日の翌日へ飛ぶ。404 なら翌日。2024-07-25 から前日まで、以後は毎日
//     ②レース … 開催の JSON のレース一覧を keirin_hist_index に入れ、終わった日のレースを1件ずつ取る
//   1分に HIST_REQ 件まで（ライブの取得とは別枠）。停止は設定 hist_off
import { payoutsFrom, orderFrom, LINES_OF, BET_FIELD, WT_API } from './keirin-fetch.js';

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const addDays = (ymd, n) => jstDate(Math.floor(Date.parse(ymd + 'T12:00:00+09:00') / 1000) + n * 86400);
const d8 = (s) => `${String(s).slice(0, 4)}-${String(s).slice(4, 6)}-${String(s).slice(6, 8)}`;
const jstTs = (s) => { const t = Date.parse(String(s).replace(' ', 'T') + ':00+09:00'); return Number.isFinite(t) ? Math.floor(t / 1000) : null; };
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : null);

export const HIST_START = '2024-07-25';
const HIST_REQ = 15, PROBE_PER_TICK = 6, RACE_GAP = 6 * 3600;
// WinTicket の場ID（CSV に出る42場＋千葉32）
export const HIST_VENUES = ['11', '12', '13', '21', '22', '23', '24', '25', '26', '27', '28', '31', '32', '34', '35', '36', '37', '38', '42', '43', '44', '45', '46', '47', '48',
  '51', '53', '54', '55', '56', '61', '62', '63', '71', '73', '74', '75', '81', '83', '84', '85', '86', '87'];

export const HIST_SCHEMA = [
  // 1レース1行。src＝csv（Brain の CSV）／wt（WinTicket から取った）。payouts_json は wt の全払戻（keirin_results と同じ形）
  //   pt_json・style_json は CSV の競走得点・脚質（車番→値）。cars_json は wt の車ごと（選手・欠場・entry と player の生データ）。csv_json は CSV の行そのまま
  `CREATE TABLE IF NOT EXISTS keirin_hist ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, src TEXT NOT NULL, cup_id TEXT, day_no INTEGER, race_id TEXT,
     car_count INTEGER, race_class TEXT, race_type TEXT, line_type TEXT, lines TEXT, result TEXT, status TEXT,
     tri_yen INTEGER, trio_yen INTEGER, exa_yen INTEGER, quin_yen INTEGER, wide_json TEXT, payouts_json TEXT,
     weather TEXT, wind_speed REAL, start_at INTEGER, close_at INTEGER, pt_json TEXT, style_json TEXT, cars_json TEXT, csv_json TEXT, raw_json TEXT,
     fetched_at INTEGER, filled_at INTEGER, PRIMARY KEY (race_date, venue_id, race_no) )`,
  `CREATE INDEX IF NOT EXISTS keirin_hist_venue ON keirin_hist (venue_id, race_date)`,
  `CREATE TABLE IF NOT EXISTS keirin_hist_cups ( cup_id TEXT PRIMARY KEY, venue_id TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, name TEXT, races INTEGER, raw_json TEXT, found_at INTEGER NOT NULL )`,
  `CREATE INDEX IF NOT EXISTS keirin_hist_cups_v ON keirin_hist_cups (venue_id, start_date)`,
  // state：todo（取る）／fill（CSV にあるので 2車複・ワイドだけ足す）／done／gone（結果が出ないまま3回）
  `CREATE TABLE IF NOT EXISTS keirin_hist_index ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, cup_id TEXT NOT NULL, day_no INTEGER, race_id TEXT,
     start_at INTEGER, close_at INTEGER, cancel INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, checked_at INTEGER, err TEXT,
     PRIMARY KEY (race_date, venue_id, race_no) )`,
  `CREATE INDEX IF NOT EXISTS keirin_hist_index_s ON keirin_hist_index (state, race_date)`,
  `CREATE TABLE IF NOT EXISTS keirin_hist_cursor ( venue_id TEXT PRIMARY KEY, next_date TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, err TEXT, checked_at INTEGER )`,
  // 開催探しで5回失敗して飛ばした日（後で見直せるように）
  `CREATE TABLE IF NOT EXISTS keirin_hist_skip ( venue_id TEXT NOT NULL, date TEXT NOT NULL, status INTEGER, err TEXT, at INTEGER NOT NULL, PRIMARY KEY (venue_id, date) )`,
];
export const HIST_TABLES = 5;

async function wt(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    const text = await res.text();
    if (!res.ok) return { ok: false, status: res.status, err: res.status === 477 ? 'overseas' : text.replace(/\s+/g, ' ').slice(0, 120) };
    try { return { ok: true, status: res.status, j: JSON.parse(text) }; } catch (e) { return { ok: false, status: res.status, err: 'bad_json' }; }
  } catch (e) { return { ok: false, status: 0, err: String(e && e.message ? e.message : e).slice(0, 120) }; }
}

// ---------------------------------------------------------------------
// CSV の取り込み（管理画面がブラウザで CSV を読み、800行ずつ送る）
// ---------------------------------------------------------------------
const pairMap = (s) => {
  const out = {};
  for (const part of String(s || '').split(',')) {
    const i = part.indexOf(':');
    if (i < 1) continue;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (!/^\d$/.test(k)) continue;
    const n = Number(v);
    out[k] = v !== '' && Number.isFinite(n) ? n : v;
  }
  return Object.keys(out).length ? out : null;
};
const intOr = (v) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.round(n) : null; };
const realOr = (v) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? n : null; };
const strOr = (v) => (v == null || v === '' || v === 'nan' || v === 'NaN' ? null : String(v));

export function csvRowToHist(r) {
  const rid = String(r.race_id || '').trim();
  if (!/^\d{11,12}$/.test(rid)) return null;
  const date8 = rid.slice(-8), venue = rid.slice(-10, -8), rno = Number(rid.slice(0, -10));
  const date = d8(date8);
  if (!(rno >= 1 && rno <= 12)) return null;
  // 日付は race_id の8桁を正とする。date 列と食い違うときは発走時刻（startJst）の日付が race_id と合うものだけ通す（CSV に date 列だけ1日ずれた行が9件ある：宇都宮 2026-03-11）
  if (r.date && r.date !== date && String(r.startJst || '').slice(0, 10) !== date) return null;
  return {
    race_date: date, venue_id: venue, race_no: rno, cup_id: strOr(r.cupId), car_count: intOr(r.car_count),
    race_class: strOr(r.race_class), race_type: strOr(r.rt_raceType), line_type: strOr(r.line_type), lines: strOr(r.lines), result: strOr(r.result),
    tri_yen: intOr(r.tri_yen), trio_yen: intOr(r.trio_yen), exa_yen: intOr(r.exa_yen), weather: strOr(r.weather), wind_speed: realOr(r.windSpeed),
    start_at: r.startJst ? jstTs(r.startJst) : null, close_at: r.closeJst ? jstTs(r.closeJst) : null,
    pt_json: JSON.stringify(pairMap(r.pt)), style_json: JSON.stringify(pairMap(r.style)), csv_json: JSON.stringify(r),
  };
}

export async function importCsvRows(env, rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 900) return { ok: false, error: 'rows' };
  const stmts = [];
  let bad = 0;
  for (const r of rows) {
    const h = r && typeof r === 'object' ? csvRowToHist(r) : null;
    if (!h) { bad++; continue; }
    // 既に WinTicket から取った行があれば、CSV の値は空いている所だけ埋め、CSV の行（csv_json）と競走得点・脚質を足す
    stmts.push(env.DB.prepare(
      `INSERT INTO keirin_hist (race_date, venue_id, race_no, src, cup_id, car_count, race_class, race_type, line_type, lines, result, status, tri_yen, trio_yen, exa_yen, weather, wind_speed, start_at, close_at, pt_json, style_json, csv_json, fetched_at)
       VALUES (?,?,?,'csv',?,?,?,?,?,?,?,'settled',?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(race_date, venue_id, race_no) DO UPDATE SET csv_json = excluded.csv_json, pt_json = excluded.pt_json, style_json = excluded.style_json,
         cup_id = COALESCE(keirin_hist.cup_id, excluded.cup_id), car_count = COALESCE(keirin_hist.car_count, excluded.car_count), race_class = COALESCE(keirin_hist.race_class, excluded.race_class),
         race_type = COALESCE(keirin_hist.race_type, excluded.race_type), line_type = COALESCE(keirin_hist.line_type, excluded.line_type), lines = COALESCE(keirin_hist.lines, excluded.lines),
         result = COALESCE(keirin_hist.result, excluded.result), tri_yen = COALESCE(keirin_hist.tri_yen, excluded.tri_yen), trio_yen = COALESCE(keirin_hist.trio_yen, excluded.trio_yen),
         exa_yen = COALESCE(keirin_hist.exa_yen, excluded.exa_yen), weather = COALESCE(keirin_hist.weather, excluded.weather), wind_speed = COALESCE(keirin_hist.wind_speed, excluded.wind_speed),
         start_at = COALESCE(keirin_hist.start_at, excluded.start_at), close_at = COALESCE(keirin_hist.close_at, excluded.close_at)`
    ).bind(h.race_date, h.venue_id, h.race_no, h.cup_id, h.car_count, h.race_class, h.race_type, h.line_type, h.lines, h.result, h.tri_yen, h.trio_yen, h.exa_yen,
      h.weather, h.wind_speed, h.start_at, h.close_at, h.pt_json, h.style_json, h.csv_json, now()));
  }
  // 既に取る予定に入っていたら、2車複・ワイドを足すだけにする（1回の実行で使える問い合わせ数の上限があるため、まとめて1文）
  if (stmts.length) stmts.push(env.DB.prepare("UPDATE keirin_hist_index SET state = 'fill' WHERE state = 'todo' AND EXISTS (SELECT 1 FROM keirin_hist h WHERE h.race_date = keirin_hist_index.race_date AND h.venue_id = keirin_hist_index.venue_id AND h.race_no = keirin_hist_index.race_no)"));
  if (stmts.length) await env.DB.batch(stmts);
  return { ok: true, saved: Math.max(stmts.length - 1, 0), bad };
}

// ---------------------------------------------------------------------
// WinTicket のレース → 行
// ---------------------------------------------------------------------
export function raceToHist(j) {
  const players = new Map((j.players || []).map((pl) => [pl.id, pl]));
  const entries = (j.entries || []).filter((e) => e && Number.isInteger(e.number)).sort((a, b) => a.number - b.number);
  const cars = entries.map((e) => {
    const pl = players.get(e.playerId) || {};
    return { car: e.number, player_id: e.playerId == null ? null : String(e.playerId), name: typeof pl.name === 'string' ? pl.name : null,
      prefecture: typeof pl.prefecture === 'string' ? pl.prefecture : null, term: num(pl.term), class: num(pl.class), group: num(pl.group), absent: e.absent ? 1 : 0, entry: e, player: pl };
  });
  const { payouts } = payoutsFrom(j);
  const order = orderFrom(j, payouts);
  const lp = j.linePrediction || null;
  const lines = LINES_OF(lp);
  const first = (k) => (payouts[k] && payouts[k][0] ? payouts[k][0].payout_yen : null);
  return {
    car_count: entries.length || null,
    line_type: lp && typeof lp.lineType === 'string' ? lp.lineType : (lp && lp.lineType != null ? String(lp.lineType) : null),
    lines: lines ? lines.map((l) => l.join('-')).join('/') : null,
    result: order.length ? order.map((o) => o.car).join('-') : null,
    tri_yen: first('trifecta'), trio_yen: first('trio'), exa_yen: first('exacta'), quin_yen: first('quinella'),
    wide_json: payouts.wide ? JSON.stringify(payouts.wide) : null, payouts_json: JSON.stringify(payouts),
    cars_json: JSON.stringify(cars), raw_json: JSON.stringify({ race: j.race || null, results: j.results || null, linePrediction: lp }),
  };
}

const BET_FIELDS = Object.keys(BET_FIELD).flatMap((b) => [b, b + 'WinningOddsIds']);
const FULL_FIELDS = ['race', 'entries', 'players', 'results', 'linePrediction', ...BET_FIELDS].join(',');
const BASIC_FIELDS = ['race', 'entries', 'players', 'results', ...BET_FIELDS].join(',');
const FILL_FIELDS = ['race', 'entries', 'quinella', 'quinellaWinningOddsIds', 'quinellaPlace', 'quinellaPlaceWinningOddsIds'].join(',');
const raceUrl = (x, fields) => `${WT_API}/cups/${x.cup_id}/schedules/${x.day_no}/races/${x.race_no}?fields=${fields}&pfm=web`;

// ---------------------------------------------------------------------
// 定期実行
// ---------------------------------------------------------------------
async function probe(env, cur, budget) {
  const v = cur.venue_id, d = cur.next_date;
  // 既に分かっている開催の途中なら、その最終日の翌日へ
  const inCup = await env.DB.prepare('SELECT end_date FROM keirin_hist_cups WHERE venue_id = ? AND start_date <= ? AND end_date >= ? ORDER BY end_date DESC LIMIT 1').bind(v, d, d).first();
  if (inCup) { await env.DB.prepare('UPDATE keirin_hist_cursor SET next_date = ?, tries = 0, err = NULL, checked_at = ? WHERE venue_id = ?').bind(addDays(inCup.end_date, 1), now(), v).run(); return; }
  budget.n--;
  const code = d.replace(/-/g, '') + v;
  const r = await wt(`${WT_API}/cups/${code}?pfm=web`);
  if (r.ok && r.j) {
    const j = r.j;
    const sch = (j.schedules || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const byId = new Map(sch.map((s, i) => [s.id, { date: d8(s.date), day: Number(s.day) || i + 1 }]));
    const end = sch.length ? d8(sch[sch.length - 1].date) : d;
    const stmts = [env.DB.prepare('INSERT OR REPLACE INTO keirin_hist_cups (cup_id, venue_id, start_date, end_date, name, races, raw_json, found_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(code, v, sch.length ? d8(sch[0].date) : d, end, (j.cup && j.cup.name) || null, (j.races || []).length, JSON.stringify(j.cup || null).slice(0, 8000), now())];
    for (const race of j.races || []) {
      const s = byId.get(race.scheduleId);
      if (!s || !Number.isInteger(race.number)) continue;
      stmts.push(env.DB.prepare(
        `INSERT INTO keirin_hist_index (race_date, venue_id, race_no, cup_id, day_no, race_id, start_at, close_at, cancel, state) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,
           CASE WHEN EXISTS (SELECT 1 FROM keirin_hist h WHERE h.race_date = ?1 AND h.venue_id = ?2 AND h.race_no = ?3) THEN 'fill' ELSE 'todo' END)
         ON CONFLICT(race_date, venue_id, race_no) DO UPDATE SET cup_id = excluded.cup_id, day_no = excluded.day_no, race_id = excluded.race_id, start_at = excluded.start_at, close_at = excluded.close_at, cancel = excluded.cancel`
      ).bind(s.date, v, race.number, code, s.day, race.id == null ? null : String(race.id), num(race.startAt), num(race.closeAt), race.cancel ? 1 : 0));
    }
    stmts.push(env.DB.prepare('UPDATE keirin_hist_cursor SET next_date = ?, tries = 0, err = NULL, checked_at = ? WHERE venue_id = ?').bind(addDays(end > d ? end : d, 1), now(), v));
    await env.DB.batch(stmts);
    return;
  }
  if (r.status === 404) { await env.DB.prepare('UPDATE keirin_hist_cursor SET next_date = ?, tries = 0, err = NULL, checked_at = ? WHERE venue_id = ?').bind(addDays(d, 1), now(), v).run(); return; }
  // 国外扱いの 477・5xx・通信の失敗は、同じ日を次の回にやり直す（飛ばさない）。そのほかの失敗（400・403 等）は3回続いたら飛ばして記録
  if (r.status === 477 || r.status === 0 || r.status >= 500) budget.blocked = (budget.blocked || 0) + 1;
  const tries = (cur.tries || 0) + 1;
  const transient = r.status === 477 || r.status === 0 || r.status >= 500;
  if ((!transient && tries >= 3) || (transient && tries >= 12)) {      // 一時的な失敗でも12回（約2時間）続いたら飛ばして記録（「飛ばした日を見直す」で戻せる）
    await env.DB.batch([
      env.DB.prepare('INSERT OR REPLACE INTO keirin_hist_skip (venue_id, date, status, err, at) VALUES (?,?,?,?,?)').bind(v, d, r.status, r.err || null, now()),
      env.DB.prepare('UPDATE keirin_hist_cursor SET next_date = ?, tries = 0, err = ?, checked_at = ? WHERE venue_id = ?').bind(addDays(d, 1), `${r.status} ${r.err || ''}`.slice(0, 160), now(), v),
    ]);
  } else await env.DB.prepare('UPDATE keirin_hist_cursor SET tries = ?, err = ?, checked_at = ? WHERE venue_id = ?').bind(tries, `${r.status} ${r.err || ''}`.slice(0, 160), now(), v).run();
}

async function fetchRace(env, x, budget) {
  const t = now();
  const exists = await env.DB.prepare('SELECT src FROM keirin_hist WHERE race_date = ? AND venue_id = ? AND race_no = ?').bind(x.race_date, x.venue_id, x.race_no).first();
  const fill = x.state === 'fill' || (exists && exists.src === 'csv');
  const mark = (state, err) => env.DB.prepare('UPDATE keirin_hist_index SET state = ?, tries = ?, checked_at = ?, err = ? WHERE race_date = ? AND venue_id = ? AND race_no = ?')
    .bind(state, state === 'done' ? x.tries : (x.tries || 0) + 1, t, err ? String(err).slice(0, 160) : null, x.race_date, x.venue_id, x.race_no);
  budget.n--;
  let r = await wt(raceUrl(x, fill ? FILL_FIELDS : FULL_FIELDS));
  if (!fill && !r.ok && r.status === 400 && budget.n > 0) { budget.n--; r = await wt(raceUrl(x, BASIC_FIELDS)); }      // 項目の組み合わせを断られたら並び予想を外す
  const giveUp = (x.tries || 0) + 1 >= 3;
  if (!r.ok && (r.status === 477 || r.status === 0 || r.status >= 500)) {      // 一時的な失敗は回数に数えず、次の回に回す
    budget.blocked = (budget.blocked || 0) + 1;
    await env.DB.prepare('UPDATE keirin_hist_index SET checked_at = ?, err = ? WHERE race_date = ? AND venue_id = ? AND race_no = ?').bind(t - RACE_GAP + 120, `${r.status} ${r.err || ''}`.slice(0, 160), x.race_date, x.venue_id, x.race_no).run();
    return;
  }
  if (!r.ok || !r.j || !r.j.race) { await mark(giveUp ? 'gone' : x.state, `${r.status} ${r.err || 'no_race'}`).run(); return; }
  const j = r.j;
  if (fill) {
    const { payouts } = payoutsFrom(j);
    const q = payouts.quinella && payouts.quinella[0] ? payouts.quinella[0].payout_yen : null;
    if (!payouts.quinella && !payouts.wide && !giveUp && !j.race.cancel) { await mark(x.state, 'no_payout').run(); return; }
    await env.DB.batch([
      env.DB.prepare(`UPDATE keirin_hist SET quin_yen = COALESCE(?, quin_yen), wide_json = COALESCE(?, wide_json), cup_id = COALESCE(cup_id, ?), day_no = COALESCE(day_no, ?), race_id = COALESCE(race_id, ?),
          start_at = COALESCE(start_at, ?), close_at = COALESCE(close_at, ?), filled_at = ? WHERE race_date = ? AND venue_id = ? AND race_no = ?`)
        .bind(q, payouts.wide ? JSON.stringify(payouts.wide) : null, x.cup_id, x.day_no, x.race_id, x.start_at, x.close_at, t, x.race_date, x.venue_id, x.race_no),
      mark('done'),
    ]);
    return;
  }
  const base = [x.race_date, x.venue_id, x.race_no, x.cup_id, x.day_no, x.race_id];
  const ins = (h, status) => env.DB.prepare(
    `INSERT OR REPLACE INTO keirin_hist (race_date, venue_id, race_no, src, cup_id, day_no, race_id, car_count, line_type, lines, result, status, tri_yen, trio_yen, exa_yen, quin_yen, wide_json, payouts_json,
       start_at, close_at, cars_json, raw_json, fetched_at, filled_at) VALUES (?,?,?,'wt',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(...base, h.car_count, h.line_type, h.lines, h.result, status, h.tri_yen, h.trio_yen, h.exa_yen, h.quin_yen, h.wide_json, h.payouts_json, x.start_at, x.close_at, h.cars_json, h.raw_json, t, t);
  if (j.race.cancel) { await env.DB.batch([ins(raceToHist(j), 'cancelled'), mark('done')]); return; }
  if (j.race.status !== 3) { await mark(giveUp ? 'gone' : 'todo', 'status_' + j.race.status).run(); return; }
  const { complete } = payoutsFrom(j);
  if (!complete && !giveUp) { await mark('todo', 'payout_incomplete').run(); return; }
  await env.DB.batch([ins(raceToHist(j), 'settled'), mark('done')]);
}

export async function histTick(env, force) {
  if (!force) {
    const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'hist_off'").first();
    if (off && off.value === '1') return { off: true };
  }
  // 重なり防止（前の回が長引いたとき）
  const lock = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'hist_lock'").first();
  if (lock && Number(lock.value) > now() - 90 && !force) return { locked: true };
  await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('hist_lock', ?)").bind(String(now())).run();
  try {
    await env.DB.batch(HIST_VENUES.map((v) => env.DB.prepare('INSERT OR IGNORE INTO keirin_hist_cursor (venue_id, next_date) VALUES (?, ?)').bind(v, HIST_START)));
    const budget = { n: HIST_REQ };
    const today = jstDate(), yest = addDays(today, -1);
    // ①開催探し（日付の古い場から）。1回に PROBE_PER_TICK 件まで
    // 失敗中の場は10分あけてやり直す（同じ場の失敗で全体が止まらないように）
    const curs = (await env.DB.prepare('SELECT * FROM keirin_hist_cursor WHERE next_date <= ? AND (tries = 0 OR checked_at IS NULL OR checked_at < ?) ORDER BY next_date, venue_id LIMIT ?').bind(yest, now() - 600, PROBE_PER_TICK * 2).all()).results;
    let probes = 0;
    for (const c of curs) {
      if (budget.n <= 0 || probes >= PROBE_PER_TICK || (budget.blocked || 0) >= 3) break;      // 477 などが3回出たらこの回はやめる
      const before = budget.n;
      await probe(env, c, budget);
      if (budget.n < before) probes++;
    }
    // ②レース（終わった日。新しい日から。取り直しは6時間あける）
    if (budget.n > 0 && (budget.blocked || 0) < 3) {
      const due = (await env.DB.prepare(
        `SELECT * FROM keirin_hist_index WHERE state IN ('todo', 'fill') AND race_date < ? AND (checked_at IS NULL OR checked_at < ?)
          ORDER BY state = 'fill', race_date DESC, venue_id, race_no LIMIT ?`
      ).bind(today, now() - RACE_GAP, budget.n).all()).results;
      for (const x of due) {
        if (budget.n <= 0 || (budget.blocked || 0) >= 3) break;
        await fetchRace(env, x, budget);
      }
    }
    return { used: HIST_REQ - budget.n };
  } finally {
    await env.DB.prepare("DELETE FROM wp_settings WHERE name = 'hist_lock'").run();
  }
}

// 飛ばした日を見直す：場ごとに、飛ばした最も古い日まで開催探しを戻す（見つけた開催の途中の日は飛ぶ）
export async function histRetrySkips(env) {
  const rows = (await env.DB.prepare('SELECT venue_id, MIN(date) AS d FROM keirin_hist_skip GROUP BY venue_id').all()).results;
  if (!rows.length) return 0;
  await env.DB.batch([...rows.map((x) => env.DB.prepare('UPDATE keirin_hist_cursor SET next_date = MIN(next_date, ?), tries = 0 WHERE venue_id = ?').bind(x.d, x.venue_id)), env.DB.prepare('DELETE FROM keirin_hist_skip')]);
  return rows.length;
}

// ---------------------------------------------------------------------
// 状況（管理画面）と、リトルの出口
// ---------------------------------------------------------------------
export async function histStatus(env) {
  const q = (sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((x) => x.results);
  const [bySrc, byState, cur, cups, skips, months, off, sample] = await Promise.all([
    q('SELECT src, status, COUNT(*) AS n, MIN(race_date) AS min_d, MAX(race_date) AS max_d, SUM(quin_yen IS NOT NULL) AS quin FROM keirin_hist GROUP BY src, status'),
    q('SELECT state, COUNT(*) AS n FROM keirin_hist_index GROUP BY state'),
    q('SELECT MIN(next_date) AS min_d, MAX(next_date) AS max_d, SUM(tries > 0) AS failing, COUNT(*) AS venues FROM keirin_hist_cursor'),
    q('SELECT COUNT(*) AS n, MIN(start_date) AS min_d, MAX(end_date) AS max_d FROM keirin_hist_cups'),
    q('SELECT * FROM keirin_hist_skip ORDER BY at DESC LIMIT 20'),
    q("SELECT substr(race_date, 1, 7) AS ym, SUM(src = 'csv') AS csv, SUM(src = 'wt') AS wt FROM keirin_hist GROUP BY ym ORDER BY ym"),
    env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'hist_off'").first(),
    q("SELECT race_date, venue_id, race_no, length(cars_json) AS cars_len, length(raw_json) AS raw_len, err FROM keirin_hist h LEFT JOIN keirin_hist_index i USING (race_date, venue_id, race_no) WHERE h.src = 'wt' ORDER BY h.fetched_at DESC LIMIT 3"),
  ]);
  const errs = await q("SELECT venue_id, next_date, tries, err FROM keirin_hist_cursor WHERE tries > 0 ORDER BY checked_at DESC LIMIT 10");
  const rerr = await q("SELECT race_date, venue_id, race_no, state, tries, err FROM keirin_hist_index WHERE err IS NOT NULL ORDER BY checked_at DESC LIMIT 10");
  return { off: !!(off && off.value === '1'), by_src: bySrc, by_state: byState, cursor: cur[0] || null, cups: cups[0] || null, skips, months, probe_errors: errs, race_errors: rerr, sample };
}

const HIST_COLS = 'race_date, venue_id, race_no, src, cup_id, day_no, race_id, car_count, race_class, race_type, line_type, lines, result, status, tri_yen, trio_yen, exa_yen, quin_yen, wide_json, payouts_json, weather, wind_speed, start_at, close_at, pt_json, style_json, cars_json, csv_json, raw_json, fetched_at, filled_at';
const parse = (s) => { if (s == null) return null; try { return JSON.parse(s); } catch (e) { return null; } };

// GET /api/little/history?from=&to=&venue_id=&src=&car_count=&after=日付|場|R&limit=&raw=1
export async function littleHistory(env, sp) {
  const YMD = /^\d{4}-\d{2}-\d{2}$/;
  const where = [], bind = [];
  const from = sp.get('from'), to = sp.get('to');
  if (from) { if (!YMD.test(from)) return { ok: false, code: 'bad_from' }; where.push('race_date >= ?'); bind.push(from); }
  if (to) { if (!YMD.test(to)) return { ok: false, code: 'bad_to' }; where.push('race_date <= ?'); bind.push(to); }
  const v = sp.get('venue_id');
  if (v) { if (!/^\d{2}$/.test(v)) return { ok: false, code: 'bad_venue' }; where.push('venue_id = ?'); bind.push(v); }
  const src = sp.get('src');
  if (src) { if (!['csv', 'wt'].includes(src)) return { ok: false, code: 'bad_src' }; where.push('src = ?'); bind.push(src); }
  const cc = sp.get('car_count');
  if (cc) { if (!/^[5-9]$/.test(cc)) return { ok: false, code: 'bad_car_count' }; where.push('car_count = ?'); bind.push(Number(cc)); }
  const after = sp.get('after');
  if (after) {
    const m = /^(\d{4}-\d{2}-\d{2})\|(\d{2})\|(\d{1,2})$/.exec(after);
    if (!m) return { ok: false, code: 'bad_after' };
    where.push('(race_date, venue_id, race_no) > (?, ?, ?)'); bind.push(m[1], m[2], Number(m[3]));
  }
  const limit = Math.min(Math.max(Number(sp.get('limit')) || 500, 1), 2000);
  const raw = sp.get('raw') === '1';
  const rows = (await env.DB.prepare(`SELECT ${HIST_COLS} FROM keirin_hist ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY race_date, venue_id, race_no LIMIT ?`).bind(...bind, limit).all()).results;
  const out = rows.map((r) => {
    const cars = parse(r.cars_json);
    return {
      race_date: r.race_date, venue_id: r.venue_id, race_no: r.race_no, src: r.src, cup_id: r.cup_id, day_no: r.day_no, race_id: r.race_id,
      car_count: r.car_count, race_class: r.race_class, race_type: r.race_type, line_type: r.line_type, lines: r.lines, result: r.result, status: r.status,
      payouts: { trifecta: r.tri_yen, trio: r.trio_yen, exacta: r.exa_yen, quinella: r.quin_yen, wide: parse(r.wide_json) },
      payouts_full: parse(r.payouts_json), weather: r.weather, wind_speed: r.wind_speed, start_at: r.start_at, close_at: r.close_at,
      pt: parse(r.pt_json), style: parse(r.style_json),
      cars: cars ? (raw ? cars : cars.map(({ entry, player, ...c }) => c)) : null,
      csv: raw ? parse(r.csv_json) : undefined, raw: raw ? parse(r.raw_json) : undefined,
    };
  });
  const last = rows[rows.length - 1];
  return { ok: true, count: out.length, next_after: rows.length === limit && last ? `${last.race_date}|${last.venue_id}|${last.race_no}` : null, notes: HIST_NOTES, rows: out };
}

export async function littleHistorySummary(env) {
  const s = await histStatus(env);
  return { ok: true, by_src: s.by_src, months: s.months, progress: { cursor: s.cursor, cups: s.cups, index: s.by_state }, notes: HIST_NOTES };
}

const HIST_NOTES = {
  src: 'csv＝Brain の CSV（ボンバイエ提供、2024-07-30〜2024-09・2025-05-30〜2026-06-15。L級と8・9車の二分戦は入っていない）、wt＝WinTicket から取った（CSV に無いレース）',
  keys: 'venue_id は WinTicket の場ID（2桁）。race_id は WinTicket のレースID。開催コード cup_id は初日の日付8桁＋場ID',
  lines: '車番の並びを - でつなぎ、ラインを / で区切る（CSV と同じ形）。wt は WinTicket の並び予想（取れたときだけ）',
  result: '着順の車番を - でつなぐ',
  payouts: '円。trifecta・trio・exacta・quinella は1組目（同着は payouts_full）。wide は [{combination, payout_yen, popularity}]。CSV の行の quinella・wide は WinTicket から後で足す',
  pt_style: 'CSV の競走得点・脚質（車番→値）。wt の行は cars の entry・player の生データ（raw=1）に入っている',
  csv_brain: 'csv（raw=1）の honmei・taikou・tanana・renge・chaos_score・band 等は Brain が計算した値（生データではない）',
  paging: 'next_after を after に渡すと続き。limit は2000まで',
};
