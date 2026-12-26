// SPDX-License-Identifier: MPL-2.0
import {copyFile, readFile} from 'node:fs/promises';
import path from 'node:path';
import {diagram} from './git-figures.ts';
import {topics} from './git-topics.ts';

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

// Reuse the DSL's exact illustrations and the same diagrams as the explanation panel.
export async function visuals(root: string, lessons: any[], copy = true) {
    const images = new Map<string, string>();
    const sources = new Map<string, string>();
    const output = path.join(root, 'docs/talk-lessons/assets');
    for (const {document, entry} of lessons) {
        for (const scene of Object.values(document.scenes) as any[][]) {
            for (const action of scene) {
                const speech = action['Pura.say'] ?? action['Moko.say'];
                if (!speech?.figure) continue;
                const {asset, alt, caption} = speech.figure;
                const file = document.assets[asset].file;
                if (!/^figures\/(?:[\w-]+\/)*[\w-]+\.svg$/.test(file)) throw Error('Unexpected diagram: ' + file);
                const name = file.replaceAll('/', '--');
                const source = path.posix.join('story', path.dirname(entry.source), file);
                if (sources.has(name) && sources.get(name) !== source) throw Error('Duplicate diagram: ' + name);
                sources.set(name, source);
                if (!copy) continue;
                const svg = await readFile(path.join(root, source), 'utf8');
                const size = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
                const dimensions = size ? ` width="${size[1]}" height="${size[2]}"` : '';
                images.set(entry.id + '/' + speech.anchor,
                    '<figure class="still"><a target="_blank" rel="noopener" href="assets/' + name +
                    '"><img loading="lazy"' + dimensions + ' src="assets/' + name + '" alt="' + escape(alt) +
                    '"></a><figcaption>' + escape(caption) + '（図を選ぶと別タブで拡大）</figcaption></figure>');
            }
        }
    }
    if (copy) {
        await copyFile(path.join(root, 'scripts/git-diagram.css'), path.join(output, 'git-diagram.css'));
        for (const [name, source] of sources) await copyFile(path.join(root, source), path.join(output, name));
    }
    return {images, sources: [...sources.values()]};
}

export function walkthrough(unit: string) {
    // The dialogue uses different sample values in these lessons. Choose the matching view.
    const topic = unit === 'story-lines' ? 1 : unit === 'remote' ? 3 : 0;
    const [, scene, title, description, ...steps] = topics[topic].items.find(row => row[0] === unit)!;
    return `<figure class="walkthrough" data-step="0">
        <figcaption><strong>${escape(title)}</strong>　${escape(description)}</figcaption>
        <div class="git-plot">${diagram(scene)}</div>
        <div class="frames">${steps.map((text, i) => `<button type="button" disabled aria-pressed="${!i}">${i+1}　${escape(text)}</button>`).join('')}</div>
        <button class="play" type="button" hidden>順に再生</button>
    </figure>`;
}
