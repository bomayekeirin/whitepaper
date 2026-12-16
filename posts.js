// ホワイトペーパー posts.js 第2版（2026-12-09）  ※第2版：時事・開催のポストは、届いた日の 23:59（日本時間）までで消す（翌日に古い情報を使わないため。ボンバイエ指示）
// X に出すポストの置き場。文面はリトル（lhh）が作り、POST /api/hook/posts で送ってくる（3時間おきに10本の想定）。
// 管理画面「ポスト」でカテゴリごとに並べ、コピーして X に貼る。こちらは文面に手を加えない（字数の確認だけ）。
//   カテゴリ：keirin_general（競輪総合）・boat_general（ボート総合）・keirin_news（競輪時事）・boat_news（ボート時事）・keirin_meeting（競輪開催）・boat_meeting（ボート開催）
//   字数：X の数え方（日本語などは1字＝2、英数字・記号の多くは1、URL は23）で2000まで（2026-12-14：ブルーバッジの長文投稿に合わせて280→2000）
const now = () => Math.floor(Date.now() / 1000);

export const POST_CATEGORIES = {
  keirin_general: '競輪総合', boat_general: 'ボート総合', keirin_news: '競輪時事', boat_news: 'ボート時事', keirin_meeting: '競輪開催', boat_meeting: 'ボート開催',
};
export const POST_LIMIT = 2000;

export const POSTS_SCHEMA = [
  // status：new（未使用）／copied（コピーした）／discarded（使わない）
  `CREATE TABLE IF NOT EXISTS wp_posts ( id INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT UNIQUE, category TEXT NOT NULL, text TEXT NOT NULL, weight INTEGER NOT NULL,
     page_id TEXT, batch TEXT, note TEXT, source TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at INTEGER NOT NULL, copied_at INTEGER, discarded_at INTEGER )`,
  `CREATE INDEX IF NOT EXISTS wp_posts_cat ON wp_posts (category, status, created_at)`,
];

// X の字数（twitter-text 第3版の重み：下の範囲は1、それ以外は2。URL は23）
const LIGHT = [[0, 4351], [8192, 8205], [8208, 8223], [8242, 8247]];
export function xWeight(text) {
  let w = 0;
  const s = String(text).replace(/https?:\/\/[^\s　]+/g, () => { w += 23; return ''; });
  for (const ch of s.normalize('NFC')) {
    const c = ch.codePointAt(0);
    w += LIGHT.some(([a, b]) => c >= a && c <= b) ? 1 : 2;
  }
  return w;
}

const EVENT_RE = /^[A-Za-z0-9._:-]{1,120}$/;

// 受け取り：{ batch?, posts: [{ event_id, category, text, page_id?, note? }] }（1回50本まで）
export async function savePosts(env, b, source) {
  const list = Array.isArray(b && b.posts) ? b.posts : null;
  if (!list || !list.length) return { ok: false, status: 400, code: 'posts_required' };
  if (list.length > 50) return { ok: false, status: 400, code: 'too_many', max: 50 };
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM wp_posts WHERE created_at > ?').bind(now() - 3600).first();
  if (recent && recent.n + list.length > 200) return { ok: false, status: 429, code: 'rate_limited' };
  const batch = b.batch == null ? null : String(b.batch).slice(0, 80);
  const results = [];
  const stmts = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i] || {};
    const eventId = String(p.event_id || '').trim();
    const text = String(p.text || '').replace(/\r\n?/g, '\n').trim();
    const cat = String(p.category || '');
    if (!EVENT_RE.test(eventId)) { results.push({ i, ok: false, code: 'bad_event_id' }); continue; }
    if (!POST_CATEGORIES[cat]) { results.push({ i, event_id: eventId, ok: false, code: 'bad_category', allowed: Object.keys(POST_CATEGORIES) }); continue; }
    if (!text) { results.push({ i, event_id: eventId, ok: false, code: 'text_required' }); continue; }
    const w = xWeight(text);
    if (w > POST_LIMIT) { results.push({ i, event_id: eventId, ok: false, code: 'too_long', weight: w, limit: POST_LIMIT }); continue; }
    const page = p.page_id == null || p.page_id === '' ? null : String(p.page_id).slice(0, 20);
    stmts.push(env.DB.prepare('INSERT OR IGNORE INTO wp_posts (event_id, category, text, weight, page_id, batch, note, source, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(eventId, cat, text, w, page, batch, p.note == null ? null : String(p.note).slice(0, 300), source, now()));
    results.push({ i, event_id: eventId, ok: true, weight: w });
  }
  let saved = 0;
  if (stmts.length) {
    const rs = await env.DB.batch(stmts);
    let k = 0;
    for (const r of results) {
      if (!r.ok) continue;
      const changed = rs[k++].meta.changes;
      if (!changed) r.duplicate = true; else saved++;
    }
  }
  return { ok: true, status: 201, saved, rejected: results.filter((r) => !r.ok).length, results };
}

export async function adminPosts(env, sp) {
  const cat = sp.get('category');
  const all = sp.get('all') === '1';
  const where = [], bind = [];
  if (cat && POST_CATEGORIES[cat]) { where.push('category = ?'); bind.push(cat); }
  where.push(all ? "status != 'discarded'" : "status = 'new'");
  // 2026-12-16：管理画面には今日（日本時間）届いた分だけ出す（前の日の分は浩市の履歴 /api/little/posts には残る）
  const day0 = Math.floor((Date.now() / 1000 + 9 * 3600) / 86400) * 86400 - 9 * 3600;
  where.push('created_at >= ?'); bind.push(day0);
  const rows = (await env.DB.prepare(`SELECT id, category, text, weight, page_id, batch, note, source, status, created_at, copied_at FROM wp_posts WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT 200`).bind(...bind).all()).results;
  const counts = (await env.DB.prepare("SELECT category, SUM(status = 'new') AS new, SUM(status = 'copied') AS copied, MAX(created_at) AS last FROM wp_posts WHERE created_at >= ? GROUP BY category").bind(day0).all()).results;
  const last = await env.DB.prepare("SELECT MAX(created_at) AS t FROM wp_posts WHERE source = 'hook'").first();
  return { ok: true, categories: POST_CATEGORIES, limit: POST_LIMIT, counts, last_received: last ? last.t : null, posts: rows };
}

export async function adminPostAction(env, id, action) {
  const t = now();
  const sql = { copied: "UPDATE wp_posts SET status = 'copied', copied_at = COALESCE(copied_at, ?) WHERE id = ?",
    discard: "UPDATE wp_posts SET status = 'discarded', discarded_at = ? WHERE id = ?",
    restore: "UPDATE wp_posts SET status = 'new', copied_at = NULL, discarded_at = NULL WHERE id = ? AND ? > 0" }[action];
  if (!sql) return { ok: false, code: 'bad_action' };
  const r = action === 'restore' ? await env.DB.prepare(sql).bind(id, t).run() : await env.DB.prepare(sql).bind(t, id).run();
  return { ok: true, changed: r.meta.changes };
}

// リトルが重なりを避けるために読む：直近のポスト（使ったかどうかも）
export async function littlePosts(env, sp) {
  const days = Math.min(Math.max(Number(sp.get('days')) || 3, 1), 14);
  const rows = (await env.DB.prepare('SELECT event_id, category, text, page_id, status, created_at, copied_at FROM wp_posts WHERE created_at > ? ORDER BY created_at DESC LIMIT 500')
    .bind(now() - days * 86400).all()).results;
  return { ok: true, categories: POST_CATEGORIES, limit: POST_LIMIT, days, count: rows.length, posts: rows,
    notes: { status: 'new＝まだ使っていない、copied＝運営者がコピーした（X に出した可能性が高い）、discarded＝使わないにした', weight: 'X の数え方。日本語は1字＝2、英数字の多くは1、URL は23。2000まで' } };
}

// 第2版：時事（keirin_news・boat_news）と開催（keirin_meeting・boat_meeting）は、届いた日の終わり（日本時間 0:00 になったら）に消す。総合は残す
//   その日限りの中身で、翌日以降に残ると古い情報（開幕日・何日目のずれなど）を誤って使う恐れがあるため（2026-12-09 ボンバイエ指示）
export const DAILY_CATEGORIES = ['keirin_news', 'boat_news', 'keirin_meeting', 'boat_meeting'];
export async function prunePosts(env) {
  const t = now();
  const todayStart = Math.floor(Date.parse(new Date((t + 9 * 3600) * 1000).toISOString().slice(0, 10) + 'T00:00:00+09:00') / 1000);
  const r = await env.DB.prepare(`DELETE FROM wp_posts WHERE category IN (${DAILY_CATEGORIES.map(() => '?').join(',')}) AND created_at < ?`).bind(...DAILY_CATEGORIES, todayStart).run();
  return r.meta.changes;
}
