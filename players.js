// ホワイトペーパー players.js 第1版（2026-12-09）
// 開催ページの冒頭（バンク情報の下）に置く「出場選手」。競輪だけ。AI は使わない。
//   選手：その開催の出走表（keirin_entries）に載った選手。全レースで欠場の選手は除く
//   級：出たレースの級（WinTicket のレースの class「S級」「A級」「L級」。L級はガールズ）
//   競走得点：出走表の生データ（entry・player）から、名前に score か point を含む数値の項目（20〜150）を探して使う。
//     項目名は WinTicket の文書が無いため、見つけた名前を管理画面「取得」に出して確かめる（設定 keirin_score_key で固定できる）
//   並び：級ごとに競走得点の高い順（得点が無ければ出走表の順）

const CLASS_LABEL = { 'S級': 'S級', 'A級': 'A級', 'L級': 'ガールズ' };
const SCORE_RE = /"([A-Za-z]*(?:[Ss]core|[Pp]oint)[A-Za-z]*)":\s*(\d{2,3}(?:\.\d+)?)\b/g;

// 生データの文字列から、得点らしい項目の候補（名前→値）
export function scoreCandidates(raw) {
  const out = {};
  for (const m of String(raw || '').matchAll(SCORE_RE)) {
    const v = Number(m[2]);
    if (v >= 20 && v <= 150 && !(m[1] in out)) out[m[1]] = v;
  }
  return out;
}

function pickScore(raw, fixedKey) {
  const c = scoreCandidates(raw);
  if (fixedKey) return fixedKey in c ? { key: fixedKey, v: c[fixedKey] } : null;
  // 名前に race か average を含むものを優先
  const keys = Object.keys(c).sort((a, b) => (/race|average/i.test(b) ? 1 : 0) - (/race|average/i.test(a) ? 1 : 0));
  return keys.length ? { key: keys[0], v: c[keys[0]] } : null;
}

export async function playersBlock(env, page) {
  if (page.sport !== 'keirin') return null;
  const rows = (await env.DB.prepare(
    `SELECT e.player_id, e.name, e.absent, e.raw, e.race_date, e.race_no, e.car_no, r.race_json FROM keirin_entries e
       LEFT JOIN keirin_races r ON r.race_date = e.race_date AND r.venue_id = e.venue_id AND r.race_no = e.race_no
      WHERE e.venue_id = ? AND e.race_date >= ? AND e.race_date <= ? ORDER BY e.race_date, e.race_no, e.car_no`
  ).bind(page.venue_code, page.start_date, page.end_date).all()).results;
  if (!rows.length) return null;
  const fixed = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'keirin_score_key'").first();
  const fixedKey = fixed && fixed.value ? fixed.value : null;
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
