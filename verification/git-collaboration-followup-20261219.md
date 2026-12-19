# 第8〜15単元の改訂・検証（2026-12-19）

正本の台本の用語導入を動機→疑問→説明→練習へつなげ、各単元の独立した練習用ZIPと対応。アプリ4.0.108、15単元・60場面・328発話。復元の既定有効化を前提とし変更なし。

| 項目 | 実行検証 | 結果 |
|---|---|---|
| 分岐・切替 | CLI: 08-branchでD/Eを記録、共通祖先確認。公開Web版Chromium: 09-fast-forwardでmain→experiment→main | CLI成功。Web版で実際のVMのGイベントにより6/60→6/50→6/60、HEAD・作業状態確認成功 |
| マージ | CLIで早送り、二親の統合、スカッシュ（親一つ） | 成功 |
| 競合 | CLIで競合、中止、再実行、合意した7個への解消、二親とclean状態 | 成功 |
| clone・同期 | 実際のローカルbare共有先でclone、push、fetch、pull --ff-only、分岐時のpush/pull拒否 | 成功 |
| PR・CI | 架空の差分・検査結果による模擬演習 | 実アカウント操作は未実施 |
| 公開前の安全 | ダミーファイルの追跡・ignore | CLI成功 |
| 過去版プレイヤー | 前回の再現参照 | Plus Editor #1052は未解決。復元操作そのものは前回成功 |

`npm run build`、`npm run check:talk`、`npm run check:dsl`（11件）、`npm run check:practice`（1件）成功。`test/branch.browser.mjs` は実際の配布ZIPを独立した端末内フォルダとして読み、公開エディターを操作する。Chromium headlessで実施、物理端末・学習者試行や認証付きGitHubは未検証。外部Gitによる練習はEditor UIでの実技と区別する。
