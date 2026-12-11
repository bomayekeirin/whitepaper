// ホワイトペーパー legal.js 第1版（2026-12-11）
// 利用規約（/terms）とプライバシーポリシー（/privacy）。ボンバイエ指示：ホームの下にさりげなく。白地・文字だけ
//   中身は、このサービスが実際にしていること（worker.js・page.js・live.js）に合わせて書いた：
//     ・会員登録なし。氏名・メールなどは集めない（問い合わせのメールを除く）
//     ・閲覧の計測：ランダムな識別子のクッキー（wp_vid、400日）で、開催ページごとの閲覧数・閲覧者数を数える
//     ・4桁のコードで解除した状態：クッキー（開催ページごと、コードの期限まで）
//     ・接続元の IP アドレス：回数制限に使う。コードの入力の失敗は、IP を鍵付きのハッシュにした値で1時間ごとに数える
//     ・外部：Google Fonts（字形）、YouTube（ライブ中継の埋め込み・Data API）、note（コードの販売）、Cloudflare（配信）
//   文体はプロジェクトの決まりに合わせ、ですます調にしない
const CONTACT = 'whitepaper959@gmail.com';
const SINCE = '2026年12月11日';

const page = (title, body) => '<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">'
  + `<title>${title}｜White Paper</title>`
  + '<style>html{-webkit-text-size-adjust:100%}body{margin:0;background:#fff;color:#111;font-family:-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;font-size:14px;line-height:1.9}'
  + 'main{max-width:680px;margin:0 auto;padding:40px 20px 80px}h1{font-size:18px;font-weight:600;margin:0 0 28px}h2{font-size:14px;font-weight:600;margin:28px 0 6px}'
  + 'p,li{margin:0 0 6px}ol,ul{margin:0 0 6px;padding-left:1.4em}a{color:#111}.f{margin-top:40px;color:#888;font-size:12px}</style></head>'
  + `<body><main><h1>${title}</h1>${body}<p class="f">${SINCE} 制定<br>White Paper 運営　<a href="mailto:${CONTACT}">${CONTACT}</a></p></main></body></html>`;

export const TERMS_HTML = page('利用規約', `
<p>この規約は、White Paper（wpboatkeirin.tokyo。以下「本サービス」）の利用の条件を定める。本サービスを利用した者は、この規約に同意したものとみなす。</p>
<h2>1. 本サービスの内容</h2>
<p>本サービスは、競輪とボートレースの開催ごとに、事前の情報・考察・買い目をウェブページで載せる。買い目など一部は黒塗りで表示し、運営者が note で配布する4桁のコードを入力した者に限り、黒塗りのない表示を見せる。</p>
<h2>2. 予想の性質</h2>
<ol>
<li>本サービスの考察・買い目は、運営者の見立てであり、的中や利益を約束しない。</li>
<li>勝者投票券の購入は、利用者自身の判断と責任で行うものとする。本サービスの内容にもとづく購入で生じた損失について、運営者は責任を負わない。</li>
<li>20歳未満の者は、法令により勝者投票券を購入できない。</li>
<li>出走表・結果・払戻・天候などの情報は、公式の発表と異なることがある。購入の前に、必ず主催者の公式の情報を確かめること。</li>
</ol>
<h2>3. コードと有料の内容</h2>
<ol>
<li>コードの販売と代金の支払いは note で行い、note の規約に従う。返金の扱いも note の定めによる。</li>
<li>コードには有効期限がある。期限を過ぎたコードは使えない。</li>
<li>コード、および黒塗りを解除して見た内容を、第三者に渡したり、転載・公開したりしてはならない。</li>
</ol>
<h2>4. ライブ中継</h2>
<p>開催ページのライブ中継は、各競技場・主催者が YouTube で公開している配信を埋め込んで表示するものである。配信の内容・有無は配信元による。視聴には YouTube の利用規約が適用される。</p>
<h2>5. 禁止事項</h2>
<ol>
<li>本サービスの内容の無断の複製・転載・販売</li>
<li>コードの総当たりの入力、プログラムによる大量の取得など、本サービスの運営を妨げる行為</li>
<li>法令または公序良俗に反する行為</li>
</ol>
<h2>6. 権利</h2>
<p>本サービスの文章・買い目・構成の権利は運営者に帰属する。出走表・結果などの公式の情報の権利は、それぞれの主催者に帰属する。</p>
<h2>7. 変更・停止</h2>
<p>運営者は、予告なく本サービスの内容を変更し、または提供を停止することがある。この規約も必要に応じて改定し、改定後の規約はこのページに載せた時点から効力をもつ。</p>
<h2>8. 準拠法</h2>
<p>この規約は日本法に従って解釈する。</p>
<h2>9. 問い合わせ</h2>
<p><a href="mailto:${CONTACT}">${CONTACT}</a></p>
`);

export const PRIVACY_HTML = page('プライバシーポリシー', `
<p>White Paper（wpboatkeirin.tokyo。以下「本サービス」）は、利用者の情報を次のとおり扱う。</p>
<h2>1. 集める情報</h2>
<p>本サービスには会員登録がなく、氏名・住所・メールアドレス・支払いの情報は集めない。集めるのは次の情報だけである。</p>
<ol>
<li><b>閲覧の識別子</b>：ランダムな文字列のクッキー（約400日）。開催ページごとの閲覧数と閲覧者数を数えるために使う。個人を特定する情報とは結び付けない。</li>
<li><b>解除の状態</b>：4桁のコードで黒塗りを解除したことを覚えるクッキー（開催ページごと、コードの期限まで）。</li>
<li><b>接続元の IP アドレス</b>：短い時間に大量の通信やコードの入力が続くのを防ぐために使う。コードの入力の失敗は、IP アドレスを鍵付きのハッシュに変えた値で、1時間ごとに数を数える。IP アドレスそのものは記録として残さない。</li>
<li><b>問い合わせ</b>：メールで問い合わせを受けたときの、メールアドレスと内容。返信のためだけに使う。</li>
</ol>
<h2>2. 使う目的</h2>
<p>本サービスの提供、不正な利用の防止、閲覧の傾向の把握と改善のためだけに使う。広告のための追跡はしない。</p>
<h2>3. 第三者への提供</h2>
<p>法令にもとづく場合を除き、集めた情報を第三者に提供しない。</p>
<h2>4. 外部のサービス</h2>
<p>本サービスは、次の外部のサービスを使う。それぞれのサービスが、利用者の IP アドレスなどを受け取ることがある。扱いは各社の方針による。</p>
<ul>
<li>Cloudflare（ページの配信）</li>
<li>Google Fonts（文字の表示）</li>
<li>YouTube（ライブ中継の埋め込み。中継の窓を開いたときだけ読み込む。放送中の配信を探すために YouTube Data API を使う）：<a href="https://policies.google.com/privacy" rel="noopener" target="_blank">Google プライバシーポリシー</a>、<a href="https://www.youtube.com/t/terms" rel="noopener" target="_blank">YouTube 利用規約</a></li>
<li>note（コードの販売）：購入の情報は note が扱い、本サービスは受け取らない</li>
</ul>
<h2>5. クッキーを止めたいとき</h2>
<p>ブラウザの設定でクッキーを止められる。止めた場合、コードで解除した状態が保てなくなる。</p>
<h2>6. 改定</h2>
<p>このポリシーは必要に応じて改定し、改定後の内容はこのページに載せた時点から効力をもつ。</p>
<h2>7. 問い合わせ</h2>
<p><a href="mailto:${CONTACT}">${CONTACT}</a></p>
`);
