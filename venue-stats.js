// ホワイトペーパー venue-stats.js 第1版（2026-12-09）
// 場の基本情報（venues.js）と、自前の DB からの集計をまとめ、開催ページの冒頭に出す「バンク情報／水面情報」を作る。AI は使わない。
//   集計（1日1回、日本時間4時台）：
//     競輪 … keirin_hist（Brain の CSV＋WinTicket）の場ごとのレース数・3連単の平均配当・万車券率
//     ボート … 公式ダウンロードの DB（約2年）の場ごとのレース数・進入コース別の1着率・決まり手の割合・3連単の平均配当・万舟率
//   表 wp_venue_stats（sport・venue・stats_json・updated_at）
import { KEIRIN_VENUES, BOAT_VENUES, KEIRIN_SLUGS } from './venues.js';

// 競輪の開催ページの venue_code は WinTicket の表記（kochi など）。場ID（74 など）にそろえる
export const keirinId = (code) => (/^\d{2}$/.test(String(code)) ? String(code) : KEIRIN_SLUGS[code] || null);

const now = () => Math.floor(Date.now() / 1000);
const jst = (t = now()) => new Date((t + 9 * 3600) * 1000);

export const VENUE_STATS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wp_venue_stats ( sport TEXT NOT NULL, venue TEXT NOT NULL, stats_json TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (sport, venue) )`,
];

export async function venueStatsTick(env, force) {
  const t = now(), h = jst(t).getUTCHours();
  if (!force) {
    const last = await env.DB.prepare("SELECT MIN(updated_at) AS t FROM wp_venue_stats").first();
    const empty = !last || !last.t;
    if (!empty && (h !== 4 || last.t > t - 20 * 3600)) return;      // 初回（空のとき）はすぐ、以後は毎日4時台
  }
  const stmts = [];
  const put = (sport, venue, s) => stmts.push(env.DB.prepare('INSERT OR REPLACE INTO wp_venue_stats (sport, venue, stats_json, updated_at) VALUES (?,?,?,?)').bind(sport, venue, JSON.stringify(s), t));
  // 競輪
  const k = (await env.DB.prepare(
    `SELECT venue_id, COUNT(*) AS races, MIN(race_date) AS min_d, MAX(race_date) AS max_d, AVG(tri_yen) AS tri_avg, SUM(tri_yen >= 10000) AS tri_10k, SUM(tri_yen IS NOT NULL) AS tri_n
       FROM keirin_hist WHERE status = 'settled' GROUP BY venue_id`
  ).all()).results;
  for (const r of k) put('keirin', r.venue_id, { races: r.races, from: r.min_d, to: r.max_d, tri_avg: r.tri_avg == null ? null : Math.round(r.tri_avg), tri_10k_rate: r.tri_n ? Math.round((r.tri_10k / r.tri_n) * 1000) / 10 : null, tri_n: r.tri_n });
  // ボート
  const [races, course, kim, pay] = await Promise.all([
    env.DB.prepare("SELECT jcd, COUNT(*) AS n, MIN(race_date) AS min_d, MAX(race_date) AS max_d FROM boat_races WHERE status = 'done' GROUP BY jcd").all(),
    env.DB.prepare(`SELECT x.jcd, x.course, COUNT(*) AS starts, SUM(x.finish_pos = 1) AS wins FROM boat_results x JOIN boat_races r ON r.race_date = x.race_date AND r.jcd = x.jcd AND r.race_no = x.race_no
       WHERE r.status = 'done' AND x.course BETWEEN 1 AND 6 GROUP BY x.jcd, x.course`).all(),
    env.DB.prepare("SELECT jcd, kimarite, COUNT(*) AS n FROM boat_races WHERE status = 'done' AND kimarite IS NOT NULL AND kimarite != '' GROUP BY jcd, kimarite").all(),
    env.DB.prepare("SELECT jcd, AVG(payout_yen) AS avg, SUM(payout_yen >= 10000) AS k10, COUNT(*) AS n FROM boat_payouts WHERE bet_type = 'trifecta' AND payout_yen > 0 GROUP BY jcd").all(),
  ]);
  for (const r of races.results) {
    const c = {};
    for (const x of course.results.filter((y) => y.jcd === r.jcd)) c[x.course] = { starts: x.starts, win_rate: x.starts ? Math.round((x.wins / x.starts) * 1000) / 10 : null };
    const ks = kim.results.filter((y) => y.jcd === r.jcd);
    const kn = ks.reduce((a, y) => a + y.n, 0);
    const kimarite = {};
    for (const y of ks.sort((a, b) => b.n - a.n)) kimarite[y.kimarite] = Math.round((y.n / kn) * 1000) / 10;
    const p = pay.results.find((y) => y.jcd === r.jcd);
    put('boat', r.jcd, { races: r.n, from: r.min_d, to: r.max_d, course: c, kimarite, tri_avg: p ? Math.round(p.avg) : null, tri_10k_rate: p && p.n ? Math.round((p.k10 / p.n) * 1000) / 10 : null, tri_n: p ? p.n : null });
  }
  for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
  return stmts.length;
}

export async function venueStats(env, sport, venue) {
  if (sport === 'keirin') venue = keirinId(venue);
  if (!venue) return null;
  const r = await env.DB.prepare('SELECT stats_json, updated_at FROM wp_venue_stats WHERE sport = ? AND venue = ?').bind(sport, venue).first();
  if (!r) return null;
  try { return { ...JSON.parse(r.stats_json), updated_at: r.updated_at }; } catch (e) { return null; }
}

// 場の情報（データ）。リトルの束にも入れる
export function venueInfo(sport, venue) {
  if (sport === 'keirin') return KEIRIN_VENUES[keirinId(venue)] || null;
  if (sport === 'boat') return BOAT_VENUES[venue] || null;
  return null;
}

const yen = (n) => (n == null ? '' : n.toLocaleString('en-US') + '円');
const pct = (o, keys) => keys.filter((k) => o && o[k] != null).map((k) => `${k}${o[k]}%`).join(' ');

// 稼働中の場の中での順位（見なし直線は同じ周長の中、カントは全場）
function keirinRanks(v) {
  const act = Object.entries(KEIRIN_VENUES).filter(([, x]) => x.active);
  const same = act.filter(([, x]) => x.length_m === v.length_m).map(([, x]) => x.straight_m).sort((a, b) => b - a);
  const cants = act.map(([, x]) => x.cant_center_deg).sort((a, b) => b - a);
  return { straightRank: same.indexOf(v.straight_m) + 1, straightOf: same.length, cantRank: cants.indexOf(v.cant_center_deg) + 1, cantOf: cants.length };
}
// 2026-12-10：両端から5番目以内は［朱］で囲む（開催ページで朱色。ボンバイエ指示）。短い・ゆるい側も「短い方から3番目」と書く
const rankWord = (r, of, hi, lo) => {
  const H = hi.replace(/^最も/, ''), Lw = lo.replace(/^最も/, '');
  const w = r === 1 ? hi : r === of ? lo : of - r + 1 < r ? `${Lw}方から${of - r + 1}番目` : `${H}方から${r}番目`;
  const near = r === 1 || r === of || (of >= 10 && (r <= 5 || of - r + 1 <= 5));      // 場の少ない周長（500バンク3場など）は「最も」だけ
  return near ? `［朱］${w}［／朱］` : w;
};

// 開催ページの冒頭に置く記事（毎回その時点の値で作る。保存しない）
export function venueBlock(sport, venue, stats) {
  const v = venueInfo(sport, venue);
  if (!v) return null;
  const L = [];
  if (sport === 'keirin') {
    const lenLabel = v.length_m === 333 ? '333' : String(v.length_m);
    if (v.active) {
      const r = keirinRanks(v);
      L.push(`周長${v.length_m}m${v.indoor ? '（屋内）' : ''}　見なし直線${v.straight_m.toFixed(1)}m${r.straightOf > 1 ? `（${lenLabel}バンク${r.straightOf}場で${rankWord(r.straightRank, r.straightOf, '最も長い', '最も短い')}）` : ''}`);
      L.push(`カント ${v.cant_center}（全${r.cantOf}場で${rankWord(r.cantRank, r.cantOf, '最もきつい', '最もゆるい')}）　直線部 ${v.cant_straight}`);
    } else {
      L.push(`周長${v.length_m}m　見なし直線${v.straight_m.toFixed(1)}m　カント ${v.cant_center}（旧走路）`);
    }
    L.push(`幅員 ホーム${v.width_home_m}m　バック${v.width_back_m}m　センター${v.width_center_m}m`);
    if (v.agari_record) L.push(`最高上がり ${v.agari_record}`);
    if (v.kimarite1) L.push(`1着の決まり手 ${pct(v.kimarite1, ['逃げ', '捲り', '差し'])}`);
    if (v.kimarite2) L.push(`2着の決まり手 ${pct(v.kimarite2, ['逃げ', '捲り', '差し', 'マーク'])}`);
    if (stats && stats.tri_n) L.push(`3連単 平均${yen(stats.tri_avg)}　万車券${stats.tri_10k_rate}%（${stats.from.slice(0, 7).replace('-', '.')}〜 ${stats.tri_n.toLocaleString('en-US')}レース）`);
    if (v.page_note) L.push(v.page_note);
    return { title: 'バンク情報', body: L.join('\n') };   // 2026-12-10：場の名前は付けない（ボンバイエ指示）
  }
  L.push(`${v.pref}　水質 ${v.water}　干満差 ${v.tide}`);
  if (v.record) L.push(`レコード ${v.record}`);
  if (stats && stats.course && stats.course[1]) {
    L.push(`進入コース別の1着率 ${[1, 2, 3, 4, 5, 6].map((c) => (stats.course[c] ? `${c}コース${stats.course[c].win_rate}%` : '')).filter(Boolean).join(' ')}`);
    const km = Object.entries(stats.kimarite || {}).slice(0, 6).map(([k, x]) => `${k}${x}%`).join(' ');
    if (km) L.push(`決まり手 ${km}`);
    if (stats.tri_n) L.push(`3連単 平均${yen(stats.tri_avg)}　万舟${stats.tri_10k_rate}%`);
    L.push(`（${stats.from.replace(/-/g, '.')}〜${stats.to.replace(/-/g, '.')} ${stats.races.toLocaleString('en-US')}レース）`);
  }
  const rec = v.official_recent;
  if (rec && rec.course && rec.course['1']) L.push(`直近3か月の1コース1着率 ${rec.course['1'].rate['1着']}%（公式 ${rec.period[0].slice(5)}〜${rec.period[1].slice(5)}）`);
  return { title: '水面情報', body: L.join('\n') };
}
