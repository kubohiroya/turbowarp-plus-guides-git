// SPDX-License-Identifier: MPL-2.0
// 英語版を作るページとスクリプト、その訳を置いた story/locales/<言語>/practice/*.yml。
export const localePages = {
    'index.html': 'pages', 'local.html': 'pages', 'github.html': 'pages', 'talk-lessons/index.html': 'pages', 'talk-lessons/local.html': 'pages', 'talk-lessons/github.html': 'pages',
    'practice-lab.html': 'practice-lab', 'star-lab.html': 'star-lab', 'history-lab.html': 'history-lab', 'workshop.html': 'workshop',
    'remote.html': 'remote'
};
const progress = ['progress.html', '../progress.html'];
const kinds = ['開始', '変更', '統合', '復元'];
/** [ファイル, 訳, {keep: 保存データで使うので日本語のまま残す値, keys: 日本語のまま残す見出し, replace: 日本語版にしかないファイルの場所}] */
export const localeScripts = [
    ['learning.js', 'shared', {replace: [progress]}], ['practice-coach.js', 'shared'],
    ['simulator-nav.js', 'shared', {replace: [progress]}],
    ['conversation.js', 'shared', {replace: [progress]}],
    ['practice-lab.js', 'practice-lab', {replace: [progress, ["'story-lab/'", "'../story-lab/'"]]}],
    ['star-lab.js', 'star-lab', {replace: [progress]}], ['history-lab.js', 'history-lab', {replace: [progress]}],
    // 履歴の種類は学習記録に保存し、日本語版のレポートも読むので、値は変えない。
    ['workshop-model.js', 'workshop', {keep: kinds}], ['workshop-practice.js', 'workshop'], ['workshop.js', 'workshop', {keys: kinds}],
    ['remote-model.js', 'remote'], ['remote-practice.js', 'remote'], ['remote.js', 'remote']
];
