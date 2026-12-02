# AGENTS.md

Readable Chatter は、Salesforce Lightning Experience の Chatter を読みやすくする Chrome 拡張機能(Manifest V3)です。
機能と権限の説明は [README.md](README.md)、ストアの申請内容は [docs/store-listing.md](docs/store-listing.md) にあります。

## 守ること

- 個人の拡張機能として Chrome ウェブストアで公開する。特定の企業の情報(組織のドメイン、グループやトピックの ID、部署名、人名)を、コード、テスト、文書、コミットメッセージに含めない。
  - 組織や画面は、利用者が拡張機能の画面で登録する設定にする。
  - テストの URL や ID は `example.lightning.force.com`、`0F9000000000001AAA` のような架空の値にする。
  - 動作確認で撮ったスクリーンショットや、playwright-cli の出力(`.playwright-cli/`)をコミットしない。
- Salesforce 社の公式製品と誤解される表現を使わない。「Salesforce」「Chatter」は Salesforce, Inc. の商標。
- インストール時にホスト権限を要求しない。組織のドメインは、利用者がポップアップで有効にしたときに `optional_host_permissions` から許可してもらう。

## コマンド

Node.js 24 以降と pnpm を使う。

| コマンド | 内容 |
| --- | --- |
| `pnpm dev` | 開発用のブラウザーを起動する |
| `pnpm build` | `.output/chrome-mv3` にビルドする |
| `pnpm zip` | ストアに提出する zip を `.output/` に作る |
| `pnpm test` | `node --test` でテストを実行する |
| `pnpm lint` | Biome で lint とフォーマットを検査する(`pnpm lint:fix` で修正する) |
| `pnpm compile` | `tsc --noEmit` で型検査する |

作業の完了条件は、`pnpm lint`、`pnpm compile`、`pnpm test`、`pnpm build` がすべて通ること。

## 構成

[WXT](https://wxt.dev) と React で作っている。`components/`、`hooks/`、`utils/` の export と WXT の API(`browser`、`storage`、`i18n` など)は、WXT が自動で import する。

| パス | 内容 |
| --- | --- |
| `entrypoints/background.ts` | 許可された組織にだけ content script を登録する(`browser.scripting.registerContentScripts`) |
| `entrypoints/chatter-tweaks.content/` | 投稿の自動展開と右側の列の非表示を行う content script(isolated world) |
| `entrypoints/chatter-focus.content.ts` | 自動展開した後に Chatter が投稿へフォーカスを移さないようにする content script(main world) |
| `entrypoints/popup/` | ポップアップ。今開いている画面に関する操作だけを置く |
| `entrypoints/options/` | 設定ページ。有効にした組織と登録した画面の一覧を管理し、設定をエクスポート、インポートする |
| `utils/` | URL の判定などの純粋な処理と、設定の保存(`vault.ts`) |
| `hooks/`、`components/` | ポップアップと設定ページで共有する React のフックとコンポーネント |
| `locales/` | 表示する文言(`en.yml` が既定、`ja.yml`)。拡張機能の名前と説明もここにある |
| `assets/icon.svg` | アイコンの元の画像。ビルド時に各サイズの PNG を生成する |
| `assets/icon-128.svg` | 128×128 のアイコンの元の画像。ストアのガイドに従い、`icon.svg` と同じ絵に 16 px の余白を付けている |

content script は 2 つとも `registration: 'runtime'` で、マニフェストには書かない。WXT はこの場合 `matches` を必須の `host_permissions` に追加するので、`wxt.config.ts` のフックで取り除いている。

## Salesforce の画面について分かっていること

補正は Salesforce の DOM の構成に依存している。Salesforce のリリースで変わることがあるので、変更するときは実際の画面で確認する。

- Lightning は前に開いた画面も DOM に残し、画面ごとに `.oneContent` の要素を持つ。表示中の画面には `.active` が付く。
- 画面遷移ではページを読み込み直さない(Navigation API の `navigate` イベントの `destination.sameDocument` が true)。`navigate` イベントは URL が切り替わる前に発火するので、`location.href` ではなく `event.destination.url` を使う。WXT の `wxt:locationchange` は、ダウンロードのリンクのようにページが切り替わらない移動でも発火するので使わない。
- URL が変わった時点では、移動前の画面がまだ `.active` のまま。補正する画面は、フィードの要素のクラス `qe-subject-id-<18 桁の ID>` で特定する(`utils/record-url.ts` の `feedSelectorForRecord`)。
- グループとトピックのレコードページは、どちらも `.row-main` の中に `.region-main` と `.region-sidebar-right` を並べる構成。
- カスタムオブジェクトなどのレコードページも同じ構成で、フィードが右側の列の「Chatter」タブにあることがある。フィードは、タブを開くまで DOM にない。
- 「投稿を展開」は `a.cuf-more`。省略していない投稿とコメントのリンクには `.hidden` が付く。全文はクリックするまで DOM にないので、CSS だけでは展開できない。
- Chatter は「投稿を展開」のクリックを処理する中で、投稿の本文(`.cuf-body`)に同期的に `focus()` を 1 回呼び、その位置までスクロールする。フォーカスが移ると、利用者が入力中の欄からも外れる。そのため main world で `focus()` を置き換え、自動展開のクリックを処理している間(`<html>` に属性が付いている間)は、本文への `focus()` を呼ばないようにしている。
- Lightning は LWC の synthetic shadow で DOM の API を書き換えている。ページの JavaScript(main world)から `querySelector` で探すと、shadow の中の要素が見つからないことがある。content script(isolated world)からは、書き換えられていない DOM の API で通常どおり探せる。
- Lightning のタブのタイトルは「<レコード名> | <オブジェクト名> | Salesforce」の形。グループの画面だけは「<レコード名> | Salesforce」になる。

## テスト

- `utils/` の純粋な処理に、`node --test` のテスト(`*.test.ts`)を書く。テストの対象のファイルは WXT の自動 import を使わず、`./record-url.ts` のように拡張子付きで明示的に import する(Node が型を取り除くだけで実行するため)。
- DOM の操作(content script)は自動テストにしていない。Salesforce を模した HTML では、Salesforce の DOM が変わったことを検出できないため。変更したら、次の手順で実際の画面で確認する。

## 実際の画面での動作確認

playwright-cli で、拡張機能を読み込んだ Chromium を起動する。Chrome 本体は `--load-extension` を受け付けないので、Playwright 同梱の Chromium を使う。設定ファイルの例を示す(パスは環境に合わせる)。

```json
{
  "browser": {
    "browserName": "chromium",
    "userDataDir": "<作業用のプロファイルのフォルダー>",
    "launchOptions": {
      "channel": "chromium",
      "headless": false,
      "args": ["--disable-extensions-except=<リポジトリ>/.output/chrome-mv3", "--load-extension=<リポジトリ>/.output/chrome-mv3"]
    }
  }
}
```

- ログインは利用者に頼む。ブラウザーを閉じるとセッションが切れて、ログインし直しになる。
- ビルドし直した拡張機能は、`chrome://extensions` のページで `chrome.developerPrivate.reload(<拡張機能の ID>)` を実行して読み込み直す。開発者モードがオフだと、読み込み直した拡張機能が無効になる。`chrome.runtime.reload()` も同じ理由で使えない。
- ポップアップは Playwright から開けない。拡張機能のページとして開くと、表示中のタブが取得できないので、Salesforce の画面での表示は利用者に確認してもらう。
- 利用者が同じブラウザーを操作していることがある。確認には新しいタブを使い、利用者のタブを再読み込みしない。

## 文章とコードの書き方

- コード、コメント、文書、コミットメッセージは日本語で書く。コメントには「なぜ」か、実装している規則を書く。
- 拡張機能が表示する文言は、`locales/en.yml` と `locales/ja.yml` の両方に追加する。日本語はです・ます調で書く。
- コミットメッセージは 1 行、過去形の日本語で書く(例: 「設定ページに組織の一覧を追加した」)。
