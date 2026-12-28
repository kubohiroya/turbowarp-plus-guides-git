// SPDX-License-Identifier: MPL-2.0
import {topics} from './git-topics.ts';

type Scene = typeof topics[number]['items'][number][1];
const ink = '#263452', violet = '#6242c6', green = '#007868', red = '#c33946', amber = '#965210';
const lilac = '#ede8ff', mint = '#d4f5e9', peach = '#ffe6e6', sand = '#fff0be', paper = '#fff';

// A shape shared by several frames stays in the DOM as the diagram advances.
function at(steps: string, content: string) {
    return `<g class="reveal ${steps.split('').map(s => 's' + s).join(' ')}">${content}</g>`;
}
function move(steps: string, x: number, y: number, content: string) {
    return `<g class="travel ${steps.split('').map(s => 't' + s).join(' ')}" style="--dx:${x}px;--dy:${y}px">${content}</g>`;
}
function text(x: number, y: number, value: string | number, color = ink, size = 14) {
    return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}">${value}</text>`;
}
function rect(x: number, y: number, w: number, h: number, fill = paper, stroke = 'none', r = 7) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`;
}
function tag(x: number, y: number, w: number, value: string, bg = lilac, color = violet) {
    return rect(x - w / 2, y - 13, w, 26, bg) + text(x, y, value, color);
}
function mark(x: number, y: number, w: number, h: number) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" stroke="${red}" stroke-width="2" stroke-dasharray="5 4" fill="none"/>`;
}
function path(d: string, color: string, width = 3) {
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function wire(d: string, color = violet) {
    return `<path class="wire" pathLength="1" d="${d}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
}
function arrow(x: number, y: number, end: number, color = green) {
    const tail = end + (x < end ? -7 : 7);
    return wire(`M${x} ${y}H${end}`, color) + path(`M${tail} ${y-6}L${end} ${y}l${tail-end} 6`, color);
}
function node(x: number, y: number, id: string, color = violet) {
    return `<circle cx="${x}" cy="${y}" r="17" fill="${color}" stroke="white" stroke-width="3"/>` +
        text(x, y, id, paper, 16);
}
function arrive(x: number, y: number, from: number, id: string, color: string) {
    return `<g class="arrive" style="--from:${from-x}px">${node(x, y, id, color)}</g>`;
}
function stars(x: number, y: number, count: number, filled = count, gap = 21, scale = 1) {
    return Array.from({length: count}, (_, i) =>
        `<path transform="translate(${x + i * gap} ${y}) scale(${scale})" d="M0-9 2.8-3 9-2 4.5 2 5.5 8 0 5 -5.5 8 -4.5 2 -9-2 -2.8-3Z" stroke-linejoin="round" stroke-width="1.35" fill="${i < filled ? '#ffcf44' : paper}" stroke="${i < filled ? '#a85909' : '#9199af'}"/>`
    ).join('');
}
function file(x: number, y: number, color = violet) {
    return `<g transform="translate(${x} ${y})"><path d="M-15-19H4L15-8V19H-15Z" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" fill="white"/>` +
        path('M4-18V-8H14M-8 0H8M-8 8H3', color, 2.4) + '</g>';
}

function record() {
    return rect(14, 17, 150, 96, paper, '#dcd5f5') + text(89, 42, '星を並べる') +
        stars(35, 69, 5) + at('12', stars(140, 69, 1) + mark(128, 54, 24, 30)) +
        at('0', text(89, 95, '個数  5', violet)) + at('12', text(89, 95, '個数  6', green)) +
        text(244, 32, '手元の履歴') + at('2', wire('M207 69H279') + arrive(279, 69, 207, 'B', green) + text(279, 102, '6個', green)) +
        node(207, 69, 'A') + text(207, 102, '5個', violet);
}

function repository() {
    return `<path d="M44 111V25Q44 17 52 17H126L141 30H268Q276 30 276 38V111Z" fill="#ffd46e" stroke="#be7e2c" stroke-width="2"/>` +
        rect(44, 41, 232, 76, sand, '#be7e2c') + text(159, 58, 'リポジトリ', amber) +
        at('0', text(159, 90, '履歴はまだ空', amber, 13)) +
        at('2', wire('M112 90H208') + arrive(208, 90, 112, 'B', green)) + at('12', node(112, 90, 'A'));
}

function diff() {
    const row = (y: number, before: boolean) =>
        tag(42, y, 64, before ? '変更前' : '変更後', before ? lilac : mint, before ? violet : green) +
        stars(92, y, 6, 6, before ? 24 : 20) + text(268, y, before ? '間隔 60' : '間隔 50');
    return row(26, true) + at('12', row(67, false)) + at('1', mark(232, 6, 74, 83)) +
        at('2', tag(160, 108, 203, '別の差分　背景の編集', sand, amber));
}

function patch() {
    const line = (y: number, sign: string, n: number, bg: string, color: string) =>
        rect(32, y - 18, 256, 36, bg) + text(54, y, sign, color, 21) + text(131, y, '間隔', color, 16) +
        text(204, y, n, color, 18);
    return at('0', line(42, '1', 60, lilac, violet)) + at('12', line(42, '−', 60, peach, red)) +
        at('2', line(89, '＋', 50, mint, green) + mark(180, 18, 48, 95));
}

function block() {
    const row = (y: number, gap: number, color: string) =>
        rect(25,y-18,270,36,color) + text(101,y,'星を並べる',paper,16) +
        tag(190,y,44,'6') + tag(253,y,55,String(gap));
    return row(26,60,violet) + at('12',row(69,50,green)) +
        at('0',mark(163,6,54,40)) + at('1',mark(220,5,66,85)) +
        at('2',tag(160,109,210,'背景の差分は別に見る',sand,amber));
}

function score() {
    return text(62, 39, '集めた星') + text(62, 94, 'コード') +
        at('0', stars(125, 39, 5, 2) + text(274, 39, '2/5', violet, 19)) +
        at('1', stars(125, 39, 5, 3) + text(274, 39, '3/5', violet, 19) + mark(155, 24, 24, 30)) +
        at('2', stars(125, 39, 6, 3) + text(274, 39, '3/6', green, 19) + mark(217, 24, 26, 30)) +
        at('01', tag(173, 94, 128, '最大数   5')) + at('2', tag(173, 94, 128, '最大数   6', mint, green) + mark(104, 75, 138, 38));
}

function changes(scene: 'stage' | 'select' | 'omit', pencil = 'M111 101l11-13') {
    const unfinished = scene === 'omit';
    const saved = unfinished ? '12' : '2';
    const row = (y: number, label: string, selected: boolean) =>
        at(selected ? (unfinished ? '0' : '01') : '012', rect(25, y-10, 20, 20, paper, '#9b95bd', 4) +
            (selected && !unfinished ? at('1', path(`M29 ${y}l5 5 9-11`, green, 3.5)) : '')) +
        (selected ? move(saved, 175, 0, text(89, y, label)) : text(89, y, label));
    return text(79, 19, '未記録の変更') + text(245, 19, '今回の記録') +
        rect(12, 34, 126, 84, paper, '#dcd5f5') + rect(182, 34, 126, 84, paper, '#dcd5f5') +
        at('0', text(245, 76, '未選択', '#626d86')) +
        (unfinished ? '' : at('1', mark(20, 41, 107, 30) + tag(245, 75, 104, '1件 選択'))) +
        at(saved, arrow(148, 75, 172) + node(206, 56, 'C', green) +
            text(246, 94, '1件', green)) +
        row(56, 'コード', true) + row(95, '背景案', false) +
        at('2', mark(20, 78, 108, 34)) +
        (unfinished ? at('2', path(pencil, amber, 5)) : '');
}

function prepare() {
    return ['作業中', 'ステージ', '履歴'].map((title, i) =>
        rect(11 + 110*i, 23, 78, 88, paper, '#dcd5f5') + text(50 + 110*i, 43, title)
    ).join('') + at('12', arrow(97, 78, 113)) + at('2', arrow(207, 78, 223) + node(270, 79, 'B', green)) +
        move('12', 110, 0, file(50, 78)) + at('12', file(50, 78, '#8b8fa4')) +
        move('2', 220, 0, move('1', 110, 0, mark(6, 17, 88, 100)));
}

function save() {
    return tag(66, 27, 95, '作品') + file(65, 73) + text(66, 110, '個数  6', violet) +
        rect(150, 12, 154, 108, paper, '#dcd5f5') + text(227, 29, 'Git パネル') +
        tag(227, 59, 130, 'ファイルの保存') + tag(227, 95, 130, 'コミット', mint, green) +
        at('1', mark(157, 42, 140, 34) + arrow(103, 59, 139)) +
        at('2', mark(157, 78, 140, 34) + node(120, 95, 'B', green));
}

function branch() {
    return wire('M43 41H141') + at('2', wire('M141 41C178 41 164 95 222 95H269', green)) +
        node(43, 41, 'A') + node(141, 41, 'B') + tag(197, 40, 56, 'main') +
        path('M169 40H159', violet, 2) +
        at('12', move('2', 127, -68, tag(141, 95, 68, '作業用', mint, green))) +
        at('1', path('M141 61V79', green, 2)) +
        at('2', path('M268 41V75', green, 2) + node(269, 95, 'D', green) + mark(245, 72, 48, 46));
}

function ref() {
    return at('12', wire('M87 86H233') + node(233, 86, 'B', green)) + node(87, 86, 'A') +
        move('2', 146, 0, tag(87, 30, 78, 'main') + path('M87 45V62m-6-6 6 6 6-6', violet)) +
        at('2', mark(187, 12, 92, 104));
}

function switchBranch(returnToMain: boolean) {
    const version = (y: number, name: string, id: string, color: string) =>
        tag(54,y,76,name,color === green ? mint : lilac,color) + node(122,y,id,color);
    const example = (gap: number) =>
        stars(171,51,6,6,gap/2.5) + tag(234,92,128,'6個・間隔' + gap);
    return version(37,'main','B',violet) + at('12',version(91,'試作','D',green)) +
        move(returnToMain ? '1' : '12',0,54,mark(11,15,137,44)) +
        (returnToMain ? at('02',example(60)) + at('1',example(50)) :
            at('0',example(60)) + at('1',tag(232,66,113,'切り替え中',mint,green)) + at('2',example(50)));
}

function merge(direction: boolean) {
    return node(31,67,'B') + at('12',wire('M49 67L111 36H141') + wire('M49 67L111 99H141',green) +
        node(141,36,'E') + node(141,99,'D',green)) +
        at('0',tag(163,67,181,direction?'main と experiment':'共通の版　6個・60')) +
        at('12',text(141,10,direction?'元の位置 E':'説明を追加',violet,12) +
            text(141,122,direction?'experiment':'間隔50',green,12)) +
        at('2',wire('M159 36L263 67') + wire('M159 99L263 67',green) +
            node(263,67,'M') + tag(256,23,112,direction?'main → M':'説明＋50',mint,green));
}

function mergeKinds() {
    return text(63,22,'早送り') + node(150,22,'B') + arrow(169,22,245) + node(266,22,'D',green) +
        text(63,66,'二親のマージ') + node(150,66,'E') + node(198,66,'D',green) +
        path('M166 57 Q207 38 251 58',violet,2) + path('M215 66H248',green,2) + node(266,66,'M') +
        text(63,110,'スカッシュ') + node(150,110,'E') + path('M167 110H249',violet,2) +
        tag(208,110,66,'まとめる',sand,amber) + node(266,110,'S',green) +
        move('2',0,88,move('1',0,44,mark(5,2,308,40)));
}

function inspect() {
    const version = (id: string, gap: number, description: boolean) =>
        tag(72,35,115,id) + tag(72,92,115,'間隔 '+gap,mint,green) +
        stars(151,35,6,6,gap/2) + text(222,92,description?'説明ファイルあり':'説明の追加なし');
    return at('0',version('main  E',60,true)) + at('1',version('試作  D',50,false)) +
        at('2',version('統合  M',50,true)+mark(9,71,300,42));
}

function conflict() {
    return at('0',tag(160,38,162,'共通の版 B　6個') + stars(106,87,6)) +
        at('12',tag(56,35,91,'main  7')+stars(127,35,7) +
            tag(56,94,99,'試作  8',mint,green)+stars(127,94,8)) +
        at('1',text(161,65,'どちらを残す？',red,12)) + at('2',mark(7,12,297,47));
}

function device(x: number, title: string) {
    return text(x, 20, title) + rect(x - 37, 42, 74, 56, paper, '#808ba7') +
        path(`M${x-39} 103h78`, '#808ba7', 4);
}
function hub(x: number) {
    return text(x, 20, 'GitHub') + `<path transform="translate(${x} 70)" d="M-20 24C-49 24-51-12-26-14C-20-44 25-43 28-11C50-7 48 24 24 24Z" fill="${lilac}" stroke="${violet}" stroke-width="2"/>`;
}
function send() {
    return device(49, '手元') + hub(160) + device(271, '仲間') + node(49, 70, 'B', green) +
        at('0', node(160, 70, 'A')) + at('01', node(271, 70, 'A')) +
        at('12', arrow(95, 70, 113) + text(104, 118, 'push', green) + arrive(160, 70, 49, 'B', green)) +
        at('2', arrow(207, 70, 225) + text(216, 118, 'pull', green) + arrive(271, 70, 160, 'B', green));
}
function publish(alone: boolean) {
    return device(71, '手元') + hub(249) + at('01', node(249, 70, 'A')) +
        (alone ? at('0', file(71, 70) + text(160, 69, '保存のみ')) + at('12', node(71, 70, 'B', green)) +
            at('1', text(160, 69, '未送信', amber)) :
            node(71, 70, 'B', green) + at('0', mark(47, 46, 48, 48)) +
            at('12', text(246, 113, 'rally / main', violet, 13)) + at('1', mark(187, 100, 118, 26))) +
        at('2', arrow(119, 70, 194) + text(157, 51, 'push', green) + arrive(249, 70, 71, 'B', green));
}
function sync(old: boolean) {
    // Separate the local branch from our last observation of the remote branch.
    const n = (x: number, id: string) => node(x, 66, id, id === 'A' ? violet : id === 'B' ? green : amber);
    const fetch = old ? '1' : '0', pull = old ? '2' : '1';
    return text(53, 24, 'GitHub') + text(160, 24, '取得済み') + text(267, 24, old ? '仲間の枝' : '手元の枝') +
        (old ? at('0', n(53, 'B') + n(160, 'A') + n(267, 'A') + tag(160, 109, 149, '送信後も A のまま')) : '') +
        at(fetch + pull, n(53, 'B') + n(160, 'B') + arrow(82, 66, 130)) +
        at(fetch, n(267, 'A') + tag(160, 109, 132, 'fetch で取得', mint, green)) +
        at(pull, n(267, 'B') + arrow(190, 66, 238) + tag(160, 109, 132, 'pull で統合', mint, green)) +
        (old ? '' : at('2', n(53, 'C') + n(160, 'C') + n(267, 'C') + arrow(238, 66, 190, amber) +
            arrow(130, 66, 82, amber) + tag(160, 109, 132, 'push で送信', sand, amber)));
}

function restoration(long: boolean) {
    const ids = ['A','B','C','R'];
    const count = long ? [5,6,6,6] : [5,6,6,5];
    return ids.map((id,i)=>{
        const x=43+i*76;
        const part = (i ? wire('M'+(x-59)+' 47h42') : '') + node(x,47,id,id==='R'?green:violet) +
            text(x,84,count[i]+'個',ink,13) + text(x,108,i===2?'間隔50':'間隔60',ink,12);
        return i===ids.length-1 ? at('2',part) : part;
    }).join('') + at('1',mark(long?86:10,21,66,102)) +
        at('2',text(160,11,long?'Bの内容をRに記録':'Aの内容をRに記録',green,13));
}

function historyGraph() {
    return ['A','B','C'].map((id,i)=>{
        const x=55+105*i;
        const count = i ? 6 : 5;
        const gap = i === 2 ? 16 * 50 / 60 : 16;
        return at('012'.slice(i),(i?wire('M'+(x-88)+' 32h70'):'') +
            node(x,32,id) + stars(x - gap * (count - 1) / 2, 75, count, count, gap, 0.63) +
            text(x,106,['5個・60','6個・60','6個・50'][i],ink,13));
    }).join('');
}

function cloneGraph() {
    return hub(160)+node(160,70,'B') +
        at('12',device(49,'プラ')+arrow(124,70,96)+arrive(49,70,160,'B',green)) +
        at('2',device(271,'モコ')+arrow(196,70,224)+arrive(271,70,160,'B',green));
}

const figures: Record<string, () => string> = {
    record, diff, stage: () => changes('stage'), branch, merge: () => merge(false), send,
    'merge-direction': () => merge(true), 'merge-kinds': mergeKinds,
    'conflict-0': conflict, 'history-intro-0': () => restoration(false),
    'recovery-3': () => restoration(true), 'history-0': historyGraph, 'clone-0': cloneGraph,
    repo: repository, patch, index: prepare, ref, sync: () => sync(false),
    save, compare: block, select: () => changes('select'), switch: () => switchBranch(false), inspect,
    publish: () => publish(false), alone: () => publish(true), score, omit: () => changes('omit'),
    safe: () => switchBranch(true), conflict, old: () => sync(true)
};

// Three-state diagrams use labeled state boxes, highlighting the active state.
function stateSequence(scene: string, t?: Translate) {
    const item = topics.flatMap(t => t.items).find(item => item[1] === scene);
    if (!item) throw new Error('Unknown diagram: ' + scene);
    const labels = item.slice(4);
    const esc = (v: string) => v.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
    return labels.map((label, i) => {
        const x = 58 + i * 102;
        const pieces = Array.from(label);
        // Translated captions are wrapped between words.
        const lines = t ? wrap(t(label)) : [pieces.slice(0, 7).join(''), pieces.slice(7, 14).join(''), pieces.slice(14).join('')].filter(Boolean);
        return rect(x-45, 32, 90, 85, paper, '#d9dfef') + at(String(i),rect(x-44,33,88,83,mint)) +
            node(x, 23, String(i+1), violet) +
            lines.map((line, j) => text(x, (lines.length > 3 ? 48 : 54)+j*(lines.length > 3 ? 15 : 17), esc(line), ink, 11)).join('') +
            at(String(i), mark(x-45, 31, 90, 86)) +
            (i < 2 ? arrow(x+46, 85, x+56) : '');
    }).join('');
}

type Translate = (japanese: string) => string;
function wrap(label: string, limit = 14) {
    const lines: string[] = [];
    for (const word of label.split(' ')) {
        if (lines.length && (lines.at(-1) + ' ' + word).length <= limit) lines[lines.length - 1] += ' ' + word;
        else lines.push(word);
    }
    if (lines.length > 5) throw new Error('Too long for the diagram: ' + label);
    return lines;
}

/** t があれば、図の中の文字を訳す（英語版）。 */
export function diagram(scene: Scene, t?: Translate) {
    // The English label is longer, so the pencil stands further to the right.
    const drawing = t && scene === 'omit' ? changes('omit', 'M127 102l9-12') : figures[scene] ? figures[scene]() : stateSequence(scene, t);
    const translated = t && figures[scene] ? drawing.replace(/(<text\b[^>]*>)([^<]*)(<\/text>)/g, (_, open, label, close) => open + t(label) + close) : drawing;
    return `<svg class="git-diagram" viewBox="0 0 320 132" aria-hidden="true" text-anchor="middle">${translated}</svg>`;
}
