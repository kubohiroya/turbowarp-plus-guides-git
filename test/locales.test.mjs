// SPDX-License-Identifier: MPL-2.0
// 英語版のページ・会話・練習用ZIPが、日本語版と同じ作りで、訳し残しがないことを確かめる。
// 会話作品とリンクは check-locales.mjs、シミュレーターの動きは locale-mirror.mjs が確かめる。
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {strFromU8, unzipSync} from 'fflate';
import {hasJapanese} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {practiceProject} from '../scripts/locale-practice.mjs';
import {localePages, localeScripts} from '../scripts/locale-pages.mjs';

const docs = new URL('../docs/', import.meta.url);
const read = file => readFile(new URL(file, docs)), text = async file => (await read(file)).toString('utf8');
const pages = [...Object.keys(localePages), 'glossary.html'];
const index = JSON.parse(await text('en/talk-lessons/index.json'));

test('no Japanese is left in the English pages, scripts and lessons', async () => {
    for (const page of pages) {
        const html = await text('en/' + page);
        assert.match(html, /<html lang="en"/, page);
        assert.ok(!html.includes('⏎'), page);
        assert.ok(!hasJapanese(html.replace(/<[^>]*lang="ja"[^>]*>[^<]*/g, '')), page);
    }
    // 学習記録に保存する履歴の種類だけは、日本語版と共通の値のまま。
    for (const file of ['progress-units.js', ...localeScripts.map(([file]) => file)]) {
        assert.ok(!(await text('en/' + file)).includes('⏎'), file);
        assert.ok(!hasJapanese((await text('en/' + file)).replace(/'(?:開始|変更|統合|復元)'|(?:開始|変更|統合|復元):/g, '')), file);
    }
    for (const {file} of index.lessons) assert.ok(!hasJapanese(await text('en/talk-lessons/' + file)), file);
});

test('the two languages link to each other', async () => {
    for (const page of pages) {
        const up = '../'.repeat(page.split('/').length - 1);
        assert.ok((await text(page)).includes(`<a href="${up}en/${page}" hreflang="en"`), page);
        assert.ok((await text('en/' + page)).includes(`<a href="${up}../${page}" hreflang="ja"`), 'en/' + page);
    }
});

test('links to Japanese-only pages say so', async () => {
    for (const page of pages) for (const [link, href] of (await text('en/' + page)).matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>[\s\S]*?<\/a>/g)) {
        const url = new URL(href.replaceAll('&amp;', '&'), 'https://course.test/en/' + page);
        const japanese = url.hostname === 'course.test' ? !url.pathname.startsWith('/en/') && url.pathname.endsWith('.html') : url.searchParams.get('lang') === 'ja';
        if (japanese) assert.match(link, /in Japanese|hreflang="ja"/i, `${page}: ${href}`);
    }
});

test('English pages keep the anchors and the structure of the Japanese ones', async () => {
    for (const page of Object.keys(localePages)) {
        const [ja, en] = await Promise.all([text(page), text('en/' + page)]);
        // 日本語版は用語の使用箇所ごとに印を付ける。英語版は台詞の後に用語を並べる。
        const ids = html => [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]).filter(id => !id.startsWith('dfn-'));
        assert.deepEqual(ids(en), ids(ja), page);
        for (const tag of ['li', 'h2', 'h3', 'figure', 'img', 'button', 'section', 'video']) assert.equal(en.split('<' + tag).length, ja.split('<' + tag).length, `${page}: ${tag}`);
    }
});

test('English lessons have the same steps, links and pictures', async () => {
    const all = JSON.parse(await text('talk-lessons/index.json')).lessons;
    assert.deepEqual(index.lessons.map(l => l.id), all.slice(0, index.lessons.length).map(l => l.id));
    const shape = lesson => ({sections: lesson.sections.map(s => [s.id, s.steps.map(({id, actor, icon, links}) => [id, actor, icon, links?.length])]),
        diagrams: lesson.diagrams.map(d => [d.src, d.captions.length]), simulator: lesson.simulator, actors: Object.keys(lesson.actors)});
    for (const {file} of index.lessons) assert.deepEqual(shape(JSON.parse(await text('en/talk-lessons/' + file))), shape(JSON.parse(await text('talk-lessons/' + file))), file);
});

test('English practice repositories have the same history', async () => {
    const [ja, en] = (await Promise.all(['examples/', 'en/examples/'].map(folder => read(folder + 'practice-repositories.zip')))).map(unzipSync);
    // オブジェクトのIDは内容で変わるので、作業フォルダのファイルと枝の名前を比べる。
    const names = zip => Object.keys(zip).filter(name => !name.endsWith('/') && !/\/objects\/|\.git\/(?:index|logs|ORIG_HEAD)/.test(name)).sort();
    assert.deepEqual(names(en), names(ja));
    for (const [name, bytes] of Object.entries(en)) if (!/\/objects\/|\.git\/index$/.test(name) && /\.(?:json|txt|md|svg)$|\.git\//.test(name))
        assert.ok(!hasJapanese(strFromU8(bytes)), name);
    // 作品の数（個数と間隔）は同じ。
    const numbers = bytes => JSON.stringify(JSON.parse(strFromU8(bytes))).match(/"-?\d+(?:\.\d+)?"/g);
    for (const name of Object.keys(ja).filter(name => name.endsWith('project.source.json') && !strFromU8(ja[name]).includes('<<<<<<<')))
        assert.deepEqual(numbers(en[name]), numbers(ja[name]), name);
});

test('the tamatebako practice repository is rebuilt exactly, and only its words change', async () => {
    const [ja, en] = await Promise.all(['', 'en/'].map(folder => read(folder + 'examples/tamatebako.zip'))), original = unzipSync(ja);
    // 訳さずに組み立て直すと、コミットのIDまで元と同じになる。索引は Git だけが付ける付加情報を除いて同じ。
    const same = practiceProject(ja, value => value), text = file => strFromU8(original['tamatebako/' + file]);
    assert.equal(same.start, text('.git/refs/heads/main').trim());
    assert.deepEqual(Object.keys(same.files).sort(), Object.keys(original).filter(name => !name.endsWith('/')).sort());
    for (const name of Object.keys(same.files).filter(name => !/\/objects\/|\.git\/index$/.test(name))) assert.deepEqual(same.files[name], original[name], name);

    const english = unzipSync(en), words = name => /(?:README\.md|CREDITS\.json|project\.source\.json|refs\/heads\/main)$/.test(name);
    for (const name of Object.keys(english).filter(name => !/\/objects\/|\.git\/index$/.test(name))) {
        if (words(name)) assert.ok(!hasJapanese(strFromU8(english[name])), name);
        else assert.deepEqual(english[name], original[name], name);
    }
});
