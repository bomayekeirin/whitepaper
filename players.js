// ホワイトペーパー players.js 第5版（2026-12-09）  ※第5版：生データが切れていても racePoint を拾う  ※第4版：競走得点は record.racePoint をはじめから使う（ボンバイエ確認済み）。設定で別の項目に変えられる  ※旧：第3版（2026-12-09）  ※第3版：競走得点の候補を広げる（名前を問わず、小数のある 20〜150 の数値の項目。入れ子も）。本番の高知で score・point を含む項目が見つからず得点が出なかったため。管理画面で項目を選んで固定する  ※第2版：ボートも（級別 A1・A2・B1・B2 ごとに、名前の右に全国勝率。番組表の値）
// 開催ページの冒頭（バンク情報の下）に置く「出場選手」。競輪だけ。AI は使わない。
//   選手：その開催の出走表（keirin_entries）に載った選手。全レースで欠場の選手は除く
//   級：出たレースの級（WinTicket のレースの class「S級」「A級」「L級」。L級はガールズ）
//   競走得点：出走表の生データ（entry・player）から、名前に score か point を含む数値の項目（20〜150）を探して使う。
//     項目名は WinTicket の文書が無いため、見つけた名前を管理画面「取得」に出して確かめる（設定 keirin_score_key で固定できる）
//   並び：級ごとに競走得点の高い順（得点が無ければ出走表の順）

const CLASS_LABEL = { 'S級': 'S級', 'A級': 'A級', 'L級': 'ガールズ' };
// 生データ（JSON）の数値の項目を、入れ子は「親.子」の名前で平らにする（配列は [0] だけ）
function flat(o, pre, out, depth) {
  if (depth > 4 || o == null) return out;
  if (Array.isArray(o)) { if (o.length) flat(o[0], pre + '[0]', out, depth + 1); return out; }
  if (typeof o === 'object') { for (const [k, v] of Object.entries(o)) flat(v, pre ? pre + '.' + k : k, out, depth + 1); return out; }
  if (typeof o === 'number' || (typeof o === 'string' && /^\d{2,3}\.\d+$/.test(o))) out[pre] = Number(o);
  return out;
}
function parseRaw(raw) { try { return JSON.parse(raw); } catch (e) { return null; } }
// 得点らしい項目の候補（名前→値）：小数のある 20〜150 の数値。名前に score・point を含むものは整数でも候補
export function scoreCandidates(raw) {
  const j = parseRaw(raw);
  let all = j ? flat(j, '', {}, 0) : null;
  if (!all) {      // 生データは4000字で切って保存している（keirin-fetch.js 第6版まで）。読めないときは文字列から拾う
    all = {};
    for (const m of String(raw || '').matchAll(/"(\w+)":\s*"?(\d{2,3}(?:\.\d+)?)"?[,}]/g)) if (!(m[1] in all)) all[m[1]] = Number(m[2]);
  }
  const out = {};
  for (const [k, v] of Object.entries(all)) {
    if (!(v >= 20 && v <= 150)) continue;
    if (!Number.isInteger(v) || /score|point/i.test(k)) out[k] = v;
  }
  return out;
}

function pickScore(raw, fixedKey) {
  // 第5版：生データが途中で切れて JSON として読めないときは、"record":{ の後ろの racePoint を文字列から拾う
  if (fixedKey === 'record.racePoint' && !parseRaw(raw)) {
    const str = String(raw || '');
    const i = str.indexOf('"record":{');
    const m = i >= 0 ? /"racePoint":\s*"?(\d{2,3}(?:\.\d+)?)"?/.exec(str.slice(i, i + 3000)) : null;
    return m ? { key: fixedKey, v: Number(m[1]) } : null;
  }
  const c = scoreCandidates(raw);
  if (fixedKey) return fixedKey in c ? { key: fixedKey, v: c[fixedKey] } : null;
  // 固定していないときは、名前に score・point を含むものだけ自動で使う（それ以外は管理画面で選んでから）
  const keys = Object.keys(c).filter((k) => /score|point/i.test(k)).sort((a, b) => (/race|average/i.test(b) ? 1 : 0) - (/race|average/i.test(a) ? 1 : 0));
  return keys.length ? { key: keys[0], v: c[keys[0]] } : null;
}

// ボート：節の番組表（boat_entries）に載った選手。級別ごと、全国勝率の高い順
async function boatPlayers(env, page) {
  const rows = (await env.DB.prepare(
    `SELECT reg_no, name_b, class, nat_win_rate, MIN(race_date || printf('%02d', race_no) || lane) AS o FROM boat_entries
      WHERE jcd = ? AND race_date >= ? AND race_date <= ? GROUP BY reg_no ORDER BY o`
  ).bind(page.venue_code, page.start_date, page.end_date).all()).results;
  if (!rows.length) return null;
  const groups = [];
  for (const cls of ['A1', 'A2', 'B1', 'B2']) {
    const items = rows.filter((r) => r.class === cls).sort((a, b) => (b.nat_win_rate ?? -1) - (a.nat_win_rate ?? -1))
      .map((r) => ({ name: String(r.name_b || '').replace(/[\s　]+/g, ''), score: r.nat_win_rate }));
    if (items.length) groups.push({ label: cls, items });
  }
  const other = rows.filter((r) => !['A1', 'A2', 'B1', 'B2'].includes(r.class));
  if (other.length) groups.push({ label: '級別不明', items: other.map((r) => ({ name: String(r.name_b || '').replace(/[\s　]+/g, ''), score: r.nat_win_rate })) });
  return groups.length ? { title: '出場選手', groups, score_label: '全国勝率' } : null;
}

export async function playersBlock(env, page) {
  if (page.sport === 'boat') return boatPlayers(env, page);
  if (page.sport !== 'keirin') return null;
  const rows = (await env.DB.prepare(
    `SELECT e.player_id, e.name, e.absent, e.raw, e.race_date, e.race_no, e.car_no, r.race_json FROM keirin_entries e
       LEFT JOIN keirin_races r ON r.race_date = e.race_date AND r.venue_id = e.venue_id AND r.race_no = e.race_no
      WHERE e.venue_id = ? AND e.race_date >= ? AND e.race_date <= ? ORDER BY e.race_date, e.race_no, e.car_no`
  ).bind(page.venue_code, page.start_date, page.end_date).all()).results;
  if (!rows.length) return null;
  const fixed = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'keirin_score_key'").first();
  const fixedKey = fixed && fixed.value ? fixed.value : 'record.racePoint';   // 2026-12-09 ボンバイエ確認：racePoint が WinTicket の競走得点
  const by = new Map();
  let usedKey = null;
  for (const r of rows) {
    const id = r.player_id || r.name;
    if (!id || !r.name) continue;
    let cls = null;
    try { const rj = JSON.parse(r.race_json || 'null'); cls = rj && typeof rj.class === 'string' ? rj.class.trim() : null; } catch (e) { /* 読めないときは級なし */ }
    const sc = pickScore(r.raw, fixedKey);
    if (sc) usedKey = usedKey || sc.key;
    const p = by.get(id) || { name: r.name, cls: null, score: null, absentAll: true, order: by.size };
    if (!r.absent) p.absentAll = false;
    if (cls && !p.cls) p.cls = cls;
    if (sc && p.score == null) p.score = sc.v;
    by.set(id, p);
  }
  const list = [...by.values()].filter((p) => !p.absentAll);
  const groups = [];
  for (const [cls, label] of Object.entries(CLASS_LABEL)) {
    const items = list.filter((p) => p.cls === cls).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.order - b.order);
    if (items.length) groups.push({ label, items });
  }
  const other = list.filter((p) => !CLASS_LABEL[p.cls]);
  if (other.length) groups.push({ label: '級不明', items: other.sort((a, b) => a.order - b.order) });
  return groups.length ? { title: '出場選手', groups, score_key: usedKey } : null;
}
