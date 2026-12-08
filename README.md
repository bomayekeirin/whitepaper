# ホワイトペーパー（wpboatkeirin.tokyo）

競輪・ボートレースの予想配信。Cloudflare Workers ＋ D1。main への push で自動デプロイ。

| ファイル | 役割 |
|---|---|
| worker.js | すべてのアドレスを受け取る本体（開催ページ・コードの照合・管理ページの窓口・素材の受け口・定期実行） |
| page.js | 開催ページ（表のページ）の HTML |
| admin.html | 管理ページ（4桁パスコード） |
| lha.js / sjis.js / boat-parse.js | ボートレース公式ダウンロード（LZH・Shift_JIS）の展開と読み取り |
| wrangler.jsonc | 設定の正 |

秘密の値は Cloudflare のシークレットに置く：`ADMIN_PASSCODE`（管理ページの4桁）。
