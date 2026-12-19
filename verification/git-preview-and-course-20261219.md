# 2026-12-19 過去版プレイヤー・残存単元の追加検証

修正: [Plus Editor PR #1053](https://github.com/kubohiroya/turbowarp-plus-editor/pull/1053) / [Issue #1052](https://github.com/kubohiroya/turbowarp-plus-editor/issues/1052)。専用 git-project-preview.html の独立VMをWorkspace Hubのライブ共同編集に接続しない。通常編集タブ・所有パッケージ・Scratch GUIには変更なし。PR/ main CI・Pages配備成功、公開 build-info.json siteRevision = a05511d449810b04a138f7e1b3dfc05c26aee10e を確認。

| 単元 | 追加検証と結果 |
|---|---|
| 01 (#30) | タッチ対応Chromiumで01-historyを別フォルダから開き、B=6/60のままAを緑旗tap→実Gキーで5/60、Stopクリック。取消後HEAD不変、復元Rの親B、Aとの差分なし、再読込VMで5/60。 |
| 02 (#31) | CLIで未初期化の02-uninitializedをmainへ初期化、架空の作者設定・HEAD未作成・作品5/60を確認。既存フォルダの初期化とPlus Editorの新規/別の場所への保存（Git有効化）を区別し台本を改訂。Git package 0.38.1の初期化・既存.git拒否・中止テスト成功。 |
| 03 (#32) | CLIに加え、公開版a05511dの03-start（unborn main）で6ファイル全てを選択しA=5/60をコミット、VMブロック入力を6へ変更してUIで保存、A/HEAD不変・作業ファイル差分を確認後、project.source.jsonのみ選択してBをコミット。Bの親A、6/60、clean。 |
| 04 (#33) | 公開a05511dの04-historyでVMのブロック入力60→50、背景名を「夕方の背景」へ変更、保存前のディスク・HEAD不変、保存後のコード1変更・背景追加/削除のUIとファイル差分、Gイベント6/50・HEAD保持を確認。 |
| 05 (#34) | 公開版a05511dでコード変更だけをコミット、全参照assetが追跡済みか確認、背景案SVGのみを別コミットしてclean。 |
| 06 (#35) | 07-recoveryでC=6/50のGイベント実行を確認。別プレイヤーでBの緑旗クリック・canvasフォーカス・実Gキーで6/60、Stopクリック、編集ロック警告なし。現在のVM引数・HEAD・全ref・ファイル・clean不変。 |
| 07 (#36) | 取消、復元、Rの親・過去版同等の作品、ディスク自動再読込・Gイベント、停止済み未保存VMでの拒否。独立メモを現在のコミットに追加した別ケースでもメモを保持して復元成功。固定Git package 0.38.1のdirtyファイル・未追跡衝突・対象外stage・古いplan・書込障害rollback・途中のbranch切替/変更・別作品を保持するテストを含む25件成功。 |
| 08 (#37) | 08-branchで履歴Bからexperimentを新規作成・切替、両参照がB、mainに戻り6/60。前回の事前分岐fixtureで6/60↔6/50、CLIでD/Eの独立と共通祖先Bも検証済み。 |
| 09 (#38) | 09-fast-forwardでmain=experiment、09-mergeで二親・背景説明「夕方の空」を保持。双方を公開Plus Editorで開きGイベントにより6/50、HEADとcleanを確認。 |
| 10 (#39) | 10-conflictで競合UU、abortで元HEAD・clean、再試行して合意7個・二親・clean。公開Plus Editorで解消後Gイベント実行7/60。 |
| 11 (#40) | ローカルbareから第三のコピーをclone、puraで記録後もpush前にはmoko、第三コピー、bareのB=6/60不変。 |
| 12 (#41) | ローカルbareのmainがpushと一致、fetch後作業ファイル不変、pull後6/50、分岐時push・pull --ff-only拒否とHEAD保持。 |
| 15 (#44) | 未追跡ダミーはignore、追跡済みダミーはHEADに存在、削除コミット後もHEADの親に残る。すべて架空文字で実公開なし。公開済みの本物の秘密なら失効・再発行と関係者への連絡が先、公開許可・素材の条件を確認できない場合は公開しない。 |

通常タブの回帰: Workspace Hub v0.2.2 (867477839eee0705f7fe12a606d3ad016e27ae7b) の `npm run test:stage2` 81件成功。所有パッケージのChromium BR-11（同一URL ID同期）、BR-16（同一OPFSファイルの保存）、BR-18（非編集タブのクリック・キー入力遮断）、3件成功。実際の公開版の二タブフォルダドラッグは個別identityとして扱われ、同一プロジェクトのロック移譲を実証できなかったため、正常系の証拠は上記の正式ハーネスで得た。

再現:
- `node test/recovery.browser.mjs` / `E2E_FIXTURE=01-history E2E_TOUCH=1 node test/recovery.browser.mjs` / `E2E_OUTSIDE_NOTE=1 node test/recovery.browser.mjs`
- `E2E_CREATE_BRANCH=1 node test/branch.browser.mjs`
- `node test/merge-conflict.browser.mjs 09-fast-forward` / `09-merge` / `10-conflict`
- `node test/first-commit.browser.mjs`
- `node test/diff.browser.mjs` / `node test/select-commit.browser.mjs`
- `npm run check:practice` / `npm run check:talk` / `npm run check:dsl`

Chromiumはヘッドレス、入力イベントはPlaywright。過去版プレイヤーではステージ実ボタン・キーボードを使用。他の実行確認はVMのGイベントを直接起動。GitHub認証付きEditorによる書込・PR・レビュー/CI実習、物理端末、学習者本人による到達度評価は未検証であり、模擬演習を実操作成功として扱わない。受入条件を満たした技術Issueのみクローズし、これらは親#28に残す。
