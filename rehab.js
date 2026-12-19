// ホワイトペーパー rehab.js 第3版（2026-12-19）  ※第3版：食い違いの見張りを緩めた（軸は1点も入っていないとき、軽視は頭・2着のとき）。管理画面に今日の考察を付けた割合
// 第2版（2026-12-19）
//   第2版（浩市・ボンバイエ指示。リハブ接続ガイド第2版）：買い目カードの送信1件ごとに、そのレースの考察（kind=race、title「○R」）の本文を analysis に付ける
//     ［黒］…［／黒］の印は外す。2000字まで、改行はそのまま。考察と買い目が食い違っていそうなら付けずに送り、記録に残す（analysis_note）
//     返事の analysis_saved が false なら analysis_error を記録に残す（買い目の投稿は成功しているので送り直さない）
//     もう送ったレースは送り直さない（今までどおり event_id ごとに1回）
//   第1版（2026-12-10）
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
const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);

export const REHAB_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wp_rehab ( event_id TEXT PRIMARY KEY, page_id TEXT, race_date TEXT NOT NULL, race_no INTEGER NOT NULL, venue TEXT, text TEXT, status TEXT NOT NULL, code TEXT, kind TEXT, tries INTEGER NOT NULL DEFAULT 0, next_at INTEGER, sent_at INTEGER )`,
];
let ready = false;
async function ensure(env) {
  if (ready) return;
  await env.DB.batch(REHAB_SCHEMA.map((q) => env.DB.prepare(q)));
  const cols = ((await env.DB.prepare('PRAGMA table_info(wp_rehab)').all()).results || []).map((c) => c.name);
  if (!cols.includes('analysis_note')) await env.DB.prepare('ALTER TABLE wp_rehab ADD COLUMN analysis_note TEXT').run();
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

// そのレースの考察の本文（いちばん新しい kind=race、出していないものは除く）。［黒］の中身は戻して印は外す
async function raceAnalysis(env, pageId, raceDate, raceNo) {
  const pg = await env.DB.prepare('SELECT start_date FROM wp_pages WHERE id = ?').bind(pageId).first();
  if (!pg) return null;
  const day = Math.round((Date.parse(raceDate + 'T00:00:00+09:00') - Date.parse(pg.start_date + 'T00:00:00+09:00')) / 86400000) + 1;
  const a = await env.DB.prepare("SELECT id, body FROM wp_articles WHERE page_id = ? AND day_no = ? AND kind = 'race' AND title = ? AND IFNULL(hidden, 0) = 0 ORDER BY id DESC LIMIT 1")
    .bind(pageId, day, raceNo + 'R').first();
  if (!a || !a.body) return null;
  const sec = new Map(((await env.DB.prepare('SELECT idx, text FROM wp_secrets WHERE article_id = ?').bind(a.id).all()).results || []).map((x) => [Number(x.idx), x.text]));
  const body = String(a.body).replace(/⟦(\d+)⟧/g, (m, i) => sec.get(Number(i)) || '').replace(/［／?黒］/g, '').replace(/\r\n?/g, '\n').trim();
  return body ? body.slice(0, 2000) : null;
}
// 考察と買い目の食い違いの見張り（明らかなものだけ。本文は書き換えない）
//   2026-12-19（浩市の提案で緩めた）：
//   ・「軸」と書いた文の最初の車番が、買い目に1点も入っていない → 食い違い（軸の入らない受けがあるのは普通）
//   ・「軽視」と書いた文の車番が、頭か2着に入っている → 食い違い（3連単・2車単の1・2着目、2車複の2車。3連複・ワイドは着順が分からないので見ない。3着の受けは見ない）
export function analysisMismatch(body, rows) {
  const bets = rows.filter((r) => r.combo).map((r) => ({ t: r.bet_type, k: String(r.combo).split(/[-=≡]/).map(Number) }));
  if (!bets.length) return null;
  const top2 = (b) => (b.t === 'trifecta' || b.t === 'exacta') ? b.k.slice(0, 2) : b.t === 'quinella' ? b.k : [];
  const cars = (sent) => [...sent.matchAll(/(?:^|[^0-9０-９.])([1-9])(?=[一-龥々ぁ-んァ-ヶ])/g)].map((m) => Number(m[1]));
  for (const sent of String(body).split(/[。\n]/)) {
    if (/軽視/.test(sent)) {
      const bad = cars(sent).filter((c) => bets.some((b) => top2(b).includes(c)));
      if (bad.length) return `軽視と書いた ${bad.join('・')} が頭か2着に入っている`;
    }
    if (/軸/.test(sent) && !/軸.{0,6}(しない|にしない|は置かない|には置かない)/.test(sent)) {
      const c = cars(sent)[0];
      if (c && !bets.some((b) => b.k.includes(c))) return `軸と書いた ${c} が買い目に1点も入っていない`;
    }
  }
  return null;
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
    const rows = (await env.DB.prepare("SELECT bet_type, combo FROM wp_bets WHERE page_id = ? AND race_date = ? AND race_no = ? AND late = 0").bind(r.page_id, r.race_date, r.race_no).all()).results;
    // 第2版：考察を analysis に（食い違いがあれば付けない）
    let analysis = await raceAnalysis(env, r.page_id, r.race_date, r.race_no);
    let aNote = analysis ? null : 'no_article';
    if (analysis) { const mm = analysisMismatch(analysis, rows); if (mm) { aNote = 'mismatch: ' + mm; analysis = null; } }
    if (!text) {
      const lines = rehabLines(rows);
      const venue = String(r.venue_name || '').replace(/競輪(場)?$/, '');
      if (!lines.length || !venue) {
        await env.DB.prepare('INSERT OR REPLACE INTO wp_rehab (event_id, page_id, race_date, race_no, venue, text, status, tries, sent_at) VALUES (?,?,?,?,?,?,?,0,?)').bind(eid, r.page_id, r.race_date, r.race_no, venue, null, 'empty', t).run();
        continue;
      }
      text = `${venue}${r.race_no}\n${lines.join('\n')}`.slice(0, 500);
    }
    n++;
    let status = 'retry', code = null, kind = null, retry = 60;
    try {
      const res = await fetch(URL_POST, {
        method: 'POST', signal: AbortSignal.timeout(15000),
        headers: { Authorization: `Bearer ${env.REHAB_HOOK_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(analysis ? { event_id: eid, text, analysis } : { event_id: eid, text }),
      });
      let j = null;
      try { j = await res.json(); } catch (e) { j = null; }
      code = (j && (j.code || j.kind)) || 'http_' + res.status;
      kind = j && j.kind ? j.kind : null;
      if (analysis && j) {
        if (j.analysis_saved === true) aNote = 'saved';
        else if (j.analysis_saved === false) aNote = 'not_saved: ' + String(j.analysis_error || '').slice(0, 200);
      } else if (analysis) aNote = 'sent';
      if (res.status === 200 || res.status === 201) status = 'ok';
      else if ([400, 401, 403, 410].includes(res.status)) status = 'stop';      // 直さないと通らない。送り直さない
      else retry = Math.max(30, Number((j && j.retry_after) || res.headers.get('Retry-After') || 60));
    } catch (e) {
      code = 'network';
    }
    const tries = ((st && st.tries) || 0) + 1;
    if (status === 'retry' && tries >= 8) status = 'stop';
    if (aNote && aNote !== 'saved') console.log('rehab analysis', eid, aNote);
    await env.DB.prepare('INSERT OR REPLACE INTO wp_rehab (event_id, page_id, race_date, race_no, venue, text, status, code, kind, tries, next_at, sent_at, analysis_note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(eid, r.page_id, r.race_date, r.race_no, text.split('\n')[0].replace(/\d+$/, ''), text, status, code, kind, tries, status === 'retry' ? t + retry : null, t, aNote).run();
  }
}

// 管理画面：オン・オフと、今日送ったもの
export async function rehabStatus(env) {
  await ensure(env);
  const on = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'rehab_on'").first();
  const rows = (await env.DB.prepare('SELECT event_id, race_date, race_no, venue, status, code, kind, tries, sent_at, analysis_note FROM wp_rehab WHERE race_date >= ? ORDER BY sent_at DESC LIMIT 60').bind(jstDate(now() - 86400)).all()).results;
  const today = jstDate();
  const tr = rows.filter((r) => r.race_date === today && r.status === 'ok');
  const sum = { sent: tr.length, saved: tr.filter((r) => r.analysis_note === 'saved').length, judged: tr.filter((r) => r.analysis_note).length };
  return { ok: true, on: !!(on && on.value === '1'), token: !!env.REHAB_HOOK_TOKEN, rows, today: sum };
}
