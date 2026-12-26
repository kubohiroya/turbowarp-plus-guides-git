# Gitの手元練習

教材を見終わった後、普段の作品とは別の空のフォルダーで試すための操作例です。ここに書いたコマンドを教材が自動実行することはありません。最初の操作例ではリモートの設定やpushは行いません。後半にはローカル共有先だけを使う同期練習があります。Gitをインストールし、コミットで使う名前・メールを自分の方針に合わせて設定しておきます。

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
| 1 | [star-start.sb3](star-start.sb3)／02-uninitialized（CLI補助） | 星5個・60、履歴なし |
| 2 | 03-start | 初期化済み、コミットなし。第1単元の作品でも可 |
| 3 | 04-history | A: 5/60 → B: 6/60 |
| 4 | 05-select | Bの後に間隔50と未使用の背景案SVGが未コミット |
| 5 | 06-history | A → B → C: 6/50 |
| 6 | 新しく展開した06-history | A → B → C: 6/50（Aへ復元） |
| 7 | 07-recovery | A → B → C: 6/50 |
| 8 | 08-branch | main=B |
| 9 | 09-fast-forward / 09-merge | fast-forward可能 / 分岐した履歴 |
| 10 | 10-conflict | main=7個、experiment=8個、共通祖先は6個 |
| 11, 12 | pura / moko / shared.git | 互いに独立した作業コピーとローカルのbare共有先 |
| 13, 14 | 図解・会話ガイド | 実際のPRには利用許可のある練習GitHubリポジトリを準備 |
| 15 | 15-safety | 追跡済みダミー、未追跡ダミー |

単元10は外部Gitの場合、mainで `git merge experiment` して競合を観察します。JSONの意味を理解して変更するか、`git merge --abort` で中止します。安全な使い捨てコピー以外では実行しません。単元11・12のローカル練習は外部Gitで行い、共有先へ操作を行うのはこの展開フォルダ内だけです。実際のGitHubへの送信は行いません。

開発者は `node scripts/create-practice-repos.ts <出力ZIP>` でデータを再生成できます。Gitのインデックスやオブジェクト等のメタデータによりZIPのバイト単位の一致は保証しません。


## 第1〜7単元の連続受講と途中開始

- 第1単元は練習SB3を別タブで開き、「プロジェクトのコピーを保存…」から新しいGit有効の作品フォルダへ保存し、「保存したコピーを開く」を選びます。コピーの「ローカル Git」→「Git 履歴」でコミットがまだないことを確認します。ブラウザー内のフォルダも選べます。作者設定が必要な場合は架空名と練習用アドレスを設定します。
- CLI補助経路：既存の `02-uninitialized` で `git init -b main` を実行し、`git config user.name "Pura and Moko Practice"`、`git config user.email practice@example.invalid` を設定。まだコミットがないことを確かめます。
- 第2単元では第1単元の作品にA、Bを記録。第3単元で差分を読み、第4単元では間隔50だけを記録しCを作ります。未使用の背景案選択の練習は05-selectの独立コピーでも行えます。第5単元ではA・B・Cの履歴を読みます。
- 第6単元はクリーンなA→B→CからAを別プレイヤーで閲覧後、復元して新しいR（5/60）を作ります。第7単元は新しい07-recoveryでBへの復元を練習し、未保存・未コミットの状態も扱います。
- ZIP内のフォルダ名は以前の配布物との互換性のため変更していません。先頭の数字は旧単元番号であって現行順ではありません。旧01-history（A→B）は既存の復元練習用として残しています。

## 第8〜15単元の補助実習

- 08-branch: `git switch -c experiment`、間隔50として記録、`git switch main` で60に戻ることを確認。main側では背景の説明を書いて記録し、再度experimentへ切り替える。
- 09-fast-forward: mainで `git merge --ff-only experiment`。09-merge: mainで `git merge experiment`、`git log --graph --all --oneline` で二親の記録、背景説明ファイルと作品の両方を確認。
- 10-conflict: `git merge experiment`。この練習では7個を採用する合意の例として `git restore --source=HEAD -- project.source.json`、`git add project.source.json`、`git commit -m "7個で合意"`。一般の競合解消でファイル全体を採用すると有用な変更も失われ得るため、この独立した練習例に限定する。
- 11: ZIP展開先で `git clone shared.git practice-clone`。履歴を確認。
- 12: 新しく展開したpuraで間隔50を記録して `git push origin main`、mokoで `git fetch origin`、古い作品を確認後に `git pull --ff-only origin main`。先に `git remote -v` で origin が ../shared.git であることを必ず確認する。
- 13・14: [模擬PR・CI演習](../practice-guide.html#mock-pr) と [公開された実PR・CIの読解例](../practice-guide.html#real-pr)。実例の閲覧、認証付きの実操作、第三者レビューを区別して記録する。公開例には管理者の許可なく書き込まない。
- 15: .gitignoreに未追跡ファイル名と追跡済みダミー名を書き、`git status`、`git ls-files`、`git show HEAD:tracked-dummy.txt` で違いを確認。本物の秘密を使用しない。
