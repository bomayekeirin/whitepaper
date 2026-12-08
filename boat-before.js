// ホワイトペーパー boat-before.js 第1版（2026-12-08）
// ボートの直前情報と前検タイム（公式 boatrace.jp の HTML。手引きの「二次路」）。AI は使わない。対象は開催ページのある節だけ。
//   直前情報 /owpc/pc/race/beforeinfo?rno=&jcd=&hd=：艇ごとの体重・展示タイム・チルト・プロペラ（新）・部品交換・調整重量、スタート展示（進入順と ST）、
//     水面気象（気温・天候・風速・風向の画像番号・水温・波高）、安定板の使用。締切予定の25分前から締切の5分後まで、3分ごとに見る（展示タイムがそろったら終わり）
//   前検タイム /owpc/pc/race/rankingmotor?hd=初日&jcd=：登番・モーター（番号・2連率）・ボート（番号・2連率）・前検タイム。節の前日15時から、そろうまで3時間ごと
//   公式サイトへの負担を抑えるため、1分に4ページまで

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const addDays = (ymd, n) => jstDate(Math.floor(Date.parse(ymd + 'T12:00:00+09:00') / 1000) + n * 86400);
const ymd8 = (d) => d.replace(/-/g, '');
const BASE = 'https://www.boatrace.jp/owpc/pc/race';
const PER_TICK = 4;

export const BOAT_BEFORE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS boat_before ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, race_no INTEGER NOT NULL, lane INTEGER NOT NULL, reg_no INTEGER, weight_kg REAL, adjust_kg REAL, exh_time REAL, tilt REAL, propeller TEXT, parts TEXT, st_course INTEGER, st TEXT, fetched_at INTEGER NOT NULL, PRIMARY KEY (race_date, jcd, race_no, lane) )`,
  `CREATE TABLE IF NOT EXISTS boat_before_race ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, race_no INTEGER NOT NULL, temp_c REAL, weather TEXT, wind_ms REAL, wind_code INTEGER, water_temp_c REAL, wave_cm REAL, stabilizer INTEGER NOT NULL DEFAULT 0, observed TEXT, checked_at INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, complete INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (race_date, jcd, race_no) )`,
  `CREATE TABLE IF NOT EXISTS boat_zenken ( first_date TEXT NOT NULL, jcd TEXT NOT NULL, reg_no INTEGER NOT NULL, motor_no INTEGER, motor_2ren REAL, boat_no INTEGER, boat_2ren REAL, zenken_time REAL, fetched_at INTEGER NOT NULL, PRIMARY KEY (first_date, jcd, reg_no) )`,
];

const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[\s　]+/g, ' ').trim();
const num = (s) => { const m = /-?\d+(?:\.\d+)?/.exec(String(s || '')); return m ? Number(m[0]) : null; };

// ---- 読み取り（作業環境で実物を確かめた形。export はテスト用）
export function parseBefore(html) {
  const lanes = [];
  for (const m of html.matchAll(/<tbody class="is-fs12[^"]*">([\s\S]*?)<\/tbody>/g)) {
    const b = m[1];
    const lane = num((/is-boatColor(\d)/.exec(b) || [])[1]);
    const reg = num((/toban=(\d{4})/.exec(b) || [])[1]);
    if (!lane || !reg) continue;
    const tds = [...b.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => strip(x[1]));
    // 1行目：枠・写真・名前・体重・展示・チルト・プロペラ・部品（ul）・R・前走
    const wIdx = tds.findIndex((x) => /kg$/.test(x));
    const parts = [...(/<ul class="labelGroup1">([\s\S]*?)<\/ul>/.exec(b) || ['', ''])[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((x) => strip(x[1])).filter(Boolean);
    const adj = /<td rowspan="2">(-?\d+(?:\.\d+)?)<\/td>\s*<td>ST<\/td>/.exec(b);
    lanes.push({
      lane, reg_no: reg,
      weight_kg: wIdx >= 0 ? num(tds[wIdx]) : null,
      exh_time: wIdx >= 0 ? num(tds[wIdx + 1]) : null,
      tilt: wIdx >= 0 ? num(tds[wIdx + 2]) : null,
      propeller: wIdx >= 0 && tds[wIdx + 3] ? tds[wIdx + 3] : null,
      parts: parts.length ? parts : null,
      adjust_kg: adj ? Number(adj[1]) : null,
    });
  }
  // スタート展示：上から進入順。艇番と ST（F.05 のような表記もそのまま）
  const st = [...html.matchAll(/table1_boatImage1Number is-type(\d)">\d<\/span>[\s\S]*?table1_boatImage1Time[^>]*>([^<]*)<\/span>/g)].map((x, i) => ({ lane: Number(x[1]), course: i + 1, st: x[2].trim() || null }));
  for (const s of st) { const l = lanes.find((x) => x.lane === s.lane); if (l) { l.st_course = s.course; l.st = s.st; } }
  const label = (cls) => { const m = new RegExp(`is-${cls}">[\\s\\S]*?LabelData">([^<]*)<`).exec(html); return m ? m[1].trim() : null; };
  const wx = {
    temp_c: num(label('direction')), weather: (/is-weather">[\s\S]*?LabelTitle">([^<]*)</.exec(html) || [])[1] || null,
    wind_ms: num(label('wind')), wind_code: num((/is-windDirection">\s*<p class="weather1_bodyUnitImage is-wind(\d+)/.exec(html) || [])[1]),
    water_temp_c: num(label('waterTemperature')), wave_cm: num(label('wave')),
    observed: (/水面気象情報[\s\S]{0,200}?(\d{1,2}:\d{2})現在/.exec(html) || [])[1] || null,
    stabilizer: /安定板使用/.test(html) ? 1 : 0,
  };
  return { lanes, weather: wx };
}

export function parseZenken(html) {
  const out = [];
  const t = html.indexOf('前検タイム');
  for (const m of html.slice(t).matchAll(/<tr class="is-p10-0">([\s\S]*?)<\/tr>/g)) {
    const tds = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => strip(x[1]));
    if (tds.length < 9 || !/^\d{4}$/.test(tds[1])) continue;
    out.push({ reg_no: Number(tds[1]), motor_no: num(tds[4]), motor_2ren: num(tds[5]), boat_no: num(tds[6]), boat_2ren: num(tds[7]), zenken_time: num(tds[8]) });
  }
  return out;
}

async function getHtml(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'ja' } });
    return { status: res.status, text: res.ok ? await res.text() : '' };
  } catch (e) { return { status: 0, text: '' }; }
}

export async function boatBeforeTick(env) {
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'boat_before_off'").first();
  if (off && off.value === '1') return;
  const t = now(), today = jstDate(t), hour = new Date((t + 9 * 3600) * 1000).getUTCHours();
  let budget = PER_TICK;
  const pages = (await env.DB.prepare("SELECT DISTINCT venue_code AS jcd, start_date, end_date FROM wp_pages WHERE sport = 'boat' AND status != 'closed' AND venue_code IS NOT NULL AND end_date >= ? AND start_date <= ?")
    .bind(today, addDays(today, 1)).all()).results;
  // 1. 直前情報（当日の節）
  for (const p of pages) {
    if (p.start_date > today) continue;
    const races = (await env.DB.prepare(`SELECT r.race_no, r.deadline, s.checked_at, s.complete, s.tries FROM boat_races r
        LEFT JOIN boat_before_race s ON s.race_date = r.race_date AND s.jcd = r.jcd AND s.race_no = r.race_no
        WHERE r.race_date = ? AND r.jcd = ? AND r.status != 'cancelled' AND r.deadline IS NOT NULL ORDER BY r.race_no`).bind(today, p.jcd).all()).results;
    for (const r of races) {
      if (budget <= 0) return;
      const dl = Math.floor(Date.parse(`${today}T${r.deadline}:00+09:00`) / 1000);
      if (t < dl - 25 * 60 || t > dl + 5 * 60) continue;
      if (r.complete || (r.checked_at && r.checked_at > t - 180)) continue;
      budget--;
      const res = await getHtml(`${BASE}/beforeinfo?rno=${r.race_no}&jcd=${p.jcd}&hd=${ymd8(today)}`);
      const b = parseBefore(res.text);
      const complete = b.lanes.length >= 1 && b.lanes.every((l) => l.exh_time != null) ? 1 : 0;
      const stmts = b.lanes.map((l) => env.DB.prepare('INSERT OR REPLACE INTO boat_before (race_date, jcd, race_no, lane, reg_no, weight_kg, adjust_kg, exh_time, tilt, propeller, parts, st_course, st, fetched_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(today, p.jcd, r.race_no, l.lane, l.reg_no, l.weight_kg, l.adjust_kg, l.exh_time, l.tilt, l.propeller, l.parts ? JSON.stringify(l.parts) : null, l.st_course || null, l.st || null, t));
      const w = b.weather;
      stmts.push(env.DB.prepare(`INSERT INTO boat_before_race (race_date, jcd, race_no, temp_c, weather, wind_ms, wind_code, water_temp_c, wave_cm, stabilizer, observed, checked_at, tries, complete) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?)
        ON CONFLICT(race_date, jcd, race_no) DO UPDATE SET temp_c = excluded.temp_c, weather = excluded.weather, wind_ms = excluded.wind_ms, wind_code = excluded.wind_code, water_temp_c = excluded.water_temp_c,
          wave_cm = excluded.wave_cm, stabilizer = excluded.stabilizer, observed = excluded.observed, checked_at = excluded.checked_at, tries = tries + 1, complete = excluded.complete`)
        .bind(today, p.jcd, r.race_no, w.temp_c, w.weather, w.wind_ms, w.wind_code, w.water_temp_c, w.wave_cm, w.stabilizer, w.observed, t, complete));
      await env.DB.batch(stmts);
    }
  }
  // 2. 前検タイム（節の前日15時から当日まで。そろったら終わり。見直しは3時間ごと）
  for (const p of pages) {
    if (budget <= 0) return;
    if (p.start_date > addDays(today, 1) || (p.start_date === addDays(today, 1) && hour < 15) || p.start_date < addDays(today, -1)) continue;
    const have = await env.DB.prepare('SELECT COUNT(*) AS n, MAX(fetched_at) AS last FROM boat_zenken WHERE first_date = ? AND jcd = ? AND zenken_time IS NOT NULL').bind(p.start_date, p.jcd).first();
    const key = `boat_zenken_${p.jcd}_${p.start_date}`;
    const last = await env.DB.prepare('SELECT value FROM wp_settings WHERE name = ?').bind(key).first();
    if ((have && have.n >= 30) || (last && Number(last.value) > t - 3 * 3600)) continue;
    budget--;
    await env.DB.prepare('INSERT OR REPLACE INTO wp_settings (name, value) VALUES (?, ?)').bind(key, String(t)).run();
    const res = await getHtml(`${BASE}/rankingmotor?hd=${ymd8(p.start_date)}&jcd=${p.jcd}`);
    const rows = parseZenken(res.text);
    if (rows.length) await env.DB.batch(rows.map((z) => env.DB.prepare('INSERT OR REPLACE INTO boat_zenken (first_date, jcd, reg_no, motor_no, motor_2ren, boat_no, boat_2ren, zenken_time, fetched_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(p.start_date, p.jcd, z.reg_no, z.motor_no, z.motor_2ren, z.boat_no, z.boat_2ren, z.zenken_time, t)));
  }
}
