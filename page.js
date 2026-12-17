// ホワイトペーパー page.js 第68版（2026-12-17）  ※第68版：ボートのライブ中継は全場 BOATCAST  ※第67版：ライブ中継の小窓を拡大縮小（scale）でなく実寸で描く（ページを縮めて見ているとき文字と映像がぼやけたため）  ※第66版：ボートのライブ中継で YouTube に中継が無いとき BOATCAST  ※第65版：選手ニュースに選手の写真と名前（players）  ※第64版：レースの区分（勝負・注目）と黒塗りの決まり（勝負は考察も全文、万気配のバーは結果まで、見送りは黒塗りなし）、万気配の答え合わせ  ※第63版：表示名を「万気配」に、帯の名前を 堅い／標準／万気配有／万気配大／万気配特大 に（旧名は読み替え）  ※第62版：荒気配のバー（考察と買い目の下、鍵の外）  ※第61版（2026-12-12）  ※第61版：開いた直後に文字が画面の上の真ん中に来るよう、表示の幅を紙の幅だけで決める  ※第60版（2026-12-11）  ※第60版：中継の窓はピンチ・ズーム・スクロールの途中は動かさず、止まってから元の大きさ・位置へ戻す。大きさは右下を動かしたときだけ変わる  ※第59版（2026-12-11）  ※第59版：ボタンは「ライブ中継 ▷」、上下は大見出しの真ん中に  ※第58版（2026-12-11）  ※第58版：ライブ中継のボタンの右端を下線の右端に揃える（見出しと重なるときは見出しのすぐ右）。中継の窓を画面に固定して毎フレーム位置を合わせ、スクロールでのカクつきを減らす  ※第57版（2026-12-11）  ※第57版：ライブ中継のボタンを大見出しのすぐ右に（大見出しが大きいと重なっていた）  ※第56版（2026-12-11）  ※第56版：今日の帯の大見出しの右に「ライブ中継 を見る ▷」、押すと動かせる窓で YouTube の中継  ※第55版（2026-12-11）  ※第55版：外れでも払戻（濃い灰色のバッジと黒字の額）  ※第54版（2026-12-11）  ※第54版：同じレースの結果の解説が2本以上あれば、いちばん新しい1本だけ出す  ※第53版（2026-12-11）  ※第53版：○×の高さをレース番号の字の真ん中より約1px上に  ※第52版（2026-12-10）  ※第52版：大見出し（黒い帯の見出し）の大きさの上限を、いちばん広い帯の幅で決める（第47版で行に分けてから、今日の帯が狭いと小さくなっていた）  ※第50版：バッジの中は「払戻」、額はバッジの右に朱色の文字で  ※第49版：外れの×を太線に  ※第48版：○×はレースの見出しの1行目の右、元の場所に的中の払戻を朱色の角丸に白字で  ※第47版：前の日の天気・ニュースはその日の帯と同じ行の左に  ※第46版：段への吸着を戻す（ボートのレースごとの行のセルも対象に）、効く範囲を広げる  ※第45版：競輪の帯は前の形（コメント2列→考察→結果）に戻す。コメントの見せ方（黒地のR・着順の四角）はそのまま  ※第44版：着順の案内と四角の列を px でそろえる（文字の大きさの違いでずれていた）  ※第43版：帯の列の位置を明示（結果一覧が左に来ていた）  ※第42版：着順の四角は競輪＝前の日すべて（間隔を詰める）、ボート＝前日だけ  ※第41版：帯の中をレースごとの行に（コメントと考察の見出しの高さをそろえる）、コメントのレース番号を黒地白字、前の日の着順の四角  ※第40版：選手コメントは本文と加筆分をまとめて車番順・同じ形で  ※第39版：開催の枠から（初日）などを外した  ※第38版：曜日とグレードの間にスペース  ※第37版：開催の枠「12/10(木)F2小田原競輪（初日）」「［モーニング］直近締切…」  ※第36版：開催の枠の「全○R」を外した  ※第35版：開催の枠の上端を今日の帯の見出しの上端に合わせる（倍率が変わっても）、枠線5px・文字20px、曜日、「直近締切」  ※第34版：帯の見出しを「12/10 G3 …」に、左の列の上に開催の枠  ※第33版：朱色の文字を一段太く（本文300→400、数字400→500）  ※第32版：朱色（［朱］、競走得点の上位5人、的中の払戻）、○×を少し右下へ  ※第31版：左の列は帯の中身と同じ高さから、前の日の天気・ニュース・コメントの見出しに日、終了分の見出しの文字は灰色、ヘッダーを上へ  ※第30版：帯の見出しを小さく（引き 約16px・寄り 23px）  ※第29版：的中の印を #D62B26 の図形に（○／二重丸 4,000円以上／三重丸 10,000円以上、払戻の合計で）  ※第28版：左の情報の列＋右の日ごとの帯（新しい日が上、黒い区切り線と見出し、見出しは倍率で大きさを変える）  ※第27版：返還艇・欠車と返還額を結果の行に、全部返還は×を付けない  ※第26版：競輪のコメントの右の列には大見出しを出さない、コメントのレース番号を18px  ※第25版：選手コメントはボート1列・競輪2列  ※第24版：「終了　結果 1-5-3 ×」、○×を18pxに  ※第23版：同じレースの考察は新しい1本だけ出す  ※第22版：的中の印は2行目の着順の右（的中なら払戻額も）、決まり手と買い目の下の払戻は出さない  ※第21版：考察と買い目のレースの見出しを2段に（「○R　S級 初日特選」太字・○R は20px／「投票締切 H:MM　終了　1-4-3 逃げ」）  ※第20版：締切後の取り消し線・「終了」・結果と払戻・的中の印（朱色の○／×）、1日の全レース後に「○月○日 初日 結果」の列、考察と買い目は1日分を1列に  ※第19版：情報の列の並び（水面・バンク情報→天気→出場選手→ニュース等）、選手コメントは単独の列、買い目の式の右に（○点）  ※第18版：考察と買い目・買い目の「○R」を 18px に（共通）  ※第17版：「（H:MM加筆済み）」は天気の行だけに付ける  ※第16版：考察の本文は太字にせず、本文に書かれた買い目の行は出さない  ※第15版：考察の見出しの全角数字・「レース」も読む  ※旧：第14版（2026-12-09）  ※第14版：考察と買い目をレースごとに組にし、その日の情報（コメント・天気・ニュース）の右の列から大見出し「考察と買い目」で並べる  ※第13版：買い目はレースごとに段を分け「○R 投票締切 H:MM」（○R と時刻は中太）、式ごとに1行で圧縮表記  ※第12版：記録した買い目（wp_bets）を日ごとの「買い目」として出す（解除前は黒塗り。中身は HTML に入れない）  ※第11版：前の版で作ったコメント記事の見出し（「選手コメント（前検日）」など）も新しい呼び方で出す  ※第10版：出場選手を3列に（得点の高い順に左上から下へ、次の列へ）  ※第9版：コンテンツの大見出し（バンク情報・出場選手・選手コメントなど）はいつも出し、大見出しだけ下線。選手コメントは大見出し「前検日選手コメント」等の下にレースごとの「1R」。競走得点の小数点以下をさらに小さく  ※第8版：バンク情報の下に「出場選手」（級ごとの中見出し、名前の右に競走得点を小さく、2列で縦に並べる）  ※第7版：冒頭に場の基本情報（バンク情報／水面情報。開くたびにその時点の値で作り、保存しない。ボンバイエ指示の統一事項）  ※第6版：①車番と選手名を少し太く（500。選手コメントの行は自動、ほかの記事は［太］…［／太］）②文字量が多いときは、開いた直後の引きを強くし、紙の周りの白い余白も見えるようにする（ボンバイエ指示）  ※第5版：ズームの吸着（読める倍率の近くで指を離すと、近い段が画面の中央に収まるよう横位置を合わせる）  ※第4版：書体を Noto Sans Mono（英数字）＋Noto Sans JP（日本語）に（「Noto Sans Mono JP」は配布されておらず読み込めていなかった）。og:image  ※第3版：加筆の行（行ごとに加筆時刻）  ※第2版：アイコンの指定
// 開催ページ（表のページ）の HTML を作る。白背景・文字だけ・等幅。
//   ・黒塗りの中身は、解除されていない人には HTML に入れない（長さだけ合わせた伏せ字を置く）
//   ・ページの変更は加筆だけ。記事ごとに、公開後に足したものは「H:MM（加筆済み）」を付ける
//   ・ズームを止める設定は入れない。開いた直後はキャンバス全体が画面に収まる（読めない大きさ）
//   ・ズームの吸着（第5版）：ブラウザの倍率はページ側から変えられないため、倍率は利用者のピンチ（またはダブルタップの標準の動き＝段の幅に合わせる）に任せ、
//     指を離して止まったとき、見えている幅が段の幅の0.7〜1.6倍なら、いちばん近い段が画面の中央に来るよう横だけ合わせる。縦は動かさない。
//     段から大きく外れている（段の幅の4割より遠い）ときは、段の間を移動中とみて合わせない

export const COL_W = 400;        // 段の幅（読める倍率でスマホの画面幅に合わせる。見本 v3 の値）
export const COL_GAP = 60;
export const PAD_X = 64;
const COLS_PER_ROW = 6;          // 1行に並べる段の数の上限（これを超えた日は下の行へ。横に伸びすぎるとズームが届かなくなるため）
const COL_MAX_H = 2600;          // 1段の高さの目安（px）。超えたら次の段へ

export const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 数字（レース番号・買い目・時刻など）は 400 の太さ。本文は 300
const numWrap = (s) => s.replace(/([0-9][0-9,.:\/=\-]*)(R?)/g, '<span class="n">$1$2</span>');

// 第6版：車番と選手名を少し太く。選手コメントの行は行頭の「車番 名前」を自動で、ほかの記事は［太］…［／太］で囲んだところ
// 前の版で保存したコメント記事の見出しの呼び方を、今の呼び方にそろえる
const COMMENT_NAME = { '選手コメント（前検日）': '前検日選手コメント', '前検日コメント': '前検日選手コメント', '選手コメント（前日のレース後）': '選手コメント' };
const EMPH_LEAD = /^(\d{1,2} [^（　<\n]+)/;
const emphLead = (html) => html.replace(EMPH_LEAD, '<b class="b">$1</b>');
const emphMark = (html) => html.replace(/［太］([\s\S]*?)［／太］/g, '<b class="b">$1</b>');
// 2026-12-10：［朱］…［／朱］は朱色（#D62B26）
const redMark = (html) => html.replace(/［朱］([\s\S]*?)［／朱］/g, '<span class="ver">$1</span>');

// 記事本文の書式：
//   ［黒］…［／黒］  … 黒塗り（解除前は中身を出さない）。中身は secrets に分けて持ち、本文には ⟦番号⟧ だけを置く
//   空行で段落を分ける。行頭が「＞」の行は選手コメントの引用（独立行）
//   ［太］…［／太］ … 少し太く（車番・選手名など）
// 第16版：考察の本文は太字にしない、本文に書かれた買い目の行は出さない（買い目は下の行に記録から出す）。2026-12-09 ボンバイエ指示
const BETLIKE = /^[\s　]*[0-9０-９][0-9０-９\-=＝ー－・,、／/\s　]*$/;
function predBody(body, sec) {
  return String(body || '').replace(/［太］|［／太］/g, '').split('\n').filter((line) => {
    if (BETLIKE.test(line)) return false;
    const only = line.replace(/⟦\d+⟧/g, '').trim();
    const ph = [...line.matchAll(/⟦(\d+)⟧/g)];
    if (ph.length && !only && ph.every((m) => BETLIKE.test(sec.get(Number(m[1])) ?? sec.get(m[1]) ?? ''))) return false;
    return true;
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
// 第29版（2026-12-10 ボンバイエ決定）：的中の印。色は #D62B26。払戻の合計で、4,000円未満＝○（太い輪）、4,000円以上＝二重丸（同じ太さの輪2本）、10,000円以上＝三重丸（輪2本と中の点）
const HIT_C = '#D62B26';
function hitMark(yenSum) {
  const ring = (r, w) => `<circle cx="10" cy="10" r="${r}" fill="none" stroke="${HIT_C}" stroke-width="${w}"/>`;
  const inner = yenSum >= 10000 ? ring(8.9, 2.2) + ring(4.9, 2) + `<circle cx="10" cy="10" r="2.2" fill="${HIT_C}"/>`
    : yenSum >= 4000 ? ring(9, 2) + ring(4.8, 2) : ring(8.9, 2.2);
  return `<svg class="hm" width="20" height="20" viewBox="0 0 20 20" aria-label="的中">${inner}</svg>`;
}
// 第49版：外れの×を太線の図形に（ボンバイエ指示・共通）
function missMark() {
  return '<svg class="hm mx" width="20" height="20" viewBox="0 0 20 20" aria-label="外れ"><path d="M4.2 4.2L15.8 15.8M15.8 4.2L4.2 15.8" stroke="#111" stroke-width="2.6" stroke-linecap="round"/></svg>';
}
export function renderBody(body, secrets, unlocked, kind) {
  const paras = String(body || '').split(/\n{2,}/);
  return paras.map((p) => {
    const quote = /^＞/.test(p);
    let html = esc(quote ? p.replace(/^＞\s*/, '') : p);
    if (kind === 'comment' && quote) html = emphLead(html);
    html = redMark(emphMark(html)).replace(/\n/g, '<br>');
    html = numWrap(html);
    html = html.replace(/⟦<span class="n">(\d+)<\/span>⟧|⟦(\d+)⟧/g, (m, a, b) => {
      const idx = Number(a || b);
      const t = secrets.get(idx) || '';
      if (unlocked) return '<span class="open">' + numWrap(esc(t)) + '</span>';
      // 伏せ字：中身と同じ文字数の全角スペースを黒く塗る（中身は送らない）
      const w = [...t].reduce((n, ch) => n + (/[ -~]/.test(ch) ? 1 : 2), 0);
      return '<span class="redact">' + '&nbsp;'.repeat(Math.max(4, w)) + '</span>';
    });
    return quote ? `<p class="q">${html}</p>` : `<p>${html}</p>`;
  }).join('');
}

// 記事の高さの見積もり（段に振り分けるため）。全角1字＝14px、半角＝7px、行の高さ 27px
function estimateHeight(a, lineCount = 0) {
  const perLine = COL_W;
  let h = a.title ? 48 : 0;
  for (const para of String(a.body || '').split(/\n{2,}/)) {
    for (const line of para.split('\n')) {
      const w = [...line].reduce((n, ch) => n + (/[ -~]/.test(ch) ? 7 : 14), 0);
      h += Math.max(1, Math.ceil(w / perLine)) * 27;
    }
    h += 13;
  }
  return h + lineCount * 54 + 52;
}

// 記事を日ごとに段へ流し込む。日の区画は左から右へ、行があふれたら下の行へ
function layout(articles, days, lines, sport) {
  const groups = [];
  for (let d = 0; d <= days; d++) {
    // 第19版（ボンバイエ指示・共通）：情報の列は 水面情報／バンク情報 → 天気 → 出場選手 → ニュースなど。選手コメントは別の列に単独。その後に考察と買い目
    const day = articles.filter((a) => a.day_no === d && !a.pred);
    const rank = (a) => (a.kind === 'venue' ? 0 : a.kind === 'weather' ? 1 : a.kind === 'players' ? 2 : 3);
    const list = day.filter((a) => a.kind !== 'comment').map((a, i) => [a, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map((x) => x[0]);
    const cmt = day.filter((a) => a.kind === 'comment');
    const pred = articles.filter((a) => a.day_no === d && a.pred && !a.resday);
    const resd = articles.filter((a) => a.day_no === d && a.resday);
    if (!list.length && !cmt.length && !pred.length && !resd.length) continue;
    const cols = [];
    for (const stream of [list, cmt, pred, resd]) {
      if (!stream.length) continue;
      cols.push([]);
      let h = 0;
      // 第25版：選手コメントはボートは1列、競輪は2列（高さを半分ずつ。縦に長くなってよい）（ボンバイエ指示）
      const hs = stream.map((a) => estimateHeight(a, (lines.get(a.id) || []).length));
      const half = hs.reduce((x, y) => x + y, 0) / 2;
      let acc = 0, split = false;
      for (const [i, a] of stream.entries()) {
        const ah = hs[i];
        if (stream === cmt) {
          if (sport === 'keirin' && !split && acc > 0 && acc + ah / 2 > half) { cols.push([]); split = true; }
          if (split) a.cont = true;      // 右の列：大見出しを出さない
          cols[cols.length - 1].push(a);
          acc += ah;
          continue;
        }
        // 第20版：考察と買い目は1日分（12R）を1列に収める（ボンバイエ「できれば12R全て列に」）
        if (h > 0 && h + ah > COL_MAX_H && stream !== pred) { cols.push([]); h = 0; }
        cols[cols.length - 1].push(a);
        h += ah;
      }
    }
    groups.push({ day: d, cols });
  }
  // 行に詰める
  const rows = [[]];
  let n = 0;
  for (const g of groups) {
    if (n > 0 && n + g.cols.length > COLS_PER_ROW) { rows.push([]); n = 0; }
    rows[rows.length - 1].push(g);
    n += g.cols.length;
  }
  const maxCols = Math.max(3, ...rows.map((r) => r.reduce((x, g) => x + g.cols.length, 0)));
  // 第6版：中身の高さの見積もり（開いた直後の引きの強さを決めるため）
  const rowH = rows.map((r) => Math.max(0, ...r.flatMap((g) => g.cols.map((c) => c.reduce((h, a) => h + estimateHeight(a, (lines.get(a.id) || []).length), 0)))));
  const height = 56 + 140 + 110 + rowH.reduce((x, h) => x + h + 80, 0);
  return { rows, width: PAD_X * 2 + maxCols * COL_W + (maxCols - 1) * COL_GAP, height };
}


// 第28版（2026-12-10 ボンバイエ指示・共通）：ページの組み立てを、左の情報の列＋右の日ごとの帯（新しい日が上）に変えた
//   左の列：場の情報 → 今日の天気 → 出場選手 → 今日のニュースなど。前の日の天気・ニュースは細い区切り線と小見出し「12月9日（昨日掲載分）」で下へ
//   右の帯：日ごとに 選手コメント → 考察と買い目 → 結果。帯の上に黒い区切り線と、線に付いた黒地に白文字の見出し（今日 12月10日 高知競輪（2日目）／12月9日 高知競輪 初日（終了分））
function bandCols(list, lines, sport) {
  const cmt = list.filter((a) => a.kind === 'comment');
  const pred = list.filter((a) => a.pred && !a.resday);
  const resd = list.filter((a) => a.resday);
  const cols = [];
  for (const stream of [cmt, pred, resd]) {
    if (!stream.length) continue;
    cols.push([]);
    const hs = stream.map((a) => estimateHeight(a, (lines.get(a.id) || []).length));
    const half = hs.reduce((x, y) => x + y, 0) / 2;
    let acc = 0, split = false, h = 0;
    for (const [i, a] of stream.entries()) {
      const ah = hs[i];
      if (stream === cmt) {
        // 選手コメントはボート1列、競輪2列（第25版）
        if (sport === 'keirin' && !split && acc > 0 && acc + ah / 2 > half) { cols.push([]); split = true; }
        if (split) a.cont = true;
        cols[cols.length - 1].push(a);
        acc += ah;
        continue;
      }
      // 考察と買い目は1日分を1列（第20版）。結果は高さの目安で列を分ける
      if (h > 0 && h + ah > COL_MAX_H && stream !== pred) { cols.push([]); h = 0; }
      cols[cols.length - 1].push(a);
      h += ah;
    }
  }
  return cols;
}
const colH = (c, lines) => c.reduce((h, a) => h + estimateHeight(a, (lines.get(a.id) || []).length), 0);

const hm = (ts) => {
  const d = new Date((ts + 9 * 3600) * 1000);
  return `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};

import { KEIRIN_LIVE, BOAT_LIVE } from './live.js';
export function renderPage(p) {
  // 第56版（ボンバイエ指示・共通）：今日の帯の大見出しの右に「ライブ中継 を見る ▷」。押すと、その場の YouTube の中継を動かせる窓で出す（live.js・/api/live/ページID）
  const HAS_LIVE = p.page && (p.page.sport === 'boat' ? !!BOAT_LIVE[p.page.venue_code] : !!KEIRIN_LIVE[p.page.venue_code]);
  const LIVE_CH = HAS_LIVE ? (p.page.sport === 'boat' ? BOAT_LIVE[p.page.venue_code][0] : KEIRIN_LIVE[p.page.venue_code]) : '';
  // 2026-12-13（荒気配の表示指示書・競輪版とボート版）：考察と買い目の下に、万車券（万舟）になる確率のバー。値は買い目の attrs（生成側で計算）。鍵の外（黒塗りにしない）。
  //   競輪：軸10〜60%、帯の境 20/30/40/50。ボート：軸5〜30%、帯の境 10/15/20/25。見出し「万気配 35%　万気配有（上位2割強）」（2026-12-16：指数の表示名も万気配に）。注記はページの最初のバーの下に1回だけ
  let araNote = false;
  const araHtml = (r, race) => {
    if (!r || !Number.isFinite(r.pct)) return '';
    const boat = page.sport === 'boat';
    // 2026-12-16（浩市・ボンバイエの決定）：解除前は、見送り以外のレースのバーを黒塗り（値は HTML に入れない）。結果が出たら答え合わせとして全員に見せ、万車券（万舟）が出たかを添える
    const res = race && race.result && !race.result.cancelled ? race.result : null;
    if (!unlocked && !(race && race.skip) && !res) {
      const note0 = araNote ? '' : `<p class="ara-n">万気配は、${boat ? '万舟' : '万車券'}（3連単払戻¥10,000以上）になる確率。結果が出たら答え合わせとして表示。</p>`;
      araNote = true;
      return `<div class="ara"><p class="ara-h">万気配 <span class="redact">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p><div class="ara-x"></div>${note0}</div>`;
    }
    const tri = res && res.pays ? res.pays.find((x) => x.bet_type === 'trifecta' && x.payout_yen) : null;
    const ans = tri ? `<p class="ara-a">${boat ? '万舟' : '万車券'} ${tri.payout_yen >= 10000 ? '<b>出た</b>' : '出ず'}（3連単 ${numWrap(tri.payout_yen.toLocaleString('ja-JP'))}円）</p>` : '';
    const lo = boat ? 5 : 10, hi = boat ? 30 : 60, step = (hi - lo) / 5;
    // 2026-12-16：帯の名前を万気配の系に（荒気配は万車券・万舟が出る確率で、配当の大きさではないため）。前に送られた旧名は読み替える
    const bands = ['堅い', '標準', '万気配有', '万気配大', '万気配特大'];
    const OLD = { '荒気配': '万気配有', '大荒気配': '万気配大', '激荒気配': '万気配特大' };
    if (r.band && OLD[r.band]) r = Object.assign({}, r, { band: OLD[r.band] });
    const bi = Math.max(0, Math.min(4, Math.floor((r.pct - lo) / step + 1e-9)));
    const on = bands.indexOf(r.band) >= 0 ? bands.indexOf(r.band) : (r.pct < lo + step ? 0 : bi);
    const left = ((Math.min(hi, Math.max(lo, r.pct)) - lo) / (hi - lo) * 100).toFixed(1);
    const ticks = [0, 1, 2, 3, 4, 5].map((i) => `<span style="left:${i * 20}%">${lo + step * i}${i === 5 ? '+' : ''}</span>`).join('');
    const note = araNote ? '' : `<p class="ara-n">万気配は、${boat ? '万舟' : '万車券'}（3連単払戻¥10,000以上）になる確率。バーの点がこのレースの位置。現在、表示しながら検証中。</p>`;
    araNote = true;
    return `<div class="ara"><p class="ara-h">万気配 <b>${Math.round(r.pct)}%</b>　${esc(bands[on])}${r.rel ? '（' + esc(r.rel) + '）' : ''}</p>`
      + `<div class="ara-w"><div class="ara-b">${bands.map((b, i) => `<i class="s${i + 1}${i === on ? ' on' : ''}"></i>`).join('')}</div><span class="ara-d" style="left:${left}%"></span></div>`
      + `<div class="ara-l">${bands.map((b, i) => `<span${i === on ? ' class="on"' : ''}>${b}</span>`).join('')}</div><div class="ara-t">${ticks}</div>${ans}${note}</div>`;
  };
  const LIVE_BTN = '<button type="button" class="lvb" id="lvb">ライブ中継 ▷</button>';
  const { page, articles, secrets, unlocked, faxLeft, opsCode, ogImage } = p;
  const PHOTOS = !!p.photos;      // 2026-12-17：選手ニュースの写真を出すか
  const lines = p.lines || new Map();
  // 第7版：冒頭（開催前の区画の先頭）に場の基本情報
  const head = [];
  if (p.venue) head.push({ id: 'v0', day_no: 0, kind: 'venue', title: p.venue.title, body: p.venue.body, created_at: 0 });
  // 第8版：出場選手（高さの見積もり用に、行の数だけの本文を持たせる）
  if (p.players) head.push({ id: 'p0', day_no: 0, kind: 'players', title: p.players.title, groups: p.players.groups, created_at: 0,
    body: p.players.groups.map((g) => [g.label, ...Array(Math.ceil(g.items.length / 3)).fill('x')].join('\n')).join('\n\n') });
  // 第14版：考察（kind=race で見出しが「○R」から始まる記事）と買い目を、日・レースごとの組にする
  const bt = p.bets || { days: [], deadlines: {} };
  const predMap = new Map();
  const getRace = (d, n) => {
    const k = d + '|' + n;
    if (!predMap.has(k)) predMap.set(k, { id: `r${d}_${n}`, day_no: d, kind: 'predrace', pred: true, race_no: n, deadline: bt.deadlines[k] || null, lines: null, notes: [], created_at: 0 });
    return predMap.get(k);
  };
  for (const d of bt.days) for (const r of d.races) { const g = getRace(d.day_no, r.race_no); g.lines = r.lines; g.skip = !!r.skip; }
  const rest = [];
  const resArt = new Map();      // 第20版：リトルのレース結果の解説（kind=result、見出し「○R」）
  for (const a of articles) {
    const rm = a.kind === 'result' && a.title ? /^\s*(\d{1,2})\s*(?:R|レース)/i.exec(String(a.title).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/Ｒ/g, 'R')) : null;
    if (rm) { resArt.set(a.day_no + '|' + Number(rm[1]), [a]); continue; }      // 第54版：同じレースの解説が2本以上あれば、いちばん新しい1本だけ（送り直し）
    const m = a.kind === 'race' && a.title ? /^\s*(\d{1,2})\s*(?:R|レース)/i.exec(String(a.title).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/Ｒ/g, 'R')) : null;   // 第15版：全角・「レース」も
    if (m) { const g = getRace(a.day_no, Number(m[1])); g.notes = [a]; }   // 第23版：同じレースの考察が2本以上届いたら、いちばん新しい1本だけ出す
    else rest.push(a);
  }
  const preds = [...predMap.values()].sort((a, b) => a.day_no - b.day_no || a.race_no - b.race_no);
  const tNow = Math.floor(Date.now() / 1000);
  for (const x of preds) { const k = x.day_no + '|' + x.race_no; x.label = (bt.rlabel || {})[k] || ''; x.dl = (bt.dlTs || {})[k] || null; x.result = (bt.results || {})[k] || null; x.mark = (bt.mark || {})[k] || null; x.hitYen = (bt.hitYen || {})[k] || 0; x.voidYen = (bt.voidYen || {})[k] || 0; x.ara = (bt.ara || {})[k] || null; x.tier = (bt.tier || {})[k] || null; }
  // 第20版：1日の全レースの結果がそろったら、その日の「結果」の列（レースごと）
  const resDays = [];
  for (const [d, n] of Object.entries(bt.dayRaces || {})) {
    const ks = Object.keys(bt.results || {}).filter((k) => k.split('|')[0] === d);
    if (!n || ks.length < n) continue;
    const list = ks.map((k) => Number(k.split('|')[1])).sort((a, b) => a - b);
    for (const no of list) {
      const k = d + '|' + no;
      resDays.push({ id: `x${d}_${no}`, day_no: Number(d), kind: 'resrace', label: (bt.rlabel || {})[k] || '', pred: true, resday: true, race_no: no, result: bt.results[k], mark: (bt.mark || {})[k] || null, hitYen: (bt.hitYen || {})[k] || 0, notes: resArt.get(k) || [], created_at: 0,
        body: ['x', 'x', 'x', ...(resArt.get(k) || []).map((a) => a.body || '')].join('\n') });
    }
  }
  for (const x of preds) x.body = [x.race_no + 'R 投票締切', ...x.notes.map((n) => n.body || ''), ...(x.lines || []).map((l) => l.label + ' ' + l.text), ...(x.result ? ['結果', '払戻'] : [])].join('\n\n');
  // 第28版：日付と「今日」
  const today = p.today || new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const dateOfDay = (d) => new Date(Date.parse(page.start_date + 'T12:00:00+09:00') + (d - 1) * 86400000).toISOString().slice(0, 10);
  const md = (iso) => `${Number(iso.slice(5, 7))}月${Number(iso.slice(8, 10))}日`;
  const dayName = (d) => (d <= 0 ? '前日' : d === 1 ? '初日' : d === page.days ? '最終日' : `${d}日目`);
  const vlab = p.venueLabel || '';
  // 第34版（2026-12-10 ボンバイエ指示）：見出しの日付は「12/10」、グレードを付ける（「今日 12/10 G3 佐世保競輪（初日）」）。ボートの「一般」は付けない
  const sl = (iso) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
  const gr = page.grade && !/^一般$/.test(page.grade) ? page.grade + ' ' : '';
  const bandLabel = (d) => {
    const iso = dateOfDay(d);
    if (iso === today) return `今日 ${sl(iso)} ${gr}${vlab}（${dayName(d)}）`;
    if (iso < today) return `${sl(iso)} ${gr}${vlab} ${dayName(d)}（終了分）`;
    return `${sl(iso)} ${gr}${vlab}（${dayName(d)}）`;
  };
  const postLabel = (d) => {
    const iso = dateOfDay(d);
    const y = new Date(Date.parse(today + 'T12:00:00+09:00') - 86400000).toISOString().slice(0, 10);
    return iso === today ? `${md(iso)}（本日掲載分）` : iso === y ? `${md(iso)}（昨日掲載分）` : `${md(iso)}（${md(iso)}掲載分）`;
  };
  const all = [...rest, ...preds, ...resDays];
  // 左の列：日ごとの天気・ニュースなど（コメント・考察・結果以外）
  const info = all.filter((a) => !a.pred && a.kind !== 'comment');
  const infoDays = [...new Set(info.map((a) => a.day_no))].sort((a, b) => b - a);
  const leftTop = [], leftOld = [];
  const vh = head.find((h) => h.kind === 'venue'), ph = head.find((h) => h.kind === 'players');
  if (vh) leftTop.push(vh);
  infoDays.forEach((d, idx) => {
    const w = info.filter((a) => a.day_no === d && a.kind === 'weather');
    const n = info.filter((a) => a.day_no === d && a.kind !== 'weather');
    if (idx === 0) {
      leftTop.push(...w);
      if (ph) leftTop.push(ph);
      if (n.length) leftTop.push({ kind: 'sub', title: postLabel(d), id: 's' + d }, ...n);
    } else {
      // 第31版：前の日の天気・ニュースは見出しを「昨日の天気（戸田）」「昨日掲載した選手ニュース」に（それより前は「12月8日の天気」「12月8日に掲載した…」）
      const iso = dateOfDay(d), yest = new Date(Date.parse(today + 'T12:00:00+09:00') - 86400000).toISOString().slice(0, 10);
      const isY = iso === yest;
      const w2 = w.map((a) => ({ ...a, title: String(a.title || '').replace(/^当日の天気/, isY ? '昨日の天気' : `${md(iso)}の天気`) }));
      const n2 = n.map((a) => ({ ...a, title: a.title ? (isY ? '昨日掲載した' : `${md(iso)}に掲載した`) + a.title : a.title }));
      leftOld.push({ day: d, items: [{ kind: 'sub', title: postLabel(d), id: 's' + d }, ...w2, ...n2] });      // 第47版：その日の帯の行に置く
    }
  });
  if (!infoDays.length && ph) leftTop.push(ph);
  const leftCol = leftTop;
  // 右の帯：中身のある日を新しい順に
  const bandDays = [...new Set(all.filter((a) => a.pred || a.kind === 'comment').map((a) => a.day_no))].sort((a, b) => b - a);
  // 第31版：前の日の帯の選手コメントの大見出しに日を付ける（「選手コメント 初日」）。前検日はそのまま
  for (const a of all) if (a.kind === 'comment' && dateOfDay(a.day_no) < today) a.cmDay = dayName(a.day_no);
  // 第41版（2026-12-10 ボンバイエ指示）：帯の中は、レースごとの行に「選手コメント｜考察と買い目」を並べ、同じレースの見出しの高さをそろえる。結果一覧はその右に
  const raceOf = (t) => { const m = /^(\d{1,2})R/.exec(String(t || '')); return m ? Number(m[1]) : null; };
  const keirin = page.sport === 'keirin';
  const cW = keirin ? COL_W * 2 + COL_GAP : COL_W;
  const bands = bandDays.map((d) => {
    const list = all.filter((a) => a.day_no === d);
    const cm = new Map(), pr = new Map();
    for (const a of list) {
      if (a.kind === 'comment') { const n = raceOf(a.title); if (n) cm.set(n, a); }
      else if (a.pred && !a.resday) pr.set(a.race_no, a);
    }
    const res = list.filter((a) => a.resday);
    const nos = [...new Set([...cm.keys(), ...pr.keys()])].sort((x, y) => x - y);
    const rowsH = nos.map((n) => Math.max(cm.has(n) ? estimateHeight(cm.get(n), (lines.get(cm.get(n).id) || []).length) / (keirin ? 2 : 1) + 40 : 0, pr.has(n) ? estimateHeight(pr.get(n)) : 0));
    const w = (cm.size ? cW + COL_GAP : 0) + (pr.size ? COL_W + COL_GAP : 0) + (res.length ? COL_W + COL_GAP : 0);
    if (keirin) {
      const ch = [...cm.values()].reduce((h, a) => h + estimateHeight(a, (lines.get(a.id) || []).length) + 40, 0) / 2;
      const ph = [...pr.values()].reduce((h, a) => h + estimateHeight(a), 0);
      return { day: d, past: dateOfDay(d) < today, label: bandLabel(d), cm, pr, res, nos, h: 120 + Math.max(ch, ph, res.reduce((h, a) => h + estimateHeight(a), 0)), w };
    }
    const resH = res.reduce((h, a) => h + estimateHeight(a), 0);
    return { day: d, past: dateOfDay(d) < today, label: bandLabel(d), cm, pr, res, nos, h: 120 + Math.max(rowsH.reduce((x, y) => x + y, 0), resH), w };
  });
  const width = PAD_X * 2 + COL_W + COL_GAP + Math.max(COL_W * 2, ...bands.map((b) => b.w)) + 20;
  const itemsH = (arr) => arr.reduce((h, a) => h + (a.kind === 'sub' ? 70 : estimateHeight(a, (lines.get(a.id) || []).length)), 0);
  // 第47版：前の日の天気・ニュースは、その日の帯と同じ行（左の列）に置く。帯の無い日（開催前など）はいちばん下の行
  const rowLeft = bands.map(() => []);
  for (const o of leftOld) {
    let i = bands.findIndex((b) => b.day === o.day);
    if (i < 0) i = bands.length ? (o.day > bands[0].day ? 0 : bands.length - 1) : -1;
    if (i <= 0) leftTop.push(...o.items.map((a, k) => (k === 0 ? { ...a, line: true } : a)));
    else rowLeft[i].push(...o.items);
  }
  const leftH = itemsH(leftCol) + 300;
  const bandsH = bands.reduce((h, b, i) => h + 200 + Math.max(b.h, i === 0 ? leftH : itemsH(rowLeft[i])), 0) + (bands.length ? 0 : leftH);
  const height = 56 + 140 + 110 + Math.max(leftH, bandsH);
  // 第6版：開いた直後の見え方。中身が縦に長いときは、紙（キャンバス）全体が縦長の画面に収まるまで引き、周りに白い余白を残す
  //   画面の縦横比はスマホの縦持ち（およそ 9:19.5）を目安に、紙の高さの 0.55 倍を表示の幅にする。少なくとも紙の幅の 1.12 倍（左右に白を残す）
  //   ブラウザの既定の最小倍率（0.25 前後）では大きい紙が収まらないため、minimum-scale を小さく指定する（ズームは止めない）
  // 第61版（2026-12-12 ボンバイエ指摘）：開催の日が進むと縦に長くなり、高さで幅を決めると紙が画面の中で小さくなり、開いた直後が真っ白に見えた（高さの見積もりも大きめ）。
  //   幅は紙の幅だけで決める（左右と上に少し白を残す）。開いた直後は、文字の固まりが画面の上の真ん中に来る。下は縦にスクロールで読む
  const viewW = Math.round(width * 1.12);
  const sideM = Math.floor((viewW - width) / 2);
  // 第9版：競走得点は小数点以下をさらに小さく
  const scoreHtml = (v, red) => { const [i, d] = Number(v).toFixed(2).split('.'); return `<span class="sc">（<span${red ? ' class="ver"' : ''}>${i}<span class="sd">.${d}</span></span>）</span>`; };
  const H2 = (t, added = '') => `<h2><span class="u">${numWrap(esc(t))}</span>${added}</h2>`;
  // 第20版：結果の行。「結果 1-4-3 逃げ」、払戻は買った式だけ（結果一覧ではすべての式）
  const BJ = page.sport === 'keirin' ? { trifecta: '3連単', trio: '3連複', exacta: '2車単', quinella: '2車複', wide: 'ワイド' } : { trifecta: '3連単', trio: '3連複', exacta: '2連単', quinella: '2連複', wide: '拡連複', win: '単勝', place: '複勝' };
  const yen = (n) => Number(n || 0).toLocaleString('en-US') + '円';
  const resultLines = (r, lines, all, payOnly) => {
    if (!r) return '';
    if (r.cancelled) return '中止';
    const out = payOnly ? [] : [`結果 ${numWrap(esc(r.order.join('-')))}${r.kimarite ? ' ' + esc(r.kimarite) : ''}${r.voids && r.voids.length ? `　${page.sport === 'keirin' ? '欠車' : '返還艇'} ${numWrap(r.voids.join('・'))}` : ''}`];
    const want = all ? Object.keys(BJ) : Object.entries(BJ).filter(([, j]) => (lines || []).some((l) => l.label === j || (l.label === '2連単' && j === '2車単'))).map(([t]) => t);
    for (const t of want) {
      const ps = (r.pays || []).filter((x) => x.bet_type === t);
      if (!ps.length) continue;
      out.push(`${BJ[t]} ${ps.map((x) => numWrap(esc(x.combination)) + ' ' + numWrap(yen(x.payout_yen)) + (x.popularity ? `（${x.popularity}番人気）` : '')).join(' / ')}`);
    }
    return out.join('<br>');
  };
  const dayTitle = (d) => {
    const t = new Date(Date.parse(page.start_date + 'T12:00:00+09:00') + (d - 1) * 86400000);
    const lab = d === 1 ? '初日' : d === page.days ? '最終日' : `${d}日目`;
    return `${t.getUTCMonth() + 1}月${t.getUTCDate()}日 ${lab}`;
  };
  const art = (a, prev) => {
    if (a.kind === 'predrace') {
      const red = (t) => '<span class="redact">' + '&nbsp;'.repeat(Math.max(4, [...t].reduce((n, ch) => n + (/[ -~]/.test(ch) ? 1 : 2), 0))) + '</span>';
      const big = prev && prev.kind === 'predrace' ? '' : H2('考察と買い目');
      const last = Math.max(0, ...a.notes.map((n) => n.created_at));
      const added = '';   // 第17版：加筆済みの印は天気だけ（ボンバイエ指示）
      // 第20版：締切を過ぎたら「投票締切 H:MM」に取り消し線、結果が出たら右に「終了」、○R の右に的中は朱色の○・外れは×
      const closed = a.dl && Math.floor(Date.now() / 1000) >= a.dl;
      const dlTxt = `投票締切${a.deadline ? ` <b class="b">${esc(a.deadline)}</b>` : ''}`;
      // 第21版（ボンバイエ指示・共通）：1行目「○R　S級 初日特選」（全部太字、○R は少し大きく）、2行目「投票締切 H:MM」（締切後は取り消し線、結果が出たら右に「終了」と着順・決まり手）
      // 第22版：2行目は「投票締切 H:MM　終了　1-4-3　○ 2,990円」。決まり手は出さない。印は着順の右、的中ならすぐ右に払戻（ボンバイエ指示）
      // 第48版（ボンバイエ指示・共通）：○×は1行目の「○R　種別」の右へ。2行目の元の場所には、的中なら朱色の角丸の地に白字で払戻
      const mk1 = a.mark === 'hit' ? ' ' + hitMark(a.hitYen || 0) : a.mark === 'miss' ? ' ' + missMark() : '';
      // 第55版（ボンバイエ指示・共通）：外れでも同じ場所に、そのレースの払戻（買った式のうち最初の式の結果の払戻）を、濃い灰色のバッジ「払戻」と黒字の額で
      const missPay = (() => {
        if (a.mark !== 'miss' || !a.result || !a.result.pays || !a.lines) return 0;
        const bt = (a.lines.find((l) => l.bt) || {}).bt;
        const p = bt ? a.result.pays.find((x) => x.bet_type === bt && x.payout_yen) : null;
        return p ? p.payout_yen : 0;
      })();
      const mk2 = a.mark === 'hit' && a.hitYen ? `　<span class="pay">払戻</span> <span class="ver hy">${numWrap(yen(a.hitYen))}</span>`
        : missPay ? `　<span class="pay pg">払戻</span> <span class="hy">${numWrap(yen(missPay))}</span>` : '';
      // 第27版：返還（ボートのフライング・出遅れ・欠場、競輪の欠車）は負けにしない。「返還艇 1」と、返還された額を「返還 300円」で書く
      const vs = a.result && a.result.voids && a.result.voids.length ? `　${page.sport === 'keirin' ? '欠車' : '返還艇'} ${numWrap(a.result.voids.join('・'))}` : '';
      const vy = a.voidYen ? `　返還 ${numWrap(yen(a.voidYen))}` : '';
      const rres = a.result ? (a.result.cancelled ? `　中止${vy}` : `　終了　結果 ${numWrap(esc(a.result.order.join('-')))}${vs}${mk2}${vy}`) : '';
      const head = `<p class="rh"><b class="rt"><span class="rn">${a.race_no}R</span>${a.label ? '　' + esc(a.label) : ''}${a.tier === '勝負' || a.tier === '注目' ? '　' + a.tier + 'レース' : ''}</b>${mk1}<br>${closed ? `<s>${dlTxt}</s>` : dlTxt}${rres}${added}</p>`;
      // 2026-12-16（浩市・ボンバイエの決定）：勝負レースは、解除前は考察を全文黒塗り（サイト側で。中身は HTML に入れない）。見送りは黒塗りしない
      const allBlack = !unlocked && a.tier === '勝負' && !a.skip;
      const notes = a.notes.map((n) => {
        const sec = secrets.get(n.id) || new Map();
        const body = predBody(n.body, sec);
        if (allBlack) return body.split(/\n{2,}/).map((pp) => '<p>' + red(pp.replace(/⟦(\d+)⟧/g, (m, i) => sec.get(Number(i)) || '').replace(/［／?[^］]*］/g, '')) + '</p>').join('');
        return renderBody(body, sec, unlocked, n.kind);
      }).join('');
      // 見送りは「見送り」を黒塗りしない（note の雛形どおり）。買い目は結果のあとも解除前は黒塗り
      const bl = a.lines && a.lines.length ? `<p class="bt">${a.lines.map((l) => (l.label ? esc(l.label) + (l.n ? `<span class="pt">（${l.n}点）</span>` : '') + ' ' : '') + (unlocked || a.skip ? numWrap(esc(l.text)) : red(l.text))).join('<br>')}</p>` : '';
      return `<article id="a${a.id}">${big}${head}${notes}${bl}${araHtml(a.ara, a)}</article>`;
    }
    if (a.kind === 'resrace') {
      const big = prev && prev.kind === 'resrace' ? '' : H2(dayTitle(a.day_no) + ' 結果');
      const mk = a.mark === 'hit' ? ' ' + hitMark(a.hitYen || 0) : a.mark === 'miss' ? ' ' + missMark() : '';
      const notes = a.notes.map((n) => renderBody(n.body, secrets.get(n.id) || new Map(), unlocked, n.kind)).join('');
      return `<article id="a${a.id}">${big}<p class="rh"><b class="rt"><span class="rn">${a.race_no}R</span>${a.label ? '　' + esc(a.label) : ''}</b>${mk}</p><p class="rs">${resultLines(a.result, null, true)}</p>${notes}</article>`;
    }
    if (a.kind === 'bets') {
      const red = (t) => '<span class="redact">' + '&nbsp;'.repeat(Math.max(4, [...t].reduce((n, ch) => n + (/[ -~]/.test(ch) ? 1 : 2), 0))) + '</span>';
      const rh = (r) => `<b class="b rn">${r.race_no}R</b>　投票締切${r.deadline ? ` <b class="b">${esc(r.deadline)}</b>` : ''}`;
      const ln = (l) => (l.label ? esc(l.label) + (l.n ? `<span class="pt">（${l.n}点）</span>` : '') + ' ' : '') + (unlocked ? numWrap(esc(l.text)) : red(l.text));
      return `<article id="ab${a.day_no}">${H2(a.title)}${a.races.map((r) => `<p class="bt">${rh(r)}<br>${r.lines.map(ln).join('<br>')}</p>`).join('')}</article>`;
    }
    if (a.kind === 'players') {
      // 2026-12-10：競走得点（ボートは勝率）の上位5人は数字を朱色
      const sc = a.groups.flatMap((g) => g.items.map((x) => x.score)).filter((v) => v != null).sort((x, y) => y - x);
      const top = sc.length ? sc[Math.min(4, sc.length - 1)] : Infinity;
      return `<article id="ap0">${H2(a.title)}${a.groups.map((g) => `<h3>${esc(g.label)}</h3><ul class="pl">${g.items.map((x) => `<li><b class="b">${esc(x.name)}</b>${x.score != null ? scoreHtml(x.score, x.score >= top) : ''}</li>`).join('')}</ul>`).join('')}</article>`;
    }
    const sec = secrets.get(a.id) || new Map();
    const added = '';   // 第17版：加筆済みの印は天気の行だけ。記事の見出しには付けない（2026-12-09 ボンバイエ「わざとらしく、手を加えられる感が出る」）
    // 加筆の行（天気など）：1行ごとに加筆した時刻を付ける
    const ls = (lines.get(a.id) || []).map((l) => `${numWrap(a.kind === 'comment' ? emphLead(esc(l.text)) : emphMark(esc(l.text)))}${a.kind === 'weather' ? `<span class="add">（${hm(l.created_at)}加筆済み）</span>` : ''}`).join('<br>');
    // 選手コメント：見出し「1R 前検日選手コメント」を、大見出し「前検日選手コメント」（同じ大見出しが続くあいだは1回）と中見出し「1R」に分ける
    const cmName = (t) => { const m = /^(\d+R)\s+(.+)$/.exec(t || ''); if (!m) return null; return [m[0], m[1], COMMENT_NAME[m[2]] || m[2]]; };
    const cm = a.kind === 'comment' ? cmName(a.title) : null;
    if (cm) {
      const pm = prev && prev.kind === 'comment' ? cmName(prev.title) : null;
      const cmTitle = cm[2] === '前検日選手コメント' || !a.cmDay ? cm[2] : `${cm[2]} ${a.cmDay}`;
      const big = (pm && pm[2] === cm[2]) || (a.cont && !pm) ? '' : H2(cmTitle);
      // 第40版：最初に記事にした分（本文）と後から加筆した分（行）を1つにまとめ、車番・枠番の順に同じ形で並べる（2026-12-10 戸田で、加筆分だけ字下げが無く順番もばらばらだった）
      const items = [
        ...String(a.body || '').split(/\n{2,}/).map((x) => x.replace(/^＞\s*/, '').trim()).filter(Boolean),
        ...(lines.get(a.id) || []).map((l) => String(l.text || '').trim()).filter(Boolean),
      ].map((t, i) => [t, i]).sort((x, y) => ((parseInt(x[0], 10) || 99) - (parseInt(y[0], 10) || 99)) || x[1] - y[1]).map((x) => x[0]);
      return `<article id="a${a.id}">${big}<h3 class="cr">${numWrap(esc(cm[1]))}${added}</h3>${items.map((t) => `<p class="cl">${numWrap(emphLead(esc(t)).replace(/\n/g, '<br>'))}</p>`).join('')}</article>`;
    }
    // 2026-12-17（ボンバイエ指示）：選手ニュースで取り上げた選手。左に写真の四角、右に太字の名前、その下に本文
    let pl = null; try { pl = a.players ? JSON.parse(a.players) : null; } catch (e) { pl = null; }
    if (pl && pl.length && a.body) {
      const sp = page.sport === 'keirin' ? 'k' : 'b';
      const ph = pl.map((x) => `<span class="pp">${PHOTOS ? `<img src="/ph/${sp}/${esc(x.id)}.jpg" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`).join('');
      const nm = pl.map((x) => x.name ? `<b class="pnm">${esc(x.name)}</b>` : '').filter(Boolean).join('　');
      return `<article id="a${a.id}">${a.title ? H2(a.title, added) : ''}<div class="pw"><div class="pps">${ph}</div><div class="ptx">${nm ? `<p class="pn">${nm}</p>` : ''}${renderBody(a.body, sec, unlocked, a.kind)}</div></div></article>`;
    }
    return `<article id="a${a.id}">${a.title ? H2(a.title, added) : added ? `<p>${added}</p>` : ''}${a.body ? renderBody(a.body, sec, unlocked, a.kind) : ''}${ls ? `<p>${ls}</p>` : ''}</article>`;
  };
  // 第34版：左の列のいちばん上に黒い太線の枠。「12/10 F2 高知競輪（2日目）」／開催名／「ナイター 3R 締切 21:30」（次に締切のくるレース）／「全7R」
  const SLOT = { morning: 'モーニング', day: 'デイ', nighter: 'ナイター', midnight: 'ミッドナイト' };
  const tDay = (() => { for (let d = 1; d <= page.days; d++) if (dateOfDay(d) === today) return d; return today < page.start_date ? 1 : page.days; })();
  const dls = Object.entries(bt.dlTs || {}).filter(([k]) => Number(k.split('|')[0]) === tDay).map(([k, v]) => [Number(k.split('|')[1]), v]).sort((a, b) => a[0] - b[0]);
  const nowS = Math.floor(Date.now() / 1000);
  const nx = dls.find(([, v]) => v > nowS);
  const nRaces = (bt.dayRaces || {})[tDay] || dls.length;
  const hmS = (ts) => { const d = new Date((ts + 9 * 3600) * 1000); return `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  const boxLines = [
    `${sl(dateOfDay(tDay))}(${'日月火水木金土'[new Date(dateOfDay(tDay) + 'T12:00:00+09:00').getUTCDay()]})${gr.trim() ? ' ' + gr.trim() : ' '}${vlab}`,      // 第39版：日目は帯の見出しにあるので枠には書かない      // 第37版：間を詰める（ボンバイエ指示）
    page.meeting_name || '',
    (SLOT[page.slot] ? `［${SLOT[page.slot]}］` : '') + (nx ? `直近締切 ${nx[0]}R ${hmS(nx[1])}` : dls.length ? '全レース終了' : ''),
  ].filter(Boolean);
  const boxHtml = `<div class="mbox">${boxLines.map((l) => `<div>${numWrap(esc(l))}</div>`).join('')}</div>`;
  const leftHtml = boxHtml + leftCol.map((a, i) => (a.kind === 'sub' ? `<div class="sub${a.line ? ' ln' : ''}">${numWrap(esc(a.title))}</div>` : art(a, leftCol[i - 1]))).join('');
  // 第41版：選手コメントのセル。レース番号は黒地に白の太字、2日目以降は右に（初日）（2日目）の小さな案内と、各選手の名前の右にその日の着順の四角
  const hist = bt.hist || { ent: {}, res: {} };
  const commentCell = (a, d, single) => {
    const n = raceOf(a.title);
    // 第42版：競輪は初日・2日目・3日目…（前の日すべて）、ボートは前日だけ（1日2走なら2つ）
    const prevDays = keirin ? Array.from({ length: Math.max(0, d - 1) }, (_, i) => i + 1) : d > 1 ? [d - 1] : [];
    const slotW = keirin ? 2.7 : 3.6;
    const gLab = (pd) => (keirin ? `(${dayName(pd)})` : '（前日）');
    const tpl = `grid-template-columns:104px${prevDays.length ? ` ${prevDays.length * Math.round(slotW * 14)}px` : ''} 1fr`;
    const items = [
      ...String(a.body || '').split(/\n{2,}/).map((x) => x.replace(/^＞\s*/, '').trim()).filter(Boolean),
      ...(lines.get(a.id) || []).map((l) => String(l.text || '').trim()).filter(Boolean),
    ].map((t, i) => [t, i]).sort((x, y) => ((parseInt(x[0], 10) || 99) - (parseInt(y[0], 10) || 99)) || x[1] - y[1]).map((x) => x[0]);
    const guides = prevDays.length ? `<span class="gds">${prevDays.map((pd) => `<span class="gd${keirin ? ' gk' : ''}" style="width:${Math.round(slotW * 14)}px">${gLab(pd)}</span>`).join('')}</span>` : '';
    const head1 = `<div class="crh" style="${tpl}"><span><span class="rcell">${n}R</span></span>${guides}<span></span></div>`;
    // 競輪は2列なので、右の列の上にも案内を出す
    const head = keirin && !single && prevDays.length ? `<div class="crh2">${head1}<div class="crh" style="${tpl}"><span></span>${guides}<span></span></div></div>` : head1;
    const rows = items.map((t) => {
      const m = /^(\d{1,2}) ([^（　\n]+)([\s\S]*)$/.exec(t);
      if (!m) return `<div class="ci" style="${tpl}"><span></span>${prevDays.length ? '<span></span>' : ''}<span class="ctx">${numWrap(esc(t))}</span></div>`;
      const key = hist.ent[`${d}|${n}|${m[1]}`];
      const slots = prevDays.map((pd) => {
        const rs = key && hist.res[key] && hist.res[key][pd] ? hist.res[key][pd] : [];
        return `<span class="slot" style="width:${Math.round(slotW * 14)}px">${rs.map(([pos, g]) => `<span class="jb${g ? ' g' : ''}">${pos == null ? '－' : pos}</span>`).join('')}</span>`;
      }).join('');
      return `<div class="ci" style="${tpl}"><b class="b">${numWrap(esc(m[1] + ' ' + m[2]))}</b>${prevDays.length ? `<span class="gds">${slots}</span>` : ''}<span class="ctx">${numWrap(esc(m[3].replace(/^[\s　]+/, '')))}</span></div>`;
    }).join('');
    return `<div class="cc${keirin && !single ? ' k2' : ''}">${head}<div class="cbody">${rows}</div></div>`;
  };
  // 第45版（2026-12-10 ボンバイエ指示）：競輪はコメントの量が多いので、レースの高さはそろえず前の形（選手コメントを高さ半分ずつの2列 → 考察と買い目 → 結果一覧）に戻す。ボートはレースごとの行のまま
  const keirinBand = (b) => {
    const cms = b.nos.filter((n) => b.cm.has(n)).map((n) => b.cm.get(n));
    const hs = cms.map((a) => estimateHeight(a, (lines.get(a.id) || []).length) + 40);
    const half = hs.reduce((x, y) => x + y, 0) / 2;
    const c1 = [], c2 = [];
    let acc = 0;
    cms.forEach((a, i) => { if (c2.length || (acc > 0 && acc + hs[i] / 2 > half)) c2.push(a); else { c1.push(a); acc += hs[i]; } });
    const firstCm = cms[0];
    const cmName0 = firstCm ? (/^\d+R\s+(.+)$/.exec(firstCm.title) || [])[1] : '';
    const cmBase = cmName0 ? (COMMENT_NAME[cmName0] || cmName0) : '選手コメント';
    const cmTitle = cmBase === '前検日選手コメント' || !(firstCm && firstCm.cmDay) ? cmBase : `${cmBase} ${firstCm.cmDay}`;
    const cols = [];
    if (c1.length) cols.push(`<div class="col">${H2(cmTitle)}${c1.map((a) => commentCell(a, b.day, true)).join('')}</div>`);
    if (c2.length) cols.push(`<div class="col"><div class="gh2"></div>${c2.map((a) => commentCell(a, b.day, true)).join('')}</div>`);
    const prs = b.nos.filter((n) => b.pr.has(n)).map((n) => b.pr.get(n));
    if (prs.length) cols.push(`<div class="col">${prs.map((a, i) => art(a, prs[i - 1])).join('')}</div>`);
    if (b.res.length) cols.push(`<div class="col">${b.res.map((a, i) => art(a, b.res[i - 1])).join('')}</div>`);
    return `<section class="band" id="d${b.day}"><div class="sep"><span class="lab${b.past ? ' past' : ''}">${numWrap(esc(b.label))}${b.past || !HAS_LIVE ? '' : LIVE_BTN}</span></div><div class="bcols">${cols.join('')}</div></section>`;
  };
  const bandArr = bands.map((b) => {
    if (keirin) return keirinBand(b);
    const cols = [];
    if (b.cm.size) cols.push(cW + 'px');
    if (b.pr.size) cols.push(COL_W + 'px');
    if (b.res.length) cols.push(COL_W + 'px');
    const nR = b.nos.length;
    const firstCm = [...b.cm.values()][0];
    const cmName0 = firstCm ? (/^\d+R\s+(.+)$/.exec(firstCm.title) || [])[1] : '';
    const cmBase = cmName0 ? (COMMENT_NAME[cmName0] || cmName0) : '選手コメント';
    const cmTitle = cmBase === '前検日選手コメント' || !(firstCm && firstCm.cmDay) ? cmBase : `${cmBase} ${firstCm.cmDay}`;
    // 第43版：列の位置を明示（結果一覧が左に来て、コメントが狭い列に押し込まれていた）
    const cC = 1, cP = b.cm.size ? 2 : 1, cR = (b.cm.size ? 1 : 0) + (b.pr.size ? 1 : 0) + 1;
    let html = '';
    if (b.cm.size) html += `<div class="gh" style="grid-column:${cC};grid-row:1">${H2(cmTitle)}</div>`;
    if (b.pr.size) html += `<div class="gh" style="grid-column:${cP};grid-row:1">${H2('考察と買い目')}</div>`;
    if (b.res.length) html += `<div class="gres col" style="grid-column:${cR};grid-row:1 / span ${nR + 1}">${b.res.map((a, i) => art(a, b.res[i - 1])).join('')}</div>`;
    b.nos.forEach((n, i) => {
      if (b.cm.size) html += `<div class="gcell col" style="grid-column:${cC};grid-row:${i + 2}">${b.cm.has(n) ? commentCell(b.cm.get(n), b.day) : ''}</div>`;
      if (b.pr.size) html += `<div class="gcell col" style="grid-column:${cP};grid-row:${i + 2}">${b.pr.has(n) ? art(b.pr.get(n), { kind: 'predrace' }) : ''}</div>`;
    });
    return `<section class="band" id="d${b.day}"><div class="sep"><span class="lab${b.past ? ' past' : ''}">${numWrap(esc(b.label))}${b.past || !HAS_LIVE ? '' : LIVE_BTN}</span></div><div class="bgrid" style="grid-template-columns:${cols.join(' ')}">${html}</div></section>`;
  });
  const rowLeftHtml = (arr) => arr.map((a, i) => (a.kind === 'sub' ? `<div class="sub${a.line ? ' ln' : ''}">${numWrap(esc(a.title))}</div>` : art(a, arr[i - 1]))).join('');
  const body = bands.length
    ? bandArr.map((bh, i) => `<div class="wrap brow"><div class="col left${i ? ' lrow' : ''}">${i ? rowLeftHtml(rowLeft[i]) : leftHtml}</div><div class="bands">${bh}</div></div>`).join('')
    : `<div class="wrap"><div class="col left">${leftHtml}</div><div class="bands"></div></div>`;
  const lock = unlocked ? '' : `<form class="key" id="key" autocomplete="off"><label>コード <input id="kc" inputmode="numeric" pattern="[0-9]*" maxlength="4" size="4"></label> <button>入力</button> <span id="km"></span></form>`;
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=${viewW}, minimum-scale=0.05, maximum-scale=10">
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2"><link rel="manifest" href="/manifest.webmanifest">
<title>${esc(faxLeft)}</title>
${ogImage ? `<meta property="og:title" content="White Paper"><meta property="og:image" content="${esc(ogImage)}"><meta property="og:image:width" content="1280"><meta property="og:image:height" content="720"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(ogImage)}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Mono:wght@300;400;500;600&family=Noto+Sans+JP:wght@300;400;500;600&display=swap" rel="stylesheet">
<style>
html,body{margin:0;padding:0;background:#fff}
body{font-family:"Noto Sans Mono","Noto Sans JP","Osaka-Mono",monospace;font-weight:300;color:#111;-webkit-text-size-adjust:100%}
.canvas{width:${width}px;padding:16px ${PAD_X}px 140px;box-sizing:border-box;margin:${Math.max(sideM, 0)}px 0 ${Math.max(sideM, 0)}px ${Math.max(sideM, 0)}px}
body{min-width:${viewW}px}
.faxhead{display:flex;justify-content:space-between;align-items:baseline;font-size:15px;letter-spacing:.02em;margin-bottom:64px;white-space:nowrap}
.faxhead .code{font-weight:400}
.key{font-size:14px;margin:0 0 44px}
.key input{font-family:inherit;font-size:14px;font-weight:400;width:4.5em;border:none;border-bottom:1px solid #111;border-radius:0;padding:0 2px;background:transparent;color:#111;outline:none}
.key button{font-family:inherit;font-size:14px;font-weight:300;border:1px solid #111;background:#fff;color:#111;padding:1px 10px;border-radius:0}
.wrap{display:flex;gap:${COL_GAP}px;align-items:flex-start}
.bands{flex:none}
.band{margin-bottom:80px}
.bgrid{display:grid;column-gap:${COL_GAP}px;align-items:start}
.gcell{min-width:0}
.gcell article{margin-bottom:40px}
.cc{margin-bottom:40px}
.cc.k2 .cbody{columns:2;column-gap:${COL_GAP}px}
.crh{display:grid;align-items:end;margin:0 0 10px}
.rcell{display:inline-block;background:#111;color:#fff;font-weight:600;font-size:18px;padding:1px 10px;line-height:1.5}
.rcell .n{font-weight:600}
.gds{display:flex}
.crh2{display:grid;grid-template-columns:1fr 1fr;column-gap:${COL_GAP}px;align-items:end;margin:0 0 10px}
.crh2 .crh{margin:0}
.gh2{height:44px}
.gd{font-size:10px;text-align:center;white-space:nowrap}
.gd.gk{font-size:8px;letter-spacing:-.04em}
.ci{display:grid;align-items:baseline;font-size:14px;line-height:1.95;margin:0 0 8px;break-inside:avoid}
.ctx{min-width:0}
.slot{display:inline-flex;justify-content:center;gap:2px}
.jb{display:inline-block;min-width:1.3em;text-align:center;border:1px solid #111;font-size:11px;line-height:1.35;font-weight:400}
.jb.g{background:#888;border-color:#888;color:#fff}

.bcols{display:flex;gap:${COL_GAP}px;align-items:flex-start}
.ara{margin:10px 0 4px}
.ara-h{margin:0 0 6px;font-size:14px}.ara-h b{font-weight:600}
.ara-w{position:relative;padding-top:2px}
.ara-b{display:flex;height:14px;border:1px solid #bbb}.ara-b i{flex:1}
.ara-b .s1{background:#ececec}.ara-b .s1.on{background:#c9c9c9}.ara-b .s2{background:#f2e9df}.ara-b .s2.on{background:#d9c6b4}.ara-b .s3{background:#f7e3d3}.ara-b .s3.on{background:#e0a37e}.ara-b .s4{background:#f6d8cb}.ara-b .s4.on{background:#d96c47}.ara-b .s5{background:#f3cfc8}.ara-b .s5.on{background:#c9402a}
.ara-d{position:absolute;top:3px;width:12px;height:12px;border-radius:50%;background:#111;border:2px solid #fff;box-shadow:0 0 0 1px #111;transform:translateX(-50%);box-sizing:content-box}
.ara-l{display:flex;font-size:11px;color:#888;margin-top:4px;line-height:1.4}.ara-l span{flex:1;text-align:center}.ara-l span.on{color:#111;font-weight:600}
.ara-t{position:relative;font-size:10px;color:#999;height:14px;line-height:1.4}.ara-t span{position:absolute;transform:translateX(-50%)}.ara-t span:first-child{transform:none}.ara-t span:last-child{transform:translateX(-100%)}
.ara-n{font-size:11px;color:#777;margin:2px 0 0;line-height:1.6}
.pw{display:flex;gap:14px;align-items:flex-start}.pps{flex:none;display:flex;flex-direction:column;gap:8px}.pp{display:block;width:72px;height:72px;background:#eee;overflow:hidden}.pp img{width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block}.ptx{flex:1;min-width:0}.ptx p:first-child{margin-top:0}.pn{margin:0 0 4px}.pnm{font-weight:600}
.ara-x{height:16px;background:#111;margin-top:2px}
.ara-a{font-size:13px;margin:4px 0 0}.ara-a b{font-weight:600;color:#D62B26}
.lvb{position:absolute;left:100%;margin-left:.5em;top:50%;transform:translateY(-50%);letter-spacing:0;background:#D62B26;color:#fff;border:0;border-radius:6px;font:inherit;font-weight:600;font-size:max(15px,.42em);line-height:1;padding:.5em .8em;cursor:pointer;-webkit-tap-highlight-color:transparent;white-space:nowrap}
.lvw{--k:1;position:fixed;left:0;top:0;z-index:50;background:#000;box-shadow:0 calc(var(--k)*2px) calc(var(--k)*14px) rgba(0,0,0,.35);touch-action:none}
.lvw .lvh{display:flex;align-items:center;background:#111;color:#fff;height:calc(var(--k)*34px);padding:0 0 0 calc(var(--k)*10px);font-size:calc(var(--k)*13px);cursor:move;user-select:none;-webkit-user-select:none}
.lvw .lvh span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.lvw .lvh a,.lvw .lvh button{color:#fff;background:none;border:0;font:inherit;font-size:calc(var(--k)*13px);padding:0 calc(var(--k)*10px);height:calc(var(--k)*34px);line-height:calc(var(--k)*34px);text-decoration:none;cursor:pointer}
.lvw .lvh button.x{font-size:calc(var(--k)*20px)}
.lvw .lvf{position:relative;width:100%;aspect-ratio:16/9;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;font-size:calc(var(--k)*13px);text-align:center}
.lvw iframe{position:absolute;left:0;top:0;width:calc(100% / var(--k));height:calc(100% / var(--k));border:0;transform:scale(var(--k));transform-origin:0 0}
.lvw .lvr{position:absolute;right:0;bottom:0;width:calc(var(--k)*26px);height:calc(var(--k)*26px);cursor:nwse-resize;background:linear-gradient(135deg,transparent 55%,#fff 55%,#fff 62%,transparent 62%,transparent 72%,#fff 72%,#fff 79%,transparent 79%)}
.sep{position:relative;border-bottom:2px solid #111;margin-bottom:28px;height:var(--labres,48px)}
.lab{position:absolute;left:0;bottom:0;background:#111;color:#fff;font-weight:600;font-size:var(--lab,23px);line-height:1.25;padding:.12em .55em .08em;white-space:nowrap;letter-spacing:.04em}
.lab .n{font-weight:600}
.lab.past{color:#b8b8b8}
.left{padding-top:var(--leftpad,14px)}
.left.lrow{padding-top:calc(var(--labres,44px) + 30px)}
.brow .bands .band{margin-bottom:80px}
.mbox{border:5px solid #111;padding:14px 18px;margin:0 0 44px;font-size:20px;font-weight:500;line-height:1.7}
.mbox .n{font-weight:500}
.sub{font-size:13px;font-weight:400;margin:0 0 20px;letter-spacing:.04em}
.sub.ln{border-top:1px solid #111;padding-top:10px;margin-top:8px}
.col{width:${COL_W}px;flex:none}
article{margin-bottom:52px}
h2{font-weight:600;font-size:20px;margin:0 0 16px;letter-spacing:.04em}
h2 .add{font-weight:300;font-size:13px;letter-spacing:0;margin-left:6px}
p .add{font-weight:300;font-size:13px;letter-spacing:0;margin-left:2px}
p{font-size:14px;line-height:1.95;margin:0 0 13px}
p.q{padding-left:1em}
.n{font-weight:400}
.b,.b .n{font-weight:500}
h3{font-weight:600;font-size:16px;margin:18px 0 8px;letter-spacing:.04em}
ul.pl{list-style:none;margin:0 0 8px;padding:0;columns:3;column-gap:14px;column-fill:balance}
ul.pl li{font-size:14px;line-height:1.95;break-inside:avoid;white-space:nowrap}
.sc{font-size:11px;font-weight:400;margin-left:2px}
.sd{font-size:8px}
p.bt{margin:0 0 16px}
p.rh{margin:0 0 6px}
.rn{font-size:20px}
.rt{font-weight:600}
h3.cr{font-size:18px}
p.cl{margin:0 0 10px;padding-left:1em;text-indent:-1em}
.pt{font-size:12px;font-weight:300}
.pay.pg{background:#444}
.pay{display:inline-block;background:#D62B26;color:#fff;font-weight:500;border-radius:5px;padding:0 6px;line-height:1.45}
.mk{color:#111;font-size:18px;line-height:1;margin-left:3px;position:relative;top:2px}
.ver,.ver .n{color:#D62B26}
.ver{font-weight:400}
.ver .n,.ver.hy,.hy .n{font-weight:500}
.mk.hit{color:#D62B26}
svg.hm{vertical-align:-2px;width:20px;height:20px;margin-left:3px}
p.rs{margin:0 0 16px}
.u{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:6px}
h3 .add{font-weight:300;font-size:13px;letter-spacing:0;margin-left:6px}
.redact{background:#111;color:#111;padding:2px 0;user-select:none}
</style>
</head>
<body>
<div class="canvas">
<div class="faxhead"><div>${esc(faxLeft)}</div><div class="code">${esc(opsCode)}</div></div>
${lock}
${body}
</div>
<script>
// 第28版：帯の見出しは倍率で大きさを変える。第30版：引いたときは画面上でおよそ16px（帯の幅の8割まで）、寄ったときは23px（大見出し20pxより少し大きい）
(function(){var vv=window.visualViewport,r=document.documentElement,labs=[].slice.call(document.querySelectorAll('.lab')),bs=document.querySelector('.bands');if(!vv||!labs.length)return;
r.style.setProperty('--lab','26px');var avail=0;[].slice.call(document.querySelectorAll('.bands')).forEach(function(b){avail=Math.max(avail,b.getBoundingClientRect().width*0.8);});if(!avail)avail=2000;var cap=400;labs.forEach(function(l){var w=l.getBoundingClientRect().width;if(w>0)cap=Math.min(cap,26*avail/w);});
var s0=vv.scale||1,f0=Math.max(23,Math.min(cap,16/s0)),res=Math.max(44,f0*1.45);r.style.setProperty('--labres',res+'px');
function upd(){var v=Math.max(23,Math.min(cap,res/1.45,16/(vv.scale||1)));r.style.setProperty('--lab',v+'px');var lb=document.getElementById('lvb');if(lb){var la=lb.parentNode,sr=la.parentNode.getBoundingClientRect(),lr=la.getBoundingClientRect(),bw=lb.getBoundingClientRect().width,g=v*.5;lb.style.marginLeft='0';lb.style.left=Math.max(lr.width+g,sr.right-lr.left-bw)+'px';}var l=labs[0];if(l){r.style.setProperty('--leftpad',Math.max(0,res-l.getBoundingClientRect().height)+'px');}}upd();vv.addEventListener('resize',upd);})();
</script>
<script>
(function(){var vv=window.visualViewport;if(!vv)return;var W=${COL_W},cols=[].slice.call(document.querySelectorAll('.col')).filter(function(c){return c.getBoundingClientRect().width<=W*1.2;}),t=0,touch=0;
function sched(){clearTimeout(t);t=setTimeout(snap,240);}
function snap(){if(touch)return;var w=vv.width;if(w>W*2.2||w<W*0.55)return;var cx=vv.pageLeft+w/2,cy=vv.pageTop+vv.height/2,best=null,bd=1e9;
cols.forEach(function(c){var r=c.getBoundingClientRect(),l=r.left+window.scrollX,tp=r.top+window.scrollY;if(cy<tp-200||cy>tp+r.height+200)return;var d=Math.abs(l+r.width/2-cx);if(d<bd){bd=d;best={l:l,w:r.width};}});
if(!best||bd>w*0.6)return;var dx=best.l-(w-best.w)/2-vv.pageLeft;if(Math.abs(dx)<2)return;window.scrollBy({left:dx,top:0,behavior:'smooth'});}
document.addEventListener('touchstart',function(e){touch=e.touches.length;},{passive:true});
document.addEventListener('touchend',function(e){touch=e.touches.length;sched();},{passive:true});
document.addEventListener('touchcancel',function(){touch=0;sched();},{passive:true});
vv.addEventListener('resize',sched);vv.addEventListener('scroll',sched);})();
</script>
${HAS_LIVE ? `<script>
(function(){var b=document.getElementById('lvb');if(!b)return;var vv=window.visualViewport,w=null,st={x:12,y:80,w:Math.min(360,(vv?vv.width*(vv.scale||1):innerWidth)-24)},seq=0,tm=0,cur='';
var PID=location.pathname.split('/')[2]||'',CH='${LIVE_CH}',BOAT=${p.page.sport === 'boat' ? 'true' : 'false'};
function sc(){return vv?vv.scale||1:1;}
function place(now){if(!w)return;var s=sc(),vw=vv?vv.width*s:innerWidth,vh=vv?vv.height*s:innerHeight,ww=Math.max(200,Math.min(st.w,vw-8)),x=Math.max(4-ww*.6,Math.min(st.x,vw-ww*.4)),y=Math.max(4,Math.min(st.y,vh-40));
var ol=vv?vv.offsetLeft:0,ot=vv?vv.offsetTop:0,k=[ol,ot,s,x,y,ww].join(',');if(k===last)return;last=k;w.style.transition='none';w.style.transform='translate3d('+(ol+x/s)+'px,'+(ot+y/s)+'px,0)';w.style.setProperty('--k',String(1/s));w.style.width=(ww/s)+'px';}
// 第60版：ピンチ・ズーム・スクロールの途中は窓を動かさない（iPhone は画面の拡大と窓の位置合わせが1コマずれ、カクカクして見えた）。止まって0.12秒たったら、元の大きさ・位置へ短く戻す
var last='',raf=0,vk='',vt=0,fingers=0;function loop(t){if(!w){raf=0;return;}var k2=vv?[vv.offsetLeft,vv.offsetTop,vv.scale,vv.width].join(','):'';if(k2!==vk){vk=k2;vt=t;}else if(!fingers&&t-vt>120)place(false);raf=requestAnimationFrame(loop);}
document.addEventListener('touchstart',function(e){fingers=e.touches.length;},{passive:true});document.addEventListener('touchend',function(e){fingers=e.touches.length;},{passive:true});document.addEventListener('touchcancel',function(){fingers=0;},{passive:true});
function msg(t){var f=w.querySelector('.lvf');f.innerHTML='';var d=document.createElement('div');d.textContent=t;f.appendChild(d);cur='';}
function mount(src,key){if(cur===key)return;var f=w.querySelector('.lvf');f.innerHTML='';var i=document.createElement('iframe');i.src=src;i.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';i.setAttribute('allowfullscreen','');i.referrerPolicy='strict-origin-when-cross-origin';f.appendChild(i);cur=key;}
function chSrc(){return 'https://www.youtube.com/embed/live_stream?channel='+encodeURIComponent(CH)+'&autoplay=1&mute=1&playsinline=1';}
function check(){var my=++seq;clearTimeout(tm);fetch('/api/live/'+PID,{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){if(my!==seq||!w)return;var a=w.querySelector('.lvh a'),vid=/^[A-Za-z0-9_-]{11}$/.test(d.video_id||'')?d.video_id:null;
var bc=typeof d.embed_url==='string'&&d.embed_url.indexOf('https://front.player.boatrace-cdn.jp/')===0?d.embed_url:null;
a.textContent=(bc||BOAT)?'BOATCAST':'YouTube';a.style.visibility=(BOAT&&!bc)?'hidden':'';a.href=bc?bc:vid?'https://www.youtube.com/watch?v='+vid:'https://www.youtube.com/channel/'+encodeURIComponent(d.channel_id||CH)+'/live';
if(d.state==='live'&&bc){mount(bc,'b'+bc);tm=setTimeout(check,300000);return;}
if(d.state==='live'&&vid){mount('https://www.youtube.com/embed/'+vid+'?autoplay=1&mute=1&playsinline=1','v'+vid);tm=setTimeout(check,300000);return;}
if(d.state==='upcoming'){msg('中継はまだ始まっていない'+(d.start_at?'（開始 '+new Date(d.start_at*1000+9*3600e3).toISOString().slice(11,16)+'）':''));tm=setTimeout(check,60000);return;}
if(d.state==='none'){msg('いま中継は流れていない');tm=setTimeout(check,60000);return;}
if(BOAT){msg('中継を確かめられない');tm=setTimeout(check,60000);return;}mount(chSrc(),'c');tm=setTimeout(check,120000);}).catch(function(){if(my===seq&&w){if(BOAT){msg('中継を確かめられない');tm=setTimeout(check,60000);return;}mount(chSrc(),'c');tm=setTimeout(check,120000);}});}
function open(){if(w){w.remove();w=null;seq++;clearTimeout(tm);return;}
w=document.createElement('div');w.className='lvw';w.innerHTML='<div class="lvh"><span>ライブ中継</span><a target="_blank" rel="noopener">'+(BOAT?'BOATCAST':'YouTube')+'</a><button type="button" class="x" aria-label="閉じる">×</button></div><div class="lvf"></div><div class="lvr"></div>';
document.body.appendChild(w);msg('中継を確かめている');last='';place(true);if(!raf)raf=requestAnimationFrame(loop);check();
w.querySelector('.x').onclick=function(){w.remove();w=null;seq++;clearTimeout(tm);};
drag(w.querySelector('.lvh'),function(dx,dy,o){st.x=o.x+dx;st.y=o.y+dy;});drag(w.querySelector('.lvr'),function(dx,dy,o){var s=sc();st.w=Math.max(200,Math.min(o.w+dx,(vv?vv.width*s:innerWidth)-8));});}
function drag(h,fn){h.addEventListener('pointerdown',function(e){if(e.target.closest('a,button'))return;e.preventDefault();h.setPointerCapture(e.pointerId);var x0=e.clientX*sc(),y0=e.clientY*sc(),o={x:st.x,y:st.y,w:st.w};
function mv(ev){fn(ev.clientX*sc()-x0,ev.clientY*sc()-y0,o);place(true);}function up(){h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);}
h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);});}
b.addEventListener('click',open);})();
</script>
` : ''}
${unlocked ? '' : `<script>
(function(){var f=document.getElementById('key'),i=document.getElementById('kc'),m=document.getElementById('km');
f.addEventListener('submit',function(e){e.preventDefault();var c=i.value.replace(/[^0-9]/g,'');if(c.length!==4){m.textContent='4桁';return;}
m.textContent='';fetch(location.pathname.replace(/\\/$/,'')+'/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:c})})
.then(function(r){return r.json().then(function(j){return [r.status,j]})}).then(function(x){if(x[1].ok){location.reload();return;}
m.textContent=x[0]===429?'しばらく待って入力':'違います';i.value='';}).catch(function(){m.textContent='通信できません';});});})();
</script>`}
</body>
</html>`;
}
