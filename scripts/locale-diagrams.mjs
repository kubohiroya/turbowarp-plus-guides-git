// SPDX-License-Identifier: MPL-2.0
// 図解の英訳と、英語版がある単元。locale がなければ日本語版（訳なし・全単元）。
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {wording} from './locale.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

/** 対訳のある単元を、講座の順に返す（entry の形）。 */
export async function translatedUnits(locale) {
    const {lessons} = JSON.parse(await readFile(path.join(root, 'story/course.json'), 'utf8'));
    return lessons.filter(lesson => existsSync(path.join(root, 'story/locales', locale, lesson.id + '.yml')));
}

export async function diagramWording(locale) {
    if (!locale) return {};
    // 図の中のラベルは diagrams.yml、コマの説明文は目次と同じ pages.yml の訳を使う。
    const [labels, captions] = await Promise.all([wording(root, locale, ['diagrams']), wording(root, locale, ['pages'])]);
    const t = text => (labels.catalog.entries.has(text) ? labels : captions)(text);
    return {t, labels, units: new Set((await translatedUnits(locale)).map(lesson => lesson.unit))};
}
