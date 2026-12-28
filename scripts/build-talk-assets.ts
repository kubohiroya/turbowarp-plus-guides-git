// SPDX-License-Identifier: MPL-2.0
import {drawingSize} from './cast-art.ts';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile, copyFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {strFromU8, strToU8, unzipSync, zipSync} from 'fflate';
import {Catalog, localizeSprite} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';

export async function buildTalkAssets(root: string, course: any, lessons: any[]) {
    const output = path.join(root, 'docs/talk-lessons'), assets = path.join(output, 'assets');
    await mkdir(assets, {recursive: true});
    const hash = (bytes: Uint8Array) => createHash('md5').update(bytes).digest('hex');
    const zip = (files: any) => zipSync(files, {mtime: new Date(1980, 0, 1)});
    for (const [actor, filename, name] of [['pura', 'pura-explain.svg', 'プラ（講座）'], ['moko', 'moko-think.svg', 'モコ（講座）']]) {
        const image = await readFile(path.join(root, 'story/assets', filename));
        const assetId = hash(image), [width, height] = drawingSize(image);
        const target = {isStage: false, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {},
            currentCostume: 0, costumes: [{assetId, name, md5ext: assetId + '.svg', dataFormat: 'svg',
                bitmapResolution: 1, rotationCenterX: width / 2, rotationCenterY: height / 2}], sounds: [], volume: 100,
            visible: false, x: 0, y: 0, size: 9000 / Math.max(width, height), direction: 90,
            draggable: false, rotationStyle: "don't rotate"};
        await copyFile(path.join(root, 'story/assets', filename), path.join(assets, filename));
        await writeFile(path.join(assets, actor + '.sprite3'), zip({'sprite.json': strToU8(JSON.stringify(target)), [assetId + '.svg']: image}));
    }
    await copyFile(path.join(root, 'story/assets/moko-celebrate.svg'), path.join(assets, 'moko-celebrate.svg'));
    if (course.id === 'intro') {
        for (const file of ['functions-practice.sprite3', 'keyword-search.sprite3']) {
            await copyFile(path.join(root, 'exercises/talk', file), path.join(assets, file));
        }
        return;
    }
    const {createPractice} = await import(pathToFileURL(path.join(root, 'exercises/talk/practice.ts')).href);
    const art = strToU8('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path d="m50 4 13 30 33 3-25 22 8 33-29-17-29 17 8-33L4 37l33-3z" fill="#ffd45b" stroke="#9a6429" stroke-width="3"/></svg>');
    const artId = hash(art), checks = [];
    for (const {entry, manifest} of lessons) {
        const practice = createPractice(entry.unit, manifest.title.slice(manifest.title.indexOf('：') + 1));
        practice.target.costumes = [{name: '星', assetId: artId, md5ext: artId + '.svg', dataFormat: 'svg', bitmapResolution: 1,
            rotationCenterX: 50, rotationCenterY: 50}, ...(practice.extraCostumes ?? [])];
        await writeFile(path.join(output, manifest.sprite), zip({'sprite.json': strToU8(JSON.stringify(practice.target)),
            [artId + '.svg']: art, ...(practice.files ?? {})}));
        checks.push({id: manifest.id, fixture: manifest.sprite, ...practice.check});
    }
    await writeFile(path.join(output, 'practice-checks.json'), JSON.stringify(checks, null, 2) + '\n');
}

/** The same sprites and check table with translated names. The Japanese ones have to be built first. */
export async function translateTalkAssets(root: string, locale: string, lessons: any[], catalog: Catalog) {
    const from = path.join(root, 'docs/talk-lessons'), to = path.join(root, 'docs', locale, 'talk-lessons');
    await mkdir(path.join(to, 'assets'), {recursive: true});
    const files = ['assets/pura.sprite3', 'assets/moko.sprite3', ...lessons.map(({manifest}) => manifest.sprite)];
    for (const file of files) {
        const archive = unzipSync(await readFile(path.join(from, file)));
        archive['sprite.json'] = strToU8(JSON.stringify(localizeSprite(JSON.parse(strFromU8(archive['sprite.json']!)), catalog)));
        await writeFile(path.join(to, file), zipSync(archive, {mtime: new Date(1980, 0, 1)}));
    }
    for (const file of ['pura-explain.svg', 'moko-think.svg', 'moko-celebrate.svg']) await copyFile(path.join(from, 'assets', file), path.join(to, 'assets', file));
    const checks = JSON.parse(await readFile(path.join(from, 'practice-checks.json'), 'utf8')).filter((check: any) => lessons.some(l => l.manifest.id === check.id));
    const translate = (value: any): any => typeof value === 'string' ? catalog.text(value) : Array.isArray(value) ? value.map(translate) :
        value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, child]) => [catalog.text(key), translate(child)])) : value;
    await writeFile(path.join(to, 'practice-checks.json'), JSON.stringify(translate(checks), null, 2) + '\n');
}
