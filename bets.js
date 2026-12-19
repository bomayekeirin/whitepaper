// ホワイトペーパー bets.js 第6版（2026-12-19）  ※第6版：オッズカット廃止。同じ event_id の送り直しで買い目は置き換えない（code: locked。attrs は足す）  ※第5版（2026-12-16）：同じ event_id の送り直しで、締切前なら買い目・見送りを置き換える（replaced: true）  ※第4版（2026-12-09）  ※第4版：結果ページの返還艇（フライング等）を含む買い目は返還  ※第3版：ボートは競走成績（K）より先に、レースごとの結果ページの値（boat_live）でも照合  ※第2版（2026-12-08）  ※第2版：競輪の2車複・ワイドも照合（keirin-fetch.js 第4版で払戻を取る）。競輪の単勝・複勝は式が無いので受け付けない
// 買い目の記録・結果照合（的中判定）・累積の集計（構想書 5-1・5-2）。
//   入口：① lhh（リトル）からのフック POST /api/hook/bets（素材と同じトークン）② 管理画面からの手入力。どちらも同じ形で保存する。
//   買い目の各行に、生成時点の属性（pattern と attrs）を必ず持たせる。場・日次・グレード・帯・レース種別・級・車立て（艇数）はこちらで付ける。
//   照合：取得済みの結果（競輪＝keirin_results、ボート＝boat_results・boat_payouts）と突き合わせる。AI は使わない。
//     中止 → void（返還）。競輪の欠車・ボートの欠場／F／L を含む組 → void（返還）。
//     競輪の払戻は 3連単・3連複・2車単・2車複・ワイド（第2版）。第2版より前に取った結果には2車複・ワイドが無いため、その分は unsupported のまま
//   締切後に入った買い目は late=1（集計で外せる）。

const now = () => Math.floor(Date.now() / 1000);
const YMD = /^\d{4}-\d{2}-\d{2}$/;

export const BETS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wp_bets ( id INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT, page_id TEXT, sport TEXT NOT NULL, venue_code TEXT NOT NULL, venue_name TEXT, race_date TEXT NOT NULL, race_no INTEGER NOT NULL,
     day_no INTEGER, grade TEXT, slot TEXT, race_type TEXT, race_class TEXT, field_size INTEGER, pattern TEXT, attrs TEXT,
     bet_type TEXT NOT NULL, combo TEXT, stake INTEGER NOT NULL DEFAULT 100, source TEXT NOT NULL, late INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending', payout_yen INTEGER, return_yen INTEGER, popularity INTEGER, settled_at INTEGER )`,
  `CREATE INDEX IF NOT EXISTS idx_wp_bets_race ON wp_bets(sport, venue_code, race_date, race_no)`,
  `CREATE INDEX IF NOT EXISTS idx_wp_bets_status ON wp_bets(status)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_wp_bets_event ON wp_bets(event_id, bet_type, combo) WHERE event_id IS NOT NULL`,
];

// 式の名前（英名か日本語）→ 内部名・選ぶ数・順番の有無
const TYPES = {
  trifecta: { n: 3, ordered: true, ja: ['3連単'] }, trio: { n: 3, ordered: false, ja: ['3連複'] },
  exacta: { n: 2, ordered: true, ja: ['2連単', '2車単'] }, quinella: { n: 2, ordered: false, ja: ['2連複', '2車複'] },
  wide: { n: 2, ordered: false, ja: ['ワイド', '拡連複'] }, win: { n: 1, ordered: true, ja: ['単勝'] }, place: { n: 1, ordered: true, ja: ['複勝'] },
};
const KEIRIN_SETTLED = ['trifecta', 'trio', 'exacta', 'quinella', 'wide'];
export const BET_TYPE_JA = { trifecta: '3連単', trio: '3連複', exacta: '2連単', quinella: '2連複', wide: 'ワイド', win: '単勝', place: '複勝', skip: '見送り' };

function typeOf(s) {
  const t = String(s || '').trim();
  if (TYPES[t]) return t;
  for (const [k, v] of Object.entries(TYPES)) if (v.ja.includes(t)) return k;
  if (t === 'skip' || t === '見送り') return 'skip';
  return null;
}
// 組番を正規化（"1-2-3" "1=2=3" "1→2→3" "1 2 3" など）。順番の無い式は小さい順
export function normCombo(type, combo, maxNo) {
  const T = TYPES[type];
  if (!T) return null;
  const nums = String(combo || '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).split(/[^0-9]+/).filter(Boolean).map(Number);
  if (nums.length !== T.n || nums.some((x) => !(x >= 1 && x <= maxNo)) || new Set(nums).size !== nums.length) return null;
  return (T.ordered ? nums : nums.slice().sort((a, b) => a - b)).join('-');
}

// レースの属性（取得済みのデータから）
async function raceAttrs(env, sport, venue, date, raceNo) {
  if (sport === 'keirin') {
    const r = await env.DB.prepare('SELECT race_json, close_at, start_at FROM keirin_races WHERE race_date = ? AND venue_id = ? AND race_no = ?').bind(date, venue, raceNo).first();
    let rj = {};
    try { rj = r && r.race_json ? JSON.parse(r.race_json) : {}; } catch (e) { rj = {}; }
    const es = (await env.DB.prepare('SELECT class, absent FROM keirin_entries WHERE race_date = ? AND venue_id = ? AND race_no = ?').bind(date, venue, raceNo).all()).results;
    const cls = {};
    for (const e of es) if (e.class != null) cls[e.class] = (cls[e.class] || 0) + 1;
    const top = Object.entries(cls).sort((a, b) => b[1] - a[1])[0];
    return { race_type: rj.raceType3 || rj.name || null, race_class: top ? String(top[0]) : null, field_size: es.length ? es.filter((e) => !e.absent).length : null, close_at: r ? (r.close_at || r.start_at) : null };
  }
  const r = await env.DB.prepare('SELECT race_type, deadline FROM boat_races WHERE race_date = ? AND jcd = ? AND race_no = ?').bind(date, venue, raceNo).first();
  const n = await env.DB.prepare('SELECT COUNT(*) AS n, GROUP_CONCAT(DISTINCT class) AS cls FROM boat_entries WHERE race_date = ? AND jcd = ? AND race_no = ?').bind(date, venue, raceNo).first();
  return { race_type: r ? r.race_type : null, race_class: n && n.cls ? n.cls : null, field_size: n && n.n ? n.n : null, close_at: r && r.deadline ? Math.floor(Date.parse(`${date}T${r.deadline}:00+09:00`) / 1000) : null };
}

// ---------------------------------------------------------------------
// 記録（フック・管理画面の共通）
//   { event_id?, page_id? | (sport, venue_code), race_date, race_no, pattern?, attrs?, bets:[{type, combo, stake?}] | skip:true }
// ---------------------------------------------------------------------
export async function addBets(env, b, source) {
  if (!b || typeof b !== 'object') return { ok: false, code: 'bad_json' };
  let page = null;
  if (b.page_id) {
    page = await env.DB.prepare('SELECT * FROM wp_pages WHERE id = ?').bind(String(b.page_id)).first();
    if (!page) return { ok: false, code: 'page_not_found' };
  }
  const sport = page ? page.sport : (b.sport === 'boat' ? 'boat' : b.sport === 'keirin' ? 'keirin' : null);
  const venue = page ? page.venue_code : (b.venue_code ? String(b.venue_code) : null);
  const date = String(b.race_date || '');
  const raceNo = Number(b.race_no);
  if (!sport) return { ok: false, code: 'bad_sport', field: 'sport' };
  if (!venue) return { ok: false, code: 'bad_venue', field: 'venue_code' };
  if (!YMD.test(date)) return { ok: false, code: 'bad_race_date', field: 'race_date' };
  if (!(raceNo >= 1 && raceNo <= 12)) return { ok: false, code: 'bad_race_no', field: 'race_no' };
  if (!page) page = await env.DB.prepare('SELECT * FROM wp_pages WHERE sport = ? AND venue_code = ? AND start_date <= ? AND end_date >= ? ORDER BY start_date DESC').bind(sport, venue, date, date).first();
  const eventId = b.event_id == null ? null : String(b.event_id).slice(0, 100);
  const pattern = b.pattern == null ? null : String(b.pattern).slice(0, 80);
  let attrs = null;
  if (b.attrs && typeof b.attrs === 'object' && !Array.isArray(b.attrs)) { attrs = JSON.stringify(b.attrs); if (attrs.length > 4000) return { ok: false, code: 'attrs_too_large' }; }
  const maxNo = sport === 'boat' ? 6 : 9;
  const rows = [];
  if (b.skip) rows.push({ type: 'skip', combo: null, stake: 0 });
  for (const x of Array.isArray(b.bets) ? b.bets.slice(0, 300) : []) {
    const type = typeOf(x && x.type);
    if (!type || type === 'skip') return { ok: false, code: 'bad_type', value: x && x.type, allowed: Object.keys(TYPES) };
    if (sport === 'keirin' && (type === 'win' || type === 'place')) return { ok: false, code: 'bad_type', value: x.type, note: '競輪に単勝・複勝は無い' };
    const combo = normCombo(type, x.combo, maxNo);
    if (!combo) return { ok: false, code: 'bad_combo', value: x.combo, type };
    const stake = x.stake == null ? 100 : Math.floor(Number(x.stake));
    if (!(stake >= 100 && stake <= 1000000 && stake % 100 === 0)) return { ok: false, code: 'bad_stake', value: x.stake };
    rows.push({ type, combo, stake });
  }
  if (!rows.length) return { ok: false, code: 'no_bets' };
  const ra = await raceAttrs(env, sport, venue, date, raceNo);
  const t = now();
  const closed = !!(ra.close_at && t > ra.close_at);
  const dayNo = page ? Math.round((Date.parse(date) - Date.parse(page.start_date)) / 86400000) + 1 : null;
  const ins = (r, at, lateV) => env.DB.prepare(
    `INSERT OR IGNORE INTO wp_bets (event_id, page_id, sport, venue_code, venue_name, race_date, race_no, day_no, grade, slot, race_type, race_class, field_size, pattern, attrs, bet_type, combo, stake, source, late, created_at, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(eventId, page ? page.id : null, sport, venue, page ? page.venue_name : null, date, raceNo, dayNo, page ? page.grade : null, page ? page.slot : null,
    ra.race_type, ra.race_class, ra.field_size, pattern, at, r.type, r.combo, r.stake, source, lateV, t, r.type === 'skip' ? 'skip' : (sport === 'keirin' && !KEIRIN_SETTLED.includes(r.type) ? 'unsupported' : 'pending'));
  if (eventId) {
    const old = (await env.DB.prepare('SELECT bet_type, combo, stake, attrs, status FROM wp_bets WHERE event_id = ?').bind(eventId).all()).results || [];
    if (old.length) {
      // 2026-12-13：同じ event_id の送り直しに attrs があれば、前の行の attrs に足す（荒気配の出し直し）
      // 2026-12-16：同じ event_id の送り直しで買い目（見送りを含む）が違えば、締切前に限り置き換える（締切10分前のオッズカット）。attrs は前のものに足す
      const sig = (xs) => xs.map((x) => (x.type || x.bet_type) + '|' + (x.combo || '') + '|' + x.stake).sort().join(',');
      let prevA = {}; try { prevA = JSON.parse(old[0].attrs || '{}') || {}; } catch (e) { prevA = {}; }
      const mergedA = attrs ? JSON.stringify(Object.assign({}, prevA, JSON.parse(attrs))) : (old[0].attrs || null);
      if (sig(rows) === sig(old)) {
        if (attrs) {
          await env.DB.prepare("UPDATE wp_bets SET attrs = json_patch(COALESCE(attrs, '{}'), ?) WHERE event_id = ?").bind(attrs, eventId).run();
          return { ok: true, duplicate: true, replaced: false, count: old.length, attrs_merged: true };
        }
        return { ok: true, duplicate: true, replaced: false, count: old.length };
      }
      // 2026-12-19（浩市・ボンバイエ：オッズカット廃止）：買い目は生成したときに確定し、締切前でも置き換えない。attrs だけ足す
      if (attrs) await env.DB.prepare("UPDATE wp_bets SET attrs = json_patch(COALESCE(attrs, '{}'), ?) WHERE event_id = ?").bind(attrs, eventId).run();
      return { ok: false, duplicate: true, replaced: false, code: 'locked', note: '買い目は最初に受け取ったもので確定（置き換えない）', count: old.length, attrs_merged: !!attrs };
      if (closed) return { ok: false, duplicate: true, replaced: false, code: 'closed', note: '締切後は買い目を置き換えない（前の買い目のまま）', count: old.length };
      if (old.some((o) => !['pending', 'skip', 'unsupported'].includes(o.status))) return { ok: false, duplicate: true, replaced: false, code: 'settled', count: old.length };
      await env.DB.batch([env.DB.prepare('DELETE FROM wp_bets WHERE event_id = ?').bind(eventId), ...rows.map((r) => ins(r, mergedA, 0))]);
      return { ok: true, duplicate: true, replaced: true, count: rows.length, prev_count: old.length, skip: rows.every((r) => r.type === 'skip'), attrs_merged: !!attrs, page_id: page ? page.id : null };
    }
  }
  const late = closed ? 1 : 0;
  await env.DB.batch(rows.map((r) => ins(r, attrs, late)));
  return { ok: true, duplicate: false, count: rows.length, late: !!late, page_id: page ? page.id : null };
}

// ---------------------------------------------------------------------
// 照合（定期実行）
// ---------------------------------------------------------------------
function judge(bet, wins, voidNos, cancelled) {
  if (cancelled) return { status: 'void', payout: null, ret: bet.stake, pop: null };
  const nums = bet.combo.split('-').map(Number);
  if (nums.some((n) => voidNos.includes(n))) return { status: 'void', payout: null, ret: bet.stake, pop: null };
  const w = wins.find((x) => x.combination === bet.combo);
  if (w) return { status: 'hit', payout: w.payout_yen, ret: Math.floor(w.payout_yen * bet.stake / 100), pop: w.popularity == null ? null : w.popularity };
  return { status: 'miss', payout: null, ret: 0, pop: null };
}

export async function settleTick(env) {
  const pend = (await env.DB.prepare("SELECT DISTINCT sport, venue_code, race_date, race_no FROM wp_bets WHERE status = 'pending' ORDER BY race_date, race_no LIMIT 40").all()).results;
  const t = now();
  for (const k of pend) {
    let wins = [], voidNos = [], cancelled = false, ready = false, have = null;
    if (k.sport === 'keirin') {
      const r = await env.DB.prepare('SELECT * FROM keirin_results WHERE race_date = ? AND venue_id = ? AND race_no = ?').bind(k.race_date, k.venue_code, k.race_no).first();
      if (!r) continue;
      ready = true;
      cancelled = r.status === 'cancelled';
      try { voidNos = JSON.parse(r.scratched_json || '[]'); } catch (e) { voidNos = []; }
      let p = {};
      try { p = JSON.parse(r.payouts_json || '{}') || {}; } catch (e) { p = {}; }
      have = new Set(Object.keys(p));      // 払戻を取っている式（無い式は照合しない）
      for (const [bt, list] of Object.entries(p)) for (const x of list || []) wins.push({ bet_type: bt, combination: x.combination, payout_yen: x.payout_yen, popularity: x.popularity });
    } else {
      let r = await env.DB.prepare('SELECT status FROM boat_races WHERE race_date = ? AND jcd = ? AND race_no = ?').bind(k.race_date, k.venue_code, k.race_no).first();
      // 第3版：競走成績（K）がまだのときは、レースごとの結果ページから取った boat_live を使う（boat-result.js）
      if (!r || r.status === 'scheduled') {
        const lv = await env.DB.prepare("SELECT status, order_json, payouts_json, void_json FROM boat_live WHERE race_date = ? AND jcd = ? AND race_no = ? AND status IN ('done','partial','cancelled')").bind(k.race_date, k.venue_code, k.race_no).first().catch(() => null);
        if (!lv) continue;
        cancelled = lv.status === 'cancelled';
        let pays = [], order = [];
        try { pays = JSON.parse(lv.payouts_json || '[]') || []; order = JSON.parse(lv.order_json || '[]') || []; } catch (e) { /* 読めなければ空 */ }
        if (!cancelled && !pays.length) continue;
        ready = true;
        wins = pays;
        voidNos = order.filter((o) => !o.pos && /[ＦＬ欠FL]/.test(o.mark || '')).map((o) => o.lane);
        try { for (const n of JSON.parse(lv.void_json || '[]')) if (!voidNos.includes(n)) voidNos.push(n); } catch (e) { /* なし */ }   // 第4版：結果ページの「返還」の艇
      }
      if (ready) { /* boat_live で照合 */ } else {
      cancelled = r.status === 'cancelled';
      const pays = (await env.DB.prepare('SELECT bet_type, combination, payout_yen, popularity FROM boat_payouts WHERE race_date = ? AND jcd = ? AND race_no = ? AND combination IS NOT NULL').bind(k.race_date, k.venue_code, k.race_no).all()).results;
      if (!cancelled && !pays.length) continue;      // 払戻がまだ入っていない
      ready = true;
      wins = pays;
      voidNos = (await env.DB.prepare("SELECT lane FROM boat_results WHERE race_date = ? AND jcd = ? AND race_no = ? AND status IN ('absent','flying','late')").bind(k.race_date, k.venue_code, k.race_no).all()).results.map((x) => x.lane);
      }
    }
    if (!ready) continue;
    const bets = (await env.DB.prepare("SELECT * FROM wp_bets WHERE status = 'pending' AND sport = ? AND venue_code = ? AND race_date = ? AND race_no = ?").bind(k.sport, k.venue_code, k.race_date, k.race_no).all()).results;
    const ra = await raceAttrs(env, k.sport, k.venue_code, k.race_date, k.race_no);
    const stmts = bets.map((b) => {
      if (have && !cancelled && !have.has(b.bet_type)) return env.DB.prepare("UPDATE wp_bets SET status = 'unsupported', settled_at = ? WHERE id = ?").bind(t, b.id);
      const j = judge(b, wins.filter((w) => w.bet_type === b.bet_type), voidNos, cancelled);
      return env.DB.prepare('UPDATE wp_bets SET status = ?, payout_yen = ?, return_yen = ?, popularity = ?, settled_at = ?, race_type = COALESCE(race_type, ?), race_class = COALESCE(race_class, ?), field_size = COALESCE(field_size, ?) WHERE id = ?')
        .bind(j.status, j.payout, j.ret, j.pop, t, ra.race_type, ra.race_class, ra.field_size, b.id);
    });
    if (stmts.length) await env.DB.batch(stmts);
  }
}

// ---------------------------------------------------------------------
// 参照と集計（管理画面）
// ---------------------------------------------------------------------
export async function listBets(env, pageId) {
  return (await env.DB.prepare('SELECT * FROM wp_bets WHERE page_id = ? ORDER BY race_date, race_no, id').bind(pageId).all()).results;
}

// 集計の切り口。attr:キー で attrs の任意の項目
const GROUPS = {
  sport: 'sport', venue: 'venue_name', day_no: 'day_no', grade: 'grade', slot: 'slot', race_type: 'race_type', race_class: 'race_class',
  field_size: 'field_size', pattern: 'pattern', bet_type: 'bet_type', month: 'substr(race_date,1,7)', date: 'race_date', source: 'source', page: 'page_id',
};
export async function betStats(env, q) {
  const groups = String(q.group || 'venue').split(',').map((g) => g.trim()).filter(Boolean).slice(0, 3);
  const exprs = [];
  for (const g of groups) {
    if (GROUPS[g]) exprs.push(GROUPS[g]);
    else if (/^attr:[A-Za-z0-9_]{1,30}$/.test(g)) exprs.push(`json_extract(attrs, '$.${g.slice(5)}')`);
    else return { ok: false, code: 'bad_group', value: g, allowed: Object.keys(GROUPS).concat(['attr:キー']) };
  }
  const where = ["status IN ('hit','miss','void')"], binds = [];
  if (q.sport === 'keirin' || q.sport === 'boat') { where.push('sport = ?'); binds.push(q.sport); }
  if (YMD.test(q.from || '')) { where.push('race_date >= ?'); binds.push(q.from); }
  if (YMD.test(q.to || '')) { where.push('race_date <= ?'); binds.push(q.to); }
  if (q.include_late !== '1') where.push('late = 0');
  if (q.pattern) { where.push('pattern = ?'); binds.push(String(q.pattern)); }
  if (q.bet_type && TYPES[q.bet_type]) { where.push('bet_type = ?'); binds.push(q.bet_type); }
  const sel = exprs.map((e, i) => `${e} AS g${i}`).join(', ');
  const sql = `SELECT ${sel}, COUNT(*) AS bets, SUM(CASE WHEN status = 'hit' THEN 1 ELSE 0 END) AS hits, SUM(CASE WHEN status = 'void' THEN 1 ELSE 0 END) AS voids,
      COUNT(DISTINCT sport || venue_code || race_date || race_no) AS races,
      COUNT(DISTINCT CASE WHEN status = 'hit' THEN sport || venue_code || race_date || race_no END) AS hit_races,
      SUM(CASE WHEN status = 'void' THEN 0 ELSE stake END) AS stake, SUM(CASE WHEN status = 'void' THEN 0 ELSE return_yen END) AS ret, MAX(payout_yen) AS max_payout
    FROM wp_bets WHERE ${where.join(' AND ')} GROUP BY ${exprs.map((_, i) => 'g' + i).join(', ')} ORDER BY ${exprs.map((_, i) => 'g' + i).join(', ')} LIMIT 500`;
  const rows = (await env.DB.prepare(sql).bind(...binds).all()).results.map((r) => ({
    keys: exprs.map((_, i) => r['g' + i]), bets: r.bets, hits: r.hits, voids: r.voids, races: r.races, hit_races: r.hit_races, stake: r.stake || 0, ret: r.ret || 0,
    hit_rate: r.races ? Math.round(r.hit_races / r.races * 1000) / 10 : null, roi: r.stake ? Math.round(r.ret / r.stake * 1000) / 10 : null, max_payout: r.max_payout,
  }));
  const skips = (await env.DB.prepare("SELECT COUNT(*) AS n FROM wp_bets WHERE status = 'skip'").first()).n;
  const waiting = (await env.DB.prepare("SELECT COUNT(*) AS n FROM wp_bets WHERE status IN ('pending','unsupported')").first()).n;
  return { ok: true, groups, rows, skips, waiting };
}

// 2026-12-10：成績の一覧（管理画面「成績」のいちばん上）。今日・今の開催・前日・前々日・全日程の5つ。開催ページごとの行と合計
export async function betSummary(env) {
  const jst = (ts) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
  const t = Math.floor(Date.now() / 1000), today = jst(t), y1 = jst(t - 86400), y2 = jst(t - 2 * 86400);
  const running = (await env.DB.prepare("SELECT id FROM wp_pages WHERE start_date <= ? AND end_date >= ?").bind(today, today).all()).results.map((r) => r.id);
  const base = `SELECT b.page_id, p.sport, p.venue_name, p.start_date, p.end_date, p.slot,
      COUNT(*) AS bets, COUNT(DISTINCT b.race_date || '|' || b.race_no) AS races,
      COUNT(DISTINCT CASE WHEN b.status = 'hit' THEN b.race_date || '|' || b.race_no END) AS hit_races,
      SUM(CASE WHEN b.status = 'void' THEN 0 ELSE b.stake END) AS stake, SUM(CASE WHEN b.status = 'void' THEN b.return_yen ELSE 0 END) AS void_ret,
      SUM(CASE WHEN b.status = 'void' THEN 0 ELSE b.return_yen END) AS ret, MAX(b.payout_yen) AS max_payout
    FROM wp_bets b LEFT JOIN wp_pages p ON p.id = b.page_id
    WHERE b.status IN ('hit','miss','void') AND b.late = 0`;
  const panel = async (label, where, binds) => {
    const rows = (await env.DB.prepare(`${base} ${where} GROUP BY b.page_id ORDER BY p.sport, p.slot, p.venue_name`).bind(...binds).all()).results.map((r) => ({
      page_id: r.page_id, title: r.sport ? (r.sport === 'boat' ? r.venue_name + '競艇' : r.venue_name + '競輪') : '（ページなし）', sport: r.sport, slot: r.slot, start_date: r.start_date, end_date: r.end_date,
      races: r.races, hit_races: r.hit_races, bets: r.bets, stake: r.stake || 0, ret: r.ret || 0, max_payout: r.max_payout || 0,
      hit_rate: r.races ? Math.round(r.hit_races / r.races * 1000) / 10 : null, roi: r.stake ? Math.round((r.ret || 0) / r.stake * 1000) / 10 : null }));
    const sum = rows.reduce((a, r) => ({ races: a.races + r.races, hit_races: a.hit_races + r.hit_races, bets: a.bets + r.bets, stake: a.stake + r.stake, ret: a.ret + r.ret, max_payout: Math.max(a.max_payout, r.max_payout) }), { races: 0, hit_races: 0, bets: 0, stake: 0, ret: 0, max_payout: 0 });
    sum.hit_rate = sum.races ? Math.round(sum.hit_races / sum.races * 1000) / 10 : null;
    sum.roi = sum.stake ? Math.round(sum.ret / sum.stake * 1000) / 10 : null;
    const pend = await env.DB.prepare(`SELECT COUNT(DISTINCT b.race_date || '|' || b.race_no || b.page_id) AS n FROM wp_bets b WHERE b.status = 'pending' AND b.late = 0 ${where.replace(/^AND/, 'AND')}`).bind(...binds).first();
    return { label, rows, sum, pending: pend ? pend.n : 0 };
  };
  const inRun = running.length ? `AND b.page_id IN (${running.map(() => '?').join(',')})` : 'AND 0';
  return {
    ok: true, today,
    panels: [
      await panel(`今日（${today.slice(5).replace('-', '/')}）`, 'AND b.race_date = ?', [today]),
      await panel('今の開催（全日程の累計）', inRun, running),
      await panel(`前日（${y1.slice(5).replace('-', '/')}）`, 'AND b.race_date = ?', [y1]),
      await panel(`前々日（${y2.slice(5).replace('-', '/')}）`, 'AND b.race_date = ?', [y2]),
      await panel('全日程', '', []),
    ],
  };
}
