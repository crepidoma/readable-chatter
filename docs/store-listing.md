# Chrome ウェブストアの申請内容

Chrome ウェブストアのデベロッパー ダッシュボードに入力する内容の下書きです。

## ストアの掲載情報

- 名前: Readable Chatter(`locales/*.yml` の `extName`)
- 概要: `locales/*.yml` の `extDescription`(132 文字以内)
- カテゴリ: Workflow & Planning
- 言語: 英語(既定)、日本語

### 説明(日本語)

```text
Salesforce Lightning Experience の Chatter を読みやすくします。

・長い投稿の「投稿を展開」を自動でクリックし、全文を表示します。
・右側の列(グループの詳細、ファイル、メンバーなど)を隠し、フィードを全幅で表示します。

補正は、利用者が有効にした組織の、登録した画面(グループやトピックなど)にだけ適用します。
「登録した画面以外のすべてに適用する」方式にも切り替えられます。
設定をファイルにエクスポートして、ほかの人にインポートしてもらえます。

設定はブラウザーの中にだけ保存し、外部には送信しません。

Salesforce 社とは関係のない非公式の拡張機能です。Salesforce、Chatter は Salesforce, Inc. の商標です。
```

### 説明(英語)

```text
Makes Chatter in Salesforce Lightning Experience easier to read.

- Automatically clicks "Expand Post" on long posts to show the full text.
- Hides the right column (group details, files, members, and so on) and shows the feed at full width.

The tweaks apply only to the pages you register (such as groups and topics) in the orgs you enable.
You can also switch to applying them to all pages except the registered ones.
You can export the settings to a file and share it with others to import.

Settings are stored only in your browser and are never sent anywhere.

This is an unofficial extension and is not affiliated with Salesforce, Inc. Salesforce and Chatter are trademarks of Salesforce, Inc.
```

### スクリーンショット

- サイズは 1280×800 か 640×400。1 枚以上、5 枚まで。
- 会社名や人名が写らないように、Trailhead Playground か Developer Edition の組織で撮影する。
- 撮影する画面の候補
  1. 補正を適用したグループの画面(右側の列がなく、投稿が展開されている)
  2. ポップアップ
  3. 設定ページ

## プライバシーへの取り組み

### 単一用途の説明

```text
Salesforce Lightning Experience の Chatter のフィードを読みやすくするため、長い投稿を自動で展開し、右側の列を隠して全幅で表示します。
```

```text
Makes Chatter feeds in Salesforce Lightning Experience easier to read by automatically expanding long posts and hiding the right column to show the feed at full width.
```

### 権限が必要な理由

| 権限 | 理由 |
| --- | --- |
| `storage` | Stores the user's settings: whether each tweak is on, the scope mode, and the registered pages. |
| `activeTab` | Reads the URL of the tab where the user opens the popup, to identify the org and the page to register. |
| `scripting` | Registers the content scripts only for the orgs that the user has enabled. |
| ホスト権限(`https://*.lightning.force.com/*`、任意) | Runs the content scripts that expand posts and hide the right column. Requested at runtime only for the org that the user enables from the popup. |

### リモートコード

使用しない(すべてのスクリプトを拡張機能のパッケージに含める)。

### データの使用

収集するデータ: なし。
設定はブラウザーの `chrome.storage.local` にだけ保存し、外部に送信しない。

### プライバシーポリシー

https://github.com/crepidoma/readable-chatter/blob/main/PRIVACY.md を入力する(リポジトリの [PRIVACY.md](../PRIVACY.md))。
ストアの [User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) では、利用者の情報を扱う拡張機能は、端末の中にだけ保存する場合もポリシーを公開する必要がある。

## テスト手順

審査担当者が Salesforce の組織を持っていなくても試せるように、無料の Developer Edition の組織を使う手順を書く。認証情報は渡さない。

```text
This extension works only in Salesforce Lightning Experience. You can test it with a free Salesforce Developer Edition org.

1. Sign up for a Developer Edition org at https://developer.salesforce.com/signup and log in.
2. In Lightning Experience, open the App Launcher, open Groups, and create a group (any name).
3. In the group, post a message long enough that Chatter shortens it and shows "Expand Post".
4. On the group page, click the extension icon, click "Enable for this org", allow the permission, and then click "Reload".
5. Click the extension icon again and click "Apply to this page".
6. The long post is expanded automatically, and the right column (group details, files, members) is hidden so the feed is shown at full width.
7. Open "Open settings" from the popup to see the enabled orgs and registered pages, and to turn each tweak on or off.
```

## 公開設定

限定公開(URL を知っている人だけがインストールできる)。
