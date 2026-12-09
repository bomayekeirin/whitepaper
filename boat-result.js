// ホワイトペーパー boat-result.js 第1版（2026-12-09）
// ボートのレースごとの結果を、締切の後すぐに公式の結果ページ（/owpc/pc/race/raceresult）から取る。
//   競走成績（K ファイル）は場の1日が終わるまで出ないため、終わったレースから順に照合・表示するのに使う（2026-12-09 ボンバイエ指示）
//   表 boat_live に別に持つ（K の日付ごとの洗い替えで消えないように）。照合（bets.js）と開催ページは、K に無いときにここを見る
//   AI は使わない

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const BASE = 'https://www.boatrace.jp/owpc/pc/race';
const PER_TICK = 6;
const BET_NAMES = { '単勝': 'win', '複勝': 'place', '2連単': 'exacta', '2連複': 'quinella', '拡連複': 'wide', '3連単': 'trifecta', '3連複': 'trio' };

export const BOAT_RESULT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS boat_live ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, race_no INTEGER NOT NULL, status TEXT NOT NULL, order_json TEXT, start_json TEXT, payouts_json TEXT, kimarite TEXT, checked_at INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, fetched_at INTEGER, PRIMARY KEY (race_date, jcd, race_no) )`,
];

const zen = (s) => String(s).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
const plain = (html) => String(html || '').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&yen;/g, '¥').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

// 結果ページを読む。結果がまだなら null。中止なら { status:'cancelled' }
export function parseResult(html) {
  const t = plain(html);
  const a = t.indexOf('着 枠 ボートレーサー レースタイム');
  if (a < 0) return /レース中止|中止となりました/.test(t) ? { status: 'cancelled' } : null;
  const b = t.indexOf('スタート情報', a);
  const resText = t.slice(a, b > 0 ? b : a + 2000);
  const order = [];
  for (const m of resText.matchAll(/(?<= )(\S{1,2}) ([1-6]) (\d{4}) (\S+ \S+?)(?: (\d'\d{2}"\d))?(?= (?:\S{1,2} [1-6] \d{4}|$|スタート))/g)) {
    const pos = /^[１-６]$/.test(m[1]) ? Number(zen(m[1])) : null;
    order.push({ pos, mark: pos ? null : m[1], lane: Number(m[2]), reg_no: Number(m[3]), name: m[4].replace(/\s+/g, ''), time: m[5] || null });
  }
  if (!order.length) return null;
  const c = t.indexOf('勝式 組番 払戻金 人気', b);
  const stText = t.slice(b, c > 0 ? c : b + 800);
  const start = [];
  let course = 0;
  for (const m of stText.matchAll(/ ([1-6]) ([FL]?\.\d{2}|[FL]\d?\.\d{2}|欠場|.?\s?)/g)) {
    if (!/\.\d{2}|欠/.test(m[2])) continue;
    course++;
    start.push({ course, lane: Number(m[1]), st: m[2] });
  }
  const d = t.indexOf('水面気象情報', c);
  const payText = t.slice(c, d > 0 ? d : c + 3000);
  const payouts = [];
  const names = Object.keys(BET_NAMES).join('|');
  const parts = payText.split(new RegExp(` (${names}) `));
  for (let i = 1; i < parts.length; i += 2) {
    const bet = BET_NAMES[parts[i]];
    const one = bet === 'win' || bet === 'place';
    for (const m of parts[i + 1].matchAll(one ? /(\d) ¥([\d,]+)/g : /(\d(?: [-=] \d){1,2}) ¥([\d,]+)(?: (\d+))?/g)) {
      payouts.push({ bet_type: bet, combination: m[1].replace(/ [-=] /g, '-'), payout_yen: Number(m[2].replace(/,/g, '')), popularity: !one && m[3] ? Number(m[3]) : null });
    }
  }
  const km = /決まり手 (\S+)/.exec(t.slice(d > 0 ? d : 0));
  return { status: 'done', order, start, payouts, kimarite: km ? km[1] : null };
}

async function getHtml(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'ja' } });
    return { status: res.status, text: res.ok ? await res.text() : '' };
  } catch (e) { return { status: 0, text: '' }; }
}

// 定期実行：開催ページのある節の当日分。締切の3分後から、取れるまで2分ごと（40回まで）
export async function boatResultTick(env) {
  const t = now(), today = jstDate(t);
  let budget = PER_TICK;
  const pages = (await env.DB.prepare("SELECT DISTINCT venue_code AS jcd FROM wp_pages WHERE sport = 'boat' AND status != 'closed' AND venue_code IS NOT NULL AND start_date <= ? AND end_date >= ?").bind(today, today).all()).results;
  for (const p of pages) {
    const races = (await env.DB.prepare(`SELECT r.race_no, r.deadline, r.status, l.status AS ls, l.checked_at, l.tries FROM boat_races r
        LEFT JOIN boat_live l ON l.race_date = r.race_date AND l.jcd = r.jcd AND l.race_no = r.race_no
        WHERE r.race_date = ? AND r.jcd = ? AND r.deadline IS NOT NULL ORDER BY r.race_no`).bind(today, p.jcd).all()).results;
    for (const r of races) {
      if (budget <= 0) return;
      if (r.ls === 'done' || r.ls === 'cancelled' || r.status === 'done' || r.status === 'cancelled') continue;
      const dl = Math.floor(Date.parse(`${today}T${r.deadline}:00+09:00`) / 1000);
      if (t < dl + 3 * 60) continue;
      if ((r.tries || 0) >= 40 || (r.checked_at && r.checked_at > t - 110)) continue;
      budget--;
      const res = await getHtml(`${BASE}/raceresult?rno=${r.race_no}&jcd=${p.jcd}&hd=${today.replace(/-/g, '')}`);
      const x = res.text ? parseResult(res.text) : null;
      if (!x) {
        await env.DB.prepare(`INSERT INTO boat_live (race_date, jcd, race_no, status, checked_at, tries) VALUES (?,?,?,'pending',?,1)
          ON CONFLICT(race_date, jcd, race_no) DO UPDATE SET checked_at = excluded.checked_at, tries = tries + 1`).bind(today, p.jcd, r.race_no, t).run();
        continue;
      }
      await env.DB.prepare(`INSERT OR REPLACE INTO boat_live (race_date, jcd, race_no, status, order_json, start_json, payouts_json, kimarite, checked_at, tries, fetched_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
        .bind(today, p.jcd, r.race_no, x.status, x.order ? JSON.stringify(x.order) : null, x.start ? JSON.stringify(x.start) : null, x.payouts ? JSON.stringify(x.payouts) : null, x.kimarite || null, t, (r.tries || 0) + 1, t).run();
    }
  }
}
