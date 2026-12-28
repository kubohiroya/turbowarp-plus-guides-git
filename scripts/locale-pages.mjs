// SPDX-License-Identifier: MPL-2.0
// 英語版を作るページとスクリプト、その訳を置いた story/locales/<言語>/practice/*.yml。
export const localePages = {
    'index.html': 'pages', 'local.html': 'pages', 'github.html': 'pages', 'talk-lessons/index.html': 'pages', 'talk-lessons/local.html': 'pages', 'talk-lessons/github.html': 'pages',
    'practice-lab.html': 'practice-lab', 'star-lab.html': 'star-lab', 'history-lab.html': 'history-lab', 'workshop.html': 'workshop',
    'remote.html': 'remote', 'applied.html': 'pages', 'talk-lessons/applied.html': 'pages', 'story-lab.html': 'story', 'git-sim.html': 'story',
    'progress.html': 'records', 'report.html': 'records', 'transfer.html': 'records', 'classroom.html': 'records',
    'practice-guide.html': 'practice-guide', 'learning-path.html': 'learning-path', 'solo-review.html': 'solo-review', 'references.html': 'references', 'teacher-guide.html': 'teacher-guide'
};
const media = ["'story-lab/'", "'../story-lab/'"];
const kinds = ['開始', '変更', '統合', '復元'];
/** [ファイル, 訳, {keep: 保存データで使うので日本語のまま残す値, keys: 日本語のまま残す見出し, replace: 日本語版にしかないファイルの場所}] */
export const localeScripts = [
    ['learning.js', 'shared'], ['practice-coach.js', 'shared'],
    ['simulator-nav.js', 'shared'],
    ['conversation.js', 'shared'],
    ['practice-lab.js', 'practice-lab', {replace: [media]}],
    ['star-lab.js', 'star-lab'], ['history-lab.js', 'history-lab'],
    // 履歴の種類は学習記録に保存し、日本語版のレポートも読むので、値は変えない。
    ['workshop-model.js', 'workshop', {keep: kinds}], ['workshop-practice.js', 'workshop'], ['workshop.js', 'workshop', {keys: kinds}],
    ['remote-model.js', 'remote'], ['remote-practice.js', 'remote'], ['remote.js', 'remote'],
    // 絵と音は日本語版と同じファイルを使う。
    ['story-lab/lab.js', 'story', {replace: [media]}], ['story-lab/check.js', 'story'], ['story-lab/sim.js', 'story', {replace: [media]}], ['story-lab/team.js', 'story'],
    ['questions.js', 'questions'], ['progress.js', 'records'], ['study.js', 'records'], ['transfer.js', 'records'], ['classroom.js', 'records'],
    ['learning-file.js', 'records', {keep: kinds}], ['report.js', 'records', {replace: [["'ja-JP'", "'en'"], ['lang="ja"', 'lang="en"']]}]
];
