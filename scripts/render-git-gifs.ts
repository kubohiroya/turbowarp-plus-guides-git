// SPDX-License-Identifier: MPL-2.0
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
import gifenc from 'gifenc';
import omggif from 'omggif';
import {diagram} from './git-figures.ts';
import {topics} from './git-topics.ts';
import {gifDigest, gifTiming, scenes, sha} from './git-gifs.ts';
import {localeArgument} from './locale.mjs';
import {diagramWording} from './locale-diagrams.mjs';

// --locale=en draws the diagrams of the translated units.
const locale = localeArgument(process.argv);
const {t, units} = await diagramWording(locale);
const assets = new URL(`../docs/${locale ? locale + '/' : ''}talk-lessons/assets/`, import.meta.url);
const css = await readFile(new URL('./git-diagram.css', import.meta.url), 'utf8');
const width = 640, height = 328;
const {stepMs, tweenMs, frameMs} = gifTiming;
const samples = tweenMs / frameMs;
type Frame = {pixels: Uint8Array; delay: number; key: boolean};

// Capture the same SVG states used when the reader selects a step. Chromium
// samples paused transitions at fixed times, independent of the machine's speed.
async function capture(page: import('playwright').Page, items: typeof topics[number]['items']) {
    const figures = items.map(([, scene]) =>
        `<section data-step="0"><div class="git-plot">${diagram(scene, t)}</div>
        <footer><span></span></footer></section>`);
    await page.setContent(`<!doctype html><html lang="${locale ?? 'ja'}"><style>${css}
        body { margin: 0; font: 700 14px system-ui, sans-serif; }
        .git-index { --soft: #ede9fc; --purple: #6040c5; --border: #d9dfef; display: grid; grid-template-columns: repeat(3,320px); margin: 0; }
        .git-plot { border-radius: 0; }
        footer { display: flex; align-items: center; gap: 10px; padding: 0 12px; height: 32px; box-sizing: border-box;
            background: white; border-top: 1px solid var(--border); white-space: nowrap; }
        </style><body><div class="git-index">${figures.join('')}</div></body></html>`);
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    const frames: Frame[][] = items.map(() => []);
    async function snapshot(delay: number, key: boolean) {
        const sheet = PNG.sync.read(await page.screenshot());
        for (const [i, group] of frames.entries()) {
            const tile = new PNG({width, height});
            PNG.bitblt(sheet, tile, i % 3 * width, Math.floor(i / 3) * height, width, height, 0, 0);
            group.push({pixels: tile.data, delay, key});
        }
    }
    for (let step = 0; step < 3; step++) {
        await page.evaluate(({step, captions}) => {
            document.querySelectorAll('section').forEach((el, i) => {
                el.classList.add('advancing');
                el.dataset.step = String(step);
                el.querySelector('span')!.textContent = captions[i];
                if (el.scrollWidth > el.clientWidth) throw new Error(captions[i]);
            });
            for (const animation of document.getAnimations()) {
                animation.pause();
                animation.currentTime = 0;
            }
        }, {step, captions: items.map(item => t ? t(item[4 + step]!) : item[4 + step])});
        if (step) {
            for (let sample = 1; sample <= samples; sample++) {
                await page.evaluate(time => {
                    for (const animation of document.getAnimations()) animation.currentTime = time;
                }, sample * frameMs);
                await snapshot(frameMs, false);
            }
        }
        await page.evaluate(() => {
            for (const animation of document.getAnimations()) animation.finish();
        });
        await snapshot(step ? stepMs - tweenMs : stepMs, true);
    }
    return frames;
}

// A shared palette lets the player resume at a keyframe using the original
// header. Transparent differences keep the intermediate frames compact.
function encode(frames: Frame[]) {
    const rgba = Buffer.concat(frames.map(f => f.pixels));
    const colors = gifenc.quantize(rgba, 255);
    const pixels = gifenc.applyPalette(rgba, colors);
    const palette = colors.map(([r, g, b]: number[]) => r << 16 | g << 8 | b);
    while (palette.length < 256) palette.push(0);
    const buffer: number[] = [];
    const gif = new omggif.GifWriter(buffer, width, height, {loop: 0, palette});
    const offsets: number[] = [];
    const size = width * height;
    for (const [i, {delay, key}] of frames.entries()) {
        const layer = pixels.slice(i * size, (i + 1) * size);
        if (key) {
            offsets.push(gif.getOutputBufferPosition());
        } else {
            const previous = (i - 1) * size;
            for (let j = 0; j < size; j++) {
                if (layer[j] === pixels[previous + j]) layer[j] = 255;
            }
        }
        gif.addFrame(0, 0, width, height, layer, {delay: delay / 10, disposal: 1, transparent: key ? undefined : 255});
    }
    gif.end();
    return {data: Buffer.from(buffer), offsets};
}

await mkdir(assets, {recursive: true});
const manifest = {source: await gifDigest(t, units), files: {} as Record<string, unknown>};
const browser = await chromium.launch({headless: true, ...(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {}), args: ['--disable-background-networking']});
try {
    const page = await browser.newPage({viewport: {width: 960, height: 328}, deviceScaleFactor: 2,
        locale: locale ?? 'ja-JP', colorScheme: 'light', reducedMotion: 'no-preference'});
    for (const topic of scenes(units)) for (let start = 0; start < topic.items.length; start += 6) {
        const items = topic.items.slice(start, start + 6);
        const groups = await capture(page, items);
        for (const [i, frames] of groups.entries()) {
            const scene = items[i][1];
            const {data, offsets} = encode(frames);
            await writeFile(new URL(`git-${scene}.gif`, assets), data);
            manifest.files[scene] = {sha256: sha(data), offsets};
            console.log(scene, frames.length, 'frames,', data.length, 'bytes');
        }
    }
} finally {
    await browser.close();
}
await writeFile(new URL(`./git-gifs${locale ? '.' + locale : ''}.json`, import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
