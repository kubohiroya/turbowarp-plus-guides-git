# Gitの手元練習

教材を見終わった後、普段の作品とは別の空のフォルダーで試すための操作例です。ここに書いたコマンドを教材が自動実行することはありません。リモートの設定やpushは含みません。Gitをインストールし、コミットで使う名前・メールを自分の方針に合わせて設定しておきます。

1. 空の練習フォルダーへ移動し、`git init -b main` でリポジトリを作る。
2. テキストエディタで `lesson.txt` を作り、`spacing=60` と保存する。
3. `git status` で未追跡のファイルを確認する。
4. `git add lesson.txt`、`git diff --staged` で次に記録する内容を確認する。
5. `git commit -m "星の間隔の初期値を記録"` で最初の記録を作る。
6. `git switch -c experiment` で練習用の枝を作る。
7. ファイルを `spacing=70` に変更して保存し、`git diff` で前後を比べる。
8. `git add lesson.txt`、`git diff --staged`、`git commit -m "星が重ならないよう間隔を広げる"` と進める。
9. `git log --oneline --graph --all` で履歴と枝の指す先を見る。
10. 未記録の変更がないことを確認し、`git switch main`、`git merge experiment` と進める。この例ではmain側に新しい記録がないため、通常はfast-forwardになる。
11. `git status` とファイルの内容を確認する。作品なら、統合後の動作確認も行う。

この例はGitの三つの領域と、単純な枝の統合を確かめるものです。Plusの作品フォルダーでの保存形式や素材の追跡方針は、Editorの対応版とプロジェクト方針に合わせます。SB3単体のバイナリ差分を、ブロックの読みやすい行差分と同じものだと思わないようにします。

## 15単元の練習用リポジトリ

[練習用リポジトリ一式（ZIP）](practice-repositories.zip) をダウンロードし、空の場所に展開してください。各フォルダは独立した使い捨てのGitリポジトリです。隠しフォルダ `.git` を削除せず、Plus Editorのフォルダを開く操作で対象フォルダを選択します。端末内フォルダを扱えない環境では対応Desktop版や外部Gitを利用するか、会話・図解で結果を予測して実技未実施と記録してください。

| 単元 | フォルダ | 開始状態 |
|---|---|---|
| 1 | 01-history | A: 5/60 → B: 6/60 |
| 4 | 04-history | A: 5/60 → B: 6/60 |
| 2 | 02-uninitialized | 未初期化の作品フォルダ |
| 3 | 03-start | 初期化済み、コミットなし |
| 5 | 05-select | Bの後に間隔50と未使用の背景案SVG（background-draft.svg）が未コミット |
| 6 | 06-history | A → B → C: 6/50 |
| 7 | 07-recovery | A → B → C: 6/50 |
| 8 | 08-branch | main=B |
| 9 | 09-fast-forward / 09-merge | fast-forward可能 / 分岐した履歴 |
| 10 | 10-conflict | main=7個、experiment=8個、共通祖先は6個 |
| 11, 12 | pura / moko / shared.git | 互いに独立した作業コピーとローカルのbare共有先 |
| 13, 14 | 図解・会話ガイド | 実際のPRには利用許可のある練習GitHubリポジトリを準備 |
| 15 | 15-safety | 追跡済みダミー、未追跡ダミー |

単元10は外部Gitの場合、mainで `git merge experiment` して競合を観察します。JSONの意味を理解して変更するか、`git merge --abort` で中止します。安全な使い捨てコピー以外では実行しません。単元11・12のローカル練習は外部Gitで行い、共有先へ操作を行うのはこの展開フォルダ内だけです。実際のGitHubへの送信は行いません。

開発者は `node scripts/create-practice-repos.ts <出力ZIP>` でデータを再生成できます。Gitのインデックスやオブジェクト等のメタデータによりZIPのバイト単位の一致は保証しません。
