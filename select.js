// ホワイトペーパー select.js 第1版（2026-12-08）
// 対象開催の自動選定と、開催ページの自動作成（下書き＋コード発行）。AI は使わない。
//   ルール（2026-12-08 ボンバイエ決定。構想書 6-4 に沿う）：
//     ・競輪とボートで別々に、帯（モーニング／デイ／ナイター／ミッドナイト）ごとに1開催を選ぶ
//     ・選ぶのは、その日が初日の開催だけ（途中の日程からは入らない）
//     ・同じ帯に候補が複数あれば、グレードが上のもの。同じグレードなら1Rが早いもの
//     ・通している開催が続いている帯では選ばない。ただし、その開催が当日か翌日で終わるなら選ぶ（重なりは許容）
//     ・候補が無い日は、その帯は空く（例外的な空白は許容）
//     ・2026-12-17：グレードレースは例外。帯の重なりに関係なく、途中の日程からでも必ず作る（gradeTick）
//   いつ：日本時間 18〜23時に翌日分、5〜10時に当日分（取りこぼしの拾い直し）。同じ日・競技・帯は一度決めたら決め直さない
//   作ったページは下書き。コードも発行する（公開は手動。後で自動公開に切り替える：設定 auto_publish）

import { VENUES as BOAT_VENUES } from './boat-parse.js';
import { registerCup } from './keirin-fetch.js';

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const jstHour = (ts = now()) => new Date((ts + 9 * 3600) * 1000).getUTCHours();
const addDays = (ymd, n) => jstDate(Math.floor(Date.parse(ymd + 'T12:00:00+09:00') / 1000) + n * 86400);
const hmOf = (ts) => { const d = new Date((ts + 9 * 3600) * 1000); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
const z2 = (s) => String(s).padStart(2, '0');

export const SELECT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wp_auto_picks ( race_date TEXT NOT NULL, sport TEXT NOT NULL, slot TEXT NOT NULL, page_id TEXT, reason TEXT NOT NULL, detail TEXT, at INTEGER NOT NULL, PRIMARY KEY (race_date, sport, slot) )`,
];

// 競輪場ID（WinTicket の表記）と場名（Brain・BattleBank と同じ）
const KEIRIN_VENUES = {
  hakodate: '函館', aomori: '青森', iwakidaira: 'いわき平', yahiko: '弥彦', maebashi: '前橋', toride: '取手', utsunomiya: '宇都宮', omiya: '大宮',
  seibuen: '西武園', keiokaku: '京王閣', tachikawa: '立川', matsudo: '松戸', chiba: '千葉', kawasaki: '川崎', hiratsuka: '平塚', odawara: '小田原',
  ito: '伊東', shizuoka: '静岡', nagoya: '名古屋', gifu: '岐阜', ogaki: '大垣', toyohashi: '豊橋', toyama: '富山', matsusaka: '松阪', yokkaichi: '四日市',
  fukui: '福井', nara: '奈良', mukomachi: '向日町', wakayama: '和歌山', kishiwada: '岸和田', tamano: '玉野', hiroshima: '広島', hofu: '防府',
  takamatsu: '高松', komatsushima: '小松島', kochi: '高知', matsuyama: '松山', kokura: '小倉', kurume: '久留米', takeo: '武雄', sasebo: '佐世保',
  beppu: '別府', kumamoto: '熊本',
};
const KEIRIN_RANK = { GP: 6, G1: 5, G2: 4, G3: 3, F1: 2, F2: 1 };
const SLOT_OF = { 'モーニング': 'morning', 'ナイター': 'nighter', 'ミッドナイト': 'midnight' };

// WinTicket の開催名は、冠の無い開催では「高知競輪 F2」の形（2026-12-08 本番で確認）。場名＋競輪と、末尾のグレードは、
//   ページの見出しで別に出すので取り除く。残りが無ければ空（開催名なし）
export function cleanKeirinName(name, venue, grade) {
  let n = String(name || '').replace(/[\s\u3000]+/g, ' ').trim();
  if (venue && n.startsWith(venue + '競輪')) n = n.slice((venue + '競輪').length).trim();
  if (grade) n = n.replace(new RegExp('[\\s(（]*' + grade + '[)）]?$', 'i'), '').trim();
  return n;
}

async function getText(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`http_${res.status} ${url}`);
  return res.text();
}

// HTML の中から、指定した id の要素を切り出す（BattleBank と同じ）
function elementById(html, id) {
  const at = html.indexOf(`id="${id}"`);
  if (at < 0) return null;
  const open = html.lastIndexOf('<', at);
  const tag = (html.slice(open + 1, open + 20).match(/^[a-zA-Z0-9]+/) || [])[0];
  if (!tag) return null;
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = open;
  let depth = 0, m;
  while ((m = re.exec(html)) !== null) {
    if (m[1]) { depth -= 1; if (depth === 0) return html.slice(open, m.index + m[0].length); }
    else if (!m[0].endsWith('/>')) depth += 1;
  }
  return html.slice(open);
}

// ---------------------------------------------------------------------
// 競輪の候補：WinTicket の開催一覧（今日／明日のパネル）＋開催の JSON（cup.name・schedules・races）
//   グレードはパネルの GradeIcon の aria-label（Brain と同じ。無ければ F1）
// ---------------------------------------------------------------------
async function keirinCandidates(date, which) {
  const top = await getText('https://www.winticket.jp/keirin');
  const seg = elementById(top, `panel-keirin-race-${which}`);
  if (seg === null) throw new Error('keirin_panel_missing');
  const chunks = seg.split('RecentRaceListItem___Wrapper').slice(1);
  const items = [];
  const seen = new Set();
  for (const chunk of chunks) {
    const lm = /href="\/keirin\/([^\/?"]+)\/(?:racecard|raceresult)\/(\d+)/.exec(chunk);
    if (!lm || !KEIRIN_VENUES[lm[1]]) continue;
    const key = lm[1] + '|' + lm[2];
    if (seen.has(key)) continue;
    seen.add(key);
    const tm = chunk.match(/<title>(モーニング|ナイター|ミッドナイト)<\/title>/);
    const gm = /GradeIcon[^>]*?aria-label="([^"]+)"|aria-label="([^"]+)"[^>]*?GradeIcon/.exec(chunk);
    const grade = String((gm && (gm[1] || gm[2])) || 'F1').toUpperCase().replace(/\s/g, '');
    items.push({ venue_id: lm[1], cup: lm[2], slot: tm ? SLOT_OF[tm[1]] : 'day', grade: KEIRIN_RANK[grade] ? grade : 'F1' });
  }
  const ymd = date.replace(/-/g, '');
  const out = [];
  for (const it of items) {
    try {
      const j = JSON.parse(await getText(`https://api.winticket.jp/v1/keirin/cups/${it.cup}?pfm=web`));
      const sch = (j.schedules || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const idx = sch.findIndex((s) => String(s.date) === ymd);
      if (idx < 0) continue;
      const first = (j.races || []).filter((r) => r.scheduleId === sch[idx].id && Number.isFinite(r.startAt)).sort((a, b) => a.startAt - b.startAt)[0];
      const d8 = (s) => `${String(s.date).slice(0, 4)}-${String(s.date).slice(4, 6)}-${String(s.date).slice(6, 8)}`;
      out.push({
        sport: 'keirin', venue_code: it.venue_id, venue_name: KEIRIN_VENUES[it.venue_id], meeting_name: cleanKeirinName((j.cup && j.cup.name) || '', KEIRIN_VENUES[it.venue_id], it.grade),
        grade: it.grade, rank: KEIRIN_RANK[it.grade] || 0, slot: it.slot, day_no: idx + 1,
        start_date: d8(sch[0]), end_date: d8(sch[sch.length - 1]), first_post: first ? hmOf(first.startAt) : null, src: it.cup,
      });
    } catch (e) {
      console.error('keirin cup failed', it.cup, String(e && e.message ? e.message : e));
    }
  }
  return out;
}

// ---------------------------------------------------------------------
// ボートの候補：公式「本日のレース」（hd=日付）。場・グレード・帯・開催名・期間・何日目
//   グレードは td の class（実測：is-ippan＝一般、is-G1b＝G1。ほかの値は表記から推し量る：SG＞G1a＞G1b＞G2＞G3＞一般）
//   帯は td の class（実測：is-morning・is-nighter。無しはデイ。ミッドナイトは is-midnight とみて扱う＝未確認）
//   1R の時刻は番組表（B）の締切予定（boat_races）。無ければ一覧の表示時刻
// ---------------------------------------------------------------------
function boatGrade(cls) {
  if (/is-SG/i.test(cls)) return { grade: 'SG', rank: 6 };
  if (/is-G1a/i.test(cls)) return { grade: 'PG1', rank: 5 };
  if (/is-G1/i.test(cls)) return { grade: 'G1', rank: 4 };
  if (/is-G2/i.test(cls)) return { grade: 'G2', rank: 3 };
  if (/is-G3/i.test(cls)) return { grade: 'G3', rank: 2 };
  return { grade: '一般', rank: 1 };
}
async function boatCandidates(env, date) {
  const html = await getText(`https://www.boatrace.jp/owpc/pc/race/index?hd=${date.replace(/-/g, '')}`);
  const rows = html.split('<tbody>').slice(1).map((r) => r.split('</tbody>')[0]);
  const out = [];
  for (const r of rows) {
    const jm = /text_place1_(\d\d)\.png/.exec(r);
    if (!jm || !BOAT_VENUES[jm[1]]) continue;
    const tds = [...r.matchAll(/<td[^>]*class="([^"]*)"[^>]*><\/td>/g)].map((m) => m[1]);
    const gradeCls = tds.find((c) => /is-(SG|G\d|ippan)/i.test(c)) || '';
    const slotCls = tds.find((c) => /is-(morning|nighter|midnight|summer)/i.test(c)) || '';
    const slot = /midnight/.test(slotCls) ? 'midnight' : /nighter/.test(slotCls) ? 'nighter' : /morning/.test(slotCls) ? 'morning' : 'day';
    const tm = /<td class="is-alignL is-fBold[^"]*"[^>]*>([\s\S]*?)<\/td>/.exec(r);
    const title = tm ? tm[1].replace(/<[^>]+>/g, '').replace(/[\s　]+/g, ' ').trim() : '';
    const pm = /(\d{1,2})\/(\d{1,2})-(\d{1,2})\/(\d{1,2})<br\s*\/?>\s*([^<]+)</.exec(r);
    if (!pm) continue;
    const y = Number(date.slice(0, 4));
    const sd = `${Number(pm[1]) > Number(date.slice(5, 7)) ? y - 1 : y}-${z2(pm[1])}-${z2(pm[2])}`;
    const ed = `${Number(pm[3]) < Number(pm[1]) ? Number(sd.slice(0, 4)) + 1 : sd.slice(0, 4)}-${z2(pm[3])}-${z2(pm[4])}`;
    const dayLabel = pm[5].normalize('NFKC').trim();
    const timeM = /<tr[^>]*>\s*<td>(\d{1,2}:\d{2})<\/td>/.exec(r);
    const b = await env.DB.prepare('SELECT deadline FROM boat_races WHERE race_date = ? AND jcd = ? AND race_no = 1').bind(date, jm[1]).first();
    const g = boatGrade(gradeCls);
    out.push({
      sport: 'boat', venue_code: jm[1], venue_name: BOAT_VENUES[jm[1]], meeting_name: title, grade: g.grade, rank: g.rank, slot,
      day_no: dayLabel === '初日' ? 1 : null, day_label: dayLabel, start_date: sd, end_date: ed,
      first_post: (b && b.deadline) || (timeM ? z2(timeM[1].split(':')[0]) + ':' + timeM[1].split(':')[1] : null), src: gradeCls.trim(),
    });
  }
  return out;
}

// ---------------------------------------------------------------------
// 選定とページ作成
// ---------------------------------------------------------------------
const SLOTS = ['morning', 'day', 'nighter', 'midnight'];

async function decide(env, date, sport, cands, createPage) {
  const done = new Set((await env.DB.prepare('SELECT slot FROM wp_auto_picks WHERE race_date = ? AND sport = ?').bind(date, sport).all()).results.map((r) => r.slot));
  const results = [];
  for (const slot of SLOTS) {
    if (done.has(slot)) continue;
    // 通している開催（この日も続いていて、この日より前に始まったもの）
    const running = (await env.DB.prepare(
      "SELECT id, end_date FROM wp_pages WHERE sport = ? AND slot = ? AND start_date < ? AND end_date >= ? AND status != 'closed' ORDER BY end_date DESC"
    ).bind(sport, slot, date, date).all()).results;
    const longest = running[0];
    const starters = cands.filter((c) => c.slot === slot && c.day_no === 1 && c.start_date === date);
    let reason, pageId = null, detail = null;
    if (longest && longest.end_date > addDays(date, 1)) {
      reason = 'running';
      detail = { page: longest.id, end_date: longest.end_date, starters: starters.length };
    } else if (!starters.length) {
      reason = 'no_starter';
      detail = { running: longest ? longest.id : null };
    } else {
      starters.sort((a, b) => b.rank - a.rank || String(a.first_post || '99:99').localeCompare(String(b.first_post || '99:99')));
      const pick = starters[0];
      const exist = await env.DB.prepare('SELECT id FROM wp_pages WHERE sport = ? AND venue_name = ? AND start_date = ?').bind(sport, pick.venue_name, pick.start_date).first();
      pageId = exist ? exist.id : await createPage(pick);
      await registerCup(env, pick);      // 競輪：開催コードを登録（出走表・結果の取得に使う）
      reason = exist ? 'existing' : 'picked';
      detail = { pick: { venue: pick.venue_name, meeting: pick.meeting_name, grade: pick.grade, first_post: pick.first_post, end_date: pick.end_date }, others: starters.slice(1).map((c) => `${c.venue_name} ${c.grade} ${c.first_post || ''}`) };
    }
    await env.DB.prepare('INSERT OR REPLACE INTO wp_auto_picks (race_date, sport, slot, page_id, reason, detail, at) VALUES (?,?,?,?,?,?,?)')
      .bind(date, sport, slot, pageId, reason, JSON.stringify(detail), now()).run();
    results.push({ slot, reason, pageId });
  }
  return results;
}

// 定期実行から呼ぶ（1時間に1回だけ動く）
export async function selectTick(env, createPage, force) {
  const t = now(), h = jstHour(t);
  let date, which;
  if (h >= 18 && h <= 23) { date = addDays(jstDate(t), 1); which = 'tomorrow'; }
  else if (h >= 5 && h <= 10) { date = jstDate(t); which = 'today'; }
  else if (!force) return null;
  else if (h >= 12) { date = addDays(jstDate(t), 1); which = 'tomorrow'; }      // 手動で動かしたとき：昼より後は翌日分
  else { date = jstDate(t); which = 'today'; }
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'auto_select_off'").first();
  if (off && off.value === '1' && !force) return null;
  const mark = `${date}|${h}`;
  const last = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'auto_select_last'").first();
  if (last && last.value === mark && !force) return null;
  await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('auto_select_last', ?)").bind(mark).run();
  await fillFirstPost(env);
  const out = { date, keirin: null, boat: null };
  for (const sport of ['keirin', 'boat']) {
    try {
      const cands = sport === 'keirin' ? await keirinCandidates(date, which) : await boatCandidates(env, date);
      // 競輪：既にページのある開催の開催コードも登録する（選定より前に作ったページの取得のため）
      if (sport === 'keirin') for (const c of cands) {
        const pg = await env.DB.prepare("SELECT id FROM wp_pages WHERE sport = 'keirin' AND venue_code = ? AND start_date = ?").bind(c.venue_code, c.start_date).first();
        if (pg) await registerCup(env, c);
      }
      out[sport] = { candidates: cands.length, slots: await decide(env, date, sport, cands, createPage) };
    } catch (e) {
      out[sport] = { error: String(e && e.message ? e.message : e).slice(0, 200) };
      console.error('select failed', sport, out[sport].error);
    }
  }
  await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('auto_select_result', ?)").bind(JSON.stringify({ at: t, ...out })).run();
  return out;
}

// 2026-12-17（浩市・ボンバイエの基本ルール）：グレードレース（競輪 GP・G1・G2・G3、ボート SG・PG1・G1・G2・G3）は、
//   帯の重なりに関係なく、途中の日程からでも必ずページを作る。1時間に1回、当日と翌日の開催を見る（帯ごとの選定とは別）
const GRADE_KEIRIN = ['GP', 'G1', 'G2', 'G3'], GRADE_BOAT = ['SG', 'PG1', 'G1', 'G2', 'G3'];
export async function gradeTick(env, createPage, force) {
  const t = now(), h = jstHour(t), today = jstDate(t);
  const mark = `${today}|${h}`;
  const last = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'grade_select_last'").first();
  if (last && last.value === mark && !force) return null;
  await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('grade_select_last', ?)").bind(mark).run();
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'auto_select_off'").first();
  if (off && off.value === '1' && !force) return null;
  const out = { at: t, made: [], seen: [], errors: [] };
  for (const [date, which] of [[today, 'today'], [addDays(today, 1), 'tomorrow']]) {
    for (const sport of ['keirin', 'boat']) {
      let cands = [];
      try { cands = sport === 'keirin' ? await keirinCandidates(date, which) : await boatCandidates(env, date); }
      catch (e) { out.errors.push(`${sport} ${date}: ${String(e && e.message ? e.message : e).slice(0, 120)}`); continue; }
      for (const c of cands) {
        if (!(sport === 'keirin' ? GRADE_KEIRIN : GRADE_BOAT).includes(c.grade) || c.end_date < today) continue;
        const exist = await env.DB.prepare('SELECT id FROM wp_pages WHERE sport = ? AND venue_name = ? AND start_date = ?').bind(sport, c.venue_name, c.start_date).first();
        out.seen.push(`${c.venue_name} ${c.grade} ${c.start_date}〜${c.end_date}`);
        if (exist) continue;
        try {
          const id = await createPage(c);
          await registerCup(env, c);
          out.made.push({ id, venue: c.venue_name, grade: c.grade, meeting: c.meeting_name, start_date: c.start_date, end_date: c.end_date });
        } catch (e) { out.errors.push(`${c.venue_name}: ${String(e && e.message ? e.message : e).slice(0, 120)}`); }
      }
    }
  }
  out.seen = [...new Set(out.seen)];
  await env.DB.prepare("INSERT OR REPLACE INTO wp_settings (name, value) VALUES ('grade_select_result', ?)").bind(JSON.stringify(out)).run();
  return out;
}

// ボートの1Rの時刻は、翌日分の番組表（B）がそろうまで空のことがある。そろったら埋める
async function fillFirstPost(env) {
  await env.DB.prepare(
    `UPDATE wp_pages SET first_post = (SELECT r.deadline FROM boat_races r WHERE r.race_date = wp_pages.start_date AND r.jcd = wp_pages.venue_code AND r.race_no = 1)
      WHERE sport = 'boat' AND first_post IS NULL AND venue_code IS NOT NULL`
  ).run();
}

export async function selectStatus(env) {
  await fillFirstPost(env);
  const picks = (await env.DB.prepare('SELECT * FROM wp_auto_picks WHERE race_date >= ? ORDER BY race_date DESC, sport, slot LIMIT 120').bind(addDays(jstDate(), -7)).all()).results;   // 2026-12-10：横に送って7日前まで
  // 2026-12-10：今日の開催ページの URL の一覧（その日の1Rの早い順）。管理画面の「URL を一括コピー」
  const today = jstDate();
  const pg = (await env.DB.prepare("SELECT id, sport, venue_code, venue_name, start_date, end_date, days, status, first_post FROM wp_pages WHERE status != 'closed' AND start_date <= ? AND end_date >= ?").bind(today, today).all()).results;
  const urls = [];
  for (const p of pg) {
    let first = null;
    if (p.sport === 'boat') {
      const r = await env.DB.prepare('SELECT MIN(deadline) AS d FROM boat_races WHERE race_date = ? AND jcd = ?').bind(today, p.venue_code).first().catch(() => null);
      if (r && r.d) first = Math.floor(Date.parse(`${today}T${r.d}:00+09:00`) / 1000);
    } else {
      const r = await env.DB.prepare('SELECT MIN(start_at) AS d FROM keirin_races WHERE race_date = ? AND venue_id = ?').bind(today, p.venue_code).first().catch(() => null);
      if (r && r.d) first = r.d;
    }
    const day = Math.round((Date.parse(today + 'T00:00:00+09:00') - Date.parse(p.start_date + 'T00:00:00+09:00')) / 86400000) + 1;
    const dn = day === 1 ? '初日' : day === p.days ? '最終日' : `${day}日目`;
    const title = (p.sport === 'boat' ? 'ボートレース' + p.venue_name : p.venue_name + '競輪') + ' ' + dn;
    urls.push({ id: p.id, title, status: p.status, first: first || (p.first_post && p.start_date === today ? Math.floor(Date.parse(`${today}T${p.first_post}:00+09:00`) / 1000) : null), url: `https://wpboatkeirin.tokyo/p/${p.id}` });
  }
  urls.sort((a, b) => (a.first || 9e12) - (b.first || 9e12));
  const last = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'auto_select_result'").first();
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'auto_select_off'").first();
  const pub = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'auto_publish'").first();
  const fa = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'free_all'").first();
  const pp = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'player_photos'").first();
  const drafts = await env.DB.prepare("SELECT COUNT(*) AS n FROM wp_pages WHERE origin = 'auto' AND status = 'draft' AND end_date >= ?").bind(jstDate()).first();
  return { picks, last: last ? JSON.parse(last.value) : null, off: !!(off && off.value === '1'), auto_publish: !!(pub && pub.value === '1'), free_all: !!(fa && fa.value === '1'), player_photos: !!(pp && pp.value === '1'), auto_drafts: drafts ? drafts.n : 0, urls, today };
}

// 確認用：候補だけを返す（ページは作らない）
export async function previewCandidates(env, date) {
  const today = jstDate();
  const which = date === today ? 'today' : date === addDays(today, 1) ? 'tomorrow' : null;
  const res = {};
  try { res.keirin = which ? await keirinCandidates(date, which) : { error: 'keirin_only_today_or_tomorrow' }; } catch (e) { res.keirin = { error: String(e.message || e) }; }
  try { res.boat = await boatCandidates(env, date); } catch (e) { res.boat = { error: String(e.message || e) }; }
  return res;
}
