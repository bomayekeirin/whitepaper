// ホワイトペーパー boat-fetch.js 第1版（2026-12-08）
// ボートレース公式ダウンロード（番組表B・競走成績K・期別成績fan）を、定期実行（1分ごと）で取りに行き、D1 に入れる。AI は使わない。
//   ・取得台帳（boat_fetch）に「日付×種類」ごとの状態を持ち、1回の実行で FILES_PER_TICK 件まで取る（1件 約9秒。間隔を空ける）
//   ・過去2年分（バックフィル）と、毎日の分（前日〜翌日）を同じ台帳で回す。毎日の分を先に取る
//   ・失敗（403・5xx・時間切れ・展開の失敗）は間隔を空けてやり直す（1分→5分→15分→60分）。詰まった日は後回し
//   ・まだ公開されていない日（404）：近い日は30〜60分ごとに見直す。3日より前の日は「無し」で終わり
//   ・前日〜翌日の分は、取れた後も見直す（公開後に中身が増えるため）
//   ・投入は日付ごとの洗い替え（同じ日を取り直しても二重にならない）
//   ・初めて取れた時刻（first_seen_at）を残す。B・K が何時に公開されるかの実測に使う

import { unlha } from './lha.js';
import { decodeSjis } from './sjis.js';
import { parseB, parseK, parseFan } from './boat-parse.js';

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const addDays = (ymd, n) => jstDate(Math.floor(Date.parse(ymd + 'T12:00:00+09:00') / 1000) + n * 86400);

export const BACKFILL_DAYS = 730;
const FILES_PER_TICK = 2;
const GAP_MS = 3000;
const RETRY = [60, 300, 900, 3600];

export const BOAT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS boat_fetch ( target TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('B','K','F')), status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','missing','error')), http_status INTEGER, retry_count INTEGER NOT NULL DEFAULT 0, last_error TEXT, next_at INTEGER NOT NULL DEFAULT 0, first_seen_at INTEGER, fetched_at INTEGER, bytes INTEGER, races INTEGER, parse_errors INTEGER, PRIMARY KEY (target, kind) )`,
  `CREATE INDEX IF NOT EXISTS idx_boat_fetch_due ON boat_fetch(status, next_at)`,
  `CREATE TABLE IF NOT EXISTS boat_parse_errors ( target TEXT NOT NULL, kind TEXT NOT NULL, line INTEGER NOT NULL, why TEXT, text TEXT, PRIMARY KEY (target, kind, line) )`,
  `CREATE TABLE IF NOT EXISTS boat_meetings ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, venue TEXT, title TEXT, day_no INTEGER, PRIMARY KEY (race_date, jcd) )`,
  `CREATE TABLE IF NOT EXISTS boat_races ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, race_no INTEGER NOT NULL, race_type TEXT, fixed_entry INTEGER, distance_m INTEGER, deadline TEXT, weather TEXT, wind_dir TEXT, wind_speed_m INTEGER, wave_cm INTEGER, kimarite TEXT, status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','done','cancelled')), note TEXT, PRIMARY KEY (race_date, jcd, race_no) )`,
  `CREATE TABLE IF NOT EXISTS boat_entries ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, race_no INTEGER NOT NULL, lane INTEGER NOT NULL, reg_no INTEGER NOT NULL, name_b TEXT, age INTEGER, branch TEXT, weight_kg INTEGER, class TEXT, nat_win_rate REAL, nat_2ren_rate REAL, loc_win_rate REAL, loc_2ren_rate REAL, motor_no INTEGER, motor_2ren_rate REAL, boat_no INTEGER, boat_2ren_rate REAL, meeting_results_raw TEXT, hayami_race_no INTEGER, PRIMARY KEY (race_date, jcd, race_no, lane) )`,
  `CREATE INDEX IF NOT EXISTS idx_boat_entries_reg ON boat_entries(reg_no, race_date)`,
  `CREATE TABLE IF NOT EXISTS boat_results ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, race_no INTEGER NOT NULL, lane INTEGER NOT NULL, reg_no INTEGER NOT NULL, name TEXT, finish_code_raw TEXT, finish_pos INTEGER, status TEXT, motor_no INTEGER, boat_no INTEGER, exhibition_time REAL, course INTEGER, st_raw TEXT, st REAL, race_time TEXT, PRIMARY KEY (race_date, jcd, race_no, lane) )`,
  `CREATE INDEX IF NOT EXISTS idx_boat_results_reg ON boat_results(reg_no, race_date)`,
  `CREATE TABLE IF NOT EXISTS boat_payouts ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, race_no INTEGER NOT NULL, bet_type TEXT NOT NULL, combination TEXT NOT NULL, payout_yen INTEGER, popularity INTEGER, PRIMARY KEY (race_date, jcd, race_no, bet_type, combination) )`,
  `CREATE TABLE IF NOT EXISTS boat_racers ( reg_no INTEGER PRIMARY KEY, name TEXT, name_kana TEXT, branch TEXT, class TEXT, period TEXT, updated_at INTEGER )`,
  `CREATE TABLE IF NOT EXISTS boat_racer_periods ( period TEXT NOT NULL, reg_no INTEGER NOT NULL, class TEXT, raw TEXT, PRIMARY KEY (period, reg_no) )`,
];
export const BOAT_TABLES = 9;

// 複数行の INSERT に分ける（D1 は1文あたりの値の数に上限がある。100 未満に収める）
function multiInsert(env, head, cols, rows, tail = '') {
  const per = Math.max(1, Math.floor(99 / cols.length));
  const out = [];
  for (let i = 0; i < rows.length; i += per) {
    const chunk = rows.slice(i, i + per);
    const ph = chunk.map(() => '(' + cols.map(() => '?').join(',') + ')').join(',');
    out.push(env.DB.prepare(`${head} (${cols.join(',')}) VALUES ${ph} ${tail}`).bind(...chunk.flatMap((r) => cols.map((c) => (r[c] === undefined ? null : r[c])))));
  }
  return out;
}

// 台帳の種まき（初回と、日付が変わったとき）
async function seed(env) {
  const today = jstDate();
  const st = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'boat_seeded'").first();
  if (st && st.value === today) return;
  const rows = [];
  for (let i = -1; i <= BACKFILL_DAYS; i++) {
    const d = addDays(today, -i);
    rows.push({ target: d, kind: 'B', next_at: 0 }, { target: d, kind: 'K', next_at: 0 });
  }
  // 期別成績：直近3年分の前期・後期
  const yy = Number(today.slice(2, 4));
  for (let y = yy - 2; y <= yy; y++) for (const p of ['04', '10']) rows.push({ target: `${String(y).padStart(2, '0')}${p}`, kind: 'F', next_at: 0 });
  await env.DB.batch([
    ...multiInsert(env, 'INSERT OR IGNORE INTO boat_fetch', ['target', 'kind', 'next_at'], rows),
    env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('boat_seeded', ?)").bind(today),
  ]);
}

const urlOf = (kind, target) => {
  if (kind === 'F') return `https://www.boatrace.jp/static_extra/pc_static/download/data/kibetsu/fan${target}.lzh`;
  const ym = target.slice(0, 4) + target.slice(5, 7), ymd = target.slice(2, 4) + target.slice(5, 7) + target.slice(8, 10);
  const k = kind.toLowerCase();
  return `https://www1.mbrace.or.jp/od2/${kind}/${ym}/${k}${ymd}.lzh`;
};

// 次に取るもの。毎日の分（前日〜翌日）を先に、次に過去の分を新しい日から
async function nextJobs(env, n) {
  const t = now(), today = jstDate(t);
  const recent = [addDays(today, 1), today, addDays(today, -1)];
  const due = (await env.DB.prepare(
    `SELECT target, kind, status, retry_count, first_seen_at FROM boat_fetch
      WHERE next_at <= ?1 AND (status IN ('pending','error') OR (status = 'done' AND kind IN ('B','K') AND target >= ?4))
      ORDER BY CASE WHEN target IN (?2, ?3, ?4) THEN 0 WHEN kind = 'F' THEN 1 ELSE 2 END, target DESC, kind LIMIT ?5`
  ).bind(t, ...recent, n).all()).results;
  return due;
}

async function fetchFile(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { 'User-Agent': 'Mozilla/5.0' } });
  const buf = res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  return { status: res.status, buf };
}

async function storeB(env, target, text) {
  const { meetings, errors } = parseB(text);
  const meet = [], races = [], ents = [];
  for (const m of meetings) {
    if (m.date && m.date !== target) errors.push({ line: 0, why: 'date_mismatch', text: `${m.jcd} ${m.date}` });
    meet.push({ race_date: target, jcd: m.jcd, venue: m.venue, title: m.title, day_no: m.day_no });
    for (const r of m.races) {
      races.push({ race_date: target, jcd: m.jcd, race_no: r.race_no, race_type: r.race_type, fixed_entry: r.fixed_entry, distance_m: r.distance_m, deadline: r.deadline });
      for (const e of r.entries) ents.push({ race_date: target, jcd: m.jcd, race_no: r.race_no, ...e });
    }
  }
  const stmts = [
    env.DB.prepare('DELETE FROM boat_entries WHERE race_date = ?').bind(target),
    ...multiInsert(env, 'INSERT OR REPLACE INTO boat_meetings', ['race_date', 'jcd', 'venue', 'title', 'day_no'], meet),
    ...multiInsert(env, 'INSERT INTO boat_races', ['race_date', 'jcd', 'race_no', 'race_type', 'fixed_entry', 'distance_m', 'deadline'], races,
      'ON CONFLICT(race_date, jcd, race_no) DO UPDATE SET race_type = excluded.race_type, fixed_entry = excluded.fixed_entry, distance_m = excluded.distance_m, deadline = excluded.deadline'),
    ...multiInsert(env, 'INSERT INTO boat_entries', ['race_date', 'jcd', 'race_no', 'lane', 'reg_no', 'name_b', 'age', 'branch', 'weight_kg', 'class', 'nat_win_rate', 'nat_2ren_rate',
      'loc_win_rate', 'loc_2ren_rate', 'motor_no', 'motor_2ren_rate', 'boat_no', 'boat_2ren_rate', 'meeting_results_raw', 'hayami_race_no'], ents),
  ];
  await env.DB.batch(stmts);
  return { races: races.length, errors };
}

async function storeK(env, target, text) {
  const { meetings, errors } = parseK(text);
  const meet = [], races = [], res = [], pays = [], regs = new Map();
  for (const m of meetings) {
    if (m.date && m.date !== target) errors.push({ line: 0, why: 'date_mismatch', text: `${m.jcd} ${m.date}` });
    meet.push({ race_date: target, jcd: m.jcd, venue: m.venue, title: m.title, day_no: m.day_no });
    for (const s of m.summary) if (s.note) races.push({ race_date: target, jcd: m.jcd, race_no: s.race_no, status: 'cancelled', note: s.note });
    for (const r of m.races) {
      races.push({ race_date: target, jcd: m.jcd, race_no: r.race_no, race_type: r.race_type, fixed_entry: r.fixed_entry, distance_m: r.distance_m,
        weather: r.weather, wind_dir: r.wind_dir, wind_speed_m: r.wind_speed_m, wave_cm: r.wave_cm, kimarite: r.kimarite, status: 'done' });
      for (const x of r.results) {
        res.push({ race_date: target, jcd: m.jcd, race_no: r.race_no, lane: x.lane, reg_no: x.reg_no, name: x.name, finish_code_raw: x.finish_code_raw, finish_pos: x.finish_pos,
          status: x.status, motor_no: x.motor_no, boat_no: x.boat_no, exhibition_time: x.exhibition_time, course: x.course, st_raw: x.st_raw, st: x.st, race_time: x.race_time });
        regs.set(x.reg_no, x.name);
      }
      const seen = new Set();
      for (const p of r.payouts) {
        const key = p.bet_type + '|' + (p.combination || '');
        if (seen.has(key)) continue;
        seen.add(key);
        pays.push({ race_date: target, jcd: m.jcd, race_no: r.race_no, bet_type: p.bet_type, combination: p.combination || '', payout_yen: p.payout_yen, popularity: p.popularity });
      }
    }
  }
  const raceCols = ['race_date', 'jcd', 'race_no', 'race_type', 'fixed_entry', 'distance_m', 'weather', 'wind_dir', 'wind_speed_m', 'wave_cm', 'kimarite', 'status', 'note'];
  const stmts = [
    env.DB.prepare('DELETE FROM boat_results WHERE race_date = ?').bind(target),
    env.DB.prepare('DELETE FROM boat_payouts WHERE race_date = ?').bind(target),
    ...multiInsert(env, 'INSERT OR REPLACE INTO boat_meetings', ['race_date', 'jcd', 'venue', 'title', 'day_no'], meet),
    ...multiInsert(env, 'INSERT INTO boat_races', raceCols, races,
      `ON CONFLICT(race_date, jcd, race_no) DO UPDATE SET race_type = COALESCE(excluded.race_type, race_type), fixed_entry = COALESCE(excluded.fixed_entry, fixed_entry),
       distance_m = COALESCE(excluded.distance_m, distance_m), weather = excluded.weather, wind_dir = excluded.wind_dir, wind_speed_m = excluded.wind_speed_m,
       wave_cm = excluded.wave_cm, kimarite = excluded.kimarite, status = excluded.status, note = excluded.note`),
    ...multiInsert(env, 'INSERT INTO boat_results', ['race_date', 'jcd', 'race_no', 'lane', 'reg_no', 'name', 'finish_code_raw', 'finish_pos', 'status', 'motor_no', 'boat_no',
      'exhibition_time', 'course', 'st_raw', 'st', 'race_time'], res),
    ...multiInsert(env, 'INSERT INTO boat_payouts', ['race_date', 'jcd', 'race_no', 'bet_type', 'combination', 'payout_yen', 'popularity'], pays),
    // 選手名はK（フルネーム）を正とする。期別成績にまだ無い選手は、名前だけ入れておく
    ...multiInsert(env, 'INSERT INTO boat_racers', ['reg_no', 'name', 'updated_at'], [...regs].map(([reg_no, name]) => ({ reg_no, name, updated_at: now() })),
      'ON CONFLICT(reg_no) DO UPDATE SET name = excluded.name'),
  ];
  await env.DB.batch(stmts);
  return { races: races.filter((r) => r.status === 'done').length, errors };
}

async function storeF(env, target, text) {
  const { racers, errors } = parseFan(text);
  const t = now();
  const stmts = [
    env.DB.prepare('DELETE FROM boat_racer_periods WHERE period = ?').bind(target),
    ...multiInsert(env, 'INSERT INTO boat_racer_periods', ['period', 'reg_no', 'class', 'raw'], racers.map((r) => ({ period: target, reg_no: r.reg_no, class: r.class, raw: r.raw }))),
    // 選手マスタは、いちばん新しい期の内容で上書き（名前は K で補正されたものを残す）
    ...multiInsert(env, 'INSERT INTO boat_racers', ['reg_no', 'name', 'name_kana', 'branch', 'class', 'period', 'updated_at'],
      racers.map((r) => ({ reg_no: r.reg_no, name: r.name, name_kana: r.name_kana, branch: r.branch, class: r.class, period: target, updated_at: t })),
      `ON CONFLICT(reg_no) DO UPDATE SET name_kana = excluded.name_kana, branch = CASE WHEN period IS NULL OR excluded.period >= period THEN excluded.branch ELSE branch END,
       class = CASE WHEN period IS NULL OR excluded.period >= period THEN excluded.class ELSE class END, period = CASE WHEN period IS NULL OR excluded.period >= period THEN excluded.period ELSE period END,
       name = COALESCE(name, excluded.name)`),
  ];
  await env.DB.batch(stmts);
  return { races: racers.length, errors };
}

async function runJob(env, job) {
  const t = now(), today = jstDate(t);
  const url = urlOf(job.kind, job.target);
  let status = 0, buf = null, err = null;
  try { ({ status, buf } = await fetchFile(url)); } catch (e) { err = String(e && e.message ? e.message : e).slice(0, 200); }
  const upd = (fields) => {
    const keys = Object.keys(fields);
    return env.DB.prepare(`UPDATE boat_fetch SET ${keys.map((k) => k + ' = ?').join(', ')} WHERE target = ? AND kind = ?`).bind(...keys.map((k) => fields[k]), job.target, job.kind).run();
  };
  if (status === 404) {
    // まだ公開されていない／その日は無い。近い日は見直す、遠い日は「無し」で終える
    const near = job.kind === 'F' ? false : job.target >= addDays(today, -3);
    if (near) return upd({ status: 'pending', http_status: 404, next_at: t + (job.target > today ? 3600 : 1800), last_error: null });
    return upd({ status: 'missing', http_status: 404, fetched_at: t, last_error: null });
  }
  if (err || status !== 200 || !buf) {
    const rc = (job.retry_count || 0) + 1;
    console.error('boat fetch failed', JSON.stringify({ url, status, err }));
    return upd({ status: 'error', http_status: status || null, retry_count: rc, last_error: err || 'http_' + status, next_at: t + RETRY[Math.min(rc - 1, RETRY.length - 1)] });
  }
  try {
    const files = unlha(buf);
    if (!files.length || files[0].crcOk === false) throw new Error('lha_crc');
    const text = decodeSjis(files[0].data);
    const r = job.kind === 'B' ? await storeB(env, job.target, text) : job.kind === 'K' ? await storeK(env, job.target, text) : await storeF(env, job.target, text);
    const errs = r.errors.slice(0, 50);
    const stmts = [env.DB.prepare('DELETE FROM boat_parse_errors WHERE target = ? AND kind = ?').bind(job.target, job.kind)];
    if (errs.length) stmts.push(...multiInsert(env, 'INSERT OR REPLACE INTO boat_parse_errors', ['target', 'kind', 'line', 'why', 'text'],
      errs.map((e) => ({ target: job.target, kind: job.kind, line: e.line, why: e.why, text: String(e.text || '').slice(0, 200) }))));
    await env.DB.batch(stmts);
    // 前日〜翌日の分は、公開後も中身が増える（実測 2026-12-08 15時：翌日の番組表は2場分、当日の競走成績は終わった場の分だけ）。
    //   取れた後も見直す：当日の競走成績は30分ごと、ほかは60分ごと。前々日より前になったら見直さない
    const refresh = job.kind !== 'F' && job.target >= addDays(today, -1) ? t + (job.kind === 'K' && job.target === today ? 1800 : 3600) : 0;
    return upd({ status: 'done', http_status: 200, fetched_at: t, first_seen_at: job.first_seen_at || t, bytes: buf.length, races: r.races, parse_errors: r.errors.length, last_error: null, retry_count: 0, next_at: refresh });
  } catch (e) {
    const rc = (job.retry_count || 0) + 1;
    console.error('boat store failed', JSON.stringify({ url, err: String(e && e.stack ? e.stack : e).slice(0, 300) }));
    return upd({ status: 'error', http_status: 200, retry_count: rc, last_error: String(e && e.message ? e.message : e).slice(0, 200), next_at: t + RETRY[Math.min(rc - 1, RETRY.length - 1)] });
  }
}

// 定期実行から呼ぶ
export async function boatTick(env) {
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'boat_fetch_off'").first();
  if (off && off.value === '1') return;
  await seed(env);
  const jobs = await nextJobs(env, FILES_PER_TICK);
  for (let i = 0; i < jobs.length; i++) {
    if (i) await new Promise((r) => setTimeout(r, GAP_MS));
    await runJob(env, jobs[i]);
  }
}

// 管理画面向けの状況
export async function boatStatus(env) {
  const by = (await env.DB.prepare('SELECT kind, status, COUNT(*) AS n FROM boat_fetch GROUP BY kind, status').all()).results;
  const errors = (await env.DB.prepare("SELECT target, kind, http_status, retry_count, last_error, next_at FROM boat_fetch WHERE status = 'error' ORDER BY target DESC LIMIT 20").all()).results;
  const recent = (await env.DB.prepare("SELECT target, kind, status, http_status, first_seen_at, fetched_at, races, parse_errors FROM boat_fetch WHERE kind IN ('B','K') ORDER BY target DESC, kind LIMIT 12").all()).results;
  const perr = (await env.DB.prepare('SELECT target, kind, COUNT(*) AS n FROM boat_parse_errors GROUP BY target, kind ORDER BY target DESC LIMIT 20').all()).results;
  const counts = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM boat_races) AS races, (SELECT COUNT(*) FROM boat_entries) AS entries, (SELECT COUNT(*) FROM boat_results) AS results, (SELECT COUNT(*) FROM boat_payouts) AS payouts, (SELECT COUNT(*) FROM boat_racers) AS racers, (SELECT MIN(target) FROM boat_fetch WHERE status = \'done\' AND kind = \'K\') AS oldest').first();
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'boat_fetch_off'").first();
  return { by, errors, recent, parse_errors: perr, counts, off: !!(off && off.value === '1') };
}
