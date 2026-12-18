// SPDX-License-Identifier: MPL-2.0
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {diagram} from './git-figures.ts';
import {topics} from './git-topics.ts';

export const gifTiming = {stepMs: 2600, tweenMs: 600, frameMs: 60};
export const sha = (data: Uint8Array | string) => createHash('sha256').update(data).digest('hex');

// Normal lesson builds can validate the checked-in GIFs without a browser.
export async function gifDigest() {
    const inputs = topics.flatMap(topic =>
        topic.items.map(([, scene, , , ...captions]) => [scene, diagram(scene), ...captions]));
    const renderer = await readFile(new URL('./render-git-gifs.ts', import.meta.url), 'utf8');
    const css = await readFile(new URL('./git-diagram.css', import.meta.url), 'utf8');
    return sha(JSON.stringify([gifTiming, inputs, renderer, css]));
}
