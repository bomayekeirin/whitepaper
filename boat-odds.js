// ホワイトペーパー boat-odds.js 第1版（2026-12-08）
// ボートの締切前オッズ（公式 boatrace.jp の HTML）。AI は使わない。対象は開催ページのある節の当日のレース。
//   ページ：odds3t（3連単）・odds3f（3連複）・odds2tf（2連単・2連複）・oddsk（拡連複）・oddstf（単勝・複勝）の5枚で1回分
//   時刻：締切予定の60・30・10・3分前ごろに1回ずつ、締切後（2〜20分後）に「締切時オッズ」を1回（mins=0）
//   形：組→倍率（競輪と同じ）。3連複・2連複・拡連複の組は小さい順。拡連複・複勝は [下限, 上限]
//   公式サイトへの負担を抑えるため、1分に PAGES_PER_TICK ページまで
const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const BASE = 'https://www.boatrace.jp/owpc/pc/race';
const PAGES = ['odds3t', 'odds3f', 'odds2tf', 'oddsk', 'oddstf'];
const PAGES_PER_TICK = 10;
const SLOTS = [60, 30, 10, 3];

export const BOAT_ODDS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS boat_odds ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, race_no INTEGER NOT NULL, mins INTEGER NOT NULL, taken_at INTEGER NOT NULL, label TEXT, odds_json TEXT NOT NULL, PRIMARY KEY (race_date, jcd, race_no, mins) )`,
];

const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/[\s　]+/g, '').trim();
const LABEL = { '3連単オッズ': ['trifecta', 3, true], '3連複オッズ': ['trio', 3, false], '2連単オッズ': ['exacta', 2, true], '2連複オッズ': ['quinella', 2, false], '拡連複オッズ': ['wide', 2, false] };
const val = (s) => {
  const t = strip(s);
  let m = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(t);
  if (m) return [Number(m[1]), Number(m[2])];
  m = /^\d+(?:\.\d+)?$/.exec(t);
  return m ? Number(t) : null;
};

// 1枚のページ → { trifecta: {...}, ... }。見出し（title7_mainLabel）ごとに区切り、その後の最初の表を読む
export function parseOddsPage(html) {
  const out = {};
  const label = (/class="tab4_time">([^<]*)</.exec(html) || [])[1] || null;
  const parts = String(html).split(/<span class="title7_mainLabel">/).slice(1);
  for (const part of parts) {
    const name = strip(part.slice(0, part.indexOf('</span>')));
    const table = part.slice(0, part.indexOf('</table>') + 1 || undefined);      // 単勝・複勝は艇ごとに tbody が分かれているので、表の中の tbody をすべて読む
    const body = [...table.matchAll(/<tbody[^>]*>([\s\S]*?)<\/tbody>/g)].map((x) => x[1]).join('');
    if (!body) continue;
    const rows = [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)].map((c) => ({ attr: c[1], text: c[2] })));
    if (name === '単勝オッズ' || name === '複勝オッズ') {
      const m = {};
      for (const cells of rows) {
        if (cells.length < 3) continue;
        const lane = Number(strip(cells[0].text)), v = val(cells[cells.length - 1].text);
        if (lane >= 1 && lane <= 6 && v != null) m[String(lane)] = v;
      }
      if (Object.keys(m).length) out[name === '単勝オッズ' ? 'win' : 'place'] = m;
      continue;
    }
    const def = LABEL[name];
    if (!def) continue;
    const [key, n, ordered] = def;
    const m = {};
    const second = [null, null, null, null, null, null];
    for (const cells of rows) {
      if (cells.length % 6) continue;
      const g = cells.length / 6;      // 1列（1着の艇）あたりのセル数：3＝2着・3着・倍率、2＝（3着 or 2着）・倍率
      for (let col = 0; col < 6; col++) {
        const c = cells.slice(col * g, col * g + g);
        let combo;
        if (n === 3) {
          if (g === 3) { const s = Number(strip(c[0].text)); if (s) second[col] = s; }
          const third = Number(strip(c[g - 2].text));
          if (!second[col] || !third) continue;
          combo = [col + 1, second[col], third];
        } else {
          const s = Number(strip(c[g - 2].text));
          if (!s) continue;
          combo = [col + 1, s];
        }
        const v = val(c[g - 1].text);
        if (v == null) continue;
        const k = (ordered ? combo : combo.slice().sort((a, b) => a - b)).join('-');
        m[k] = v;
      }
    }
    if (Object.keys(m).length) out[key] = m;
  }
  return { label, odds: out };
}

async function getHtml(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'ja' } });
    return res.ok ? await res.text() : null;
  } catch (e) { return null; }
}

export async function boatOddsTick(env) {
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'boat_odds_off'").first();
  if (off && off.value === '1') return;
  const t = now(), today = jstDate(t);
  let budget = PAGES_PER_TICK;
  const races = (await env.DB.prepare(
    `SELECT r.race_date, r.jcd, r.race_no, r.deadline FROM boat_races r
      WHERE r.race_date = ? AND r.status != 'cancelled' AND r.deadline IS NOT NULL
        AND r.jcd IN (SELECT venue_code FROM wp_pages WHERE sport = 'boat' AND status != 'closed' AND venue_code IS NOT NULL AND start_date <= ? AND end_date >= ?)
      ORDER BY r.deadline`
  ).bind(today, today, today).all()).results;
  for (const r of races) {
    if (budget < PAGES.length) break;
    const dl = Math.floor(Date.parse(`${r.race_date}T${r.deadline}:00+09:00`) / 1000);
    const left = (dl - t) / 60;
    let slot = null;
    if (left <= 0) { if (left <= -2 && left > -20) slot = 0; }      // 締切後：締切時オッズ
    else slot = SLOTS.find((m, i) => left <= m && left > (SLOTS[i + 1] || 0));
    if (slot == null) continue;
    const have = await env.DB.prepare('SELECT 1 AS x FROM boat_odds WHERE race_date = ? AND jcd = ? AND race_no = ? AND mins = ?').bind(r.race_date, r.jcd, r.race_no, slot).first();
    if (have) continue;
    const odds = {};
    let label = null;
    for (const p of PAGES) {
      budget--;
      const html = await getHtml(`${BASE}/${p}?rno=${r.race_no}&jcd=${r.jcd}&hd=${r.race_date.replace(/-/g, '')}`);
      if (!html) continue;
      const x = parseOddsPage(html);
      Object.assign(odds, x.odds);
      label = label || x.label;
    }
    if (!Object.keys(odds).length) continue;
    await env.DB.prepare('INSERT OR REPLACE INTO boat_odds (race_date, jcd, race_no, mins, taken_at, label, odds_json) VALUES (?,?,?,?,?,?,?)')
      .bind(r.race_date, r.jcd, r.race_no, slot, t, label, JSON.stringify(odds)).run();
  }
}
