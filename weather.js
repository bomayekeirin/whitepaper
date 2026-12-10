// ホワイトペーパー weather.js 第3版（2026-12-09）  ※第3版：最初のレースの4時間前（ナイター・ミッドナイトは6時間前）に1回、1R・中ほど・最終レースの時刻の予報（wp_weather_ahead、リトルの束の weather.ahead）  ※第2版（2026-12-08）
// 天気ブロック（構造取得・AI不要）。Open-Meteo の予報を、各レースの発走（ボートは締切予定）の30分前に1行ずつ加筆する。
//   書式（2026-12-08 ボンバイエ決定：1レース1行で下に加筆）：
//     1R 15:15 曇 降水20% 風2.5m 北西（14:45加筆済み）
//     降水量（mm）は、その時刻の予報で降水があるときだけ足す
//   足した行は書き換えない（wp_article_lines。加筆のみ）。記事は開催ページ×日ごとに1つ（kind=weather）
//   風の向き（第2版 2026-12-08 ボンバイエ決定）：
//     競輪 … 風3.0m 南（バック向かい風）。向かい風になる側の直線の名前で書く。横からは（横風）。屋内は（屋内）
//     ボート … 追い風3.0m 南 ／ 向かい風3.0m 北 ／ 横風3.0m 東。基準はホームを1マークへ向かう向き
//     向きの基準（HOME）：ホームを走る向き（真北0・時計回りの度）。地図データと航空写真から求めた値。
//     確かめが済んでいない場は表に入れない（その場は方角だけ書く）。0.5m未満は向きを付けない
//   取得した値は wp_weather_races にも数値で残す（リトルへ渡す出口用。2026-12-08 方針）
//   位置：場の住所の市町村の代表点（Open-Meteo の地名検索で取得し、都道府県が一致することを確かめた値。2026-12-08）

const COORDS = {
  keirin: {
    aomori: [40.8167, 140.7333],      // 青森市
    beppu: [33.2794, 131.4975],      // 別府市
    chiba: [35.6, 140.1167],      // 千葉市
    fukui: [36.0644, 136.2226],      // 福井市
    gifu: [35.4229, 136.7604],      // 岐阜市
    hakodate: [41.7758, 140.7367],      // 函館市
    hiratsuka: [35.3278, 139.3374],      // 平塚市
    hiroshima: [34.4, 132.45],      // 広島市
    hofu: [34.05, 131.5667],      // 防府市
    ito: [34.9667, 139.0833],      // 伊東市
    iwakidaira: [37.05, 140.8833],      // いわき市
    kawasaki: [35.5206, 139.7172],      // 川崎市
    keiokaku: [35.6592, 139.5484],      // 調布市
    kishiwada: [34.4667, 135.3667],      // 岸和田市
    kochi: [33.55, 133.5333],      // 高知市
    kokura: [33.8518, 130.8503],      // 北九州市
    komatsushima: [34.0, 134.5833],      // 小松島市
    kumamoto: [32.8059, 130.6918],      // 熊本市
    kurume: [33.3167, 130.5167],      // 久留米市
    maebashi: [36.4, 139.0833],      // 前橋市
    matsudo: [35.7799, 139.9014],      // 松戸市
    matsusaka: [34.5789, 136.5371],      // 松阪市
    matsuyama: [33.8391, 132.7567],      // 松山市
    mukomachi: [34.9654, 135.7041],      // 向日市
    nagoya: [35.1815, 136.9064],      // 名古屋市
    nara: [34.685, 135.8049],      // 奈良市
    odawara: [35.2556, 139.1597],      // 小田原市
    ogaki: [35.35, 136.6167],      // 大垣市
    omiya: [35.9081, 139.6566],      // さいたま市
    sasebo: [33.1683, 129.725],      // 佐世保市
    seibuen: [35.7992, 139.469],      // 所沢市
    shizuoka: [34.9833, 138.3833],      // 静岡市
    tachikawa: [35.7091, 139.4189],      // 立川市
    takamatsu: [34.3333, 134.05],      // 高松市
    takeo: [33.1901, 130.0208],      // 武雄市
    tamano: [34.5174, 133.9457],      // 玉野市
    toride: [35.9, 140.0833],      // 取手市
    toyama: [36.7, 137.2167],      // 富山市
    toyohashi: [34.7667, 137.3833],      // 豊橋市
    utsunomiya: [36.5667, 139.8833],      // 宇都宮市
    wakayama: [34.2333, 135.1667],      // 和歌山市
    yahiko: [37.7, 138.8333],      // 弥彦村
    yokkaichi: [34.9667, 136.6167],      // 四日市市
  },
  boat: {
    '01': [36.4449, 139.2845],      // みどり市
    '02': [35.8145, 139.6602],      // 戸田市
    '03': [35.6923, 139.8731],      // 江戸川区
    '04': [35.5613, 139.716],      // 大田区
    '05': [35.6745, 139.4822],      // 府中市
    '06': [34.7005, 137.5225],      // 湖西市
    '07': [34.8333, 137.2333],      // 蒲郡市
    '08': [34.8833, 136.85],      // 常滑市
    '09': [34.7333, 136.5167],      // 津市
    '10': [36.1473, 136.1941],      // 坂井市
    '11': [35.0, 135.8667],      // 大津市
    '12': [34.6938, 135.5011],      // 大阪市
    '13': [34.7167, 135.4167],      // 尼崎市
    '14': [34.1993, 134.6093],      // 鳴門市
    '15': [34.2833, 133.7833],      // 丸亀市
    '16': [34.5833, 133.7667],      // 倉敷市
    '17': [34.35, 132.3333],      // 廿日市市
    '18': [34.0805, 131.8256],      // 周南市
    '19': [33.9555, 130.9371],      // 下関市
    '20': [33.8518, 130.8503],      // 北九州市
    '21': [33.8735, 130.6539],      // 芦屋町
    '22': [33.6, 130.4167],      // 福岡市
    '23': [33.4425, 129.9697],      // 唐津市
    '24': [32.9214, 129.9539],      // 大村市
  },
};

// ホームを走る向き（度）。'indoor' は屋内
export const HOME = {
  keirin: {
    aomori: 178, beppu: 157, fukui: 180, gifu: 270, hakodate: 170, ito: 250, iwakidaira: 67, keiokaku: 285,
    komatsushima: 126, matsusaka: 222, matsuyama: 278, mukomachi: 90, nagoya: 292, odawara: 113, ogaki: 210,
    sasebo: 251, shizuoka: 221, tachikawa: 242, tamano: 162, toride: 197, toyama: 122, toyohashi: 178,
    utsunomiya: 289, yahiko: 167, yokkaichi: 180,
    maebashi: 'indoor', kokura: 'indoor', chiba: 'indoor',
  },
  boat: {
    '01': 160, '02': 90, '03': 10, '04': 0, '05': 270, '06': 180, '07': 235, '08': 270, '09': 270, '10': 150,
    '11': 180, '12': 180, '13': 250, '14': 100, '15': 335, '16': 180, '17': 225, '18': 290, '19': 215, '20': 245,
    '21': 90, '22': 90, '23': 200, '24': 50,
  },
};

// 風（吹いてくる向き wd）とホームの向きの関係。head=ホーム向かい風（ボートは向かい風）、tail=ホーム追い風、cross=横風
export function windRel(sport, code, wd, ws) {
  const h = (HOME[sport] || {})[code];
  if (h === 'indoor') return 'indoor';
  if (!Number.isFinite(h) || !Number.isFinite(wd) || !Number.isFinite(ws) || ws < 0.5) return null;
  const a = Math.abs((((wd - h) % 360) + 540) % 360 - 180);
  if (a <= 45) return 'head';
  if (a >= 135) return 'tail';
  return 'cross';
}

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const hmOf = (ts) => { const d = new Date((ts + 9 * 3600) * 1000); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
const LEAD = 30 * 60;          // 発走の30分前に足す
const CACHE = 20 * 60;         // 予報は20分使い回す

export const WEATHER_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wp_article_lines ( article_id INTEGER NOT NULL REFERENCES wp_articles(id), seq INTEGER NOT NULL, text TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (article_id, seq) )`,
  `CREATE TABLE IF NOT EXISTS wp_weather_done ( page_id TEXT NOT NULL, race_date TEXT NOT NULL, race_no INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (page_id, race_date, race_no) )`,
  `CREATE TABLE IF NOT EXISTS wp_weather_cache ( key TEXT PRIMARY KEY, fetched_at INTEGER NOT NULL, json TEXT NOT NULL )`,
  // レースごとの天気（数値）。リトルへ渡す用。rel: head / tail / cross / indoor / null
  // 第3版：その日の最初のレースの4時間前に1回だけ取る、1R・中ほど・最終レースの予報（リトルの買い目用）
  `CREATE TABLE IF NOT EXISTS wp_weather_ahead ( sport TEXT NOT NULL, venue_code TEXT NOT NULL, race_date TEXT NOT NULL, race_no INTEGER NOT NULL, race_at INTEGER NOT NULL, wmo INTEGER, sky TEXT, pop INTEGER, mm REAL, ws REAL, wd INTEGER, dir TEXT, rel TEXT, rel_text TEXT, first_at INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (sport, venue_code, race_date, race_no) )`,
  `CREATE TABLE IF NOT EXISTS wp_weather_races ( sport TEXT NOT NULL, venue_code TEXT NOT NULL, race_date TEXT NOT NULL, race_no INTEGER NOT NULL, race_at INTEGER NOT NULL, wmo INTEGER, sky TEXT, pop INTEGER, mm REAL, ws REAL, wd INTEGER, dir TEXT, rel TEXT, rel_text TEXT, page_id TEXT, at INTEGER NOT NULL, PRIMARY KEY (sport, venue_code, race_date, race_no) )`,
];

// WMO の天気コード → 短い日本語
function weatherText(c) {
  if (c === 0 || c === 1) return '晴';
  if (c === 2 || c === 3) return '曇';
  if (c === 45 || c === 48) return '霧';
  if (c >= 51 && c <= 57) return '霧雨';
  if (c >= 61 && c <= 67) return '雨';
  if (c >= 71 && c <= 77) return '雪';
  if (c >= 80 && c <= 82) return 'にわか雨';
  if (c === 85 || c === 86) return 'にわか雪';
  if (c >= 95) return '雷雨';
  return '—';
}
const DIRS = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
const dirText = (deg) => (Number.isFinite(deg) ? DIRS[Math.round(((deg % 360) + 360) % 360 / 45) % 8] : '');

async function forecast(env, sport, code) {
  const c = (COORDS[sport] || {})[code];
  if (!c) return null;
  const key = `${sport}:${code}`;
  const hit = await env.DB.prepare('SELECT fetched_at, json FROM wp_weather_cache WHERE key = ?').bind(key).first();
  if (hit && hit.fetched_at > now() - CACHE) return JSON.parse(hit.json);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${c[0]}&longitude=${c[1]}&hourly=weather_code,precipitation_probability,precipitation,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=2`;
  let j = null;
  for (let i = 0; i < 2 && !j; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (res.ok) j = await res.json();
    } catch (e) { /* もう一度 */ }
  }
  if (!j || !j.hourly || !Array.isArray(j.hourly.time)) return hit ? JSON.parse(hit.json) : null;
  await env.DB.prepare('INSERT OR REPLACE INTO wp_weather_cache (key, fetched_at, json) VALUES (?, ?, ?)').bind(key, now(), JSON.stringify(j.hourly)).run();
  return j.hourly;
}

// レースの時刻（unix 秒）にいちばん近い1時間の予報
function pick(h, ts) {
  const d = new Date((ts + 9 * 3600 + 1800) * 1000);      // 30分で四捨五入
  const key = d.toISOString().slice(0, 13) + ':00';
  const i = h.time.indexOf(key);
  if (i < 0) return null;
  return { code: h.weather_code[i], pop: h.precipitation_probability[i], mm: h.precipitation[i], ws: h.wind_speed_10m[i], wd: h.wind_direction_10m[i] };
}

const REL_KEIRIN = { head: 'ホーム向かい風', tail: 'バック向かい風', cross: '横風', indoor: '屋内' };
const REL_BOAT = { head: '向かい風', tail: '追い風', cross: '横風' };

function relText(sport, rel) {
  if (!rel) return null;
  return (sport === 'keirin' ? REL_KEIRIN : REL_BOAT)[rel] || null;
}

function lineOf(sport, raceNo, ts, f, rel) {
  let s = `${raceNo}R ${hmOf(ts)} ${weatherText(f.code)}`;
  if (Number.isFinite(f.pop)) s += ` 降水${Math.round(f.pop)}%`;
  const d = dirText(f.wd);
  const rt = relText(sport, rel);
  if (Number.isFinite(f.ws)) {
    const head = sport === 'boat' && rt ? rt : '風';
    s += ` ${head}${f.ws.toFixed(1)}m`;
    if (d) s += ` ${d}`;
    if (sport === 'keirin' && rt) s += `（${rt}）`;
  }
  if (Number.isFinite(f.mm) && f.mm > 0) s += ` 降水量${f.mm}mm`;
  return s;
}

// その日のレースの時刻（競輪＝発走、ボート＝締切予定）
async function racesOf(env, page, date) {
  if (page.sport === 'keirin') {
    return (await env.DB.prepare('SELECT race_no, start_at AS ts FROM keirin_races WHERE race_date = ? AND venue_id = ? AND cancel = 0 AND start_at IS NOT NULL ORDER BY race_no')
      .bind(date, page.venue_code).all()).results;
  }
  const rows = (await env.DB.prepare("SELECT race_no, deadline FROM boat_races WHERE race_date = ? AND jcd = ? AND status != 'cancelled' AND deadline IS NOT NULL ORDER BY race_no")
    .bind(date, page.venue_code).all()).results;
  return rows.map((r) => ({ race_no: r.race_no, ts: Math.floor(Date.parse(`${date}T${r.deadline}:00+09:00`) / 1000) }));
}

export async function weatherTick(env) {
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'weather_off'").first();
  if (off && off.value === '1') return;
  const t = now(), today = jstDate(t);
  const pages = (await env.DB.prepare("SELECT * FROM wp_pages WHERE status != 'closed' AND start_date <= ? AND end_date >= ? AND venue_code IS NOT NULL").bind(today, today).all()).results;
  for (const page of pages) {
    const races = await racesOf(env, page, today);
    if (!races.length) continue;
    const done = new Set((await env.DB.prepare('SELECT race_no FROM wp_weather_done WHERE page_id = ? AND race_date = ?').bind(page.id, today).all()).results.map((r) => r.race_no));
    const due = races.filter((r) => !done.has(r.race_no) && t >= r.ts - LEAD && t < r.ts);
    if (!due.length) continue;
    const h = await forecast(env, page.sport, page.venue_code);
    if (!h) continue;
    const day = Math.round((Date.parse(today + 'T00:00:00+09:00') - Date.parse(page.start_date + 'T00:00:00+09:00')) / 86400000) + 1;
    // この日の天気の記事（無ければ作る）
    let art = await env.DB.prepare("SELECT id FROM wp_articles WHERE page_id = ? AND kind = 'weather' AND day_no = ?").bind(page.id, day).first();
    if (!art) {
      art = await env.DB.prepare("INSERT INTO wp_articles (page_id, day_no, kind, title, body, created_at, source) VALUES (?, ?, 'weather', ?, '', ?, 'weather') RETURNING id")
        .bind(page.id, day, `当日の天気（${page.venue_name}）`, t).first();
    }
    const last = await env.DB.prepare('SELECT MAX(seq) AS s FROM wp_article_lines WHERE article_id = ?').bind(art.id).first();
    let seq = (last && last.s) || 0;
    const stmts = [];
    for (const r of due) {
      const f = pick(h, r.ts);
      if (!f) continue;
      seq += 1;
      const rel = windRel(page.sport, page.venue_code, f.wd, f.ws);
      stmts.push(env.DB.prepare('INSERT INTO wp_article_lines (article_id, seq, text, created_at) VALUES (?, ?, ?, ?)').bind(art.id, seq, lineOf(page.sport, r.race_no, r.ts, f, rel), t));
      stmts.push(env.DB.prepare('INSERT OR REPLACE INTO wp_weather_races (sport, venue_code, race_date, race_no, race_at, wmo, sky, pop, mm, ws, wd, dir, rel, rel_text, page_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(page.sport, page.venue_code, today, r.race_no, r.ts, f.code ?? null, weatherText(f.code), Number.isFinite(f.pop) ? Math.round(f.pop) : null, Number.isFinite(f.mm) ? f.mm : null,
          Number.isFinite(f.ws) ? f.ws : null, Number.isFinite(f.wd) ? Math.round(f.wd) : null, dirText(f.wd) || null, rel, relText(page.sport, rel), page.id, t));
      stmts.push(env.DB.prepare('INSERT OR IGNORE INTO wp_weather_done (page_id, race_date, race_no, at) VALUES (?, ?, ?, ?)').bind(page.id, today, r.race_no, t));
    }
    if (stmts.length) await env.DB.batch(stmts);
  }
}

// 第3版：全日程、各レースの4時間前から、そのレースの時刻の予報を wp_weather_ahead に入れる（2026-12-09 ボンバイエ指示。リトルが天候を知って買い目を出すため）
//   その日の最初のレースの4時間前に1回だけ、1R・中ほど・最終レースの時刻の予報を入れる。ページには出さない（ページの天気は今までどおり30分前の1行）
export async function weatherAheadTick(env) {
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'weather_off'").first();
  if (off && off.value === '1') return;
  const t = now(), today = jstDate(t);
  const pages = (await env.DB.prepare("SELECT * FROM wp_pages WHERE status != 'closed' AND start_date <= ? AND end_date >= ? AND venue_code IS NOT NULL").bind(today, today).all()).results;
  for (const page of pages) {
    const races = await racesOf(env, page, today);
    if (!races.length) continue;
    const have = new Map((await env.DB.prepare('SELECT race_no, at, first_at FROM wp_weather_ahead WHERE sport = ? AND venue_code = ? AND race_date = ?').bind(page.sport, page.venue_code, today).all()).results.map((r) => [r.race_no, r]));
    // 最初のレースの4時間前になったら、1回だけ
    const first = Math.min(...races.map((r) => r.ts));
    // 2026-12-10：ナイター・ミッドナイトは6時間前（ボンバイエ指示）。ほかは4時間前
    const lead = page.slot === 'nighter' || page.slot === 'midnight' ? 6 : 4;
    if (t < first - lead * 3600) continue;
    // ボンバイエ指示：1R・中ほど・最終レースの3つ（12Rなら1・6・12R、7Rなら1・4・7R、9Rなら1・5・9R）。1回だけ取り、取り直さない
    if (have.size) continue;
    const nos = races.map((r) => r.race_no).sort((a, b) => a - b);
    const pickNos = new Set([nos[0], nos[Math.ceil(nos.length / 2) - 1], nos[nos.length - 1]]);
    const due = races.filter((r) => pickNos.has(r.race_no));
    if (!due.length) continue;
    const h = await forecast(env, page.sport, page.venue_code);
    if (!h) continue;
    const stmts = [];
    for (const r of due) {
      const f = pick(h, r.ts);
      if (!f) continue;
      const rel = windRel(page.sport, page.venue_code, f.wd, f.ws);
      const first = have.has(r.race_no) ? have.get(r.race_no).first_at : t;
      stmts.push(env.DB.prepare('INSERT OR REPLACE INTO wp_weather_ahead (sport, venue_code, race_date, race_no, race_at, wmo, sky, pop, mm, ws, wd, dir, rel, rel_text, first_at, at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(page.sport, page.venue_code, today, r.race_no, r.ts, f.code ?? null, weatherText(f.code), Number.isFinite(f.pop) ? Math.round(f.pop) : null, Number.isFinite(f.mm) ? f.mm : null,
          Number.isFinite(f.ws) ? f.ws : null, Number.isFinite(f.wd) ? Math.round(f.wd) : null, dirText(f.wd) || null, rel, relText(page.sport, rel), first, t));
    }
    if (stmts.length) await env.DB.batch(stmts);
  }
}
