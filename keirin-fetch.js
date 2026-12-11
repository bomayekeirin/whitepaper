// ホワイトペーパー keirin-fetch.js 第16版（2026-12-11）  ※第16版：レース後コメントを前の日のレースの結果のページからも読む（形を試して覚える）  ※第15版（2026-12-11）  ※第15版：レース後コメントが今日のレースで取れなければ、前の日に走ったレースで聞き直す  ※第14版（2026-12-11）  ※第14版：結果の生データに決まり手が入っていなければ10分ごとに取り直す（確定直後は results が空のことがある）  ※第13版（2026-12-10）  ※第13版：結果の生データを切らずに入れる（前は4000字で切れて JSON が壊れていた）、直近7日の壊れた分を取り直す  ※第11版（2026-12-09）  ※第11版：出走表の生データを200000字まで・record を先頭に（20000字で切れて競走得点が読めない選手がいた）。当日以降の出走表を1回取り直す  ※第10版：取得の失敗の記録は2時間で消す・管理画面には直近2時間だけ。競走得点のありかの調べは止めた  ※旧：第9版（2026-12-09）  ※第9版：出走表に records（選手ごとの成績。競走得点はここにあるとみる）も頼み、選手ごとに生データへ入れる。調べの不具合（空の配列で止まる）を直し、records の中身の項目名を記録  ※第8版：競走得点のありかを探す一時の調べ（scoreProbe）  ※第7版：出走表の生データを 20000 字まで保存  ※第6版：払戻・着順の読み方を関数に分けた（過去結果 hist.js と共用。動きは同じ）  ※第5版：締切前のオッズ（60・30・10・3分前の4回。3連単・3連複・2車単・2車複・ワイド）  ※第4版：払戻に2車複（quinella）・ワイド（quinellaPlace）を追加（項目名は Brain の WT_RESULT_FIELDS と同じ）  ※第3版：選手コメント（前検日・レース後）の取得  ※第2版：開催コード探しの失敗を記録、今すぐ取得では1時間の待ちを飛ばす、対象の開催を状況に出す
// 競輪の取得（WinTicket）。対象は開催ページのある開催だけ。AI は使わない。取り方は BattleBank と同じ（Worker は東京配置）。
//   ・開催の JSON（cups/{開催コード}）：日程（schedules）とレース一覧（races）→ keirin_races。1開催1時間に1回
//   ・出走表（fields=race,entries,players）と並び予想（fields=linePrediction）：当日・翌日のレース。発走前に2時間ごと取り直す
//   ・結果（fields=race,entries,results,3連単・3連複・2車単と的中の組）：発走時刻を過ぎたレース。確かめた時刻の古い順
//   ・選手コメント（第3版。取り方は BattleBank・Brain と同じ）：
//       前検日コメント … 初日のレース。出走表ページ（?type=inspection_day_interview）の HTML から質問と答えを読む。
//                        読めなければ選手ごとの interviews（interview_type=1）を試す
//       レース後コメント … 2日目以降のレース。選手ごとの interviews（interview_type=2）。前日のレース後の発言が入る
//       開催前日12時から発走まで、そろうまで1時間ごとに見直す。発言は手を加えずに保存（要約はリトル）
//   ・オッズ（第5版。取り方は BattleBank の getOdds と同じ項目）：締切の60・30・10・3分前ごろに1回ずつ。key（車番の並び）→倍率。ワイドは下限・上限
//   ・1回の定期実行で取りに行く数は MAX_REQ まで（取得元への負担を抑える）。コメントは別枠で COMMENT_REQ まで

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const addDays = (ymd, n) => jstDate(Math.floor(Date.parse(ymd + 'T12:00:00+09:00') / 1000) + n * 86400);
const API = 'https://api.winticket.jp/v1/keirin';
const MAX_REQ = 10;
const COMMENT_REQ = 10, COMMENT_GAP = 3600;
const WEB = 'https://www.winticket.jp/keirin';
const CUP_GAP = 3600, CARD_GAP = 7200;
const RESULT_RETRY = [120, 300, 600, 1800];
const BET_FIELD = { trifecta: 3, trio: 3, exacta: 2, quinella: 2, quinellaPlace: 2 };
const BET_NAME = { quinellaPlace: 'wide' };      // 保存名（ボートと合わせる）
const UNORDERED = ['trio', 'quinella', 'quinellaPlace'];

export const KEIRIN_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS keirin_cups ( cup_code TEXT PRIMARY KEY, venue_id TEXT, name TEXT, start_date TEXT, end_date TEXT, fetched_at INTEGER, raw TEXT )`,
  `CREATE TABLE IF NOT EXISTS keirin_races ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, cup_code TEXT NOT NULL, day_no INTEGER, race_id TEXT, start_at INTEGER, close_at INTEGER, cancel INTEGER NOT NULL DEFAULT 0, status INTEGER, race_json TEXT, card_at INTEGER, result_checked_at INTEGER, result_tries INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (race_date, venue_id, race_no) )`,
  `CREATE INDEX IF NOT EXISTS idx_keirin_races_cup ON keirin_races(cup_code)`,
  `CREATE TABLE IF NOT EXISTS keirin_entries ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, car_no INTEGER NOT NULL, player_id TEXT, name TEXT, prefecture TEXT, term INTEGER, class INTEGER, grp INTEGER, absent INTEGER NOT NULL DEFAULT 0, raw TEXT, PRIMARY KEY (race_date, venue_id, race_no, car_no) )`,
  `CREATE TABLE IF NOT EXISTS keirin_lines ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, line_type TEXT, lines_json TEXT, fetched_at INTEGER, PRIMARY KEY (race_date, venue_id, race_no) )`,
  `CREATE TABLE IF NOT EXISTS keirin_results ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, status TEXT NOT NULL CHECK (status IN ('settled','cancelled')), order_json TEXT, payouts_json TEXT, scratched_json TEXT, raw_results TEXT, fetched_at INTEGER NOT NULL, PRIMARY KEY (race_date, venue_id, race_no) )`,
  `CREATE TABLE IF NOT EXISTS keirin_fetch_log ( id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, url TEXT, status INTEGER, error TEXT )`,
  // 第3版：選手コメント。kind＝inspection（前検日）／after（レース後。2日目以降のレースに、その選手の前走の発言）。threads＝[{question, answer}]
  `CREATE TABLE IF NOT EXISTS keirin_comments ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, car_no INTEGER NOT NULL, kind TEXT NOT NULL, player_id TEXT, name TEXT, head TEXT, threads_json TEXT NOT NULL, src TEXT, fetched_at INTEGER NOT NULL, PRIMARY KEY (race_date, venue_id, race_no, car_no, kind) )`,
  // 第5版：オッズ。odds_json＝{ trifecta:{'1-2-3':12.4,…}, trio, exacta, quinella, wide:{'1-2':[1.2,1.5]} }。mins＝締切の何分前の分か
  `CREATE TABLE IF NOT EXISTS keirin_odds ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, mins INTEGER NOT NULL, taken_at INTEGER NOT NULL, odds_json TEXT NOT NULL, PRIMARY KEY (race_date, venue_id, race_no, mins) )`,
  `CREATE TABLE IF NOT EXISTS keirin_comment_state ( race_date TEXT NOT NULL, venue_id TEXT NOT NULL, race_no INTEGER NOT NULL, kind TEXT NOT NULL, checked_at INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, got INTEGER NOT NULL DEFAULT 0, want INTEGER NOT NULL DEFAULT 0, complete INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (race_date, venue_id, race_no, kind) )`,
];
export const KEIRIN_TABLES = 9;

async function getJson(env, url, budget) {
  if (budget.n <= 0) return { skipped: true };
  budget.n--;
  let status = 0, err = null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    status = res.status;
    const text = await res.text();
    if (res.ok) {
      try { return { ok: true, j: JSON.parse(text) }; } catch (e) { err = 'bad_json ' + text.slice(0, 80); }
    } else err = text.slice(0, 120);
  } catch (e) { err = String(e && e.message ? e.message : e).slice(0, 120); }
  let where = url;
  try { const u = new URL(url); where = u.pathname + u.search.slice(0, 80); } catch (e) { /* そのまま */ }
  await env.DB.prepare('INSERT INTO keirin_fetch_log (at, url, status, error) VALUES (?, ?, ?, ?)').bind(now(), where, status, err).run();
  return { ok: false, status, err };
}

async function getText(env, url, budget) {
  if (budget.n <= 0) return { skipped: true };
  budget.n--;
  let status = 0, err = null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'ja' } });
    status = res.status;
    const text = await res.text();
    if (res.ok) return { ok: true, text };
    err = text.slice(0, 120);
  } catch (e) { err = String(e && e.message ? e.message : e).slice(0, 120); }
  let where = url;
  try { const u = new URL(url); where = u.pathname + u.search.slice(0, 80); } catch (e) { /* そのまま */ }
  await env.DB.prepare('INSERT INTO keirin_fetch_log (at, url, status, error) VALUES (?, ?, ?, ?)').bind(now(), where, status, err).run();
  return { ok: false, status, err };
}

const d8 = (s) => `${String(s).slice(0, 4)}-${String(s).slice(4, 6)}-${String(s).slice(6, 8)}`;

// 1. 開催の JSON → レース一覧
async function refreshCups(env, budget) {
  const today = jstDate();
  const pages = (await env.DB.prepare(
    "SELECT DISTINCT venue_code AS venue_id, start_date, end_date FROM wp_pages WHERE sport = 'keirin' AND status != 'closed' AND end_date >= ? AND start_date <= ? AND venue_code IS NOT NULL"
  ).bind(addDays(today, -1), addDays(today, 1)).all()).results;
  for (const p of pages) {
    // 開催コードは、自動選定で作ったページなら wp_auto_picks の選定時に取った開催 JSON の cup（keirin_cups に無ければ開催一覧から探す）
    let cup = await env.DB.prepare('SELECT * FROM keirin_cups WHERE venue_id = ? AND start_date = ?').bind(p.venue_id, p.start_date).first();
    if (!cup) cup = await findCup(env, p.venue_id, p.start_date, budget);
    if (!cup) continue;
    if (cup.fetched_at && cup.fetched_at > now() - CUP_GAP) continue;
    const r = await getJson(env, `${API}/cups/${cup.cup_code}?pfm=web`, budget);
    if (!r.ok) continue;
    const j = r.j;
    const sch = (j.schedules || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const byId = new Map(sch.map((s, i) => [s.id, { date: d8(s.date), day: Number(s.day) || i + 1 }]));
    const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : null);
    const stmts = [env.DB.prepare('UPDATE keirin_cups SET name = ?, start_date = ?, end_date = ?, fetched_at = ? WHERE cup_code = ?')
      .bind((j.cup && j.cup.name) || cup.name, sch.length ? d8(sch[0].date) : cup.start_date, sch.length ? d8(sch[sch.length - 1].date) : cup.end_date, now(), cup.cup_code)];
    // 第12版（2026-12-10）：開催名が空のページに、開催 JSON の cup.name から場名＋競輪とグレードを除いた名前を入れる（佐世保 G3 で開催名が出ていなかった）
    const cname = String((j.cup && j.cup.name) || '').replace(/[\s\u3000]+/g, ' ').trim();
    if (cname && sch.length) {
      const pgs = (await env.DB.prepare("SELECT id, venue_name, grade FROM wp_pages WHERE sport = 'keirin' AND venue_code = ? AND start_date = ? AND IFNULL(meeting_name, '') = ''").bind(cup.venue_id, d8(sch[0].date)).all()).results;
      for (const pg of pgs) {
        let n = cname;
        if (pg.venue_name && n.startsWith(pg.venue_name + '競輪')) n = n.slice((pg.venue_name + '競輪').length).trim();
        if (pg.grade) n = n.replace(new RegExp('[\\s(（]*' + pg.grade + '[)）]?$', 'i'), '').trim();
        if (n) stmts.push(env.DB.prepare('UPDATE wp_pages SET meeting_name = ? WHERE id = ?').bind(n, pg.id));
      }
    }
    for (const race of j.races || []) {
      const s = byId.get(race.scheduleId);
      if (!s || !Number.isInteger(race.number)) continue;
      stmts.push(env.DB.prepare(
        `INSERT INTO keirin_races (race_date, venue_id, race_no, cup_code, day_no, race_id, start_at, close_at, cancel, status, race_json) VALUES (?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(race_date, venue_id, race_no) DO UPDATE SET cup_code = excluded.cup_code, day_no = excluded.day_no, race_id = excluded.race_id, start_at = excluded.start_at,
           close_at = excluded.close_at, cancel = excluded.cancel, status = excluded.status, race_json = excluded.race_json`
      ).bind(s.date, p.venue_id, race.number, cup.cup_code, s.day, race.id == null ? null : String(race.id), num(race.startAt), num(race.closeAt), race.cancel ? 1 : 0, num(race.status), JSON.stringify(race)));
    }
    await env.DB.batch(stmts);
  }
}

// 開催コードが分からない開催（選定より前に作ったページ・手動で作ったページ）：開催一覧のページのリンクから探す（1時間に1回まで）
async function findCup(env, venueId, startDate, budget) {
  const key = 'keirin_findcup_' + venueId + '_' + startDate;
  const last = await env.DB.prepare('SELECT value FROM wp_settings WHERE name = ?').bind(key).first();
  if (last && Number(last.value) > now() - 3600 && !budget.force) return null;
  const fail = (why) => env.DB.prepare('INSERT INTO keirin_fetch_log (at, url, status, error) VALUES (?, ?, ?, ?)').bind(now(), 'findCup ' + venueId + ' ' + startDate, 0, why).run().then(() => null);
  await env.DB.prepare('INSERT OR REPLACE INTO wp_settings (name, value) VALUES (?, ?)').bind(key, String(now())).run();
  if (budget.n < 2) return null;
  budget.n--;
  let html = '';
  try {
    const res = await fetch('https://www.winticket.jp/keirin', { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) return fail('top http_' + res.status);
    html = await res.text();
  } catch (e) { return fail('top ' + String(e && e.message ? e.message : e).slice(0, 80)); }
  const codes = [...new Set([...html.matchAll(new RegExp('href="/keirin/' + venueId + '/(?:racecard|raceresult)/(\\d+)', 'g'))].map((m) => m[1]))];
  if (!codes.length) return fail('no_link');
  for (const code of codes) {
    const r = await getJson(env, `${API}/cups/${code}?pfm=web`, budget);
    if (!r.ok) continue;
    const sch = (r.j.schedules || []).map((x) => String(x.date)).sort();
    if (sch.length && d8(sch[0]) === startDate) {
      await env.DB.prepare('INSERT OR IGNORE INTO keirin_cups (cup_code, venue_id, name, start_date, end_date) VALUES (?,?,?,?,?)')
        .bind(code, venueId, (r.j.cup && r.j.cup.name) || null, startDate, d8(sch[sch.length - 1])).run();
      return env.DB.prepare('SELECT * FROM keirin_cups WHERE cup_code = ?').bind(code).first();
    }
  }
  return fail('no_match ' + codes.join(','));
}

// 自動選定で開催を選んだときに、開催コードを登録する（select.js から呼ぶ）
export async function registerCup(env, pick) {
  if (pick.sport !== 'keirin' || !pick.src) return;
  await env.DB.prepare('INSERT INTO keirin_cups (cup_code, venue_id, name, start_date, end_date) VALUES (?,?,?,?,?) ON CONFLICT(cup_code) DO NOTHING')
    .bind(String(pick.src), pick.venue_code, pick.meeting_name || null, pick.start_date, pick.end_date).run();
}

const raceUrl = (r, fields) => `${API}/cups/${r.cup_code}/schedules/${r.day_no}/races/${r.race_no}?fields=${fields}&pfm=web`;

// 2. 出走表と並び予想
async function refreshCards(env, budget) {
  const t = now(), today = jstDate(t);
  const due = (await env.DB.prepare(
    `SELECT * FROM keirin_races WHERE race_date IN (?, ?) AND cancel = 0 AND (start_at IS NULL OR start_at > ?) AND (card_at IS NULL OR card_at < ?)
      ORDER BY card_at IS NOT NULL, start_at LIMIT 4`
  ).bind(today, addDays(today, 1), t, t - CARD_GAP).all()).results;
  for (const r of due) {
    if (budget.n < 2) break;
    const c = await getJson(env, raceUrl(r, 'race,entries,players,records'), budget);
    if (!c.ok) continue;
    const j = c.j;
    const players = new Map((j.players || []).map((pl) => [pl.id, pl]));
    // 第9版：records は選手ごとの成績（2026-12-09 の調べで応答に records の欄があると確認）。playerId か id で選手に結ぶ
    const recOf = (pid) => (j.records || []).find((x) => x && (x.playerId === pid || x.id === pid)) || null;
    const stmts = [env.DB.prepare('DELETE FROM keirin_entries WHERE race_date = ? AND venue_id = ? AND race_no = ?').bind(r.race_date, r.venue_id, r.race_no)];
    for (const e of j.entries || []) {
      if (!Number.isInteger(e.number)) continue;
      const pl = players.get(e.playerId) || {};
      stmts.push(env.DB.prepare('INSERT INTO keirin_entries (race_date, venue_id, race_no, car_no, player_id, name, prefecture, term, class, grp, absent, raw) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(r.race_date, r.venue_id, r.race_no, e.number, e.playerId == null ? null : String(e.playerId), typeof pl.name === 'string' ? pl.name : null,
          typeof pl.prefecture === 'string' ? pl.prefecture : null, Number.isInteger(pl.term) ? pl.term : null, Number.isInteger(pl.class) ? pl.class : null,
          Number.isInteger(pl.group) ? pl.group : null, e.absent ? 1 : 0, JSON.stringify({ record: recOf(e.playerId), entry: e, player: pl }).slice(0, 200000)));      // 第11版：20000字でも成績の長い選手は切れて JSON が壊れ、競走得点を読めなかった → 200000字、record を先頭に
    }
    if (j.race) stmts.push(env.DB.prepare('UPDATE keirin_races SET race_json = ?, cancel = ?, status = ? WHERE race_date = ? AND venue_id = ? AND race_no = ?')
      .bind(JSON.stringify(j.race), j.race.cancel ? 1 : 0, Number.isFinite(j.race.status) ? j.race.status : null, r.race_date, r.venue_id, r.race_no));
    const l = await getJson(env, raceUrl(r, 'linePrediction'), budget);
    if (l.ok && l.j && l.j.linePrediction) {
      const lp = l.j.linePrediction;
      const lines = Array.isArray(lp.lines) ? lp.lines.map((ln) => (ln.entries || []).flatMap((x) => x.numbers || [])) : null;
      stmts.push(env.DB.prepare('INSERT OR REPLACE INTO keirin_lines (race_date, venue_id, race_no, line_type, lines_json, fetched_at) VALUES (?,?,?,?,?,?)')
        .bind(r.race_date, r.venue_id, r.race_no, typeof lp.lineType === 'string' ? lp.lineType : null, JSON.stringify(lines), now()));
    }
    stmts.push(env.DB.prepare('UPDATE keirin_races SET card_at = ? WHERE race_date = ? AND venue_id = ? AND race_no = ?').bind(now(), r.race_date, r.venue_id, r.race_no));
    await env.DB.batch(stmts);
  }
}

// 払戻と着順の読み方（第6版で関数に分けた。過去結果 hist.js と共用）
export function payoutsFrom(j) {
  const winsOf = (bet) => {
    const ids = j[bet + 'WinningOddsIds'];
    if (!Array.isArray(ids) || !ids.length) return null;
    const wins = (j[bet] || []).filter((x) => x && ids.includes(x.id));
    return wins.length === ids.length ? wins : null;
  };
  const payouts = {};
  let complete = true;
  for (const [bet, n] of Object.entries(BET_FIELD)) {
    const wins = winsOf(bet);
    if (!wins) { complete = false; continue; }
    payouts[BET_NAME[bet] || bet] = wins.filter((x) => Array.isArray(x.key) && x.key.length === n && x.payoffUnitPrice > 0)
      .map((x) => ({ combination: (UNORDERED.includes(bet) ? x.key.slice().sort((a, b) => a - b) : x.key).join('-'), payout_yen: Math.floor(x.payoffUnitPrice), popularity: Number.isInteger(x.popularityOrder) ? x.popularityOrder : null }));
  }
  return { payouts, complete };
}
export function orderFrom(j, payouts) {
  const carOf = new Map((j.entries || []).map((e) => [e.playerId, e.number]));
  let order = (j.results || []).filter((x) => x && Number.isInteger(x.order) && x.order >= 1 && Number.isInteger(carOf.get(x.playerId)))
    .sort((a, b) => a.order - b.order).map((x) => ({ order: x.order, car: carOf.get(x.playerId) }));
  if (!order.length && payouts.exacta && payouts.exacta[0]) {
    const top2 = payouts.exacta[0].combination.split('-').map(Number);
    order = [{ order: 1, car: top2[0] }, { order: 2, car: top2[1] }];
    const t3 = payouts.trio && payouts.trio.map((p) => p.combination.split('-').map(Number)).find((k) => k.includes(top2[0]) && k.includes(top2[1]));
    const third = t3 && t3.find((n) => n !== top2[0] && n !== top2[1]);
    if (third) order.push({ order: 3, car: third });
  }
  return order;
}
export const LINES_OF = (lp) => (lp && Array.isArray(lp.lines) ? lp.lines.map((ln) => (ln.entries || []).flatMap((x) => x.numbers || [])) : null);
export { BET_FIELD, API as WT_API };

// 3. 結果（BattleBank の fetchResult と同じ読み方。着順の一覧が空なら、2車単と3連複の的中から1〜3着を組み立てる）
async function refreshResults(env, budget) {
  const t = now();
  const due = (await env.DB.prepare(
    `SELECT r.* FROM keirin_races r LEFT JOIN keirin_results x ON x.race_date = r.race_date AND x.venue_id = r.venue_id AND x.race_no = r.race_no
      WHERE x.race_date IS NULL AND r.race_date >= ? AND (r.start_at <= ? OR r.cancel = 1) AND (r.result_checked_at IS NULL OR r.result_checked_at < ?)
      ORDER BY COALESCE(r.result_checked_at, 0), r.start_at LIMIT 4`
  ).bind(addDays(jstDate(t), -3), t, t - 60).all()).results;
  for (const r of due) {
    if (budget.n < 1) break;
    const fields = ['race', 'entries', 'players', 'results', ...Object.keys(BET_FIELD).flatMap((b) => [b, b + 'WinningOddsIds'])].join(',');
    const g = await getJson(env, raceUrl(r, fields), budget);
    const tries = (r.result_tries || 0) + 1;
    const wait = RESULT_RETRY[Math.min(tries - 1, RESULT_RETRY.length - 1)];
    const mark = env.DB.prepare('UPDATE keirin_races SET result_checked_at = ?, result_tries = ? WHERE race_date = ? AND venue_id = ? AND race_no = ?')
      .bind(t + wait - 60, tries, r.race_date, r.venue_id, r.race_no);
    if (!g.ok || !g.j || !g.j.race) { await mark.run(); continue; }
    const j = g.j;
    const scratched = (j.entries || []).filter((e) => e && e.absent && Number.isInteger(e.number)).map((e) => e.number);
    if (j.race.cancel) {
      await env.DB.batch([mark, env.DB.prepare("INSERT OR REPLACE INTO keirin_results (race_date, venue_id, race_no, status, scratched_json, fetched_at) VALUES (?,?,?,'cancelled',?,?)")
        .bind(r.race_date, r.venue_id, r.race_no, JSON.stringify(scratched), t)]);
      continue;
    }
    if (j.race.status !== 3) { await mark.run(); continue; }
    const { payouts, complete } = payoutsFrom(j);
    if (!complete && tries < 6) { await mark.run(); continue; }      // 払戻がそろうまで待つ（6回まで）
    const order = orderFrom(j, payouts);
    await env.DB.batch([mark, env.DB.prepare("INSERT OR REPLACE INTO keirin_results (race_date, venue_id, race_no, status, order_json, payouts_json, scratched_json, raw_results, fetched_at) VALUES (?,?,?,'settled',?,?,?,?,?)")
      .bind(r.race_date, r.venue_id, r.race_no, JSON.stringify(order), JSON.stringify(payouts), JSON.stringify(scratched), JSON.stringify(j.results || []), t)]);
  }
  // 2026-12-10：前は結果の生データを4000文字で切っていたため、JSON が壊れてリトルの束で winticket_results が空になっていた（高知 12/9・小田原 12/10・佐世保 12/10 の報告）。
  // 切らずに入れるよう直し、壊れて入っている直近7日の分は取り直す（1回に4レースまで）
  if (budget.n < 1) return;
  const bad = (await env.DB.prepare(
    `SELECT r.* FROM keirin_results x JOIN keirin_races r ON r.race_date = x.race_date AND r.venue_id = x.venue_id AND r.race_no = x.race_no
      WHERE x.status = 'settled' AND x.race_date >= ? AND x.fetched_at < ?
        AND (x.raw_results IS NULL OR json_valid(x.raw_results) = 0 OR x.raw_results NOT LIKE '%"factor"%')
      ORDER BY x.fetched_at LIMIT 4`
  ).bind(addDays(jstDate(t), -7), t - 600).all()).results;
  // 2026-12-11：直した後も空のままだった（リトルの報告：高知 12/10 夜・小田原 12/11）。結果が確定した直後は、WinTicket の results（決まり手など）がまだ空のことがある。
  //   決まり手（factor）が入っていない結果は、10分ごとに取り直す（7日まで）
  for (const r of bad) {
    if (budget.n < 1) break;
    const g = await getJson(env, raceUrl(r, 'race,entries,players,results'), budget);
    const res = g.ok && g.j && Array.isArray(g.j.results) ? g.j.results : null;
    await env.DB.prepare(`UPDATE keirin_results SET ${res && res.length ? 'raw_results = ?, ' : ''}fetched_at = ? WHERE race_date = ? AND venue_id = ? AND race_no = ?`)
      .bind(...(res && res.length ? [JSON.stringify(res)] : []), t, r.race_date, r.venue_id, r.race_no).run();
  }
}

// 4. 選手コメント（第3版）
const strip = (h) => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').trim();

// 前検日コメントのページ（HTML）を読む。Brain の extractInterviews と同じ目印（InterviewQA___Question の要素と、その後の Text___Text の段落、Bib___Wrapper の車番、/players/ のリンクの名前）
export function parseInspectionHtml(html) {
  const items = [];
  const qRe = /<([a-z0-9]+)[^>]*class="[^"]*InterviewQA___Question[^"]*"[^>]*>([\s\S]*?)<\/\1>/g;
  let m;
  while ((m = qRe.exec(html))) {
    const q = strip(m[2]);
    const after = html.slice(qRe.lastIndex, qRe.lastIndex + 6000);
    let a = '';
    const aRe = /<p[^>]*class="[^"]*Text___Text[^"]*"[^>]*>([\s\S]*?)<\/p>/g;
    let am;
    while ((am = aRe.exec(after))) {
      if (/InterviewQA___Question/.test(after.slice(0, am.index))) break;      // 次の選手の質問まで来たらやめる
      const t = strip(am[1]);
      if (t && t !== q) { a = t; break; }
    }
    if (!a) continue;
    const before = html.slice(Math.max(0, m.index - 8000), m.index);
    let car = null, name = '';
    const bibs = [...before.matchAll(/class="[^"]*Bib___Wrapper[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/g)];
    if (bibs.length) { const n = parseInt(strip(bibs[bibs.length - 1][1]), 10); if (n >= 1 && n <= 9) car = n; }
    const links = [...before.matchAll(/<a[^>]*href="[^"]*\/players\/[^"]*"[^>]*>([\s\S]*?)<\/a>/g)];
    if (links.length) name = strip(links[links.length - 1][1]).slice(0, 30);
    items.push({ car, name, threads: [{ question: q.slice(0, 300), answer: a.slice(0, 1500) }] });
  }
  return items;
}

async function interviewsOf(env, r, playerId, type, budget) {
  const base = `${API}/cups/${r.cup_code}/schedules/${r.day_no}/races/${r.race_no}`;
  const g = await getJson(env, `${base}/players/${encodeURIComponent(playerId)}/interviews/text?interview_type=${type}&pfm=web`, budget);
  if (!g.ok || !g.j) return g.skipped ? undefined : null;
  const d = g.j;
  const ivs = Array.isArray(d.interviews) ? d.interviews : [];
  const iv = ivs.find((v) => v.interviewType === type && v.threads && v.threads.length) || ivs.find((v) => v.threads && v.threads.length);
  if (!iv) return null;
  let head = '';
  const res = (d.results || []).find((x) => x.raceId === iv.raceId) || null;
  if (res && type === 2) {
    const dayLbl = res.day === 1 ? '初日' : (res.day ? res.day + '日目' : '');
    const ord = (res.hasAccident && res.accidentName) ? res.accidentName : (res.order ? res.order + '着' : '');
    head = [dayLbl, res.raceType3 || '', ord].filter(Boolean).join(' ');
  }
  const threads = iv.threads.slice(0, 12).map((x) => ({ question: String((x && x.question) || '').slice(0, 300), answer: String((x && x.answer) || '').slice(0, 1500) }));
  return { head: head.slice(0, 60), threads, race_id: iv.raceId == null ? null : String(iv.raceId) };
}

async function refreshComments(env, budget) {
  const t = now(), today = jstDate(t);
  const hourJst = new Date((t + 9 * 3600) * 1000).getUTCHours();
  const dates = hourJst >= 12 ? [today, addDays(today, 1)] : [today];
  // 出走表のあるレースのうち、発走前で、まだそろっていないもの
  const due = (await env.DB.prepare(
    `SELECT r.*, s.tries, s.complete FROM keirin_races r
       LEFT JOIN keirin_comment_state s ON s.race_date = r.race_date AND s.venue_id = r.venue_id AND s.race_no = r.race_no AND s.kind = CASE WHEN r.day_no = 1 THEN 'inspection' ELSE 'after' END
      WHERE r.race_date IN (${dates.map(() => '?').join(',')}) AND r.cancel = 0 AND r.card_at IS NOT NULL AND (r.start_at IS NULL OR r.start_at > ?)
        AND COALESCE(s.complete, 0) = 0 AND (s.checked_at IS NULL OR s.checked_at < ?)
      ORDER BY s.checked_at IS NOT NULL, r.start_at LIMIT 3`
  ).bind(...dates, t, t - COMMENT_GAP).all()).results;
  for (const r of due) {
    if (budget.n < 2) break;
    const kind = r.day_no === 1 ? 'inspection' : 'after';
    const entries = (await env.DB.prepare('SELECT car_no, player_id, name FROM keirin_entries WHERE race_date = ? AND venue_id = ? AND race_no = ? AND absent = 0 ORDER BY car_no')
      .bind(r.race_date, r.venue_id, r.race_no).all()).results;
    if (!entries.length) continue;
    const got = new Map();
    let src = '';
    if (kind === 'inspection') {
      const h = await getText(env, `${WEB}/${r.venue_id}/racecard/${r.cup_code}/${r.day_no}/${r.race_no}?type=inspection_day_interview`, budget);
      if (h.ok) {
        const items = parseInspectionHtml(h.text);
        for (const it of items) {
          let e = it.car ? entries.find((x) => x.car_no === it.car) : null;
          if (!e && it.name) e = entries.find((x) => x.name && (x.name === it.name || it.name.includes(x.name) || x.name.includes(it.name)));
          if (e && !got.has(e.car_no)) got.set(e.car_no, { head: '', threads: it.threads });
        }
        src = 'html';
        if (!items.length) {
          const marks = ['InterviewQA', 'Text___Text', 'Bib___Wrapper', '__NEXT_DATA__', 'interview'].map((k) => k + ':' + (h.text.split(k).length - 1)).join(' ');
          await env.DB.prepare('INSERT INTO keirin_fetch_log (at, url, status, error) VALUES (?, ?, ?, ?)').bind(now(), `inspection ${r.venue_id} ${r.race_date} ${r.race_no}R`, 200, ('no_items len=' + h.text.length + ' ' + marks).slice(0, 200)).run();
        }
      }
    }
    // 2026-12-11：レース後コメントは、前の日のレースの「結果」のタブ（レース後コメント）のページからも読む（ボンバイエが WinTicket で確認した場所）。
    //   ページのアドレスは確かめられていないので、いくつかの形を試し、読めた形を覚える（wp_settings の wt_after_url）。読めなかったときは取得の記録に印を残す
    if (kind === 'after' && budget.n >= 2) {
      const prevs = (await env.DB.prepare(`SELECT DISTINCT r.* FROM keirin_entries e JOIN keirin_races r ON r.race_date = e.race_date AND r.venue_id = e.venue_id AND r.race_no = e.race_no
          WHERE e.venue_id = ? AND e.race_date = ? AND r.cup_code = ? AND e.player_id IN (${entries.map(() => '?').join(',') || "''"})`)
        .bind(r.venue_id, addDays(r.race_date, -1), r.cup_code, ...entries.map((x) => x.player_id || '')).all()).results;
      const known = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'wt_after_url'").first().catch(() => null);
      const PAT = ['result_interview', 'raceresult', 'interview', 'race_interview', 'result'];
      const urlOf = (pat, pv) => pat === 'raceresult' ? `${WEB}/${pv.venue_id}/raceresult/${pv.cup_code}/${pv.day_no}/${pv.race_no}`
        : `${WEB}/${pv.venue_id}/racecard/${pv.cup_code}/${pv.day_no}/${pv.race_no}?type=${pat}`;
      for (const pv of prevs.slice(0, 3)) {
        if (budget.n < 2) break;
        const pents = (await env.DB.prepare('SELECT car_no, player_id, name FROM keirin_entries WHERE race_date = ? AND venue_id = ? AND race_no = ?').bind(pv.race_date, pv.venue_id, pv.race_no).all()).results;
        const pats = known && known.value ? [known.value] : PAT;
        for (const pat of pats) {
          if (budget.n < 1) break;
          const h = await getText(env, urlOf(pat, pv), budget);
          if (!h.ok) continue;
          const items = parseInspectionHtml(h.text);
          if (!items.length) {
            if (!known) await env.DB.prepare('INSERT INTO keirin_fetch_log (at, url, status, error) VALUES (?, ?, ?, ?)').bind(now(), `after-probe ${pat} ${pv.venue_id} ${pv.race_date} ${pv.race_no}R`, 200, ('no_items len=' + h.text.length + ' QA:' + (h.text.split('InterviewQA').length - 1) + ' コメント:' + (h.text.split('レース後コメント').length - 1)).slice(0, 200)).run();
            continue;
          }
          // 前検日コメントのページが返っていないか（同じ答えなら、その形は使わない）
          const insp = (await env.DB.prepare("SELECT threads_json FROM keirin_comments WHERE venue_id = ? AND kind = 'inspection' AND race_date = ? AND race_no = ?").bind(pv.venue_id, pv.race_date, pv.race_no).all()).results.map((x) => x.threads_json || '');
          const same = items.filter((it) => it.threads.some((th) => th.answer && insp.some((j) => j.includes(th.answer.slice(0, 30))))).length;
          if (same * 2 >= items.length) {
            if (!known) await env.DB.prepare('INSERT INTO keirin_fetch_log (at, url, status, error) VALUES (?, ?, ?, ?)').bind(now(), `after-probe ${pat} ${pv.venue_id} ${pv.race_date} ${pv.race_no}R`, 200, `inspection_same ${same}/${items.length}`).run();
            continue;
          }
          if (!known) await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('wt_after_url', ?)").bind(pat).run();
          for (const it of items) {
            let pe = it.car ? pents.find((x) => x.car_no === it.car) : null;
            if (!pe && it.name) pe = pents.find((x) => x.name && (x.name === it.name || it.name.includes(x.name) || x.name.includes(it.name)));
            const e = pe && pe.player_id ? entries.find((x) => x.player_id === pe.player_id) : null;
            if (e && !got.has(e.car_no)) got.set(e.car_no, { head: pv.day_no === 1 ? '初日' : pv.day_no + '日目', threads: it.threads });
          }
          src = 'html';
          break;
        }
      }
    }
    // 前検日の HTML で読めなかった選手と、レース後コメントは、選手ごとの interviews
    const type = kind === 'inspection' ? 1 : 2;
    for (const e of entries) {
      if (got.has(e.car_no) || !e.player_id) continue;
      if (budget.n < 1) break;
      let iv = await interviewsOf(env, r, e.player_id, type, budget);
      // 2026-12-11（ボンバイエが WinTicket で確認）：F2 などは、レース後コメントが今日のレースではなく、前の日に走ったレースの「結果」のタブ（レース後コメント）にだけ出る。
      //   今日のレースで取れなければ、同じ開催の前の日にその選手が走ったレースで聞き直す
      if (kind === 'after' && !(iv && iv.threads.length) && budget.n >= 1) {
        const pv = await env.DB.prepare('SELECT r.* FROM keirin_entries e JOIN keirin_races r ON r.race_date = e.race_date AND r.venue_id = e.venue_id AND r.race_no = e.race_no WHERE e.venue_id = ? AND e.player_id = ? AND e.race_date < ? AND r.cup_code = ? ORDER BY e.race_date DESC LIMIT 1')
          .bind(r.venue_id, e.player_id, r.race_date, r.cup_code).first();
        if (pv) {
          const iv2 = await interviewsOf(env, pv, e.player_id, 2, budget);
          if (iv2 && iv2.threads.length) { iv = iv2; if (!iv.head) iv.head = (pv.day_no === 1 ? '初日' : pv.day_no + '日目'); }
        }
      }
      if (iv && iv.threads.length) { got.set(e.car_no, iv); if (!src || src === 'html') src = src ? 'html+api' : 'api'; }
    }
    const stmts = [];
    for (const [car, v] of got) {
      const e = entries.find((x) => x.car_no === car) || {};
      stmts.push(env.DB.prepare('INSERT OR REPLACE INTO keirin_comments (race_date, venue_id, race_no, car_no, kind, player_id, name, head, threads_json, src, fetched_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        .bind(r.race_date, r.venue_id, r.race_no, car, kind, e.player_id || null, e.name || null, v.head || null, JSON.stringify(v.threads), src || null, t));
    }
    const prev = (await env.DB.prepare('SELECT car_no FROM keirin_comments WHERE race_date = ? AND venue_id = ? AND race_no = ? AND kind = ?').bind(r.race_date, r.venue_id, r.race_no, kind).all()).results.map((x) => x.car_no);
    const total = entries.filter((e) => got.has(e.car_no) || prev.includes(e.car_no)).length;
    stmts.push(env.DB.prepare(`INSERT INTO keirin_comment_state (race_date, venue_id, race_no, kind, checked_at, tries, got, want, complete) VALUES (?,?,?,?,?,1,?,?,?)
      ON CONFLICT(race_date, venue_id, race_no, kind) DO UPDATE SET checked_at = excluded.checked_at, tries = tries + 1, got = MAX(got, excluded.got), want = excluded.want, complete = excluded.complete`)
      .bind(r.race_date, r.venue_id, r.race_no, kind, t, total, entries.length, total >= entries.length ? 1 : 0));
    await env.DB.batch(stmts);
  }
}

// 5. 締切前のオッズ（第5版）
const ODDS_AT = [60, 30, 10, 3];      // 締切の何分前に取るか
const ODDS_FIELDS = { trifecta: 'trifecta', trio: 'trio', exacta: 'exacta', quinella: 'quinella', quinellaPlace: 'wide' };
const ODDS_UNORDERED = ['trio', 'quinella', 'quinellaPlace'];
export function oddsFrom(j) {
  const out = {};
  for (const [f, name] of Object.entries(ODDS_FIELDS)) {
    const arr = j && j[f];
    if (!Array.isArray(arr)) continue;
    const m = {};
    for (const o of arr) {
      if (!o || !Array.isArray(o.key) || o.absent) continue;
      const k = (ODDS_UNORDERED.includes(f) ? o.key.slice().sort((a, b) => a - b) : o.key).join('-');
      if (typeof o.odds === 'number' && o.odds > 0) m[k] = o.odds;
      else if (typeof o.minOdds === 'number' && o.minOdds > 0) m[k] = [o.minOdds, typeof o.maxOdds === 'number' ? o.maxOdds : null];
    }
    if (Object.keys(m).length) out[name] = m;
  }
  return out;
}
async function refreshOdds(env, budget) {
  const t = now(), today = jstDate(t);
  const races = (await env.DB.prepare(
    `SELECT r.* FROM keirin_races r WHERE r.race_date IN (?, ?) AND r.cancel = 0 AND r.close_at IS NOT NULL AND r.close_at > ? AND r.close_at < ? ORDER BY r.close_at`
  ).bind(today, addDays(today, 1), t, t + 65 * 60).all()).results;
  for (const r of races) {
    if (budget.n < 1) break;
    const left = (r.close_at - t) / 60;
    const slot = ODDS_AT.find((m) => left <= m && left > (ODDS_AT[ODDS_AT.indexOf(m) + 1] || 0));
    if (slot == null) continue;
    const have = await env.DB.prepare('SELECT 1 AS x FROM keirin_odds WHERE race_date = ? AND venue_id = ? AND race_no = ? AND mins = ?').bind(r.race_date, r.venue_id, r.race_no, slot).first();
    if (have) continue;
    const g = await getJson(env, raceUrl(r, Object.keys(ODDS_FIELDS).join(',')), budget);
    if (!g.ok) continue;
    const o = oddsFrom(g.j);
    if (!Object.keys(o).length) continue;
    await env.DB.prepare('INSERT OR REPLACE INTO keirin_odds (race_date, venue_id, race_no, mins, taken_at, odds_json) VALUES (?,?,?,?,?,?)')
      .bind(r.race_date, r.venue_id, r.race_no, slot, t, JSON.stringify(o)).run();
  }
}

export async function keirinTick(env, force) {
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'keirin_fetch_off'").first();
  if (off && off.value === '1' && !force) return;
  const budget = { n: MAX_REQ, force: !!force };
  // 第11版：生データが切れて競走得点を読めなかった出走表を1回だけ取り直す
  const v = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'card_raw_v'").first();
  if (!v || v.value !== '11') {
    await env.DB.prepare('UPDATE keirin_races SET card_at = NULL WHERE race_date >= ?').bind(new Date((now() + 9 * 3600) * 1000).toISOString().slice(0, 10)).run();
    await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('card_raw_v', '11')").run();
  }
  await refreshCups(env, budget);
  await refreshResults(env, budget);
  await refreshCards(env, budget);
  await refreshComments(env, { n: COMMENT_REQ, force: !!force });
  await refreshOdds(env, { n: 4, force: !!force });
  if (Math.random() < 0.1) await env.DB.prepare('DELETE FROM keirin_fetch_log WHERE at < ?').bind(now() - 2 * 3600).run();   // 第10版：2時間より前の失敗は消す（ボンバイエ指示）
}

export async function keirinStatus(env) {
  const today = jstDate();
  const cups = (await env.DB.prepare('SELECT cup_code, venue_id, name, start_date, end_date, fetched_at FROM keirin_cups WHERE end_date >= ? ORDER BY start_date').bind(addDays(today, -2)).all()).results;
  const races = (await env.DB.prepare(
    `SELECT r.race_date, r.venue_id, COUNT(*) AS races, SUM(CASE WHEN r.card_at IS NOT NULL THEN 1 ELSE 0 END) AS cards,
       SUM(CASE WHEN x.race_date IS NOT NULL THEN 1 ELSE 0 END) AS results,
       SUM(CASE WHEN x.raw_results LIKE '%"factor"%' THEN 1 ELSE 0 END) AS factors
     FROM keirin_races r LEFT JOIN keirin_results x ON x.race_date = r.race_date AND x.venue_id = r.venue_id AND x.race_no = r.race_no
     WHERE r.race_date >= ? GROUP BY r.race_date, r.venue_id ORDER BY r.race_date, r.venue_id`
  ).bind(addDays(today, -2)).all()).results;
  const errors = (await env.DB.prepare('SELECT at, url, status, error FROM keirin_fetch_log WHERE at >= ? ORDER BY id DESC LIMIT 50').bind(now() - 2 * 3600).all()).results;
  const comments = (await env.DB.prepare(
    'SELECT race_date, venue_id, kind, COUNT(*) AS races, SUM(complete) AS complete, SUM(got) AS got, SUM(want) AS want FROM keirin_comment_state WHERE race_date >= ? GROUP BY race_date, venue_id, kind ORDER BY race_date, venue_id'
  ).bind(addDays(today, -2)).all()).results;
  const targets = (await env.DB.prepare(
    "SELECT venue_code, venue_name, start_date, end_date FROM wp_pages WHERE sport = 'keirin' AND status != 'closed' AND end_date >= ? AND start_date <= ?"
  ).bind(addDays(today, -1), addDays(today, 1)).all()).results;
  return { cups, races, errors, targets, comments };
}

// 第8版：競走得点のありかを探す一時の調べ（2026-12-09）。出走表の entries・players には得点が無かった（本番の高知で確認）。
//   ① API に別の項目名を頼んでみる（records など。返った状態と項目名だけ記録）② 出走表ページの HTML で「競走得点」の近くを切り出す
//   1時間に1回、ページのある開催の当日・翌日の1レースで。結果は wp_settings の wt_probe（管理画面「取得」に出す）
const PROBE_FIELDS = ['records'];      // 第9版：records だけ（ほかの名前は応答の欄が同じで中身なし）
export async function scoreProbe(env) {
  const t = Math.floor(Date.now() / 1000);
  const last = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'wt_probe_at'").first();
  const ver = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'wt_probe_v'").first();
  if (last && Number(last.value) > t - 3600 && ver && ver.value === '2') return;
  await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('wt_probe_v', '2')").run();
  // 第9版：出走表を records つきで取り直す（当日以降のレースの取得時刻を消す。1回だけ）
  await env.DB.prepare("UPDATE keirin_races SET card_at = NULL WHERE race_date >= ?").bind(new Date((t + 9 * 3600) * 1000).toISOString().slice(0, 10)).run();
  await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('wt_probe_at', ?)").bind(String(t)).run();
  const r = await env.DB.prepare("SELECT * FROM keirin_races WHERE card_at IS NOT NULL ORDER BY race_date DESC, race_no LIMIT 1").first();
  if (!r) return;
  const out = { at: t, race: `${r.race_date} ${r.venue_id} ${r.race_no}R`, api: {}, html: null };
  const keysOf = (x) => (x && typeof x === 'object' ? Object.keys(Array.isArray(x) ? (x[0] || {}) : x).slice(0, 40) : typeof x);
  for (const f of PROBE_FIELDS) {
    try {
      const res = await fetch(raceUrl(r, 'entries,players,' + f), { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Mozilla/5.0' } });
      const txt = await res.text();
      let j = null; try { j = JSON.parse(txt); } catch (e) { /* JSON でない */ }
      const v = j ? j[f] : undefined;
      const first = Array.isArray(v) ? v[0] : v;
      out.api[f] = { status: res.status, count: Array.isArray(v) ? v.length : null, keys: first !== undefined ? keysOf(first) : null, sample: first !== undefined ? String(JSON.stringify(first)).slice(0, 1500) : txt.slice(0, 120) };
    } catch (e) { out.api[f] = { error: String(e && e.message || e).slice(0, 80) }; }
  }
  try {
    const res = await fetch(`${WEB}/${r.venue_id}/racecard/${r.cup_code}/${r.day_no}/${r.race_no}`, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    const html = await res.text();
    const i = html.indexOf('競走得点');
    const plain = (x) => x.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    out.html = { status: res.status, found: i >= 0, around: i >= 0 ? plain(html.slice(Math.max(0, i - 300), i + 2500)).slice(0, 900) : null,
      json_keys: [...new Set([...html.matchAll(/"([a-zA-Z]*(?:[Ss]core|[Pp]oint|[Rr]ecord)[a-zA-Z]*)":/g)].map((m) => m[1]))].slice(0, 40) };
  } catch (e) { out.html = { error: String(e && e.message || e).slice(0, 80) }; }
  await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('wt_probe', ?)").bind(JSON.stringify(out)).run();
}
