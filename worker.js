// ホワイトペーパー（wpboatkeirin.tokyo） worker.js 第52版（2026-12-13）  ※第52版：一括無料公開（設定 free_all）  ※第51版：ライブ中継（/api/live/ページID、live.js。秘密の値 YT_API_KEY）  ※第50版：リハブのハウス「ホワイトペーパー」へ競輪の買い目を送る（rehab.js、設定 rehab_on、秘密の値 REHAB_HOOK_TOKEN）  ※第49版：開催の前の日の着順（hist）  ※第48版：競輪の開催名が空なら開くときに keirin_cups から入れる  ※第47版：成績の一覧（stats/summary）  ※第46版：little_write がオンなら記事も wpl_ で送れる、記事を出さない／出す（hidden）  ※第45版：返還（返還艇・返還額、全部返還は負けにしない）  ※第44版：1Rの4時間前から1Rの時刻の予報（weatherAheadTick）  ※第43版：競走得点の調べを止めた  ※第42版：的中の払戻額（hitYen）  ※第41版：レース種別（rlabel）  ※第40版：ボートのレースごとの結果の取得（boat-result.js）、開催ページへ締切・結果・的中の印・結果一覧の材料  ※第39版：買い目の式ごとの点数  ※第38版：そろえる操作で前の考察を残す選択（keep=first）  ※第37版：同じレースの考察が2本以上なら新しい1本だけ出す（そろえる操作で前の本を race_old に）  ※第36版：考察をそろえる操作で全角・「レース」も読み、読めなかった見出しを返す  ※旧：第35版（2026-12-09）  ※第35版：競走得点のありかを探す一時の調べ（keirin-fetch.js scoreProbe、管理画面に結果）  ※第34版：管理画面から、前の形で届いた考察を新しい形（kind=race・見出し○R）にそろえる（ボンバイエが許可した開催だけ。加筆のみの原則の例外）  ※第33版：考察と買い目をレースごとに組にして右の列に（締切は買い目の無いレースにも）  ※第32版：買い目の圧縮表記と「○R 投票締切 H:MM」  ※第31版：開催ページに記録した買い目を日ごとに出す（解除前は黒塗り）  ※第30版：開催ページの冒頭に出場選手（players.js）、管理画面に競走得点の項目名  ※第29版：開催ページの冒頭に場の基本情報（venues.js・venue-stats.js）、場ごとの集計を毎日（wp_venue_stats）  ※第28版：時事・開催のポストを日付が変わったら消す（posts.js prunePosts）  ※第27版：開催ごとの「無料」（wp_pages.free。オンなら黒塗りも全員に見せ、コードの入力欄を出さない。ボンバイエ決定・案B）  ※第26版：ポストと買い目の送信は、設定 little_write がオンならリトル用トークン（wpl_）でも受け付ける（ボンバイエ決定・案4。記事は wph_ のみ）  ※第25版：X のポストの置き場（posts.js。POST /api/hook/posts、管理画面「ポスト」、/api/little/posts）  ※第24版：ボートの過去結果の出口 /api/little/boat-history（boat-history.js）  ※第23版：WinTicket を使う定期処理（自動選定・競輪の取得・過去結果DB）を、自分自身へのサービス連携の fetch で動かす（定期実行は配置の指定〈東京〉が効かず、国外の拠点で動くと 477 になるため）  ※第22版：ボートの締切前オッズ（boat-odds.js）  ※第21版：競輪の過去結果DB（hist.js。Brain の CSV の取り込み、不足分の WinTicket 取得、/api/little/history）  ※第20版：トークンの照合の前に、見えない文字（ゼロ幅・改行・空白）と前後の引用符を取り除く（コピー時に2文字混ざって照合できなかったため）  ※第19版：/api/hook/ping の token_invalid に、受け取った値の頭4文字と長さだけを添える（値そのものは出さない。連携の不具合の切り分け用）  ※第18版：/api/hook/… に GET（トークンの確認だけ。連携先の登録時の確認用）  ※第17版：選手コメントをページにそのまま載せる（comment-post.js。停止は comment_post_off）  ※第16版：リトルからの記事の加筆 POST /api/hook/articles（素材と同じトークン。event_id で二重を防ぐ）  ※第15版：ボートの直前情報と前検タイム（boat-before.js）  ※第14版：自動公開の切り替え（設定 auto_publish。オンなら自動選定で作ったページをすぐ公開）  ※第13版：X 配信用サムネイル（thumb.js。/og/ページID/YYYYMMDD.png）、開催ページに og:image、robots.txt で X のカード取得だけ許可  ※第12版：/api/collector/…（GitHub Actions で読んだボートの前日予想 PDF のコメントの受け取り。収集用トークン）  ※第11版：買い目の記録・結果照合・累積の集計（bets.js。/api/hook/bets、管理画面の買い目と成績）  ※第10版：ボートの選手コメント（boat-comments.js。各場サイトから）  ※第9版：リトルが取りに来る置き場（little.js。/api/little/…、リトル用トークン）。競輪の選手コメントの取得（keirin-fetch.js 第3版）  ※第8版：天気の加筆（weather.js）。記事に加筆の行（wp_article_lines）  ※第7版：競輪の取得（keirin-fetch.js）を定期実行に、管理画面の「取得」に競輪の状況  ※第6版：競輪の開催名から場名とグレードの重なりを除く（冠の無い開催は開催名なし）  ※第5版：対象開催の自動選定（select.js）。選んだ開催は下書きでページを作り、コードも発行  ※第4版：ホーム画面に追加したときのアイコン・ファビコン（public/ に置き、静的アセットとして配信）  ※第3版：ボートの公式ダウンロードの取得（boat-fetch.js）を定期実行に。管理画面に取得の状況  ※第2版：ホームに小さくロゴ（文字で再現）
// 構成：GitHub のリポジトリ直下に全ファイルを置き、main への push で自動デプロイ（Workers Builds）。
//   アイコン類（public/ の中）だけは静的アセットとして配信し、それ以外のアドレスはすべてこのファイルが受け取る。
//     /p/ページID           … 開催ページ（表のページ）。一般ユーザーが入れるのはここだけ
//     /p/ページID/unlock    … コードの照合（POST）
//     /admin                … 管理ページ（4桁パスコード）
//     /api/admin/…          … 管理ページの窓口
//     /api/hook/materials   … lhh（Muse）からの素材の受け口（Bearer トークン）
//     /api/hook/articles    … lhh（リトル）からの記事の加筆（素材と同じトークン）
//     /api/hook/bets        … lhh（リトル）からの買い目の受け口（素材と同じトークン。bets.js）
//     /api/little/…         … リトル（lhh）が取りに来る置き場（リトル用の Bearer トークン。little.js）
//     /og/ページID/YYYYMMDD.png … X 配信用サムネイル（thumb.js）
//     /                     … 白地の中央に小さくロゴだけ（ホームへは入れない）
//     それ以外              … 何もない白いページ
// 型の出どころ：土台は Rehab（フラット構成・フック受付）、コードの照合・回数制限・計測は BattleBank。

import { renderPage } from './page.js';
import ADMIN_HTML from './admin.html';
import { BOAT_SCHEMA, BOAT_TABLES, boatTick, boatStatus } from './boat-fetch.js';
import { WEATHER_SCHEMA, weatherTick, weatherAheadTick } from './weather.js';
import { BOAT_COMMENT_SCHEMA, boatCommentTick, boatCommentStatus, pdfTargets, saveCollected } from './boat-comments.js';
import { KEIRIN_SCHEMA, KEIRIN_TABLES, keirinTick, keirinStatus, scoreProbe } from './keirin-fetch.js';
import { littleMeetings, littleMeeting } from './little.js';
import { thumbPng } from './thumb.js';
import { COMMENT_POST_SCHEMA, commentPostTick } from './comment-post.js';
import { BOAT_BEFORE_SCHEMA, boatBeforeTick } from './boat-before.js';
import { BOAT_ODDS_SCHEMA, boatOddsTick } from './boat-odds.js';
import { BOAT_RESULT_SCHEMA, boatResultTick } from './boat-result.js';
import { littleBoatHistory, littleBoatHistorySummary } from './boat-history.js';
import { VENUE_STATS_SCHEMA, venueStatsTick, venueStats, venueBlock } from './venue-stats.js';
import { playersBlock, scoreCandidates } from './players.js';
import { formatBets } from './betfmt.js';
import { POSTS_SCHEMA, savePosts, adminPosts, adminPostAction, littlePosts, prunePosts } from './posts.js';
import { HIST_SCHEMA, HIST_TABLES, histTick, histStatus, histRetrySkips, importCsvRows, littleHistory, littleHistorySummary } from './hist.js';
import { rehabTick, rehabStatus } from './rehab.js';
import { liveNow, KEIRIN_LIVE, BOAT_LIVE } from './live.js';
import { TERMS_HTML, PRIVACY_HTML } from './legal.js';
import { BETS_SCHEMA, addBets, settleTick, listBets, betStats, betSummary } from './bets.js';
import { SELECT_SCHEMA, selectTick, gradeTick, selectStatus, previewCandidates, cleanKeirinName } from './select.js';

// ---------------------------------------------------------------------
// 小道具
// ---------------------------------------------------------------------
const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});
const html = (body, status = 200, headers = {}) => new Response(body, {
  status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...headers },
});
const BLANK = '<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title></title><style>html,body{margin:0;background:#fff}</style></head><body></body></html>';
const blank = (status = 200) => html(BLANK, status);
// ホーム：白地の中央に小さくロゴ（仕様：「White Paper」全て同サイズ・Light 300。末尾の r の右にブロックカーソル状の黒い四角。
//   幅はフォントサイズの約0.47倍・高さ約0.88倍・下端をベースラインに揃える・文字との間隔約0.16倍。ブロックまで含めて中央配置）
const HOME = '<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>White Paper</title><meta property="og:title" content="White Paper"><meta property="og:type" content="website"><meta property="og:url" content="https://wpboatkeirin.tokyo/"><meta property="og:image" content="https://wpboatkeirin.tokyo/og-home.png?v=1"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="https://wpboatkeirin.tokyo/og-home.png?v=1"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2"><link rel="manifest" href="/manifest.webmanifest">'
  + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
  + '<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Mono:wght@300&display=swap" rel="stylesheet">'
  + '<style>html,body{margin:0;height:100%;background:#fff}body{display:flex;align-items:center;justify-content:center}'
  + '.logo{font-family:"Noto Sans Mono",monospace;font-weight:300;font-size:18px;color:#000;white-space:nowrap;line-height:1}'
  + '.logo i{display:inline-block;width:.47em;height:.88em;margin-left:.16em;background:#000;vertical-align:baseline}'
  + '.legal{position:fixed;left:0;right:0;bottom:14px;text-align:center;font-family:-apple-system,"Hiragino Sans",sans-serif;font-size:10px;letter-spacing:.04em}.legal a{color:#bbb;text-decoration:none;margin:0 8px}</style></head>'
  + '<body><div class="logo">White Paper<i></i></div><div class="legal"><a href="/terms">利用規約</a><a href="/privacy">プライバシーポリシー</a></div></body></html>';

// 2026-12-10（ボンバイエ指示）：漂う場の名前を押すと、その開催のページへ。ホームのロゴの文字を押すと、今日公開中の開催の場の名前（「唐津」など）だけが、不規則な間でぽこっと出てきて、ゆっくりばらばらに漂う。もう一度押すと消えて、また出直す
async function homePage(env) {
  let names = [];
  try {
    const today = jstDate();
    const rows = (await env.DB.prepare("SELECT id, venue_name, slot, first_post FROM wp_pages WHERE status = 'open' AND start_date <= ?1 AND end_date >= ?1").bind(today).all()).results;
    const seen = new Set();
    for (const r of rows) { const n = String(r.venue_name || '').trim(); if (n && !seen.has(n)) { seen.add(n); names.push({ n, u: '/p/' + r.id }); } }
  } catch (e) { names = []; }
  const txt = encodeURIComponent([...new Set(names.map((x) => x.n).join(''))].join(''));
  const js = `(function(){var N=${JSON.stringify(names).replace(/</g, '\\u003c')},L=document.querySelector('.logo'),F=[],raf=0,gen=0;`
    + `function R(a,b){return a+Math.random()*(b-a)}`
    + `function clear(){F.forEach(function(f){f.el.style.transition='opacity 1.2s';f.el.style.opacity='0';var e=f.el;setTimeout(function(){e.remove()},1300)});F=[]}`
    + `function pop(name,g){if(g!==gen)return;var r=L.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,a=R(0,Math.PI*2),d=R(60,Math.min(innerWidth,innerHeight)*.42);`
    + `var el=document.createElement('a');el.className='fl';el.href=name.u;el.textContent=name.n;document.body.appendChild(el);var w=el.offsetWidth,h=el.offsetHeight;`
    + `var f={el:el,x:cx-w/2,y:cy-h/2,tx:cx+Math.cos(a)*d-w/2,ty:cy+(Math.sin(a)<0?-1:1)*Math.max(34,Math.abs(Math.sin(a)*d))-h/2,vx:R(-1,1)*R(3,7),vy:R(-1,1)*R(3,7),ph:R(0,6.3),t0:performance.now(),w:w,h:h};`
    + `el.style.transform='translate('+f.x+'px,'+f.y+'px) scale(.4)';F.push(f);if(!raf)raf=requestAnimationFrame(step)}`
    + `function step(t){raf=0;F.forEach(function(f){var k=Math.min(1,(t-f.t0)/700),e=1-Math.pow(1-k,3);`
    + `if(k<1){f.cx=f.x+(f.tx-f.x)*e;f.cy=f.y+(f.ty-f.y)*e;f.el.style.opacity=String(Math.min(1,k*2.2))}else{if(!f.l){f.l=t;f.cx=f.tx;f.cy=f.ty;f.el.style.opacity='1'}var dt=Math.min(.05,(t-f.l)/1000);f.l=t;`
    + `f.vx+=R(-1,1)*.6*dt*10;f.vy+=R(-1,1)*.6*dt*10;var sp=Math.hypot(f.vx,f.vy);if(sp>9){f.vx*=9/sp;f.vy*=9/sp}if(sp<2.5){f.vx*=1.1;f.vy*=1.1}`
    + `var lr=L.getBoundingClientRect();if(f.cx+f.w>lr.left-16&&f.cx<lr.right+16&&f.cy+f.h>lr.top-14&&f.cy<lr.bottom+14){f.vy+=((f.cy+f.h/2)<(lr.top+lr.height/2)?-1:1)*dt*14}F.forEach(function(o){if(o===f||!o.l)return;var dx=(f.cx+f.w/2)-(o.cx+o.w/2),dy=(f.cy+f.h/2)-(o.cy+o.h/2),lim=(f.w+o.w)/2+14;if(Math.abs(dx)<lim&&Math.abs(dy)<f.h+10){var q=dx||R(-1,1);f.vx+=(q>0?1:-1)*dt*12;f.vy+=(dy>=0?1:-1)*dt*4}});f.cx+=f.vx*dt;f.cy+=f.vy*dt+Math.sin(t/1700+f.ph)*.04;var m=8;if(f.cx<m){f.cx=m;f.vx=Math.abs(f.vx)}if(f.cx>innerWidth-f.w-m){f.cx=innerWidth-f.w-m;f.vx=-Math.abs(f.vx)}if(f.cy<m){f.cy=m;f.vy=Math.abs(f.vy)}if(f.cy>innerHeight-f.h-m){f.cy=innerHeight-f.h-m;f.vy=-Math.abs(f.vy)}}`
    + `var sc=k<1?.4+.6*e+Math.sin(k*Math.PI)*.12:1;f.el.style.transform='translate('+f.cx+'px,'+f.cy+'px) scale('+sc+')'});if(F.length)raf=requestAnimationFrame(step)}`
    + `var inv=null,on=false,c0='',cur=L.querySelector('.tx i'),tm=0;function invert(){on=!on;clearTimeout(tm);if(!inv){inv=document.createElement('span');inv.className='inv';inv.setAttribute('aria-hidden','true');inv.textContent='White Paper';L.appendChild(inv);var ir=inv.getBoundingClientRect(),cr=cur.getBoundingClientRect(),cw=cr.width;c0='inset('+(cr.top-ir.top)+'px 0px '+(ir.bottom-cr.bottom)+'px '+(ir.width-cw)+'px)';inv.style.clipPath=c0;inv.offsetWidth;inv.style.transition='clip-path .75s cubic-bezier(.6,0,.25,1)'}if(on){L.classList.add('on');inv.style.visibility='visible';inv.style.clipPath='inset(0px 0px 0px 0px)'}else{inv.style.clipPath=c0;tm=setTimeout(function(){inv.style.visibility='hidden';L.classList.remove('on')},760)}}`
    + `L.addEventListener('click',function(){invert();if(!N.length)return;gen++;var g=gen;if(F.length)clear();var order=N.slice().sort(function(){return Math.random()-.5}),at=F.length?900:R(80,300);`
    + `order.forEach(function(n){setTimeout(function(){pop(n,g)},at);at+=Math.random()<.3?R(90,220):R(450,1600)})})})();`;
  const page = HOME.replace('</style></head>',
    '.logo{cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;position:relative}'
    + '.inv{position:absolute;left:-.4em;top:-.1em;padding:.1em .4em;background:#000;color:#fff;white-space:nowrap;line-height:1;pointer-events:none}'
    + '.tx i{animation:bl 1.06s steps(1) infinite}.logo.on .tx i{visibility:hidden;animation:none}@keyframes bl{50%{opacity:0}}'
    + '.fl{position:fixed;left:0;top:0;font-family:"Noto Sans Mono","Noto Sans JP",sans-serif;font-weight:300;font-size:16px;color:#000;white-space:nowrap;line-height:1;opacity:0;text-decoration:none;-webkit-tap-highlight-color:transparent;padding:6px;margin:-6px;will-change:transform}</style>'
    + `<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300&display=swap&text=${txt}" rel="stylesheet"></head>`)
    .replace('<div class="logo">White Paper<i></i></div>', '<div class="logo"><span class="tx">White Paper<i></i></span></div>').replace('</body>', `<script>${js}</script></body>`);
  return html(page);
}

function readCookie(request, name) {
  const c = request.headers.get('Cookie') || '';
  for (const part of c.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
function rid(len, chars = 'abcdefghjkmnpqrstuvwxyz23456789') {
  const b = crypto.getRandomValues(new Uint8Array(len));
  return [...b].map((x) => chars[x % chars.length]).join('');
}
async function sha256hex(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function readBody(request, max = 20000) {
  const t = await request.text();
  if (t.length > max) return null;
  try { return JSON.parse(t); } catch (e) { return null; }
}
// 日付 'YYYY-MM-DD' の日本時間0時（unix秒）
const jstMidnight = (ymd) => Math.floor(Date.parse(ymd + 'T00:00:00+09:00') / 1000);
const addDays = (ymd, n) => jstDate(jstMidnight(ymd) + n * 86400 + 3600);
const md = (ymd) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}`;

// ---------------------------------------------------------------------
// データベースの表（起動して最初の依頼のときに、足りなければ作る。内容は schema.sql と同じ）
// ---------------------------------------------------------------------
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wp_settings ( name TEXT PRIMARY KEY, value TEXT )`,
  `CREATE TABLE IF NOT EXISTS wp_pages ( id TEXT PRIMARY KEY, sport TEXT NOT NULL CHECK (sport IN ('keirin','boat')), venue_code TEXT, venue_name TEXT NOT NULL, meeting_name TEXT NOT NULL, grade TEXT, start_date TEXT NOT NULL, end_date TEXT NOT NULL, days INTEGER NOT NULL, slot TEXT NOT NULL DEFAULT 'day' CHECK (slot IN ('morning','day','nighter','midnight')), first_post TEXT, ops_code TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','open','closed')), created_at INTEGER NOT NULL, published_at INTEGER, closed_at INTEGER )`,
  `CREATE INDEX IF NOT EXISTS idx_wp_pages_dates ON wp_pages(end_date, start_date)`,
  // 記事（加筆のみ。更新・削除の窓口は作らない）
  `CREATE TABLE IF NOT EXISTS wp_articles ( id INTEGER PRIMARY KEY AUTOINCREMENT, page_id TEXT NOT NULL REFERENCES wp_pages(id), day_no INTEGER NOT NULL, kind TEXT, title TEXT, body TEXT NOT NULL, created_at INTEGER NOT NULL, source TEXT )`,
  `CREATE INDEX IF NOT EXISTS idx_wp_articles_page ON wp_articles(page_id, id)`,
  // 黒塗りの中身（記事ごと・何番目か）
  `CREATE TABLE IF NOT EXISTS wp_article_events ( event_id TEXT PRIMARY KEY, article_id INTEGER NOT NULL, created_at INTEGER NOT NULL )`,
  `CREATE TABLE IF NOT EXISTS wp_secrets ( article_id INTEGER NOT NULL REFERENCES wp_articles(id), idx INTEGER NOT NULL, text TEXT NOT NULL, PRIMARY KEY (article_id, idx) )`,
  // コード（4桁）。ページごと。note_url は配布した note の記事
  `CREATE TABLE IF NOT EXISTS wp_codes ( id INTEGER PRIMARY KEY AUTOINCREMENT, page_id TEXT NOT NULL REFERENCES wp_pages(id), code TEXT NOT NULL, valid_from INTEGER NOT NULL, valid_until INTEGER NOT NULL, note_url TEXT, created_at INTEGER NOT NULL )`,
  `CREATE INDEX IF NOT EXISTS idx_wp_codes_page ON wp_codes(page_id, valid_until)`,
  // 4桁の入力の失敗回数（接続元ごと・1時間ごと・種類ごと：page／admin）
  `CREATE TABLE IF NOT EXISTS wp_code_fails ( kind TEXT NOT NULL, ip_key TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (kind, ip_key, slot) )`,
  // 計測：ページを開いた回数（日ごと）、開いた端末（日ごと）、解除した端末（＝購入数の把握）、コードの入力の成否
  `CREATE TABLE IF NOT EXISTS wp_m_views ( page_id TEXT NOT NULL, day TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (page_id, day) )`,
  `CREATE TABLE IF NOT EXISTS wp_m_visitors ( page_id TEXT NOT NULL, day TEXT NOT NULL, vid TEXT NOT NULL, PRIMARY KEY (page_id, day, vid) )`,
  `CREATE TABLE IF NOT EXISTS wp_m_unlocks ( page_id TEXT NOT NULL, vid TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (page_id, vid) )`,
  `CREATE TABLE IF NOT EXISTS wp_m_tries ( page_id TEXT NOT NULL, day TEXT NOT NULL, ok INTEGER NOT NULL DEFAULT 0, ng INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (page_id, day) )`,
  // lhh（Muse）からの素材
  `CREATE TABLE IF NOT EXISTS wp_materials ( id INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT NOT NULL UNIQUE, sport TEXT, venue TEXT, race_date TEXT, page_id TEXT, racer TEXT, category TEXT, title TEXT, body TEXT NOT NULL, source TEXT, source_url TEXT, fetched_at TEXT, confirmed INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL )`,
  `CREATE INDEX IF NOT EXISTS idx_wp_materials_date ON wp_materials(race_date, venue)`,
  `CREATE TABLE IF NOT EXISTS wp_admin_log ( id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, action TEXT NOT NULL, target TEXT, note TEXT )`,
];
let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND (name LIKE 'wp_%' OR name LIKE 'boat_%')").first();
  const row2 = await env.DB.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name LIKE 'keirin_%'").first();
  if (!row || row.n < 14 + COMMENT_POST_SCHEMA.length + BOAT_TABLES + BOAT_COMMENT_SCHEMA.length + BOAT_BEFORE_SCHEMA.length + BOAT_ODDS_SCHEMA.length + BOAT_RESULT_SCHEMA.length + 2 + SELECT_SCHEMA.length + WEATHER_SCHEMA.length || !row2 || row2.n < KEIRIN_TABLES + HIST_TABLES) await env.DB.batch([...SCHEMA, ...COMMENT_POST_SCHEMA, ...BETS_SCHEMA, ...BOAT_SCHEMA, ...BOAT_COMMENT_SCHEMA, ...BOAT_BEFORE_SCHEMA, ...BOAT_ODDS_SCHEMA, ...BOAT_RESULT_SCHEMA, ...POSTS_SCHEMA, ...VENUE_STATS_SCHEMA, ...SELECT_SCHEMA, ...KEIRIN_SCHEMA, ...HIST_SCHEMA, ...WEATHER_SCHEMA].map((q) => env.DB.prepare(q)));
  // 後から足した列（第5版：wp_pages.origin＝'auto' は自動選定で作ったページ）
  const cols = (await env.DB.prepare("SELECT name FROM pragma_table_info('wp_pages')").all()).results.map((c) => c.name);
  if (!cols.includes('origin')) await env.DB.prepare('ALTER TABLE wp_pages ADD COLUMN origin TEXT').run();
  // 第27版：wp_pages.free＝1 なら無料（黒塗りも全員に見せる）
  if (!cols.includes('free')) await env.DB.prepare('ALTER TABLE wp_pages ADD COLUMN free INTEGER NOT NULL DEFAULT 0').run();
  // 第46版：wp_articles.hidden＝1 なら開催ページに出さない（消さない。管理画面で戻せる）
  const acols = (await env.DB.prepare("SELECT name FROM pragma_table_info('wp_articles')").all()).results.map((c) => c.name);
  if (!acols.includes('hidden')) await env.DB.prepare('ALTER TABLE wp_articles ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0').run();
  // 2026-12-17：wp_articles.players＝選手ニュースで取り上げた選手（[{id, name}] の JSON。写真と名前を出す）
  if (!acols.includes('players')) await env.DB.prepare('ALTER TABLE wp_articles ADD COLUMN players TEXT').run();
  // 第6版：自動で作った競輪のページの開催名から、場名＋競輪とグレードの重なりを取り除く（第5版で作った分の手当て）
  const dup = (await env.DB.prepare("SELECT id, venue_name, meeting_name, grade FROM wp_pages WHERE sport = 'keirin' AND origin = 'auto' AND meeting_name LIKE venue_name || '競輪%'").all()).results;
  for (const r of dup) await env.DB.prepare('UPDATE wp_pages SET meeting_name = ? WHERE id = ?').bind(cleanKeirinName(r.meeting_name, r.venue_name, r.grade), r.id).run();
  schemaReady = true;
}
async function getSetting(env, name) {
  const r = await env.DB.prepare('SELECT value FROM wp_settings WHERE name = ?').bind(name).first();
  return r ? r.value : null;
}
async function setSetting(env, name, value) {
  await env.DB.prepare('INSERT OR REPLACE INTO wp_settings (name, value) VALUES (?, ?)').bind(name, value).run();
}
// 署名の鍵（最初に使うときに作ってデータベースに持つ）
async function signKey(env) {
  let s = await getSetting(env, 'sign_key');
  if (!s) {
    s = rid(48, 'abcdef0123456789');
    await env.DB.prepare('INSERT OR IGNORE INTO wp_settings (name, value) VALUES (?, ?)').bind('sign_key', s).run();
    s = await getSetting(env, 'sign_key');
  }
  return s;
}
async function adminLog(env, action, target, note) {
  await env.DB.prepare('INSERT INTO wp_admin_log (at, action, target, note) VALUES (?, ?, ?, ?)').bind(now(), action, target || null, note ? JSON.stringify(note) : null).run();
}

// ---------------------------------------------------------------------
// 回数制限（BattleBank と同じ型）
// ---------------------------------------------------------------------
async function rateLimit(request, env, kind) {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return null;
  const limiter = env[kind];
  if (!limiter || typeof limiter.limit !== 'function') return null;
  try {
    const { success } = await limiter.limit({ key: ip });
    if (success) return null;
  } catch (e) { return null; }
  return json({ ok: false, error: 'rate_limited' }, 429, { 'Retry-After': '30' });
}
// 4桁の入力の失敗：接続元ごと・1時間に FAIL_MAX 回で止める
const FAIL_MAX = 10;
async function failKey(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  return (await hmacHex(await signKey(env), 'ip:' + ip)).slice(0, 24);
}
async function failCount(env, kind, ipKey) {
  const r = await env.DB.prepare('SELECT n FROM wp_code_fails WHERE kind = ? AND ip_key = ? AND slot = ?').bind(kind, ipKey, Math.floor(now() / 3600)).first();
  return r ? r.n : 0;
}
async function failAdd(env, kind, ipKey) {
  await env.DB.prepare('INSERT INTO wp_code_fails (kind, ip_key, slot, n) VALUES (?, ?, ?, 1) ON CONFLICT(kind, ip_key, slot) DO UPDATE SET n = n + 1')
    .bind(kind, ipKey, Math.floor(now() / 3600)).run();
}

// ---------------------------------------------------------------------
// 入口
// ---------------------------------------------------------------------
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      await ensureSchema(env);
      if (url.pathname === '/__internal/wt-tick' && request.method === 'POST') return internalWtTick(request, env);
      return await route(request, env, url, ctx);
    } catch (e) {
      console.error('wp error:', e && e.stack ? e.stack : e);
      return url.pathname.startsWith('/api/') ? json({ ok: false, error: 'server_error' }, 500) : blank(500);
    }
  },
  async scheduled(event, env, ctx) {
    try {
      await ensureSchema(env);
      await oneoffDelBets(env);      // 2026-12-13：静岡ミッドナイト2日目の誤送信分（別 event_id の二重）を1回だけ消す
      await pruneMetrics(env);
      await boatTick(env);      // 第3版：ボートの公式ダウンロードの取得
      await wtTicks(env);      // 第23版：自動選定・競輪の取得・過去結果DB（WinTicket を使うもの。東京で動かす）
      await weatherTick(env);      // 第8版：天気の加筆（発走30分前に1行）
      await weatherAheadTick(env);      // 第44版：最初のレースの4時間前に1回、1R・中ほど・最終レースの予報（リトル用）
    } catch (e) {
      console.error('scheduled error:', e && e.stack ? e.stack : e);
    }
    try {
      await venueStatsTick(env);      // 第29版：場ごとの集計（毎日4時台。初回はすぐ）
    } catch (e) {
      console.error('venue stats error:', e && e.stack ? e.stack : e);
    }
    try {
      await prunePosts(env);      // 第28版：時事・開催のポストは届いた日の 23:59 まで
    } catch (e) {
      console.error('posts prune error:', e && e.stack ? e.stack : e);
    }
    try {
      await boatResultTick(env);      // 第40版：ボートのレースごとの結果（締切の3分後から。照合より先に）
    } catch (e) {
      console.error('boat result error:', e && e.stack ? e.stack : e);
    }
    try {
      await settleTick(env);      // 第11版：買い目の結果照合
    } catch (e) {
      console.error('settle error:', e && e.stack ? e.stack : e);
    }
    try {
      await rehabTick(env);      // 第50版：リハブのハウスへ競輪の買い目（締切の17分前）
    } catch (e) {
      console.error('rehab error:', e && e.stack ? e.stack : e);
    }
    try {
      await commentPostTick(env);      // 第17版：選手コメントをページに載せる
    } catch (e) {
      console.error('comment post error:', e && e.stack ? e.stack : e);
    }
    try {
      await boatBeforeTick(env);      // 第15版：ボートの直前情報・前検タイム
    } catch (e) {
      console.error('boat before error:', e && e.stack ? e.stack : e);
    }
    try {
      await boatOddsTick(env);      // 第22版：ボートの締切前オッズ
    } catch (e) {
      console.error('boat odds error:', e && e.stack ? e.stack : e);
    }
    try {
      await boatCommentTick(env);      // 第10版：ボートの選手コメント（ほかの取得を止めないよう別に囲む）
    } catch (e) {
      console.error('boat comment error:', e && e.stack ? e.stack : e);
    }
  },
};

// ---------------------------------------------------------------------
// 第23版：WinTicket を使う定期処理を東京で動かす
//   定期実行（scheduled）には配置の指定（placement）が効かず、空いている国外の拠点で動くことがある（Cloudflare の文書：配置は fetch の処理だけに効く）。
//   WinTicket は国外からの接続を 477 で断るため、自分自身へのサービス連携（SELF）で fetch を起こし、その中で動かす。
//   合言葉（wp_settings の internal_key）は初回に作る。SELF が使えないときは今までどおりその場で動かす
// ---------------------------------------------------------------------
async function runWtTicks(env) {
  const out = {};
  for (const [name, fn] of [['select', () => selectTick(env, (pick) => autoCreatePage(env, pick))], ['grade', () => gradeTick(env, (pick) => autoCreatePage(env, pick))], ['keirin', () => keirinTick(env)], ['hist', () => histTick(env)]]) {
    try { await fn(); out[name] = 'ok'; } catch (e) { out[name] = 'error'; console.error(name + ' error:', e && e.stack ? e.stack : e); }
  }
  // 出口の拠点を10分に1回記録（管理画面で確かめる）
  const last = await getSetting(env, 'wt_colo_at');
  if (!last || Number(last) < Math.floor(Date.now() / 1000) - 600) {
    try {
      const t = await (await fetch('https://www.cloudflare.com/cdn-cgi/trace', { signal: AbortSignal.timeout(5000) })).text();
      const colo = (/^colo=(\w+)/m.exec(t) || [])[1] || '?', loc = (/^loc=(\w+)/m.exec(t) || [])[1] || '?';
      await setSetting(env, 'wt_colo', `${colo} ${loc}`);
    } catch (e) { /* 記録できなくても続ける */ }
    await setSetting(env, 'wt_colo_at', String(Math.floor(Date.now() / 1000)));
  }
  return out;
}
async function wtTicks(env) {
  let key = await getSetting(env, 'internal_key');
  if (!key) { key = rid(40); await setSetting(env, 'internal_key', key); }
  if (env.SELF && typeof env.SELF.fetch === 'function') {
    try {
      const res = await env.SELF.fetch('https://self.internal/__internal/wt-tick', { method: 'POST', headers: { 'X-WP-Internal': key } });
      if (res.ok) { await res.text(); await setSetting(env, 'wt_via', 'self'); return; }
      await setSetting(env, 'wt_via', 'self_failed_' + res.status);
    } catch (e) {
      await setSetting(env, 'wt_via', 'self_error');
      console.error('self fetch error:', e && e.stack ? e.stack : e);
    }
  } else await setSetting(env, 'wt_via', 'local');
  await runWtTicks(env);
}
async function internalWtTick(request, env) {
  const key = await getSetting(env, 'internal_key');
  const got = request.headers.get('X-WP-Internal') || '';
  if (!key || got.length !== key.length || !timingSafeEqualStr(got, key)) return blank(404);
  const out = await runWtTicks(env);
  return json({ ok: true, ...out });
}
function timingSafeEqualStr(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function route(request, env, url, ctx) {
  const path = url.pathname;
  const method = request.method;

  // 開催ページ
  let m = /^\/p\/([a-z0-9]{10})\/?$/.exec(path);
  if (m && method === 'GET') return pageView(request, env, m[1], ctx);
  m = /^\/p\/([a-z0-9]{10})\/unlock$/.exec(path);
  if (m && method === 'POST') return pageUnlock(request, env, m[1]);

  // 管理ページ
  if (path === '/admin' && method === 'GET') return html(ADMIN_HTML, 200, { 'X-Frame-Options': 'DENY' });
  if (path === '/api/admin/login' && method === 'POST') return adminLogin(request, env);
  if (path === '/api/admin/logout' && method === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': `${ADMIN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
  if (path.startsWith('/api/admin/')) {
    const limited = await rateLimit(request, env, method === 'GET' ? 'RL_READ' : 'RL_WRITE');
    if (limited) return limited;
    if (!(await isAdmin(request, env))) return json({ ok: false, error: 'login_required' }, 401);
    if (method !== 'GET' && !sameOrigin(request, url)) return json({ ok: false, error: 'origin' }, 403);
    return adminRoute(request, env, url, path.slice('/api/admin/'.length), method);
  }

  // lhh（Muse）からの素材
  if (path === '/api/hook/materials' && method === 'POST') return hookMaterials(request, env, url);
  if (path === '/api/hook/bets' && method === 'POST') return hookBets(request, env, url);
  if (path === '/api/hook/articles' && method === 'POST') return hookArticles(request, env, url);
  if (path === '/api/hook/posts' && method === 'POST') return hookPosts(request, env, url);
  // 第18版：トークンの確認だけ（GET・HEAD）。連携先が登録のときに確かめに来る場合のため。何も書き込まない
  if (/^\/api\/hook(\/(materials|bets|articles|posts|ping))?\/?$/.test(path) && (method === 'GET' || method === 'HEAD')) return hookPing(request, env);
  // GitHub Actions（tools/boat_pdf.py）からの収集
  if (path.startsWith('/api/collector/')) return collectorRoute(request, env, url, path.slice('/api/collector/'.length), method);
  // リトル（lhh）が取りに来る置き場
  if (path.startsWith('/api/little/') && method === 'GET') return littleRoute(request, env, url, path.slice('/api/little/'.length));

  // 第51版：開催ページの「ライブ中継 を見る」。その場の YouTube の放送中の動画（live.js）
  m = /^\/api\/live\/([a-z0-9]{10})$/.exec(path);
  if (m && method === 'GET') {
    const pg = await env.DB.prepare('SELECT id, sport, venue_code, venue_name, status FROM wp_pages WHERE id = ?').bind(m[1]).first();
    if (!pg || pg.status === 'draft') return json({ state: 'none' }, 404);
    return json(await liveNow(env, pg), 200, { 'Cache-Control': 'no-store' });
  }
  // 2026-12-17：選手ニュースの写真（/ph/k/登録番号6桁.jpg・/ph/b/登録番号4桁.jpg）
  m = /^\/ph\/(k\/\d{6}|b\/\d{4})\.jpg$/.exec(path);
  if (m && method === 'GET') return playerPhoto(request, env, ctx, m[1][0], m[1].slice(2));
  // サムネイル
  m = /^\/og\/([a-z0-9]{10})\/(\d{8})\.png$/.exec(path);
  if (m && method === 'GET') return ogImage(request, env, m[1], m[2], ctx);
  // 検索エンジンには載せない。X のカード（og:image）の取得だけ許可する（第13版）
  if (path === '/robots.txt') return new Response('User-agent: Twitterbot\nAllow: /$\nAllow: /og-home.png\nAllow: /p/\nAllow: /og/\nDisallow: /\n\nUser-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain' } });
  // ホームを含め、それ以外は何もない白いページ
  if (path === '/') return homePage(env);
  // 2026-12-11：利用規約・プライバシーポリシー（legal.js。ホームの下から小さく）
  if (path === '/terms') return html(TERMS_HTML);
  if (path === '/privacy') return html(PRIVACY_HTML);
  return blank(404);
}

function sameOrigin(request, url) {
  const o = request.headers.get('Origin');
  return !o || o === url.origin;
}

// ---------------------------------------------------------------------
// 開催ページ
// ---------------------------------------------------------------------
const VID_COOKIE = 'wp_v';
const UNLOCK_COOKIE = (id) => 'wp_u_' + id;

async function loadPage(env, id) {
  return env.DB.prepare('SELECT * FROM wp_pages WHERE id = ?').bind(id).first();
}
// 日本時間の今日が、開催の何日目か（開催前は 0、終了後は最終日の数）
function dayOf(page, today = jstDate()) {
  if (today < page.start_date) return 0;
  if (today > page.end_date) return page.days;
  return Math.round((jstMidnight(today) - jstMidnight(page.start_date)) / 86400) + 1;
}
const SPORT_LABEL = { keirin: '競輪', boat: 'ボートレース' };
// 場名＋競技：競輪は「豊橋競輪」、ボートは「ボートレース徳山」
const venueFull = (p) => (p.sport === 'boat' ? 'ボートレース' + p.venue_name : p.venue_name + '競輪');
const opsHyphen = (c) => String(c).match(/.{1,4}/g).join('-');

// X 配信用サムネイル。開催の期間内の日付だけ。作った PNG は Cloudflare のキャッシュに1日置く
async function ogImage(request, env, id, d8, ctx) {
  const cache = caches.default;
  const key = new Request(new URL(request.url).origin + `/og/${id}/${d8}.png`);
  const hit = await cache.match(key);
  if (hit) return hit;
  const page = await loadPage(env, id);
  const date = `${d8.slice(0, 4)}-${d8.slice(4, 6)}-${d8.slice(6, 8)}`;
  if (!page || date < page.start_date || date > page.end_date) return blank(404);
  const png = await thumbPng({ date, venueFull: venueFull(page), dayNo: dayOf(page, date), opsCode16: page.ops_code, startDate: page.start_date, endDate: page.end_date, meetingName: page.meeting_name });
  const res = new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

async function unlockedFor(request, env, page) {
  const c = readCookie(request, UNLOCK_COOKIE(page.id));
  const mm = c && /^(\d{9,11})\.([0-9a-f]{64})$/.exec(c);
  if (!mm || Number(mm[1]) <= now()) return false;
  return (await hmacHex(await signKey(env), `u:${page.id}:${mm[1]}`)) === mm[2];
}

async function pageView(request, env, id, ctx) {
  const limited = await rateLimit(request, env, 'RL_READ');
  if (limited) return blank(429);
  const page = await loadPage(env, id);
  if (!page || page.status === 'draft') {
    // 下書きは、管理者だけが見られる（確認用）
    if (!page || !(await isAdmin(request, env))) return blank(404);
  }
  // 第48版：競輪の開催名が空なら、取得済みの開催 JSON の名前（keirin_cups.name）から場名＋競輪とグレードを除いて入れる（2026-12-10 佐世保 G3）
  if (page.sport === 'keirin' && !page.meeting_name) {
    const kc = await env.DB.prepare('SELECT name FROM keirin_cups WHERE venue_id = ? AND start_date = ? AND name IS NOT NULL').bind(page.venue_code, page.start_date).first().catch(() => null);
    let n = kc ? String(kc.name).replace(/[\s\u3000]+/g, ' ').trim() : '';
    if (n && n.startsWith(page.venue_name + '競輪')) n = n.slice((page.venue_name + '競輪').length).trim();
    if (n && page.grade) n = n.replace(new RegExp('[\\s(（]*' + page.grade + '[)）]?$', 'i'), '').trim();
    if (n) { page.meeting_name = n; ctx && ctx.waitUntil(env.DB.prepare("UPDATE wp_pages SET meeting_name = ? WHERE id = ? AND IFNULL(meeting_name, '') = ''").bind(n, page.id).run().catch(() => {})); }
  }
  const admin = page.status === 'draft' || (await isAdmin(request, env));
  // 2026-12-13（ボンバイエ指示）：一括無料公開（設定 free_all）がオンなら、すべての開催を無料と同じに（黒塗りなし・コードの入力欄なし）
  const freeAll = (await getSetting(env, 'free_all')) === '1';
  const unlocked = admin || page.free === 1 || freeAll || (await unlockedFor(request, env, page));      // 第27版：無料の開催は全員に全部見せる
  const articles = (await env.DB.prepare("SELECT id, day_no, kind, title, body, created_at, players FROM wp_articles WHERE page_id = ? AND IFNULL(kind, '') <> 'race_old' AND IFNULL(hidden, 0) = 0 ORDER BY id").bind(id).all()).results;
  const secrets = new Map();
  const lines = new Map();
  if (articles.length) {
    const ls = (await env.DB.prepare('SELECT l.article_id, l.text, l.created_at FROM wp_article_lines l JOIN wp_articles a ON a.id = l.article_id WHERE a.page_id = ? ORDER BY l.article_id, l.seq').bind(id).all()).results;
    for (const l of ls) { if (!lines.has(l.article_id)) lines.set(l.article_id, []); lines.get(l.article_id).push(l); }
    const rows = (await env.DB.prepare('SELECT s.article_id, s.idx, s.text FROM wp_secrets s JOIN wp_articles a ON a.id = s.article_id WHERE a.page_id = ?').bind(id).all()).results;
    for (const r of rows) {
      if (!secrets.has(r.article_id)) secrets.set(r.article_id, new Map());
      secrets.get(r.article_id).set(r.idx, r.text);
    }
  }
  const today = jstDate();
  const day = dayOf(page, today);
  const faxLeft = [today.replace(/-/g, ''), 'STU', venueFull(page), page.meeting_name, day ? day + '日目' : ''].filter(Boolean).join(' ');
  const ogDay = jstDate() < page.start_date ? page.start_date : jstDate() > page.end_date ? page.end_date : jstDate();
  const venue = venueBlock(page.sport, page.venue_code, await venueStats(env, page.sport, page.venue_code));      // 第29版
  const players = await playersBlock(env, page);      // 第30版
  const bets = await pageBets(env, page);      // 第31版
  const photos = admin || (await getSetting(env, 'player_photos')) === '1';      // 2026-12-17：選手ニュースの写真
  const res = html(renderPage({ page, articles, secrets, lines, venue, players, bets, unlocked, photos, today, venueLabel: venueFull(page), faxLeft, opsCode: opsHyphen(page.ops_code), ogImage: `https://wpboatkeirin.tokyo/og/${page.id}/${ogDay.replace(/-/g, '')}.png` }));
  // 計測（管理者の閲覧は数えない）
  if (!admin) {
    let vid = readCookie(request, VID_COOKIE);
    if (!vid || !/^[a-z0-9]{16}$/.test(vid)) {
      vid = rid(16);
      res.headers.append('Set-Cookie', `${VID_COOKIE}=${vid}; Path=/; Max-Age=${400 * 86400}; HttpOnly; Secure; SameSite=Lax`);
    }
    const ua = request.headers.get('User-Agent') || '';
    if (!/bot|crawl|spider|preview|facebookexternalhit|Twitterbot|Slackbot|Discordbot/i.test(ua)) {
      ctx.waitUntil(env.DB.batch([
        env.DB.prepare('INSERT INTO wp_m_views (page_id, day, views) VALUES (?, ?, 1) ON CONFLICT(page_id, day) DO UPDATE SET views = views + 1').bind(id, today),
        env.DB.prepare('INSERT OR IGNORE INTO wp_m_visitors (page_id, day, vid) VALUES (?, ?, ?)').bind(id, today, vid),
      ]).catch((e) => console.error('metric error', e)));
    }
  }
  return res;
}

async function pageUnlock(request, env, id) {
  const limited = await rateLimit(request, env, 'RL_CODE');
  if (limited) return limited;
  const page = await loadPage(env, id);
  if (!page || page.status === 'draft') return json({ ok: false, error: 'not_found' }, 404);
  const b = await readBody(request, 500);
  const code = String((b && b.code) || '');
  if (!/^\d{4}$/.test(code)) return json({ ok: false, error: 'invalid' }, 400);
  const ipKey = await failKey(request, env);
  if ((await failCount(env, 'page', ipKey)) >= FAIL_MAX) return json({ ok: false, error: 'too_many_attempts' }, 429);
  const t = now(), today = jstDate(t);
  const hit = await env.DB.prepare('SELECT MAX(valid_until) AS until FROM wp_codes WHERE page_id = ? AND code = ? AND valid_from <= ? AND valid_until > ?').bind(id, code, t, t).first();
  if (!hit || !hit.until) {
    await failAdd(env, 'page', ipKey);
    await env.DB.prepare('INSERT INTO wp_m_tries (page_id, day, ok, ng) VALUES (?, ?, 0, 1) ON CONFLICT(page_id, day) DO UPDATE SET ng = ng + 1').bind(id, today).run();
    return json({ ok: false, error: 'wrong_code' }, 400);
  }
  const until = hit.until;
  const sig = await hmacHex(await signKey(env), `u:${id}:${until}`);
  const vid = readCookie(request, VID_COOKIE);
  const stmts = [env.DB.prepare('INSERT INTO wp_m_tries (page_id, day, ok, ng) VALUES (?, ?, 1, 0) ON CONFLICT(page_id, day) DO UPDATE SET ok = ok + 1').bind(id, today)];
  stmts.push(env.DB.prepare('INSERT OR IGNORE INTO wp_m_unlocks (page_id, vid, at) VALUES (?, ?, ?)').bind(id, vid && /^[a-z0-9]{16}$/.test(vid) ? vid : 'x' + rid(15), t));
  await env.DB.batch(stmts);
  return json({ ok: true }, 200, { 'Set-Cookie': `${UNLOCK_COOKIE(id)}=${until}.${sig}; Path=/p/${id}; Max-Age=${Math.max(60, until - t)}; HttpOnly; Secure; SameSite=Lax` });
}

// ---------------------------------------------------------------------
// 管理ページ：4桁パスコード（シークレット ADMIN_PASSCODE）＋署名付きクッキー
//   パスコードを変えると、それまでのクッキーは使えなくなる（署名にパスコードのハッシュを含める）
// ---------------------------------------------------------------------
const ADMIN_COOKIE = 'wp_admin';
const ADMIN_DAYS = 30;
async function adminSig(env, exp) {
  const pc = String(env.ADMIN_PASSCODE || '');
  return hmacHex(await signKey(env), `admin:${exp}:${await sha256hex('pc|' + pc)}`);
}
async function isAdmin(request, env) {
  if (!/^\d{4}$/.test(String(env.ADMIN_PASSCODE || ''))) return false;
  const c = readCookie(request, ADMIN_COOKIE);
  const mm = c && /^(\d{9,11})\.([0-9a-f]{64})$/.exec(c);
  if (!mm || Number(mm[1]) <= now()) return false;
  return (await adminSig(env, mm[1])) === mm[2];
}
async function adminLogin(request, env) {
  const limited = await rateLimit(request, env, 'RL_CODE');
  if (limited) return limited;
  const pc = String(env.ADMIN_PASSCODE || '');
  if (!/^\d{4}$/.test(pc)) return json({ ok: false, error: 'passcode_not_set' }, 503);
  const ipKey = await failKey(request, env);
  if ((await failCount(env, 'admin', ipKey)) >= FAIL_MAX) return json({ ok: false, error: 'too_many_attempts' }, 429);
  const b = await readBody(request, 500);
  const code = String((b && b.code) || '');
  if (code !== pc) {
    await failAdd(env, 'admin', ipKey);
    return json({ ok: false, error: 'wrong_code' }, 400);
  }
  const exp = now() + ADMIN_DAYS * 86400;
  await adminLog(env, 'login', null, null);
  return json({ ok: true }, 200, { 'Set-Cookie': `${ADMIN_COOKIE}=${exp}.${await adminSig(env, exp)}; Path=/; Max-Age=${ADMIN_DAYS * 86400}; HttpOnly; Secure; SameSite=Strict` });
}

const VALID_SLOTS = ['morning', 'day', 'nighter', 'midnight'];
const YMD = /^\d{4}-\d{2}-\d{2}$/;

async function adminRoute(request, env, url, p, method) {
  if (method === 'GET' && p === 'pages') return adminPages(env);
  if (method === 'POST' && p === 'pages') return adminCreatePage(request, env);
  let m = /^pages\/([a-z0-9]{10})$/.exec(p);
  if (m && method === 'GET') return adminPage(env, url, m[1]);
  m = /^pages\/([a-z0-9]{10})\/status$/.exec(p);
  if (m && method === 'POST') return adminPageStatus(request, env, m[1]);
  // 第34版：前の形で届いた考察（リトルの記事で、見出しに「○R」を含み、コメント・天気・ニュース・バンク以外）を kind=race・見出し「○R」にそろえる。
  //   記事は加筆のみが原則。2026-12-09 ボンバイエが戸田について作り替えを許可したため、管理画面のボタンからだけ行う（管理ログに前の見出しを残す）
  // 第46版：記事を出さない／出す（リトルの鍵が漏れたときなどに消す手段）
  m = /^pages\/([a-z0-9]{10})\/articles\/(\d+)\/hide$/.exec(p);
  if (m && method === 'POST') {
    const b = await readBody(request, 200);
    const h = b && b.hidden ? 1 : 0;
    const r = await env.DB.prepare('UPDATE wp_articles SET hidden = ? WHERE id = ? AND page_id = ?').bind(h, Number(m[2]), m[1]).run();
    await adminLog(env, h ? 'article_hide' : 'article_show', m[1], { article_id: Number(m[2]) });
    return json({ ok: true, changed: r.meta ? r.meta.changes : null });
  }
  m = /^pages\/([a-z0-9]{10})\/normalize-race$/.exec(p);
  if (m && method === 'POST') {
    const rows = (await env.DB.prepare("SELECT id, kind, title FROM wp_articles WHERE page_id = ? AND source = 'hook' AND kind NOT IN ('comment', 'weather', 'news', 'bank') AND title IS NOT NULL").bind(m[1]).all()).results;
    const done = [], skipped = [], already = [];
    for (const r of rows) {
      // 第36版：全角の数字・「Ｒ」「レース」も読む。読めなかった見出しは返して管理画面に出す
      const t = String(r.title).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/Ｒ/g, 'R');
      const mm = /(\d{1,2})\s*(?:R|レース)/i.exec(t);
      if (!mm) { skipped.push(`${r.kind}：${r.title}`); continue; }
      if (r.kind === 'race' && /^\d{1,2}R$/.test(r.title)) { already.push(r.title); continue; }
      await env.DB.prepare('UPDATE wp_articles SET kind = ?, title = ? WHERE id = ?').bind('race', `${Number(mm[1])}R`, r.id).run();
      done.push({ id: r.id, from: { kind: r.kind, title: r.title }, to: `${Number(mm[1])}R` });
    }
    // 第37版：同じ日・同じレースに考察が2本以上あるときは、いちばん新しい1本だけを出す（前の本は kind=race_old にして開催ページに出さない。消さない）
    //   第38版：keep='first' なら前の本（いちばん古い1本）を残す（2026-12-09 ボンバイエ：戸田は前の考察の書きぶりを残す）
    let keep = 'last';
    try { const b = await request.json(); if (b && b.keep === 'first') keep = 'first'; } catch (e) { /* 本文なしは新しい方 */ }
    const races = (await env.DB.prepare(`SELECT id, day_no, kind, title FROM wp_articles WHERE page_id = ? AND kind IN ('race', 'race_old') ORDER BY id ${keep === 'first' ? 'ASC' : 'DESC'}`).bind(m[1]).all()).results;
    const seen = new Set(), hidden = [];
    for (const r of races) {
      if (!/^\d{1,2}R$/.test(r.title || '')) continue;
      const k = `${r.day_no}_${r.title}`;
      const want = seen.has(k) ? 'race_old' : 'race';
      seen.add(k);
      if (r.kind !== want) await env.DB.prepare('UPDATE wp_articles SET kind = ? WHERE id = ?').bind(want, r.id).run();
      if (want === 'race_old') hidden.push({ id: r.id, day_no: r.day_no, title: r.title });
    }
    await adminLog(env, 'normalize_race', m[1], { keep, done, hidden });
    return json({ ok: true, changed: done.length, done, already: already.length, skipped, hidden: hidden.length });
  }
  m = /^pages\/([a-z0-9]{10})\/free$/.exec(p);
  if (m && method === 'POST') {
    const b = await readBody(request);
    const page = await loadPage(env, m[1]);
    if (!page) return json({ ok: false, error: 'not_found' }, 404);
    const on = !!(b && b.free === true);
    await env.DB.prepare('UPDATE wp_pages SET free = ? WHERE id = ?').bind(on ? 1 : 0, page.id).run();
    await adminLog(env, 'page_free', page.id, { free: on });
    return json({ ok: true, free: on });
  }
  m = /^pages\/([a-z0-9]{10})\/articles$/.exec(p);
  if (m && method === 'POST') return adminAddArticle(request, env, m[1]);
  m = /^pages\/([a-z0-9]{10})\/code$/.exec(p);
  if (m && method === 'POST') return adminIssueCode(request, env, m[1]);
  m = /^pages\/([a-z0-9]{10})\/note-url$/.exec(p);
  if (m && method === 'POST') return adminNoteUrl(request, env, m[1]);
  if (method === 'GET' && p === 'materials') return adminMaterials(env, url);
  if (method === 'GET' && p === 'boat') return json({ ok: true, ...(await boatStatus(env)), comments: await boatCommentStatus(env), comment_post_off: (await getSetting(env, 'comment_post_off')) === '1' });
  if (method === 'GET' && p === 'keirin') {
    // 第30版：競走得点の項目名の確かめ（最新の出走表1件の生データから、得点らしい項目の候補）
    const sample = await env.DB.prepare('SELECT race_date, venue_id, race_no, car_no, name, raw FROM keirin_entries ORDER BY race_date DESC, race_no LIMIT 1').first();
    const score = sample ? { race_date: sample.race_date, venue_id: sample.venue_id, race_no: sample.race_no, car_no: sample.car_no, name: sample.name, candidates: scoreCandidates(sample.raw), fixed: await getSetting(env, 'keirin_score_key') } : null;
    let probe = null; try { probe = JSON.parse((await getSetting(env, 'wt_probe')) || 'null'); } catch (e) { probe = null; }
    return json({ ok: true, ...(await keirinStatus(env)), score, probe });
  }
  if (method === 'POST' && p === 'keirin/score-key') {
    const b = await readBody(request);
    const k = b && typeof b.key === 'string' ? b.key.trim().slice(0, 120) : '';
    if (k && !/^[A-Za-z0-9_.\[\]]+$/.test(k)) return json({ ok: false, error: 'invalid' }, 400);
    await setSetting(env, 'keirin_score_key', k);
    await adminLog(env, 'keirin_score_key', null, { key: k });
    return json({ ok: true, key: k });
  }
  if (method === 'POST' && p === 'keirin') {
    const b = await readBody(request);
    if (b && typeof b.off === 'boolean') await setSetting(env, 'keirin_fetch_off', b.off ? '1' : '0');
    if (b && b.run === true) await keirinTick(env, true);
    return json({ ok: true, ...(await keirinStatus(env)) });
  }
  if (method === 'GET' && p === 'posts') return json(await adminPosts(env, url.searchParams));
  { const pm = /^posts\/(\d+)$/.exec(p); if (pm && method === 'POST') { const b = await readBody(request); return json(await adminPostAction(env, Number(pm[1]), b && b.action)); } }
  if (method === 'GET' && p === 'hist') return json({ ok: true, ...(await histStatus(env)), wt_via: await getSetting(env, 'wt_via'), wt_colo: await getSetting(env, 'wt_colo') });
  if (method === 'POST' && p === 'hist') {
    const b = await readBody(request);
    if (b && typeof b.off === 'boolean') { await setSetting(env, 'hist_off', b.off ? '1' : '0'); await adminLog(env, 'hist_setting', null, b); }
    if (b && b.run === true) await histTick(env, true);
    if (b && b.retry_skips === true) await histRetrySkips(env);
    return json({ ok: true, ...(await histStatus(env)) });
  }
  if (method === 'POST' && p === 'hist/import') { const r = await importCsvRows(env, (await readBody(request, 1500000) || {}).rows); return json(r, r.ok ? 200 : 400); }
  if (method === 'GET' && p === 'select') return json({ ok: true, ...(await selectStatus(env)) });
  if (method === 'GET' && p === 'select/preview') return json({ ok: true, date: url.searchParams.get('date'), ...(await previewCandidates(env, YMD.test(url.searchParams.get('date') || '') ? url.searchParams.get('date') : jstDate())) });
  if (method === 'POST' && p === 'select') {
    const b = await readBody(request);
    if (b && typeof b.off === 'boolean') await setSetting(env, 'auto_select_off', b.off ? '1' : '0');
    if (b && typeof b.auto_publish === 'boolean') await setSetting(env, 'auto_publish', b.auto_publish ? '1' : '0');
    if (b && typeof b.free_all === 'boolean') await setSetting(env, 'free_all', b.free_all ? '1' : '0');      // 2026-12-13：一括無料公開
    if (b && typeof b.player_photos === 'boolean') await setSetting(env, 'player_photos', b.player_photos ? '1' : '0');      // 2026-12-17：選手ニュースの写真（許可を取るまでオフ）
    // 今ある自動の下書き（終了前）をまとめて公開
    if (b && b.publish_drafts === true) await env.DB.prepare("UPDATE wp_pages SET status = 'open', published_at = COALESCE(published_at, ?) WHERE origin = 'auto' AND status = 'draft' AND end_date >= ?").bind(now(), jstDate()).run();
    await adminLog(env, 'select_setting', null, b);
    if (b && b.run === true) return json({ ok: true, result: await selectTick(env, (pick) => autoCreatePage(env, pick), true), grade: await gradeTick(env, (pick) => autoCreatePage(env, pick), true) });
    return json({ ok: true });
  }
  if (method === 'POST' && p === 'boat') {
    const b = await readBody(request);
    if (b && typeof b.off === 'boolean') await setSetting(env, 'boat_fetch_off', b.off ? '1' : '0');
    if (b && b.retry === true) await env.DB.prepare("UPDATE boat_fetch SET next_at = 0 WHERE status = 'error'").run();
    if (b && typeof b.comment_post_off === 'boolean') await setSetting(env, 'comment_post_off', b.comment_post_off ? '1' : '0');
    await adminLog(env, 'boat_setting', null, b);
    return json({ ok: true });
  }
  if (method === 'GET' && p === 'bets') return json({ ok: true, bets: await listBets(env, String(url.searchParams.get('page_id') || '')) });
  if (method === 'POST' && p === 'bets') { const r = await addBets(env, await readBody(request, 30000), 'admin'); return json(r, r.ok ? 200 : 400); }
  if (method === 'GET' && p === 'stats/summary') return json(await betSummary(env));      // 第47版
  if (method === 'GET' && p === 'stats') return json(await betStats(env, Object.fromEntries(url.searchParams)));
  if (method === 'POST' && p === 'settle') { await settleTick(env); return json({ ok: true }); }
  if (method === 'GET' && p === 'collector') { let c = null; try { c = JSON.parse((await getSetting(env, 'collector')) || 'null'); } catch (e) { c = null; } return json({ ok: true, issued: !!(c && c.hash), issued_at: c && c.hash ? c.at : null }); }
  if (method === 'POST' && p === 'collector') {
    const token = 'wpc_' + rid(40, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
    await setSetting(env, 'collector', JSON.stringify({ hash: await sha256hex('wpc|' + token), at: now() }));
    await adminLog(env, 'collector_issue');
    return json({ ok: true, token });
  }
  if (method === 'GET' && p === 'little') return adminLittleInfo(env, url);
  if (method === 'GET' && p === 'rehab') return json(await rehabStatus(env));
  if (method === 'POST' && p === 'rehab') { const b = await readBody(request); const on = !!(b && b.on === true); await setSetting(env, 'rehab_on', on ? '1' : '0'); await adminLog(env, 'rehab_on', null, { on }); return json({ ok: true, on }); }
  if (method === 'POST' && p === 'little/write') { const b = await readBody(request); const on = !!(b && b.on === true); await setSetting(env, 'little_write', on ? '1' : '0'); await adminLog(env, 'little_write', null, { on }); return json({ ok: true, little_write: on }); }
  if (method === 'POST' && p === 'little') return adminLittleIssue(request, env, url);
  if (method === 'GET' && p === 'hook') return adminHookInfo(env, url);
  if (method === 'POST' && p === 'hook') return adminHookIssue(request, env, url);
  return json({ ok: false, error: 'not_found' }, 404);
}

// 管理ページの一覧（ホーム）。いま進行中・これからの開催と、終わって3日以内の開催
async function adminPages(env) {
  const today = jstDate();
  const rows = (await env.DB.prepare(
    `SELECT p.*,
       (SELECT COUNT(*) FROM wp_m_unlocks u WHERE u.page_id = p.id) AS unlocks,
       (SELECT COALESCE(SUM(views),0) FROM wp_m_views v WHERE v.page_id = p.id AND v.day = ?1) AS views_today,
       (SELECT COUNT(*) FROM wp_articles a WHERE a.page_id = p.id) AS articles,
       (SELECT COUNT(*) FROM wp_codes c WHERE c.page_id = p.id AND c.valid_until > ?2) AS codes_active
     FROM wp_pages p WHERE p.end_date >= ?3 ORDER BY p.start_date, p.created_at`
  ).bind(today, now(), addDays(today, -3)).all()).results;
  // 2026-12-10（ボンバイエ指示）：今日のレースの締切（unix）と、結果が出たレース数。一覧で「進行中 5/12R」「終了」を出し、並べ替えに使う
  const prog = new Map();
  for (const r of rows) {
    if (dayOf(r, today) == null) continue;
    let dls = [], done = 0;
    if (r.sport === 'boat') {
      const rs = (await env.DB.prepare(`SELECT b.race_no, b.deadline, b.status, l.status AS ls FROM boat_races b LEFT JOIN boat_live l ON l.jcd = b.jcd AND l.race_date = b.race_date AND l.race_no = b.race_no WHERE b.jcd = ? AND b.race_date = ?`).bind(r.venue_code, today).all()).results;
      dls = rs.filter((x) => x.deadline).map((x) => Math.floor(Date.parse(`${today}T${String(x.deadline).padStart(5, '0')}:00+09:00`) / 1000));
      done = rs.filter((x) => x.status === 'done' || x.status === 'cancelled' || ['done', 'partial', 'cancelled'].includes(x.ls)).length;
      prog.set(r.id, { n: rs.length, dls, done });
    } else {
      const rs = (await env.DB.prepare(`SELECT k.race_no, k.close_at, x.status FROM keirin_races k LEFT JOIN keirin_results x ON x.race_date = k.race_date AND x.venue_id = k.venue_id AND x.race_no = k.race_no WHERE k.venue_id = ? AND k.race_date = ?`).bind(r.venue_code, today).all()).results;
      dls = rs.filter((x) => x.close_at).map((x) => x.close_at);
      done = rs.filter((x) => x.status === 'settled' || x.status === 'cancelled').length;
      prog.set(r.id, { n: rs.length, dls, done });
    }
  }
  return json({ ok: true, today, now: now(), free_all: (await getSetting(env, 'free_all')) === '1', pages: rows.map((r) => ({
    prog: prog.get(r.id) || null,
    id: r.id, sport: r.sport, venue_name: r.venue_name, venue_full: venueFull(r), meeting_name: r.meeting_name, grade: r.grade,
    start_date: r.start_date, end_date: r.end_date, days: r.days, day: dayOf(r, today), slot: r.slot, first_post: r.first_post,
    status: r.status, unlocks: r.unlocks, views_today: r.views_today, articles: r.articles, code_ready: r.codes_active > 0, origin: r.origin || 'manual',
  })) });
}

async function adminCreatePage(request, env) {
  const b = await readBody(request);
  if (!b) return json({ ok: false, error: 'bad_json' }, 400);
  const sport = b.sport === 'boat' ? 'boat' : b.sport === 'keirin' ? 'keirin' : null;
  const venue = String(b.venue_name || '').trim().slice(0, 20);
  const meeting = String(b.meeting_name || '').trim().slice(0, 60);
  const grade = String(b.grade || '').trim().slice(0, 10) || null;
  const start = String(b.start_date || ''), end = String(b.end_date || '');
  const slot = VALID_SLOTS.includes(b.slot) ? b.slot : null;
  const firstPost = /^\d{1,2}:\d{2}$/.test(String(b.first_post || '')) ? String(b.first_post) : null;
  if (!sport || !venue || !meeting || !YMD.test(start) || !YMD.test(end) || end < start || !slot) return json({ ok: false, error: 'invalid' }, 400);
  const days = Math.round((jstMidnight(end) - jstMidnight(start)) / 86400) + 1;
  if (days < 1 || days > 7) return json({ ok: false, error: 'invalid_days' }, 400);
  const id = await insertPage(env, { sport, venue_code: String(b.venue_code || '').slice(0, 24) || null, venue_name: venue, meeting_name: meeting, grade, start_date: start, end_date: end, slot, first_post: firstPost }, 'manual');
  return json({ ok: true, id }, 201);
}
async function insertPage(env, p, origin) {
  const days = Math.round((jstMidnight(p.end_date) - jstMidnight(p.start_date)) / 86400) + 1;
  const id = rid(10);
  // 判別用16桁コード：開催初日（8桁）＋英数字8桁
  const ops = p.start_date.replace(/-/g, '') + rid(8, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
  await env.DB.prepare(
    'INSERT INTO wp_pages (id, sport, venue_code, venue_name, meeting_name, grade, start_date, end_date, days, slot, first_post, ops_code, status, created_at, origin) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
  ).bind(id, p.sport, p.venue_code || null, p.venue_name, p.meeting_name == null ? '' : p.meeting_name, p.grade || null, p.start_date, p.end_date, days, p.slot, p.first_post || null, ops, 'draft', now(), origin).run();
  await adminLog(env, 'page_create', id, { sport: p.sport, venue: p.venue_name, meeting: p.meeting_name, origin });
  return id;
}
// 自動選定から：下書きで作り、コードも発行する（2026-12-08 ボンバイエ決定。公開は手動。後で自動公開へ）
async function autoCreatePage(env, pick) {
  const days = Math.round((jstMidnight(pick.end_date) - jstMidnight(pick.start_date)) / 86400) + 1;
  if (days < 1 || days > 7) throw new Error('invalid_days ' + pick.venue_name);
  const id = await insertPage(env, pick, 'auto');
  await issueCode(env, await loadPage(env, id), null, false);
  // 第14版：自動公開がオンなら、作ったページをすぐ公開する（オフなら下書きで止める）
  const pub = await getSetting(env, 'auto_publish');
  if (pub === '1') await env.DB.prepare("UPDATE wp_pages SET status = 'open', published_at = ? WHERE id = ? AND status = 'draft'").bind(now(), id).run();
  return id;
}

function noteTexts(page, url, code, today) {
  const day = dayOf(page, today);
  const sportHead = page.sport === 'boat' ? 'ボートレース予想' : '競輪予想';
  const head = [venueFull(page), page.meeting_name, page.grade].filter(Boolean).join(' ');
  const period = `${md(page.start_date)}〜${md(page.end_date)}`;
  const title = [venueFull(page), page.meeting_name, page.grade, period].filter(Boolean).join(' ');
  const lines = [sportHead, '', head, `開催期間 ${period}`, ''];
  if (day >= 2) {
    const done = day === 2 ? '初日' : `初日〜${day - 1}日目`;
    lines.push(`※本日は開催${day}日目。${done}は終了`, `${done}分の買い目と結果検証等は閲覧可`, '');
  }
  lines.push('', `開催に関するニュース / レース前情報 / ${page.sport === 'boat' ? '水面' : 'バンク'}情報 / 選手コメント等 / 出走表要点 / 天候速報 / レース予想 / 買い目 /`,
    '終了分：レース結果（着順・払戻等）/ 振り返り&検証等', '', '', `URL：${url}`, '', '1. 上記のURLを開く', '2. コードを入力する', '3. 黒塗りのないページが見れる', '',
    '注意', 'コードはこの開催のみ有効。', '見送りレースは買い目欄に「見送り」と記載（黒塗りなし）');
  return { title, description: lines.join('\n'), code: code || '' };
}

async function adminPage(env, url, id) {
  const page = await loadPage(env, id);
  if (!page) return json({ ok: false, error: 'not_found' }, 404);
  const t = now(), today = jstDate(t);
  const [articles, codes, views, tries, unlocks] = await Promise.all([
    env.DB.prepare('SELECT id, day_no, kind, title, body, created_at, source, hidden FROM wp_articles WHERE page_id = ? ORDER BY id').bind(id).all(),
    env.DB.prepare('SELECT id, code, valid_from, valid_until, note_url, created_at FROM wp_codes WHERE page_id = ? ORDER BY id DESC').bind(id).all(),
    env.DB.prepare(`SELECT v.day, v.views, (SELECT COUNT(*) FROM wp_m_visitors x WHERE x.page_id = v.page_id AND x.day = v.day) AS visitors FROM wp_m_views v WHERE v.page_id = ? ORDER BY v.day`).bind(id).all(),
    env.DB.prepare('SELECT day, ok, ng FROM wp_m_tries WHERE page_id = ? ORDER BY day').bind(id).all(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM wp_m_unlocks WHERE page_id = ?').bind(id).first(),
  ]);
  const active = codes.results.find((c) => c.valid_from <= t && c.valid_until > t);
  const pageUrl = `${url.origin}/p/${id}`;
  return json({ ok: true, page: { ...page, venue_full: venueFull(page), day: dayOf(page, today), ops_hyphen: opsHyphen(page.ops_code) }, url: pageUrl, og: `/og/${page.id}/${(today < page.start_date ? page.start_date : today > page.end_date ? page.end_date : today).replace(/-/g, '')}.png`,
    articles: articles.results, codes: codes.results, active_code: active || null,
    note: noteTexts(page, pageUrl, active ? active.code : '', today),
    stats: { views: views.results, tries: tries.results, unlocks: unlocks ? unlocks.n : 0 } });
}

async function adminPageStatus(request, env, id) {
  const b = await readBody(request);
  const st = b && ['draft', 'open', 'closed'].includes(b.status) ? b.status : null;
  if (!st) return json({ ok: false, error: 'invalid' }, 400);
  const page = await loadPage(env, id);
  if (!page) return json({ ok: false, error: 'not_found' }, 404);
  const t = now();
  // 公開した時刻（最初の1回）を残す。これより後に足した記事に「加筆済み」を付ける
  await env.DB.prepare('UPDATE wp_pages SET status = ?, published_at = COALESCE(published_at, CASE WHEN ? = \'open\' THEN ? END), closed_at = CASE WHEN ? = \'closed\' THEN ? ELSE closed_at END WHERE id = ?')
    .bind(st, st, t, st, t, id).run();
  await adminLog(env, 'page_status', id, { status: st });
  return json({ ok: true });
}

// 記事の加筆。本文の ［黒］…［／黒］ を取り出して secrets に分ける（管理画面とリトルのフックで共通）
const KINDS = ['info', 'news', 'race', 'result', 'weather', 'bank', 'important', 'comment', 'other'];
// 2026-12-17（ボンバイエ指示）：選手ニュースの選手。players：[{id, name?}] か ["4320"]。id は競輪＝登録番号6桁、ボート＝登録番号4桁。5人まで
//   名前が無ければこちらの出走表から引く。写真は /ph/（設定 player_photos がオン、または管理者のときだけ出す。使用の許可を取るまでオフ）
async function articlePlayers(env, page, raw) {
  if (raw == null) return null;
  if (!Array.isArray(raw)) return { error: 'invalid_players' };
  const out = [];
  for (const x of raw.slice(0, 5)) {
    const o = typeof x === 'object' && x ? x : { id: x };
    let id = String(o.id == null ? '' : o.id).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).trim();
    if (page.sport === 'keirin' && /^\d{4,6}$/.test(id)) id = id.padStart(6, '0');
    if (!(page.sport === 'keirin' ? /^\d{6}$/ : /^\d{4}$/).test(id)) return { error: 'invalid_player_id' };
    let name = String(o.name || '').replace(/[\s\u3000]+/g, ' ').trim().slice(0, 20);
    if (!name) {
      const r = page.sport === 'keirin'
        ? await env.DB.prepare('SELECT name FROM keirin_entries WHERE player_id = ? OR player_id = ? ORDER BY race_date DESC LIMIT 1').bind(id, String(Number(id))).first()
        : await env.DB.prepare('SELECT name FROM boat_racers WHERE reg_no = ? LIMIT 1').bind(id).first();
      name = r && r.name ? String(r.name).replace(/[\s\u3000]+/g, ' ').trim() : '';
    }
    out.push({ id, name });
  }
  return out.length ? out : null;
}
// 選手の写真（公式）。こちらで中継して7日しまっておく。設定 player_photos がオン、または管理者のときだけ
async function playerPhoto(request, env, ctx, sport, id) {
  if ((await getSetting(env, 'player_photos')) !== '1' && !(await isAdmin(request, env))) return new Response('', { status: 404 });
  const src = sport === 'k' ? `https://keirin.jp/pc/dfw/portal/picture/sen${id.slice(0, 2)}/sen${id.slice(0, 4)}/${id}_00.jpg` : `https://www.boatrace.jp/racerphoto/${id}.jpg`;
  const key = new Request('https://wpboatkeirin.tokyo/ph-cache/' + sport + '/' + id + '.jpg');
  const cache = caches.default;
  let res = await cache.match(key);
  if (!res) {
    const r = await fetch(src, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) return new Response('', { status: 404 });
    res = new Response(await r.arrayBuffer(), { headers: { 'Content-Type': r.headers.get('content-type'), 'Cache-Control': 'public, max-age=604800' } });
    ctx && ctx.waitUntil(cache.put(key, res.clone()));
  }
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'private, max-age=86400');
  out.headers.set('X-Robots-Tag', 'noindex');
  return out;
}
async function appendArticle(env, page, b, source) {
  const day = Number(b.day_no);
  if (!Number.isInteger(day) || day < 0 || day > page.days) return { ok: false, error: 'invalid_day', status: 400 };
  const title = String(b.title || '').trim().slice(0, 80) || null;
  let body = String(b.body || '').replace(/\r\n?/g, '\n').trim();
  if (!body) return { ok: false, error: 'empty', status: 400 };
  if (body.length > 20000) return { ok: false, error: 'too_long', status: 400 };
  if (/⟦|⟧/.test(body)) return { ok: false, error: 'reserved_char', status: 400 };
  const secrets = [];
  body = body.replace(/［黒］([\s\S]*?)［／黒］/g, (all, inner) => { secrets.push(inner); return `⟦${secrets.length}⟧`; });
  if (/［黒］|［／黒］/.test(body)) return { ok: false, error: 'unclosed_redaction', status: 400 };
  const kind = KINDS.includes(b.kind) ? b.kind : 'other';
  const players = await articlePlayers(env, page, b.players);
  if (players && players.error) return { ok: false, error: players.error, status: 400 };
  const r = await env.DB.prepare('INSERT INTO wp_articles (page_id, day_no, kind, title, body, created_at, source, players) VALUES (?,?,?,?,?,?,?,?) RETURNING id')
    .bind(page.id, day, kind, title, body, now(), source, players ? JSON.stringify(players) : null).first();
  if (secrets.length) await env.DB.batch(secrets.map((x, i) => env.DB.prepare('INSERT INTO wp_secrets (article_id, idx, text) VALUES (?, ?, ?)').bind(r.id, i + 1, x)));
  // 2026-12-11（ボンバイエ）：レース結果の解説（kind=result）を同じ日・同じレースで送り直したら、前の解説は自動で「出さない」にする（管理画面の「出す」で戻せる）
  if (kind === 'result' && title) {
    const rn = (s) => { const m = /([0-9０-９]{1,2})\s*[RＲ]/.exec(s || ''); return m ? Number(m[1].replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))) : null; };
    const no = rn(title);
    const olds = (await env.DB.prepare("SELECT id, title FROM wp_articles WHERE page_id = ? AND day_no = ? AND kind = 'result' AND id != ? AND COALESCE(hidden, 0) = 0").bind(page.id, day, r.id).all()).results
      .filter((a) => (no != null ? rn(a.title) === no : a.title === title));
    if (olds.length) {
      await env.DB.batch(olds.map((a) => env.DB.prepare('UPDATE wp_articles SET hidden = 1 WHERE id = ?').bind(a.id)));
      await adminLog(env, 'article_hide_auto', page.id, { article: r.id, hidden: olds.map((a) => a.id) });
    }
  }
  await adminLog(env, 'article_add', page.id, { article: r.id, secrets: secrets.length, source });
  return { ok: true, id: r.id, secrets: secrets.length };
}
async function adminAddArticle(request, env, id) {
  const page = await loadPage(env, id);
  if (!page) return json({ ok: false, error: 'not_found' }, 404);
  const b = await readBody(request, 60000);
  if (!b) return json({ ok: false, error: 'bad_json' }, 400);
  const r = await appendArticle(env, page, b, 'admin');
  return json(r, r.ok ? 201 : r.status);
}
// リトルからの記事の加筆：{ event_id, page_id, day_no, kind, title?, body }。同じ event_id は1回だけ。1分に20件まで
// 第31版：開催ページの買い目。記録した買い目（フック・手入力）を日・レースごとにまとめる。締切後に入ったもの（late）は出さない
//   第32版：組は圧縮表記（betfmt.js）、レースごとに「○R 投票締切 H:MM」
const BET_JA_PAGE = { trifecta: '3連単', trio: '3連複', exacta: '2連単', quinella: '2連複', wide: 'ワイド', win: '単勝', place: '複勝' };
const BET_JA_KEIRIN = { ...BET_JA_PAGE, exacta: '2車単', quinella: '2車複' };
const BET_ORDER = ['trifecta', 'trio', 'exacta', 'quinella', 'wide', 'win', 'place'];
async function pageBets(env, page) {
  const rows = (await env.DB.prepare("SELECT race_date, race_no, day_no, bet_type, combo, attrs FROM wp_bets WHERE page_id = ? AND late = 0 ORDER BY race_date, race_no, id").bind(page.id).all()).results;
  // 2026-12-13（荒気配の表示指示書）：買い目の attrs の荒気配（arakihai_pct・band・rel・version）を、日とレースごとに。いちばん新しい送信の値。鍵の外に出す
  const ara = {};
  for (const r of rows) {
    if (!r.attrs) continue;
    let a = null; try { a = JSON.parse(r.attrs); } catch (e) { a = null; }
    const pct = a && Number(a.arakihai_pct);
    if (!a || !Number.isFinite(pct)) continue;
    const d = dayOf(page, r.race_date);
    if (d) ara[d + '|' + r.race_no] = { pct, band: String(a.arakihai_band || ''), rel: String(a.arakihai_rel || ''), ver: String(a.arakihai_version || '') };
  }
  // 2026-12-16（浩市・ボンバイエの決定）：レースの区分。買い目の attrs の race_tier（勝負／注目／通常）。いちばん新しい送信の値
  const TIER = { '勝負': '勝負', shobu: '勝負', '注目': '注目', chumoku: '注目', '通常': '通常', normal: '通常' };
  const tier = {};
  for (const r of rows) {
    if (!r.attrs) continue;
    let a = null; try { a = JSON.parse(r.attrs); } catch (e) { a = null; }
    const v = a && TIER[String(a.race_tier || '').trim()];
    const d = v ? dayOf(page, r.race_date) : null;
    if (d) tier[d + '|' + r.race_no] = v;
  }
  const ja = page.sport === 'keirin' ? BET_JA_KEIRIN : BET_JA_PAGE;
  // 締切
  const dl = new Map();
  if (page.sport === 'boat') {
    for (const r of (await env.DB.prepare('SELECT race_date, race_no, deadline FROM boat_races WHERE jcd = ? AND race_date >= ? AND race_date <= ?').bind(page.venue_code, page.start_date, page.end_date).all()).results)
      if (r.deadline) dl.set(r.race_date + '|' + r.race_no, String(r.deadline).replace(/^0/, ''));
  } else {
    for (const r of (await env.DB.prepare('SELECT race_date, race_no, close_at FROM keirin_races WHERE venue_id = ? AND race_date >= ? AND race_date <= ?').bind(page.venue_code, page.start_date, page.end_date).all()).results)
      if (r.close_at) { const d = new Date((r.close_at + 9 * 3600) * 1000); dl.set(r.race_date + '|' + r.race_no, `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`); }
  }
  // 第40版：締切の時刻（unix）・結果・的中の印。2026-12-09 ボンバイエ指示（締切を過ぎたら取り消し線、結果が出たら「終了」と結果・払戻、的中は朱色の○・外れは×、1日の全レースが終わったら結果一覧）
  const dlTs = {}, results = {}, marks = {}, dayRaces = {}, rlabel = {};   // 第41版：rlabel＝レース種別（競輪「S級 初日特選」、ボート「予選」）
  const key = (date, no) => { const d = dayOf(page, date); return d ? d + '|' + no : null; };
  if (page.sport === 'boat') {
    const rs = (await env.DB.prepare('SELECT race_date, race_no, deadline, status, kimarite, race_type FROM boat_races WHERE jcd = ? AND race_date >= ? AND race_date <= ?').bind(page.venue_code, page.start_date, page.end_date).all()).results;
    const live = new Map((await env.DB.prepare("SELECT race_date, race_no, status, order_json, payouts_json, kimarite, void_json FROM boat_live WHERE jcd = ? AND race_date >= ? AND race_date <= ? AND status IN ('done','partial','cancelled')").bind(page.venue_code, page.start_date, page.end_date).all()).results.map((x) => [x.race_date + '|' + x.race_no, x]));
    const kres = (await env.DB.prepare('SELECT race_date, race_no, lane, finish_pos FROM boat_results WHERE jcd = ? AND race_date >= ? AND race_date <= ? AND finish_pos IS NOT NULL').bind(page.venue_code, page.start_date, page.end_date).all()).results;
    const kvoid = (await env.DB.prepare("SELECT race_date, race_no, lane FROM boat_results WHERE jcd = ? AND race_date >= ? AND race_date <= ? AND status IN ('absent','flying','late')").bind(page.venue_code, page.start_date, page.end_date).all()).results;
    const kpay = (await env.DB.prepare('SELECT race_date, race_no, bet_type, combination, payout_yen, popularity FROM boat_payouts WHERE jcd = ? AND race_date >= ? AND race_date <= ? AND combination IS NOT NULL').bind(page.venue_code, page.start_date, page.end_date).all()).results;
    for (const r of rs) {
      const k = key(r.race_date, r.race_no);
      if (!k) continue;
      const d = k.split('|')[0];
      dayRaces[d] = (dayRaces[d] || 0) + 1;
      if (r.deadline) dlTs[k] = Math.floor(Date.parse(`${r.race_date}T${r.deadline}:00+09:00`) / 1000);
      if (r.race_type) rlabel[k] = String(r.race_type).trim();
      const lv = live.get(r.race_date + '|' + r.race_no);
      if (r.status === 'cancelled' || (lv && lv.status === 'cancelled')) { results[k] = { cancelled: true }; continue; }
      if (r.status === 'done') {
        const ord = kres.filter((x) => x.race_date === r.race_date && x.race_no === r.race_no).sort((a, b) => a.finish_pos - b.finish_pos).map((x) => x.lane);
        const pays = kpay.filter((x) => x.race_date === r.race_date && x.race_no === r.race_no);
        const voids = kvoid.filter((x) => x.race_date === r.race_date && x.race_no === r.race_no).map((x) => x.lane);
        if (pays.length) { results[k] = { order: ord.slice(0, 3), kimarite: r.kimarite || null, pays, voids }; continue; }
      }
      if (lv) {
        let ord = [], pays = [];
        try { ord = JSON.parse(lv.order_json || '[]'); pays = JSON.parse(lv.payouts_json || '[]'); } catch (e) { /* 空 */ }
        let voids = [];
        try { voids = JSON.parse(lv.void_json || '[]') || []; } catch (e) { voids = []; }
        if (pays.length) results[k] = { order: ord.filter((o) => o.pos).sort((a, b) => a.pos - b.pos).map((o) => o.lane).slice(0, 3), kimarite: lv.kimarite || null, pays, voids };
      }
    }
  } else {
    const rs = (await env.DB.prepare(`SELECT r.race_date, r.race_no, r.close_at, r.race_json, x.status, x.order_json, x.payouts_json, x.raw_results, x.scratched_json FROM keirin_races r
        LEFT JOIN keirin_results x ON x.race_date = r.race_date AND x.venue_id = r.venue_id AND x.race_no = r.race_no
        WHERE r.venue_id = ? AND r.race_date >= ? AND r.race_date <= ?`).bind(page.venue_code, page.start_date, page.end_date).all()).results;
    const KM = (f) => (/逃/.test(f) ? '逃げ' : /捲/.test(f) ? '捲り' : /差/.test(f) ? '差し' : /マ/.test(f) ? 'マーク' : null);
    for (const r of rs) {
      const k = key(r.race_date, r.race_no);
      if (!k) continue;
      const d = k.split('|')[0];
      dayRaces[d] = (dayRaces[d] || 0) + 1;
      if (r.close_at) dlTs[k] = r.close_at;
      try {
        const rj = JSON.parse(r.race_json || 'null') || {};
        const cls = typeof rj.class === 'string' ? rj.class.trim().replace(/^L級$/, 'ガールズ') : '';
        const typ = String(rj.raceType3 || rj.name || '').trim();
        const lab = [cls, typ].filter(Boolean).join(' ');
        if (lab) rlabel[k] = lab;
      } catch (e) { /* 種別なし */ }
      if (r.status === 'cancelled') { results[k] = { cancelled: true }; continue; }
      if (r.status !== 'settled') continue;
      let ord = [], p = {}, raw = [];
      try { ord = JSON.parse(r.order_json || '[]'); p = JSON.parse(r.payouts_json || '{}') || {}; } catch (e) { /* 空 */ }
      try { raw = JSON.parse(r.raw_results || '[]'); } catch (e) { raw = []; }
      const first = Array.isArray(raw) ? raw.find((x) => x && x.order === 1) : null;
      const pays = [];
      for (const [bt, list] of Object.entries(p)) for (const x of list || []) pays.push({ bet_type: bt, combination: x.combination, payout_yen: x.payout_yen, popularity: x.popularity });
      let sc = [];
      try { sc = JSON.parse(r.scratched_json || '[]') || []; } catch (e) { sc = []; }
      results[k] = { order: ord.map((o) => o.car).slice(0, 3), kimarite: first ? KM(first.factor || '') : null, pays, voids: sc };
    }
  }
  for (const b of (await env.DB.prepare("SELECT race_date, race_no, status, return_yen FROM wp_bets WHERE page_id = ? AND late = 0 AND bet_type != 'skip'").bind(page.id).all()).results) {
    const k = key(b.race_date, b.race_no);
    if (!k) continue;
    const m = marks[k] || { hit: 0, miss: 0, pend: 0, yen: 0, void: 0, vyen: 0 };
    if (b.status === 'void') { m.void++; m.vyen += b.return_yen || 0; }
    if (b.status === 'hit') { m.hit++; m.yen += b.return_yen || 0; } else if (b.status === 'miss') m.miss++; else if (b.status === 'pending') m.pend++;
    marks[k] = m;
  }
  const mark = {};
  const hitYen = {};
  const voidYen = {};
  // 第45版：返還は負けにしない。全部返還なら印なし（'void'）、一部返還は返還額を別に出す
  for (const [k, m] of Object.entries(marks)) { mark[k] = m.hit ? 'hit' : m.pend ? null : m.miss ? 'miss' : m.void ? 'void' : null; if (m.hit) hitYen[k] = m.yen; if (m.void) voidYen[k] = m.vyen; }
  const days = new Map();
  for (const r of rows) {
    const d = r.day_no || dayOf(page, r.race_date) || 1;
    if (!days.has(d)) days.set(d, new Map());
    const races = days.get(d);
    const k = r.race_date + '|' + r.race_no;
    if (!races.has(k)) races.set(k, { race_no: r.race_no, deadline: dl.get(k) || null, list: [] });
    races.get(k).list.push(r);
  }
  // 第33版：日・レースごとの締切（考察だけのレースにも出すため、買い目の有無にかかわらず）
  const deadlines = {};
  for (const [k, v] of dl) { const [date, no] = k.split('|'); const d = dayOf(page, date); if (d) deadlines[d + '|' + no] = v; }
  // 第49版（2026-12-10 ボンバイエ指示）：選手コメントの横に出す、この開催の前の日の着順。ent＝日|R|車番（枠番）→ 選手、res＝選手 → 日 → [[着, 灰色か], …]
  //   灰色（白抜きでない四角）は 準決勝・決勝・特選・優秀など（ボートは準優・優勝戦・特選・選抜・ドリーム）。ほかは枠だけ（Brain の直近成績と同じ見せ方）
  const hist = { ent: {}, res: {} };
  try {
    const greyK = (t) => /準決|決勝|特選|優秀|特秀|ドリーム|シャイニング|スタールビー|毘沙門|白虎|青龍|朱雀|玄武/.test(t || '');
    const greyB = (t) => /準優|優勝|特選|選抜|ドリーム|特賞|シード/.test(t || '');
    if (page.sport === 'keirin') {
      const ents = (await env.DB.prepare('SELECT race_date, race_no, car_no, player_id FROM keirin_entries WHERE venue_id = ? AND race_date >= ? AND race_date <= ? AND player_id IS NOT NULL').bind(page.venue_code, page.start_date, page.end_date).all()).results;
      for (const e of ents) { const d = dayOf(page, e.race_date); if (d) hist.ent[`${d}|${e.race_no}|${e.car_no}`] = String(e.player_id); }
      const rs = (await env.DB.prepare(`SELECT x.race_date, x.race_no, x.raw_results, r.race_json FROM keirin_results x LEFT JOIN keirin_races r ON r.race_date = x.race_date AND r.venue_id = x.venue_id AND r.race_no = x.race_no
          WHERE x.venue_id = ? AND x.race_date >= ? AND x.race_date <= ? AND x.status = 'settled'`).bind(page.venue_code, page.start_date, page.end_date).all()).results;
      for (const r of rs) {
        const d = dayOf(page, r.race_date);
        let raw = [], rj = {};
        try { raw = JSON.parse(r.raw_results || '[]') || []; } catch (e) { raw = []; }
        try { rj = JSON.parse(r.race_json || '{}') || {}; } catch (e) { rj = {}; }
        const g = greyK(String(rj.raceType3 || rj.raceType || ''));
        for (const x of Array.isArray(raw) ? raw : []) {
          if (!x || !x.playerId) continue;
          const pos = Number.isInteger(x.order) && x.order >= 1 ? x.order : null;
          const key = String(x.playerId);
          ((hist.res[key] = hist.res[key] || {})[d] = hist.res[key][d] || []).push([pos, g, r.race_no]);
        }
      }
    } else {
      const ents = (await env.DB.prepare('SELECT race_date, race_no, lane, reg_no FROM boat_entries WHERE jcd = ? AND race_date >= ? AND race_date <= ?').bind(page.venue_code, page.start_date, page.end_date).all()).results;
      for (const e of ents) { const d = dayOf(page, e.race_date); if (d) hist.ent[`${d}|${e.race_no}|${e.lane}`] = String(e.reg_no); }
      const types = new Map((await env.DB.prepare('SELECT race_date, race_no, race_type FROM boat_races WHERE jcd = ? AND race_date >= ? AND race_date <= ?').bind(page.venue_code, page.start_date, page.end_date).all()).results.map((r) => [r.race_date + '|' + r.race_no, r.race_type]));
      const seen = new Set();
      const add = (date, no, reg, pos) => {
        const k = `${date}|${no}|${reg}`; if (seen.has(k)) return; seen.add(k);
        const d = dayOf(page, date);
        ((hist.res[String(reg)] = hist.res[String(reg)] || {})[d] = hist.res[String(reg)][d] || []).push([pos, greyB(types.get(date + '|' + no)), no]);
      };
      for (const r of (await env.DB.prepare('SELECT race_date, race_no, reg_no, finish_pos FROM boat_results WHERE jcd = ? AND race_date >= ? AND race_date <= ?').bind(page.venue_code, page.start_date, page.end_date).all()).results) add(r.race_date, r.race_no, r.reg_no, r.finish_pos);
      for (const r of (await env.DB.prepare("SELECT race_date, race_no, order_json FROM boat_live WHERE jcd = ? AND race_date >= ? AND race_date <= ? AND status IN ('done','partial')").bind(page.venue_code, page.start_date, page.end_date).all()).results) {
        let o = [];
        try { o = JSON.parse(r.order_json || '[]') || []; } catch (e) { o = []; }
        for (const x of o) if (x.reg_no) add(r.race_date, r.race_no, x.reg_no, x.pos || null);
      }
    }
    for (const k of Object.keys(hist.res)) for (const d of Object.keys(hist.res[k])) hist.res[k][d].sort((a, b) => a[2] - b[2]);
  } catch (e) { console.error('hist error', e && e.stack ? e.stack : e); }
  return { deadlines, dlTs, results, mark, hitYen, voidYen, dayRaces, rlabel, hist, ara, tier, sport: page.sport, days: [...days.entries()].map(([day_no, races]) => ({
    day_no,
    races: [...races.values()].sort((a, b) => a.race_no - b.race_no).map((x) => {
      if (x.list.every((y) => y.bet_type === 'skip')) return { race_no: x.race_no, deadline: x.deadline, skip: true, lines: [{ label: '', text: '見送り' }] };
      const byType = new Map();
      for (const y of x.list) if (y.bet_type !== 'skip' && y.combo) { if (!byType.has(y.bet_type)) byType.set(y.bet_type, []); byType.get(y.bet_type).push(y.combo); }
      const lines = [...byType.entries()].sort((a, b) => BET_ORDER.indexOf(a[0]) - BET_ORDER.indexOf(b[0])).map(([t, cs]) => ({ bt: t, label: ja[t] || t, n: new Set(cs).size, text: formatBets(t, cs) }));   // 第39版：点数 n
      return { race_no: x.race_no, deadline: x.deadline, lines };
    }),
  })) };
}

// 第26版：送信の照合。wph_（送信用）は常に可。wpl_（リトル用）は設定 little_write がオンのときだけ、ポストと買い目に限って可（記事は不可）
//   2026-12-09 ボンバイエ決定（案4）。Muse 側で送信用トークンを保管できない不具合への対応。管理画面「素材」で切り替える（既定オフ）
async function hookAuth(env, mm, allowLittle) {
  let hk = null;
  try { hk = JSON.parse((await getSetting(env, 'hook')) || 'null'); } catch (e) { hk = null; }
  if (hk && hk.hash && hk.hash === (await sha256hex('wph|' + mm[1]))) return 'hook';
  if (!allowLittle || (await getSetting(env, 'little_write')) !== '1') return null;
  let lt = null;
  try { lt = JSON.parse((await getSetting(env, 'little')) || 'null'); } catch (e) { lt = null; }
  if (lt && lt.hash && lt.hash === (await sha256hex('wpl|' + mm[1]))) return 'little';
  return null;
}

// 第25版：X のポスト（リトルが3時間おきに10本の想定）。素材と同じトークン
async function hookPosts(request, env, url) {
  if (url.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname)) return json({ ok: false, code: 'https_required' }, 400);
  const mm = bearerToken(request);
  if (!mm) return json({ ok: false, code: 'token_missing' }, 401);
  if (!(await hookAuth(env, mm, true))) return json({ ok: false, code: 'token_invalid' }, 401);
  const b = await readBody(request, 200000);
  if (!b) return json({ ok: false, code: 'bad_json' }, 400);
  const r = await savePosts(env, b, 'hook');
  const { status, ...rest } = r;
  return json(rest, status || (r.ok ? 201 : 400));
}

async function hookArticles(request, env, url) {
  if (url.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname)) return json({ ok: false, code: 'https_required' }, 400);
  const mm = bearerToken(request);
  if (!mm) return json({ ok: false, code: 'token_missing' }, 401);
  // 第46版（2026-12-10 ボンバイエ決定）：little_write がオンの間は、記事もリトル用トークン（wpl_）で送れる。出してはいけない記事は管理画面で「出さない」にできる
  const who = await hookAuth(env, mm, true);
  if (!who) return json({ ok: false, code: 'token_invalid' }, 401);
  const b = await readBody(request, 60000);
  if (!b) return json({ ok: false, code: 'bad_json' }, 400);
  const eventId = String(b.event_id || '').trim();
  if (!EVENT_RE.test(eventId)) return json({ ok: false, code: 'bad_event_id', field: 'event_id' }, 400);
  const dup = await env.DB.prepare('SELECT article_id FROM wp_article_events WHERE event_id = ?').bind(eventId).first();
  if (dup) return json({ ok: true, duplicate: true, id: dup.article_id });
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM wp_articles WHERE source = 'hook' AND created_at > ?").bind(now() - 60).first();
  if (c && c.n >= 20) return json({ ok: false, code: 'rate_limited' }, 429, { 'Retry-After': '60' });
  const page = await loadPage(env, String(b.page_id || ''));
  if (!page) return json({ ok: false, code: 'page_not_found', field: 'page_id' }, 404);
  if (page.status === 'closed') return json({ ok: false, code: 'page_closed' }, 409);
  const r = await appendArticle(env, page, b, 'hook');
  if (!r.ok) return json({ ok: false, code: r.error }, r.status);
  await env.DB.prepare('INSERT OR IGNORE INTO wp_article_events (event_id, article_id, created_at) VALUES (?, ?, ?)').bind(eventId, r.id, now()).run();
  return json({ ok: true, duplicate: false, id: r.id, secrets: r.secrets, url: url.origin + '/p/' + page.id }, 201);
}

// コードの発行（4桁）。有効期限は最終日の翌日4時（日本時間。ミッドナイトの最終レースを含めるため）
async function issueCode(env, page, note, replace) {
  const t = now();
  const until = jstMidnight(addDays(page.end_date, 1)) + 4 * 3600;
  if (until <= t) return { error: 'meeting_over' };
  // 有効なコードがあれば、そのまま返す（2つ目は作らない。差し替えるときは replace）
  const cur = await env.DB.prepare('SELECT id, code FROM wp_codes WHERE page_id = ? AND valid_from <= ? AND valid_until > ? ORDER BY id DESC LIMIT 1').bind(page.id, t, t).first();
  if (cur && !replace) return { code: cur.code, existing: true };
  let code;
  do { code = String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, '0'); } while (cur && code === cur.code);
  const stmts = [];
  if (cur) stmts.push(env.DB.prepare('UPDATE wp_codes SET valid_until = ? WHERE id = ?').bind(t, cur.id));
  stmts.push(env.DB.prepare('INSERT INTO wp_codes (page_id, code, valid_from, valid_until, note_url, created_at) VALUES (?,?,?,?,?,?)').bind(page.id, code, t, until, note, t));
  await env.DB.batch(stmts);
  await adminLog(env, 'code_issue', page.id, { replace: !!cur });
  return { code, until };
}
async function adminIssueCode(request, env, id) {
  const page = await loadPage(env, id);
  if (!page) return json({ ok: false, error: 'not_found' }, 404);
  const b = (await readBody(request)) || {};
  const note = String(b.note_url || '').trim().slice(0, 300) || null;
  if (note && !/^https:\/\/[^\s"'<>]+$/.test(note)) return json({ ok: false, error: 'invalid_note_url' }, 400);
  const r = await issueCode(env, page, note, !!b.replace);
  if (r.error) return json({ ok: false, error: r.error }, 400);
  return json({ ok: true, ...r }, r.existing ? 200 : 201);
}

async function adminNoteUrl(request, env, id) {
  const b = await readBody(request);
  const note = String((b && b.note_url) || '').trim().slice(0, 300);
  if (note && !/^https:\/\/[^\s"'<>]+$/.test(note)) return json({ ok: false, error: 'invalid_note_url' }, 400);
  const t = now();
  await env.DB.prepare('UPDATE wp_codes SET note_url = ? WHERE page_id = ? AND valid_until > ?').bind(note || null, id, t).run();
  return json({ ok: true });
}

// ---------------------------------------------------------------------
// lhh（Muse）からの素材の受け口（Rehab の /api/hook/lhh と同じ型）
//   POST /api/hook/materials（Authorization: Bearer トークン）
//   { event_id, sport, venue, race_date, racer?, category, title?, body, source, source_url?, fetched_at, confirmed }
//   同じ event_id は1件だけ。1分に30件・1日に1000件まで
// ---------------------------------------------------------------------
const HOOK_PER_MIN = 30, HOOK_PER_DAY = 1000, EVENT_RE = /^[A-Za-z0-9._:\-]{1,100}$/;
const CATEGORIES = ['news', 'prev_result', 'inspection_comment', 'racer_info', 'topic', 'other'];
async function hookMaterials(request, env, url) {
  if (url.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname)) return json({ ok: false, code: 'https_required' }, 400);
  const mm = bearerToken(request);
  if (!mm) return json({ ok: false, code: 'token_missing' }, 401);
  let hk = null;
  try { hk = JSON.parse((await getSetting(env, 'hook')) || 'null'); } catch (e) { hk = null; }
  if (!hk || !hk.hash || hk.hash !== (await sha256hex('wph|' + mm[1]))) return json({ ok: false, code: 'token_invalid' }, 401);
  const b = await readBody(request, 30000);
  if (!b) return json({ ok: false, code: 'bad_json' }, 400);
  const eventId = String(b.event_id || '').trim();
  if (!EVENT_RE.test(eventId)) return json({ ok: false, code: 'bad_event_id', field: 'event_id' }, 400);
  const body = String(b.body || '').trim();
  if (!body || body.length > 10000) return json({ ok: false, code: 'bad_body', field: 'body' }, 400);
  const category = CATEGORIES.includes(b.category) ? b.category : null;
  if (!category) return json({ ok: false, code: 'bad_category', field: 'category', allowed: CATEGORIES }, 400);
  const raceDate = YMD.test(String(b.race_date || '')) ? b.race_date : null;
  if (!raceDate) return json({ ok: false, code: 'bad_race_date', field: 'race_date' }, 400);
  const dup = await env.DB.prepare('SELECT id FROM wp_materials WHERE event_id = ?').bind(eventId).first();
  if (dup) return json({ ok: true, duplicate: true, id: dup.id });
  const t = now();
  const c = await env.DB.prepare('SELECT SUM(CASE WHEN created_at > ?1 THEN 1 ELSE 0 END) AS m, COUNT(*) AS d FROM wp_materials WHERE created_at > ?2').bind(t - 60, t - 86400).first();
  if (c && (c.m || 0) >= HOOK_PER_MIN) return json({ ok: false, code: 'rate_limited' }, 429, { 'Retry-After': '60' });
  if (c && (c.d || 0) >= HOOK_PER_DAY) return json({ ok: false, code: 'rate_limited_day' }, 429, { 'Retry-After': '3600' });
  const s = (v, n) => (v == null ? null : String(v).trim().slice(0, n) || null);
  try {
    const r = await env.DB.prepare(
      'INSERT INTO wp_materials (event_id, sport, venue, race_date, page_id, racer, category, title, body, source, source_url, fetched_at, confirmed, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id'
    ).bind(eventId, b.sport === 'boat' ? 'boat' : b.sport === 'keirin' ? 'keirin' : null, s(b.venue, 20), raceDate, s(b.page_id, 10), s(b.racer, 40), category,
      s(b.title, 120), body, s(b.source, 80), s(b.source_url, 500), s(b.fetched_at, 40), b.confirmed ? 1 : 0, t).first();
    return json({ ok: true, duplicate: false, id: r.id }, 201);
  } catch (e) {
    const d2 = await env.DB.prepare('SELECT id FROM wp_materials WHERE event_id = ?').bind(eventId).first();
    if (d2) return json({ ok: true, duplicate: true, id: d2.id });
    throw e;
  }
}
// Authorization: Bearer の値を取り出す。見えない文字・空白・前後の引用符は除く（第20版）
function bearerToken(request) {
  const raw = String(request.headers.get('Authorization') || '').replace(/[\u200B-\u200D\u2060\uFEFF]/g, '');
  const m = /^\s*Bearer\s+([\s\S]+)$/i.exec(raw);
  if (!m) return null;
  const t = m[1].replace(/\s+/g, '').replace(/^["'“”‘’「]+|["'“”‘’」]+$/g, '');
  return t ? [m[0], t] : null;
}
async function hookPing(request, env) {
  const mm = bearerToken(request) || /^(wph_\S+)$/.exec(request.headers.get('X-API-Key') || '');
  if (!mm) return json({ ok: false, code: 'token_missing' }, 401);
  if ((await hookAuth(env, mm, true)) === 'little') return json({ ok: true, service: 'whitepaper', token: 'little', endpoints: ['POST /api/hook/posts', 'POST /api/hook/bets', 'POST /api/hook/articles'] });
  let hk = null;
  try { hk = JSON.parse((await getSetting(env, 'hook')) || 'null'); } catch (e) { hk = null; }
  if (!hk || !hk.hash || hk.hash !== (await sha256hex('wph|' + mm[1]))) return json({ ok: false, code: 'token_invalid', received: { head: mm[1].slice(0, 4), length: mm[1].length }, issued: !!(hk && hk.hash), issued_at: hk && hk.hash ? hk.at : null }, 401);
  return json({ ok: true, service: 'whitepaper', endpoints: ['POST /api/hook/materials', 'POST /api/hook/articles', 'POST /api/hook/bets', 'POST /api/hook/posts'] });
}
// 買い目の受け口（lhh）。素材と同じトークン。1分に30回まで
async function hookBets(request, env, url) {
  if (url.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname)) return json({ ok: false, code: 'https_required' }, 400);
  const mm = bearerToken(request);
  if (!mm) return json({ ok: false, code: 'token_missing' }, 401);
  if (!(await hookAuth(env, mm, true))) return json({ ok: false, code: 'token_invalid' }, 401);
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM wp_bets WHERE source = 'hook' AND created_at > ?").bind(now() - 60).first();
  if (c && c.n >= 600) return json({ ok: false, code: 'rate_limited' }, 429, { 'Retry-After': '60' });
  const r = await addBets(env, await readBody(request, 60000), 'hook');
  return json(r, r.ok ? (r.duplicate ? 200 : 201) : 400);
}
async function adminHookInfo(env, url) {
  let hk = null;
  try { hk = JSON.parse((await getSetting(env, 'hook')) || 'null'); } catch (e) { hk = null; }
  return json({ ok: true, url: url.origin + '/api/hook/materials', issued: !!(hk && hk.hash), issued_at: hk && hk.hash ? hk.at : null, categories: CATEGORIES });
}
async function adminHookIssue(request, env, url) {
  const b = await readBody(request);
  if (b && b.action === 'revoke') {
    await setSetting(env, 'hook', JSON.stringify({ hash: null, at: now() }));
    await adminLog(env, 'hook_revoke');
    return json({ ok: true });
  }
  const token = 'wph_' + rid(40, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
  await setSetting(env, 'hook', JSON.stringify({ hash: await sha256hex('wph|' + token), at: now() }));
  await adminLog(env, 'hook_issue');
  return json({ ok: true, token, url: url.origin + '/api/hook/materials' });      // トークンはこの1回だけ返す
}
async function adminMaterials(env, url) {
  const date = YMD.test(url.searchParams.get('date') || '') ? url.searchParams.get('date') : jstDate();
  const rows = (await env.DB.prepare('SELECT * FROM wp_materials WHERE race_date = ? ORDER BY venue, id').bind(date).all()).results;
  return json({ ok: true, date, materials: rows });
}

// ---------------------------------------------------------------------
// リトル（lhh）が取りに来る置き場（little.js）
//   GET /api/little/meetings?date=YYYY-MM-DD ／ GET /api/little/meeting/ページID?date=YYYY-MM-DD
//   Authorization: Bearer リトル用トークン（素材フックのトークンとは別。ハッシュで保存し、発行時に1回だけ表示）
// ---------------------------------------------------------------------
async function littleRoute(request, env, url, p) {
  if (url.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname)) return json({ ok: false, code: 'https_required' }, 400);
  const limited = await rateLimit(request, env, 'RL_READ');
  if (limited) return limited;
  const mm = bearerToken(request);
  if (!mm) return json({ ok: false, code: 'token_missing' }, 401);
  let lt = null;
  try { lt = JSON.parse((await getSetting(env, 'little')) || 'null'); } catch (e) { lt = null; }
  if (!lt || !lt.hash || lt.hash !== (await sha256hex('wpl|' + mm[1]))) return json({ ok: false, code: 'token_invalid' }, 401);
  const qd = url.searchParams.get('date');
  if (qd && !YMD.test(qd)) return json({ ok: false, code: 'bad_date' }, 400);
  if (p === 'history') { const r = await littleHistory(env, url.searchParams); return json(r, r.ok ? 200 : 400); }
  if (p === 'history/summary') return json(await littleHistorySummary(env));
  if (p === 'posts') return json(await littlePosts(env, url.searchParams));
  if (p === 'boat-history') { const r = await littleBoatHistory(env, url.searchParams); return json(r, r.ok ? 200 : 400); }
  if (p === 'boat-history/summary') return json(await littleBoatHistorySummary(env));
  if (p === 'meetings') return json(await littleMeetings(env, qd || jstDate()));
  const m = /^meeting\/([a-z0-9]{10})$/.exec(p);
  if (m) {
    const page = await loadPage(env, m[1]);
    if (!page) return json({ ok: false, code: 'not_found' }, 404);
    if (qd && (qd < page.start_date || qd > page.end_date)) return json({ ok: false, code: 'date_out_of_range' }, 400);
    return json(await littleMeeting(env, page, qd || null));
  }
  return json({ ok: false, code: 'not_found' }, 404);
}
async function collectorRoute(request, env, url, p, method) {
  const limited = await rateLimit(request, env, 'RL_WRITE');
  if (limited) return limited;
  const mm = bearerToken(request);
  if (!mm) return json({ ok: false, code: 'token_missing' }, 401);
  let c = null;
  try { c = JSON.parse((await getSetting(env, 'collector')) || 'null'); } catch (e) { c = null; }
  if (!c || !c.hash || c.hash !== (await sha256hex('wpc|' + mm[1]))) return json({ ok: false, code: 'token_invalid' }, 401);
  await ensureSchema(env);
  if (p === 'targets' && method === 'GET') return json({ ok: true, targets: await pdfTargets(env) });
  if (p === 'boat-comments' && method === 'POST') { const r = await saveCollected(env, await readBody(request, 200000)); return json(r, r.ok ? 200 : 400); }
  return json({ ok: false, code: 'not_found' }, 404);
}
async function adminLittleInfo(env, url) {
  let lt = null;
  try { lt = JSON.parse((await getSetting(env, 'little')) || 'null'); } catch (e) { lt = null; }
  return json({ ok: true, base: url.origin + '/api/little/', issued: !!(lt && lt.hash), issued_at: lt && lt.hash ? lt.at : null, little_write: (await getSetting(env, 'little_write')) === '1' });
}
async function adminLittleIssue(request, env, url) {
  const b = await readBody(request);
  if (b && b.action === 'revoke') {
    await setSetting(env, 'little', JSON.stringify({ hash: null, at: now() }));
    await adminLog(env, 'little_revoke');
    return json({ ok: true });
  }
  const token = 'wpl_' + rid(40, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
  await setSetting(env, 'little', JSON.stringify({ hash: await sha256hex('wpl|' + token), at: now() }));
  await adminLog(env, 'little_issue');
  return json({ ok: true, token, base: url.origin + '/api/little/' });      // トークンはこの1回だけ返す
}

// ---------------------------------------------------------------------
// 定期実行：計測の掃除（開いた端末の記録は400日で消す）
// ---------------------------------------------------------------------
async function pruneMetrics(env) {
  const t = now();
  if (t % 3600 > 120) return;      // 1時間に1回
  await env.DB.batch([
    env.DB.prepare('DELETE FROM wp_m_visitors WHERE day < ?').bind(jstDate(t - 400 * 86400)),
    env.DB.prepare('DELETE FROM wp_code_fails WHERE slot < ?').bind(Math.floor(t / 3600) - 48),
  ]);
}



// 2026-12-13：浩市が荒気配の出し直しで別 event_id（…-arakihai）でも送ってしまった9レース分を消す。1回だけ（wp_settings に印）
async function oneoffDelBets(env) {
  const key = 'oneoff_del_arakihai_20261213';
  const done = await env.DB.prepare('SELECT value FROM wp_settings WHERE name = ?').bind(key).first();
  if (done) return;
  const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => 'bet-kghnbwzm5d-2026-12-13-' + n + '-arakihai');
  const q = ids.map(() => '?').join(',');
  const r = await env.DB.prepare('DELETE FROM wp_bets WHERE event_id IN (' + q + ')').bind(...ids).run();
  const n = r && r.meta ? r.meta.changes : null;
  await env.DB.prepare('INSERT OR REPLACE INTO wp_settings (name, value) VALUES (?, ?)').bind(key, JSON.stringify({ deleted: n, at: Date.now() })).run();
  console.log('oneoff del arakihai bets:', n);
}
