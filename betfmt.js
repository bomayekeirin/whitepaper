// ホワイトペーパー betfmt.js 第1版（2026-12-09）
// 買い目の圧縮表記（ほかの予想サービスと同じ形）。ボンバイエ指示（2026-12-09）
//   順番のある式（3連単・2連単）：フォーメーション「23-123-123」。各位置に入る番号を並べる（同じ番号の重なりは除く）
//     2頭の折り返し：3連単「1-2=3」（1-2-3 と 1-3-2）、「1=2-3」（1-2-3 と 2-1-3）。2連単「1=2」（1-2 と 2-1）
//   順番の無い式（3連複・2連複・ワイド）：「1=23=234」（各組は小さい順にした組の集まり）
//   単勝・複勝：番号を「/」で区切る
//   まとめられない組はそのまま（1-2-3）。まとまり同士は「 / 」で区切る
// まとめ方：残っている組から、各位置に番号を足していく形を探し（残りの組からはみ出す形は捨てる）、いちばん多くの組を含むまとまりから順に取る

const ORDERED = { trifecta: 3, exacta: 2 };
const UNORDERED = { trio: 3, quinella: 2, wide: 2 };

function expand(sets, ordered) {
  const out = new Set();
  const rec = (i, cur) => {
    if (i === sets.length) {
      if (new Set(cur).size !== cur.length) return;
      out.add((ordered ? cur : cur.slice().sort((a, b) => a - b)).join('-'));
      return;
    }
    for (const x of sets[i]) rec(i + 1, [...cur, x]);
  };
  rec(0, []);
  return out;
}

function score(g, ordered) {
  // 多くの組を含むものを優先。同じなら、順番のある式は折り返し（2つの位置が同じ番号の組）を、順番の無い式は位置の重なりが少ないものを優先
  const sets = g.sets;
  let bonus = 0;
  for (let i = 0; i < sets.length; i++) for (let k = i + 1; k < sets.length; k++) {
    const same = sets[i].size === sets[k].size && [...sets[i]].every((x) => sets[k].has(x));
    const overlap = [...sets[i]].some((x) => sets[k].has(x));
    if (ordered && same && sets[i].size > 1) bonus += 2;
    if (!ordered && overlap) bonus -= 1;
  }
  return g.e.size * 100 + bonus * 10 - sets.reduce((a, x) => a + x.size, 0);
}

function cover(combos, n, ordered) {
  const remain = new Set(combos);
  const digits = [...new Set(combos.flatMap((c) => c.split('-').map(Number)))].sort((a, b) => a - b);
  const groups = [];
  while (remain.size) {
    let best = null;
    for (const seed of remain) {
      // 番号を1つずつ足していく探索（足した結果が残りの組からはみ出さない形だけ。組の数が増えない足し方も途中経過として許す）
      const start = seed.split('-').map((x) => new Set([Number(x)]));
      const seen = new Set();
      const stack = [start];
      while (stack.length && seen.size < 1500) {
        const sets = stack.pop();
        const sig = sets.map((x) => [...x].sort().join('')).join('|');
        if (seen.has(sig)) continue;
        seen.add(sig);
        const e = expand(sets, ordered);
        let ok = e.size > 0;
        for (const c of e) if (!remain.has(c)) { ok = false; break; }
        if (!ok) continue;
        const g = { sets, e };
        if (!best || score(g, ordered) > score(best, ordered)) best = g;
        for (let i = 0; i < n; i++) for (const d of digits) if (!sets[i].has(d)) stack.push(sets.map((x, k) => (k === i ? new Set([...x, d]) : x)));
      }
    }
    for (const c of best.e) remain.delete(c);
    groups.push({ sets: best.sets.map((x) => [...x].sort((a, b) => a - b)), e: best.e });
  }
  return groups;
}

function label(sets, ordered) {
  const str = sets.map((s) => s.join(''));
  if (ordered && sets.length === 3) {
    const [a, b, c] = sets;
    if (a.length === 1 && b.length === 2 && c.length === 2 && b.join() === c.join()) return `${a[0]}-${b[0]}=${b[1]}`;
    if (c.length === 1 && a.length === 2 && b.length === 2 && a.join() === b.join()) return `${a[0]}=${a[1]}-${c[0]}`;
  }
  if (ordered && sets.length === 2) {
    const [a, b] = sets;
    if (a.length === 2 && b.length === 2 && a.join() === b.join()) return `${a[0]}=${a[1]}`;
  }
  return str.join(ordered ? '-' : '=');
}

// type：trifecta など、combos：["1-2-3", ...]（正規化済み）→ 表記の文字列
const memo = new Map();      // 同じ買い目の表記は覚えておく（ページを開くたびに探し直さない）
export function formatBets(type, combos) {
  const key = type + ':' + [...combos].sort().join(',');
  if (memo.has(key)) return memo.get(key);
  const out = formatBetsRaw(type, combos);
  if (memo.size > 2000) memo.clear();
  memo.set(key, out);
  return out;
}
function formatBetsRaw(type, combos) {
  const list = [...new Set(combos.filter(Boolean))];
  if (!list.length) return '';
  if (type === 'win' || type === 'place') return list.sort((a, b) => a - b).join(' / ');
  const n = ORDERED[type] || UNORDERED[type];
  if (!n) return list.join(' / ');
  const ordered = !!ORDERED[type];
  const norm = list.map((c) => (ordered ? c : c.split('-').map(Number).sort((a, b) => a - b).join('-'))).filter((c) => c.split('-').length === n);
  return cover(norm, n, ordered).sort((x, y) => y.e.size - x.e.size).map((g) => label(g.sets, ordered)).join(' / ');
}
