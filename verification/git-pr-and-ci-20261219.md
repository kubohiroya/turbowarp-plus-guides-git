# 2026-12-19 第13・14単元の実GitHub検証

対象: [練習専用PR #1](https://github.com/kubohiroya/turbowarp-plus-github-test/pull/1)。利用許可のある当初空の公開練習リポジトリを使用し、教材の星集めfixture B（6/60）・MPL-2.0の告知・設定/参照素材を配置した。他のリポジトリへのpushは行っていない。

| 検証 | 結果 |
|---|---|
| 開始時のmain | b914652783aeb096f99edec10e5efba32940facb。2つの独立cloneで 6/60、素材ハッシュ一致。 |
| PRのbase/head | base=main、head=lesson-13/adjust-star-spacing、最初のhead 51bd787e96c61a42e847d03c6308f8f1e7dd89fa。目的60→50に対して誤って0を指定した1行差分。 |
| CI失敗 | [run 50468792787](https://github.com/kubohiroya/turbowarp-plus-github-test/actions/runs/50468792787) failure; 実ログ `AssertionError: interval outside exercise bounds: 0`。失敗中は統合しなかった。 |
| レビュー | 同一の接続アカウントで根拠付きCOMMENT（review 6422685140）。独立したレビュアーの承認ではない。 |
| 追加コミット・再検査 | c554ce378d5f3bb1b47bd5e78474c0e4d8b4898a、差分60→50の1行、[run 50468900085](https://github.com/kubohiroya/turbowarp-plus-github-test/actions/runs/50468900085) success、ログにcount=6, interval=50, reference assets present and hash matches。 |
| PR読取 | Editor Git v0.38.1のcreateGitHubPullRequestsに公開GitHub APIへの実fetchを渡し、一覧・base/head・ファイルと60→50のpatchを検証。 |
| 候補版動作 | candidateを実cloneし、公開Plus Editorで「実行画面の開き方→引出しで表示」、緑旗・canvas・実Gキー、星6個/間隔50・停止、HEADとclean不変を確認。再レビューCOMMENT（6422696614）。 |
| スカッシュ | PRのhead/base/mergeable・CI成功を確認して管理者指示の練習統合。8ffe3c7f6bb9b36d66fcf55187ffb6669e9858e1。親は元mainのBのみ、候補treeと同一。 |
| main CI | [run 50469211138](https://github.com/kubohiroya/turbowarp-plus-github-test/actions/runs/50469211138) success。 |
| 2つの作業コピーの同期 | fetch後は双方HEAD=B、作品6/60。pull --ff-only origin main後、双方HEAD=8ffe3c7、候補treeと同一、clean、6/50、参照素材一致。 |
| 2つの公開Editorの実行 | それぞれ独立のChromiumコンテキストで実際の緑旗、Gキー、停止を操作し、6/50を実行して確認。HEAD/clean保持。 |

## Editor所有パッケージの回帰

実行したパッケージは公開Editorの固定依存 `turbowarp-plus-editor-git@0.38.1`。GitHub PR読取、レビューAPI、レビュー送信、レビュー差分、統合、統合計画の6テストファイル、69件全成功。公式テストのブラウザーハーネス `review-composer.browser.js` と `merge-screen.browser.js` は、ローカル実行環境に合わせChromium launchの実行ファイル指定だけを変更。6件全成功（根拠付きコメントをまとめて送信、日英表示、失敗状態でマージ不可、無検査、古い版、キャンセル、マージ後表示）。

公開GitHubでの書込操作は連携済みGitHub API、同期は外部Git。Editorの認証付きOAuth接続・認証プロキシの実サービス、別アカウントによる承認は未実施。模擬接続のブラウザーテストを実サービスの認証成功として扱わない。端末はヘッドレスChromiumの独立コンテキストであり、物理端末・実学習者の試行は未実施。

## 再現

許可のある使い捨てフォルダーに二つのcloneを作る（公開例の閲覧・cloneは読み取りのみ）。固定済みの統合コミットをチェックアウトして `python3 check-project.py`。公開版の回帰は `node test/pr-practice.browser.mjs 50 /absolute/path/to/clone1 /absolute/path/to/clone2`（PlaywrightとChromiumが必要。E2E_EXPECTED_HEADで固定コミットを確認）。実例への新規書込は管理者のみ。
