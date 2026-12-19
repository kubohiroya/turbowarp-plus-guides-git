# 第2〜7単元の台本改訂・追加実機検証（2026-12-19）

- 6単元の動機・機能を定型から具体的な問いに変更。開始状態を配布ZIPのフォルダ名で明示。ファイル単位の選択と同一ファイル中の変更の分離、indexとPlus EditorのUI選択を区別。
- 15単元60場面310発話。build、check:talk、check:dsl（11）、check:practice成功。
- 公開版Plus Editor（通常起動、認証なし、Chromiumの実FileSystemDirectoryHandleを使う一時コピー）で07-recoveryのC=6/50を実行。別試行でBを別プレイヤー表示しVMの引数6/60と現在のC=6/50を確認、現在のHEAD不変、復元取消、確定、新規コミットの親C、Bと復元先のdiff空を検証した。
- 復元後に画面は自動的にディスクから変更を読み込み（Changes loaded from disk.）、VMの引数6/60、Gキーイベントの実行で「表示した数」6、「最後の個数」6、「最後の間隔」60を確認した。実行時の値の変化前の復元履歴：
  - b8c33a8 Restore project from 6637edccdf0113cd54bf1dc79e4ae096e29c63be
  - 3b9c237 C: 星6個・間隔50
  - 6637edc B: 星6個・間隔60
  - 5c06db0 A: 星5個・間隔60
- 再現用任意ブラウザーテスト: `node test/recovery.browser.mjs`（Chromium導入済みの環境）。配布ZIPを毎回新しい一時フォルダに解凍し、そのフォルダ以外は変更しない。公開版のUI・配信状態に依存するため通常CIとは分離。
- 別プレイヤーの実行は、VMの引数確認までは成功したがGイベントの実行結果確認がタイムアウトした（同一作品の別タブ編集警告と緑旗待ちが表示された）。独立閲覧と復元後の実行とは別の残件。実端末、認証付きGitHub操作、初学者試用は未実施。

## 第5単元：選択コミット

公開版Plus Editorで05-selectを開き、ローカルGitの保存のコミットでファイル単位の一覧から project.source.json のみ選択、background-draft.svg は選択解除。選択の前後で実 .git/index のバイトが一致。確定後の新規コミット d3f0669 の変更ファイルは project.source.json のみ、親はB、背景案は未追跡のまま手元に残ることを確認した。任意再現テスト: `node test/select-commit.browser.mjs`。
