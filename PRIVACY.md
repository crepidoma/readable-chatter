# プライバシーポリシー / Privacy Policy

最終更新日 / Last updated: 2026-12-02

## 日本語

Readable Chatter(以下「本拡張機能」)が扱う情報と、その扱い方を説明します。

### 扱う情報

本拡張機能は、次の情報を保存します。

- 設定: 「投稿を展開」の自動クリックと、右側の列の非表示のオン、オフ、適用する画面の方式(登録した画面だけに適用するか、登録した画面以外に適用するか)
- 登録した画面: 利用者がポップアップで登録した画面ごとに、Salesforce のレコード ID、画面の名前(登録したときのタブのタイトルから作ったもの)、組織の Lightning Experience のホスト名

利用者が有効にした組織は、Chrome の権限(ホスト権限)として Chrome が管理します。本拡張機能は、この一覧を別に保存しません。

### 保存する場所

情報は、利用者のブラウザーの中(`chrome.storage.local`)にだけ保存します。Chrome の同期の機能は使いません。

### 送信と共有

本拡張機能は、外部のサーバーと通信しません。情報を開発者や第三者に送信、販売、共有しません。アクセス解析や広告の仕組みも使いません。

Salesforce の画面では、「投稿を展開」のクリックと右側の列の非表示だけを行います。投稿の内容などの画面の内容を保存、送信しません。

### 情報の削除

登録した画面は、設定ページで登録を解除すると削除されます。本拡張機能をアンインストールすると、保存したすべての情報が削除されます。

### このポリシーの変更

このポリシーを変更するときは、このファイルを更新します。

### お問い合わせ

GitHub のリポジトリの Issues(https://github.com/crepidoma/readable-chatter/issues)でお問い合わせください。

## English

This policy describes what information Readable Chatter ("the extension") handles and how.

### Information the extension handles

The extension stores the following information:

- Settings: whether automatically clicking "Expand Post" and hiding the right column are on, and the scope mode (apply only to registered pages, or to all pages except registered ones)
- Registered pages: for each page the user registers from the popup, the Salesforce record ID, the page name (made from the tab title at the time of registration), and the Lightning Experience host name of the org

The orgs the user enables are managed by Chrome as permissions (host permissions). The extension does not store a separate list of them.

### Where the information is stored

The information is stored only in the user's browser (`chrome.storage.local`). Chrome sync is not used.

### Transmission and sharing

The extension does not communicate with any external server. It does not send, sell, or share any information with the developer or third parties. It uses no analytics or advertising.

On Salesforce pages, the extension only clicks "Expand Post" and hides the right column. It does not store or send page content such as posts.

### Deleting the information

A registered page is deleted when the user unregisters it on the settings page. Uninstalling the extension deletes all stored information.

### Changes to this policy

Any changes to this policy will be made by updating this file.

### Contact

Please contact us through the GitHub repository's Issues (https://github.com/crepidoma/readable-chatter/issues).
