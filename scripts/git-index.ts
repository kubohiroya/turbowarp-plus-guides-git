// SPDX-License-Identifier: MPL-2.0
import {simulatorDiagram} from './simulator-intro.ts';
import {copyFile, readFile} from 'node:fs/promises';
import path from 'node:path';
import {gifDigest, sha} from './git-gifs.ts';
import {topics} from './git-topics.ts';

// Retain the original illustration URLs for readers with saved links.
export const indexAssets = ['Record', 'Compare', 'Capacity', 'Branch', 'Merge', 'Push'].map(name => 'rally/art/' + name + '.svg');
export const indexSources = ['git-index.ts', 'git-topics.ts', 'git-figures.ts', 'git-index.css',
    'git-diagram.css', 'git-gifs.ts', 'git-gifs.json', 'render-git-gifs.ts'];
const icons = {
    branch: '<circle cx="6" cy="5" r="2.6"/><circle cx="18" cy="6" r="2.6"/><circle cx="6" cy="19" r="2.6"/><path d="M6 8v8m0-1c0-5 12-1 12-6"/>',
    book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
    panel: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M9 9v11m4-7h5m-5 3h3"/>',
    question: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9c0-4 6-4 6 0 0 2.7-3 2-3 5m0 3h.01"/>'
};
const icon = (name: keyof typeof icons) =>
    `<svg class="git-icon ${name}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
// Without script all topic panels and their unit links remain accessible.
const tabScript = `(() => {
    const root = document.currentScript.previousElementSibling;
    const routes = [...root.querySelectorAll('.git-routes input')];
    const panels = [...root.querySelectorAll('.git-grid')];
    const route = () => {
        const selected = routes.findIndex(radio => radio.checked);
        panels.forEach((panel, i) => { panel.hidden = i !== selected; });
    };
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    for (const card of root.querySelectorAll('.git-card')) {
        const image = card.querySelector('img');
        const still = card.querySelector('canvas');
        const link = card.querySelector('.git-gif');
        const update = () => {
            const failed = image.complete && !image.naturalWidth;
            link.hidden = failed;
            card.querySelector('ol').hidden = !failed && !motion.matches;
            if (!failed && motion.matches && image.naturalWidth) {
                still.getContext('2d').drawImage(image, 0, 0);
            }
        };
        image.addEventListener('load', update);
        image.addEventListener('error', update);
        motion.addEventListener('change', update);
        update();
    }
    const editor = new URL(location.href).searchParams.get('editor');
    if (editor && ['localhost','127.0.0.1'].includes(location.hostname)) {
        for (const link of root.querySelectorAll('.git-details')) {
            const url = new URL(link.href);
            url.searchParams.set('editor',editor);
            link.href = url.href;
        }
    }
    routes.forEach(radio => radio.addEventListener('change', route));
    window.addEventListener('pageshow', route);
    root.classList.add('ready');
    route();
})();`;
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

const gifPath = (scene: string) => `assets/git-${scene}.gif`;

// Reuse the four index entries, including their order and embedded captions.
export function unitDiagrams(unit: string, t: (japanese: string) => string = value => value) {
    const diagrams = topics.map(({name, items}) => {
        const matches = items.filter(([id]) => id === unit);
        if (matches.length !== 1) throw new Error(`Expected one diagram for ${unit} in ${name}`);
        const [, scene, title, description, ...captions] = matches[0]!;
        return {category: t(name), title: t(title), description: t(description), src: gifPath(scene), captions: captions.map(t)};
    });
    const comparison = simulatorDiagram(unit, t);
    return comparison ? [...diagrams, comparison] : diagrams;
}

type LessonLink = {id: string; project: string; href: string};

export function exercise(n: number) {
    const lab = new Map([
        [1, ['start', 'コピー保存とGitの準備']], [15, ['safety', '公開前の点検']],
        [13, ['proposal', 'PRの作成']], [14, ['integrate', '検査と統合']],
        [16, ['tour', '二つの上演の比較']], [18, ['lines', 'セリフの記録と復元']],
        [21, ['ending', '結末の枝分かれ']]
    ]).get(n);
    if (lab) return {style:'lab-practice', url:'practice-lab.html#' + lab[0], label:lab[1] + 'を試す',
        fileCheck:n === 18 ? 'story-lab.html#lines' : undefined};
    if (n >= 8 && n <= 12) {
        const [step, name] = [['branch','枝分かれ'], ['merge','統合'], ['conflict','競合解消'],
            ['clone','複製'], ['remote','送信・取得・取り込み']][n - 8]!;
        return {style:'git-simulator', url:'history-lab.html#' + step, label:name + 'をグラフで試す'};
    }
    const sim = new Map([
        [17, ['home', 'リポジトリ複製']], [20, ['issues', 'Issue作成・分担']],
        [23, ['conflict', '競合解消']], [24, ['checks', '自動検査']], [25, ['release', '公開・復帰']]
    ]).get(n);
    if (sim) return {style:'git-simulator', url:'git-sim.html#' + sim[0], label:sim[1] + 'を試す'};
    const story = n === 19 ? ['media', '背景と音を比べる'] :
        n === 22 ? ['review', '指摘・修正・再確認を試す'] : null;
    if (story) return {style:'story-practice', url:'story-lab.html#' + story[0], label:story[1]};
    if (n < 2 || n > 7) return null;
    const [step, label] = [['save','保存先を選ぶ'],['diff','予定外の差分を探す'],['commit','理由を添えて記録する'],
        ['history','過去のコードを読む'],['run','過去版を動かして戻す'],['restore','コピーで安全に復元する']][n-2]!;
    return {style:'git-practice', url:'star-lab.html#' + step, label};
}

export function practiceLink(n: number, prefix = '') {
    const item = exercise(n);
    if (!item) return '';
    const check = item.fileCheck ? ` <a class="story-practice" href="${prefix}${item.fileCheck}">実ファイルで変更と復元を確認する</a>` : '';
    return `<a class="${item.style}" href="${prefix}${item.url}">シミュレーターで${item.label}</a>` + check;
}

function card(links: LessonLink[], item: typeof topics[number]['items'][number], conversation: string, first: boolean) {
    const [unit, scene, title, description, ...captions] = item;
    const index = links.findIndex(link => link.id === 'git-' + unit);
    if (index < 0) throw new Error('Unknown Git unit ' + unit);
    const number = String(index + 1).padStart(2, '0');
    const {project, href} = links[index]!;
    const practice = first ? practiceLink(index + 1) : '';
    const launch = `href="${href}" data-project="${escape(project)}" target="_blank" rel="noopener"`;
    return `<li class="git-card" data-scene="${scene}" data-unit="${index + 1}"${first ? ` id="unit-${unit}"` : ''}>
        <div class="git-sub"><span class="git-number">${number}</span>Git</div>
        <h3>${escape(title)}</h3>
        <a class="git-gif" ${launch} title="単元を開く" aria-label="${escape(title)}の単元を開く"><img src="talk-lessons/${gifPath(scene)}" width="640" height="328" loading="lazy" decoding="async" alt="${escape(title)}の図解：${captions.map(escape).join('→')}"><canvas width="640" height="328" aria-hidden="true"></canvas></a>
        <p>${escape(description)}</p>
        <ol hidden>${captions.map(line => `<li>${escape(line)}</li>`).join('')}</ol>
        <div class="git-links">
            <a class="git-open" ${launch} aria-label="単元${number}をエディターで始める（新しいタブ）">エディターで始める ↗</a>
            <a class="git-details" href="talk-lessons/${conversation}#chapter-${number}" aria-label="単元${number}の会話と解説を読む">会話と解説を読む</a>${practice ? '\n            ' + practice : ''}
            <a href="progress.html#lesson-${index + 1}">理解度を確認</a>
        </div>
    </li>`;
}

export async function gitIndex(root: string, links: LessonLink[], options: {id: string; title: string; units: Set<string>; conversation: string}) {
    const id = options.id;
    const gifs = JSON.parse(await readFile(path.join(root, 'scripts/git-gifs.json'), 'utf8'));
    if (gifs.source !== await gifDigest()) throw new Error('図解の変更後は npm run build:git-gifs を実行してください。');
    for (const {items} of topics) {
        for (const [unit, scene] of items) {
            if (!options.units.has(unit)) continue;
            const bytes = await readFile(path.join(root, 'docs/talk-lessons', gifPath(scene)));
            if (sha(bytes) !== gifs.files[scene]?.sha256) throw new Error(`git-${scene}.gif を再生成してください。`);
        }
    }
    const panels = topics.map(({name, items}, i) =>
        `<ul id="${id}-panel-${i}" class="git-grid" aria-label="${name}">${items.filter(item => options.units.has(item[0])).map(item => card(links, item, options.conversation, i === 0)).join('\n')}</ul>`);
    const tabs = topics.map(({name, icon: glyph}, i) =>
        `<label><input type="radio" name="${id}-route" aria-controls="${id}-panel-${i}" ${i === 0 ? 'checked' : ''}>${icon(glyph)}${name}</label>`);
    for (const file of indexAssets) await copyFile(path.join(root, 'story', file),
        path.join(root, 'docs/talk-lessons/assets', 'git-' + path.basename(file)));
    const css = await readFile(path.join(root, 'scripts/git-index.css'), 'utf8');
    return `<style>${css}</style>
    <section class="git-index" id="${id}" aria-labelledby="${id}-heading">
        <div class="git-toolbar">
            <h2 id="${id}-heading">${escape(options.title)}</h2>
            <span class="git-key">図の A や B は、作品を記録した版です。</span>
        </div>
        <fieldset class="git-routes" aria-label="どこから学ぶ？">${tabs.join('')}</fieldset>
        ${panels.join('\n')}
    </section>
    <script>${tabScript}</script>`;
}
