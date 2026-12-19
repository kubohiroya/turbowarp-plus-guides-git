// SPDX-License-Identifier: MPL-2.0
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
    question: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9c0-4 6-4 6 0 0 2.7-3 2-3 5m0 3h.01"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>'
};
const icon = (name: keyof typeof icons) =>
    `<svg class="git-icon ${name}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
// Only the four topic tabs need script; without it every panel is listed in turn.
const tabScript = `(() => {
    const root = document.currentScript.previousElementSibling;
    const routes = [...root.querySelectorAll('.git-routes input')];
    const panels = [...root.querySelectorAll('.git-grid')];
    const route = () => {
        const selected = routes.findIndex(radio => radio.checked);
        panels.forEach((panel, i) => { panel.hidden = i !== selected; });
    };
    let playing = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => { if (playing) { const previous = playing; playing = null; previous.pause(); } };
    function frameEnd(bytes, offset) {
        let at = offset;
        function subblocks() { while (bytes[at]) at += bytes[at] + 1; at++; }
        while (at < bytes.length) {
            const tag = bytes[at++];
            if (tag === 0x21) { at++; subblocks(); }
            else if (tag === 0x2c) {
                const packed = bytes[at + 8]; at += 9;
                if (packed & 0x80) at += 3 * (2 ** ((packed & 7) + 1));
                at++; subblocks(); return at;
            } else throw Error('Unexpected GIF block');
        }
        throw Error('Missing GIF frame');
    }
    for (const card of root.querySelectorAll('.git-card')) {
        const image = card.querySelector('img');
        const url = image.getAttribute('src');
        const link = card.querySelector('.git-gif');
        const caption = card.querySelector('.git-frame-caption');
        const controls = card.querySelector('.git-controls');
        const play = controls.querySelector('.git-play');
        const frames = [...controls.querySelectorAll('[data-frame]')];
        const offsets = card.dataset.offsets.split(',').map(Number);
        let index = 0, serial = 0, timer = null, objectUrl = null, request = null;
        const clear = () => { if (timer) clearInterval(timer); timer = null; };
        const load = () => request ||= fetch(url).then(response => {
            if (!response.ok) throw Error('GIF load failed');
            return response.arrayBuffer();
        }).then(buffer => new Uint8Array(buffer)).catch(error => {request = null; throw error;});
        const select = i => {
            index = i;
            frames.forEach((button, n) => button.setAttribute('aria-pressed', String(i === n)));
            caption.textContent = frames[i].dataset.caption;
        };
        function show(parts) {
            const next = URL.createObjectURL(new Blob(parts, {type:'image/gif'}));
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            objectUrl = next; image.src = next; image.hidden = false;
        }
        async function staticFrame(i) {
            const token = ++serial;
            select(i);
            image.hidden = true;
            try {
                const bytes = await load();
                if (token !== serial) return;
                show([bytes.subarray(0, offsets[0]), bytes.subarray(offsets[i], frameEnd(bytes, offsets[i])), new Uint8Array([0x3b])]);
            } catch { /* Captions remain visible even when image retrieval is unavailable. */ }
        }
        const player = {
            pause() { clear(); play.textContent = '再生'; play.setAttribute('aria-pressed','false'); staticFrame(index); },
            async start() {
                stop(); playing = player;
                const token = ++serial;
                play.textContent = '一時停止'; play.setAttribute('aria-pressed','true');
                try {
                    const bytes = await load();
                    if (token !== serial || playing !== player) return;
                    // Always start at the selected stable frame; later loops start at the same frame.
                    show([bytes.subarray(0, offsets[0]), bytes.subarray(offsets[index], bytes.length - 1), ...(index ? [bytes.subarray(offsets[0], offsets[index])] : []), new Uint8Array([0x3b])]);
                    // The full original GIF loops independently; resume from a selected frame by cycling captions.
                    timer = setInterval(() => select((index + 1) % 3), 2600);
                } catch { if (playing === player) stop(); }
            }
        };
        play.addEventListener('click', () => playing === player ? stop() : player.start());
        frames.forEach((button, i) => button.addEventListener('click', () => { if (playing === player) stop(); staticFrame(i); }));
        controls.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault(); const i = (index + (event.key === 'ArrowLeft' ? 2 : 1)) % 3;
            if (playing === player) stop(); staticFrame(i); frames[i].focus();
        });
        controls.hidden = false; image.hidden = true; select(0);
        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver(entries => {
                if (entries.some(entry => entry.isIntersecting)) {observer.disconnect(); staticFrame(0);}
            });
            observer.observe(link);
        } else staticFrame(0);
    }
    reduced.addEventListener?.('change', event => {if (event.matches) stop();});
    routes.forEach(radio => radio.addEventListener('change', () => { stop(); route(); }));
    window.addEventListener('pageshow', route);
    root.classList.add('ready');
    route();
})();`;
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

const gifPath = (scene: string) => `assets/git-${scene}.gif`;

// Reuse the four index entries, including their order and embedded captions.
export function unitDiagrams(unit: string) {
    return topics.map(({name, items}) => {
        const matches = items.filter(([id]) => id === unit);
        if (matches.length !== 1) throw new Error(`Expected one diagram for ${unit} in ${name}`);
        const [, scene, title, description, ...captions] = matches[0]!;
        return {category: name, title, description, src: gifPath(scene), captions};
    });
}

function card(ids: string[], item: typeof topics[number]['items'][number], offsets: number[]) {
    const [unit, scene, title, description, ...captions] = item;
    const index = ids.indexOf('git-' + unit);
    if (index < 0) throw new Error('Unknown Git unit ' + unit);
    const number = String(index + 1).padStart(2, '0');
    // The GIF itself is the figure: it loops with its captions, and clicking it opens the unit.
    return `<li class="git-card" data-scene="${scene}" data-offsets="${offsets.join(',')}">
        <h3><a href="#chapter-${number}"><span class="git-number">${number}</span>${escape(title)}<span class="git-open">単元へ${icon('arrow')}</span></a></h3>
        <p>${escape(description)}</p>
        <a class="git-gif" href="#chapter-${number}" title="単元を開く"><img src="${gifPath(scene)}" width="640" height="328" loading="lazy" decoding="async" alt="${escape(title)}の図解：${captions.map(escape).join('→')}（クリックで単元を開く）"></a>
        <p class="git-frame-caption">${escape(captions[0])}</p>
        <div class="git-controls" hidden><button type="button" class="git-play" aria-pressed="false">再生</button>${captions.map((caption,i)=>`<button type="button" data-frame="${i}" data-caption="${escape(caption)}" aria-label="場面${i+1}：${escape(caption)}" aria-pressed="${i===0}">${i+1}</button>`).join('')}<a href="${gifPath(scene)}" download>GIF</a></div>
    </li>`;
}

export async function gitIndex(root: string, ids: string[]) {
    const gifs = JSON.parse(await readFile(path.join(root, 'scripts/git-gifs.json'), 'utf8'));
    if (gifs.source !== await gifDigest()) throw new Error('図解の変更後は npm run build:git-gifs を実行してください。');
    for (const {items} of topics) {
        for (const [, scene] of items) {
            const bytes = await readFile(path.join(root, 'docs/talk-lessons', gifPath(scene)));
            if (sha(bytes) !== gifs.files[scene]?.sha256) throw new Error(`git-${scene}.gif を再生成してください。`);
        }
    }
    const panels = topics.map(({name, items}, i) =>
        `<ul id="git-panel-${i}" class="git-grid" aria-label="${name}">${items.map(item => card(ids, item, gifs.files[item[1]].offsets)).join('\n')}</ul>`);
    const tabs = topics.map(({name, icon: glyph}, i) =>
        `<label><input type="radio" name="git-route" aria-controls="git-panel-${i}" ${i === 0 ? 'checked' : ''}>${icon(glyph)}${name}</label>`);
    for (const file of indexAssets) await copyFile(path.join(root, 'story', file),
        path.join(root, 'docs/talk-lessons/assets', 'git-' + path.basename(file)));
    const css = await readFile(path.join(root, 'scripts/git-index.css'), 'utf8');
    return `<style>${css}</style>
    <section class="git-index" id="git-index" aria-labelledby="git-heading">
        <div class="git-toolbar">
            <h2 id="git-heading">動く図解目次</h2>
            <span class="git-key">図の A や B は、作品を記録した版です。</span>
        </div>
        <fieldset class="git-routes" aria-label="どこから学ぶ？">${tabs.join('')}</fieldset>
        ${panels.join('\n')}
    </section>
    <script>${tabScript}</script>`;
}
