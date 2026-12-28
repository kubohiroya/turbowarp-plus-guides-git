// SPDX-License-Identifier: MPL-2.0
// 英語版の作品が日本語版と同じブロックでできているか、英語版のページのリンク先が全部あるかを確かめる。
// 共通の pura-guides check:locales と同じ検査。この講座では「practice-lab.html#lines」のように、
// ページのスクリプトが # の後の名前で画面を選ぶリンクがあるので、そのページだけ、日本語版と同じ名前かどうかを見る。
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {glob, readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readLocales} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {compareProjects} from '@kubohiroya/turbowarp-plus-guides-template/src/locale-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), docs = path.join(root, 'docs');
const course = JSON.parse(await readFile(path.join(root, 'story/course.json'), 'utf8'));
// スクリプトが画面を選ぶページと、日本語版のどこかで実際に使っている名前。
const routed = ['practice-lab.html', 'star-lab.html', 'history-lab.html', 'workshop.html', 'progress.html', 'remote.html', 'git-sim.html', 'story-lab.html'];
const routes = new Set();
for await (const file of glob('**/*.{html,js}', {cwd: docs, exclude: name => name === 'en' || name === 'assets'}))
    for (const [route] of (await readFile(path.join(docs, file), 'utf8')).matchAll(/[\w-]+\.html#[\w-]+/g)) routes.add(route);

for (const locale of await readLocales(root)) {
    const written = await readdir(path.join(root, 'story/locales', locale)), base = path.join(docs, locale);
    const units = course.lessons.map(l => l.id).filter(id => written.includes(id + '.yml'));
    assert.ok(units.length, `${locale}: no translated units`);
    const projects = units.length === course.lessons.length ? [...units, course.legacyName] : units;
    for (const id of projects) compareProjects(await readFile(path.join(docs, `work/${id}-4.0.sb3`)), await readFile(path.join(base, `work/${id}-4.0.sb3`)), `${locale}/${id}`);
    let pages = 0, links = 0;
    for await (const page of glob('**/*.html', {cwd: base})) {
        pages++;
        const from = path.join(base, page), html = await readFile(from, 'utf8');
        for (const [, link] of html.matchAll(/\s(?:href|src|poster|data-project|data-lesson)="([^"]+)"/g)) {
            if (/^(?:https?:|data:)/.test(link)) continue;
            const [target, hash] = link.split('#'), file = target ? path.resolve(path.dirname(from), target.split('?')[0]) : from;
            assert.ok(existsSync(file), `${locale}/${page}: ${link}`);
            links++;
            if (!hash) continue;
            const count = (await readFile(file, 'utf8')).split(`id="${hash}"`).length - 1, name = path.basename(file);
            if (count !== 1) assert.ok(count === 0 && routed.includes(name) && (routes.has(`${name}#${hash}`) || /^lesson-\d+$/.test(hash)), `${locale}/${page}: ${link} (${count})`);
        }
    }
    console.log(`${locale}: ${projects.length} projects, ${pages} pages, ${links} links`);
}
