// ホワイトペーパー rehab.js 第2版（2026-12-11）  ※第2版：買い目の下に「15倍以下切る」
// （第1版 2026-12-10）
// リハブ（rehab-keirin.site）のハウス「ホワイトペーパー」へ、競輪の買い目を送る（2026-12-10 ボンバイエ指示）
//   送り先：POST https://rehab-keirin.site/api/hook/post（Authorization: Bearer rhk_…。トークンは Worker の秘密の値 REHAB_HOOK_TOKEN。コードにもデータベースにも置かない）
//   本文：「佐世保7」の次の行から買い目を1行ずつ（3連単 1-2-3／3連複 1=2=3／2車単 1-2／2車複 1=2／ワイド 2≡35）。単勝・複勝・見送りは送らない
//   送る範囲：競輪の全開催（有料の開催も。ボンバイエ決定）。ボートは送らない（リハブが読めるのは競輪の43場だけ）
//   いつ：締切の17分前に1レースずつ。リハブが締切の15分前に買い目カードにする。それより後に届いた買い目は送らない
//   event_id：whitepaper-ページID-日付-レース番号（送り直しても二重にならない）
//   止める：設定 rehab_on（管理画面。初期はオフ）
import { formatBets } from './betfmt.js';

const URL_POST = 'https://rehab-keirin.site/api/hook/post';
const LEAD = 17 * 60;
// 2026-12-11（ボンバイエ決定・基本のきまり）：買い目の下に「15倍以下切る」を付ける。リハブが買い目カードにする時点（締切の15分前）のオッズで、15倍以下の組をカードから外す
//   リハブの読み方（bet-parse.js 第6版のオッズフィルター）と、予約した投稿を出すとき（postSchedule → finalizeRaces）にその時点のオッズで当てることを、参照用の写しで確かめた
const ODDS_CUT = '15倍以下切る';
const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);

export const REHAB_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wp_rehab ( event_id TEXT PRIMARY KEY, page_id TEXT, race_date TEXT NOT NULL, race_no INTEGER NOT NULL, venue TEXT, text TEXT, status TEXT NOT NULL, code TEXT, kind TEXT, tries INTEGER NOT NULL DEFAULT 0, next_at INTEGER, sent_at INTEGER )`,
];
let ready = false;
async function ensure(env) {
  if (ready) return;
  await env.DB.batch(REHAB_SCHEMA.map((q) => env.DB.prepare(q)));
  ready = true;
}

const ORDER = ['trifecta', 'trio', 'exacta', 'quinella', 'wide'];
// 買い目の行（リハブの書き方）
export function rehabLines(rows) {
  const by = new Map();
  for (const r of rows) {
    if (!ORDER.includes(r.bet_type) || !r.combo) continue;
    if (!by.has(r.bet_type)) by.set(r.bet_type, []);
    by.get(r.bet_type).push(r.combo);
  }
  const out = [];
  for (const t of ORDER) {
    const combos = by.get(t);
    if (!combos || !combos.length) continue;
    for (const p of formatBets(t, combos).split(' / ').map((x) => x.trim()).filter(Boolean)) {
      if (t === 'exacta' && p.includes('=')) {      // ホワイトペーパーの 2車単の折り返し「1=2」は、リハブでは2車複になるので2行に分ける
        const [a, b] = p.split('=');
        out.push(`${a}-${b}`, `${b}-${a}`);
      } else if (t === 'wide') out.push(p.replace(/=/g, '≡'));
      else out.push(p);
    }
  }
  return out;
}

export async function rehabTick(env) {
  if (!env.REHAB_HOOK_TOKEN) return;
  const on = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'rehab_on'").first();
  if (!on || on.value !== '1') return;
  await ensure(env);
  const t = now(), today = jstDate(t);
  const races = (await env.DB.prepare(
    `SELECT DISTINCT b.page_id, b.venue_code, b.race_date, b.race_no, k.close_at, p.venue_name
       FROM wp_bets b JOIN wp_pages p ON p.id = b.page_id
       JOIN keirin_races k ON k.venue_id = b.venue_code AND k.race_date = b.race_date AND k.race_no = b.race_no
      WHERE b.sport = 'keirin' AND b.late = 0 AND b.race_date = ? AND k.close_at > ? AND k.close_at <= ?`
  ).bind(today, t, t + LEAD).all()).results;
  let n = 0;
  for (const r of races) {
    if (n >= 8) break;      // リハブは1分に10件まで
    const eid = `whitepaper-${r.page_id}-${r.race_date}-${r.race_no}`;
    const st = await env.DB.prepare('SELECT status, tries, next_at, text FROM wp_rehab WHERE event_id = ?').bind(eid).first();
    if (st && (st.status === 'ok' || st.status === 'stop' || st.status === 'empty')) continue;
    if (st && st.next_at && st.next_at > t) continue;
    let text = st && st.text;
    if (!text) {
      const rows = (await env.DB.prepare("SELECT bet_type, combo FROM wp_bets WHERE page_id = ? AND race_date = ? AND race_no = ? AND late = 0").bind(r.page_id, r.race_date, r.race_no).all()).results;
      const lines = rehabLines(rows);
      const venue = String(r.venue_name || '').replace(/競輪(場)?$/, '');
      if (!lines.length || !venue) {
        await env.DB.prepare('INSERT OR REPLACE INTO wp_rehab (event_id, page_id, race_date, race_no, venue, text, status, tries, sent_at) VALUES (?,?,?,?,?,?,?,0,?)').bind(eid, r.page_id, r.race_date, r.race_no, venue, null, 'empty', t).run();
        continue;
      }
      text = `${venue}${r.race_no}\n${lines.join('\n')}\n${ODDS_CUT}`.slice(0, 500);
    }
    n++;
    let status = 'retry', code = null, kind = null, retry = 60;
    try {
      const res = await fetch(URL_POST, {
        method: 'POST', signal: AbortSignal.timeout(15000),
        headers: { Authorization: `Bearer ${env.REHAB_HOOK_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eid, text }),
      });
      let j = null;
      try { j = await res.json(); } catch (e) { j = null; }
      code = (j && (j.code || j.kind)) || 'http_' + res.status;
      kind = j && j.kind ? j.kind : null;
      if (res.status === 200 || res.status === 201) status = 'ok';
      else if ([400, 401, 403, 410].includes(res.status)) status = 'stop';      // 直さないと通らない。送り直さない
      else retry = Math.max(30, Number((j && j.retry_after) || res.headers.get('Retry-After') || 60));
    } catch (e) {
      code = 'network';
    }
    const tries = ((st && st.tries) || 0) + 1;
    if (status === 'retry' && tries >= 8) status = 'stop';
    await env.DB.prepare('INSERT OR REPLACE INTO wp_rehab (event_id, page_id, race_date, race_no, venue, text, status, code, kind, tries, next_at, sent_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(eid, r.page_id, r.race_date, r.race_no, text.split('\n')[0].replace(/\d+$/, ''), text, status, code, kind, tries, status === 'retry' ? t + retry : null, t).run();
  }
}

// 管理画面：オン・オフと、今日送ったもの
export async function rehabStatus(env) {
  await ensure(env);
  const on = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'rehab_on'").first();
  const rows = (await env.DB.prepare('SELECT event_id, race_date, race_no, venue, status, code, kind, tries, sent_at FROM wp_rehab WHERE race_date >= ? ORDER BY sent_at DESC LIMIT 60').bind(jstDate(now() - 86400)).all()).results;
  return { ok: true, on: !!(on && on.value === '1'), token: !!env.REHAB_HOOK_TOKEN, rows };
}
