// SPDX-License-Identifier: MPL-2.0
// 英語版（docs/en）を作る：node scripts/locales.mjs [--draft]。npm run build の最後にも動く。
// ページとシミュレーターは、完成した日本語版の文だけを story/locales/<言語>/practice/*.yml の訳に差し替える。
// 会話・スプライト・作品は story/locales/<言語>/<単元>.yml の訳から作り直す。訳のある単元だけが英語になり、
// まだ英語版のないページへのリンクは、日本語版を開いて「(in Japanese)」と付ける。
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import YAML from 'yaml';
import {Catalog, hasJapanese, localizeCourse, readLocale, readLocales} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {addGuideNavigation} from './guide-navigation.mjs';
import {buildDslLessons} from './build-dsl-lessons.ts';
import {translateTalkAssets} from './build-talk-assets.ts';
import {visuals, walkthrough} from './conversation-visuals.ts';
import {unitDiagrams, exercise} from './git-index.ts';
import {gifDigest, sha} from './git-gifs.ts';
import {lessonManifest, readCourse} from './lesson-dsl.ts';
import {localeGlossary} from './locale-glossary.mjs';
import {diagramWording, translatedUnits} from './locale-diagrams.mjs';
import {localePages, localeScripts} from './locale-pages.mjs';
import {localePractice} from './locale-practice.mjs';
import {translateHtml, translateScript} from './locale-text.mjs';
import {wording} from './locale.mjs';
import {simulatorIntro} from './simulator-intro.ts';

const root = fileURLToPath(new URL('../', import.meta.url)), docs = path.join(root, 'docs');
const site = 'https://kubohiroya.github.io/turbowarp-plus-guides-git/';
const text = file => readFile(file, 'utf8');
const digest = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const revision = async file => (await digest(file)).slice(0, 16);
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const note = ' (in Japanese)';

/** 対訳表。使わなかった訳と、訳のない文を集める。 */
function table(name, strings) {
    const catalog = new Catalog(name, strings), missing = new Set();
    // 原文は改行や文字参照も含めて、ページに書いてあるとおりの形で引く。
    const words = (key, kind, tagged) => {
        if (catalog.entries.has(key)) return catalog.text(key);
        if (!tagged) missing.add(key);
        return undefined;
    };
    return {words, missing, unused: () => catalog.unused(strings)};
}

/** 会話の本文。日本語版の transcript（build-lesson-pages.ts）と同じ並びで作る。 */
function transcript({entry, manifest}, n, {t, images, glossary, starter}) {
    return manifest.sections.map((section, i) => {
        const lines = section.steps.map(step => {
            const links = step.links?.map(link => `<a href="${escape(link.url)}">${escape(link.label)}</a>`).join(' · ');
            return `<li id="${entry.id}--${step.id}"><strong>${t(step.actor === 'pura' ? 'プラ' : 'モコ')}</strong>: ${escape(step.text)}${glossary.notes(entry.id, step.id)}${images.get(entry.id + '/' + step.id) ?? ''}${links ? '<p>' + links + '</p>' : ''}</li>`;
        });
        const feature = section.id === 'feature';
        const simulation = feature ? simulatorIntro(entry.unit, t).replaceAll('　', ' ') +
            `<p class="sim-action"><a href="../${exercise(n).url}" target="_blank" rel="noopener noreferrer">${t('練習 ↗　この単元のシミュレーターを開く')}</a> <small>${t('別のタブで課題を達成すると、ここにプラとモコの続きが届きます。')}</small></p>` : '';
        const movie = entry.unit === 'repository' && section.id === 'practice' ? `
            <figure id="first-save" class="first-save">
                <figcaption>${t('操作のお手本　星集めをコピーして「Git 履歴」を開く（約19秒・音声なし）')}</figcaption>
                <video controls playsinline preload="none" width="1280" height="800" poster="assets/figures--results--repository-practice-1.svg"
                    aria-label="${escape(t('Git を有効にしたコピーで練習を始める手順'))}" src="../examples/first-save.mp4"></video>
                <a href="../${starter}" download>${t('星集めの練習SB3をダウンロード')}</a>
            </figure>` : '';
        return `<h3>${escape(section.title)}</h3>${movie}<ol>${lines.join('')}</ol>${simulation}${feature ? walkthrough(entry.unit, t).replaceAll('　', ' ') : ''}`;
    }).join('');
}

export async function buildLocale(locale, {draft = false} = {}) {
    const output = path.join(docs, locale), talk = path.join(output, 'talk-lessons'), folder = path.join(root, 'story/locales', locale);
    const read = async file => YAML.parse(await text(path.join(folder, 'practice', file + '.yml')), {uniqueKeys: true}).strings;
    const {course, lessons: source} = await readCourse(root), units = await translatedUnits(locale);
    await Promise.all(['work', 'examples', 'talk-lessons/assets'].map(name => mkdir(path.join(output, name), {recursive: true})));

    // 会話の本文と図解。
    const {lessons, storyRoot} = await readLocale(root, locale, source, {draft, toManifest: lessonManifest});
    const {t: diagrams, labels, units: names} = await diagramWording(locale);
    const more = await wording(root, locale, ['transcript', 'simulator-intro']);
    const say = value => (more.catalog.entries.has(value) ? more : diagrams)(value);

    // スプライト。作品名は単元の題から決まるので、訳も題から作る。
    const fixtures = await wording(root, locale, ['fixtures']), sprites = await read('sprites');
    const bare = title => title.replace(/^Git(?:：|: )/, '');
    const spriteNames = new Catalog(locale + ' sprites', sprites, [...fixtures.catalog.entries].map(([ja, en]) => ({ja, en})),
        lessons.map((lesson, i) => ({ja: '講座：' + bare(source.find(s => s.entry.id === lesson.entry.id).manifest.title), en: 'Lesson: ' + bare(lesson.manifest.title)})));
    await translateTalkAssets(root, locale, lessons, spriteNames);
    assert.deepEqual(spriteNames.unused(sprites), [], `${locale}/practice/sprites.yml: unused translations`);
    await buildDslLessons({locale, draft});
    execFileSync(process.execPath, [path.join(root, 'scripts/build-practice-starter.ts'), '--locale=' + locale], {cwd: root, stdio: 'inherit'});

    await localePractice(root, locale);

    // 動く図は、訳や絵を変えたときに npm run build:git-gifs -- --locale=en で作り直す。
    const gifs = JSON.parse(await text(path.join(root, `scripts/git-gifs.${locale}.json`)));
    if (gifs.source !== await gifDigest(diagrams, names)) throw new Error(`図解が変わりました。npm run build:git-gifs -- --locale=${locale} を実行してください。`);
    for (const [scene, {sha256}] of Object.entries(gifs.files)) if (sha(await readFile(path.join(talk, `assets/git-${scene}.gif`))) !== sha256)
        throw new Error(`${locale}: git-${scene}.gif を再生成してください。`);

    const versioned = async file => `${file}?v=${await revision(path.join(output, file))}`;
    const starter = await versioned('examples/star-start.sb3');
    const actor = manifest => { for (const value of Object.values(manifest.actors ?? {})) if (hasJapanese(value.name)) value.name = say(value.name); return manifest; };
    for (const {entry, manifest} of lessons) {
        const n = source.findIndex(l => l.entry.id === entry.id) + 1;
        await writeFile(path.join(talk, entry.file), JSON.stringify({...actor(manifest), simulator: '../' + exercise(n).url,
            diagrams: unitDiagrams(entry.unit, say)}, null, 2) + '\n');
    }
    const title = await localizeCourse(root, locale, course);
    await writeFile(path.join(talk, 'index.json'), JSON.stringify({version: 1, course: course.id, title: title.title,
        lessons: await Promise.all(lessons.map(async ({entry, manifest}) => ({id: entry.id, unit: entry.unit, file: entry.file, part: entry.part, minutes: entry.minutes,
            title: manifest.title, summary: manifest.summary, project: '../' + await versioned(`work/${entry.id}-4.0.sb3`), script: `../work/${entry.id}.k4.yml`})))}, null, 2) + '\n');

    // 用語：どの台詞で使うかは、日本語版の会話のリンクをそのまま使う。
    const talkPages = Object.keys(localePages).filter(page => /^talk-lessons\/(?!index\.)/.test(page));
    const original = Object.fromEntries(await Promise.all(talkPages.map(async page => [page, await text(path.join(docs, page))])));
    const glossary = await localeGlossary(root, locale, original, lessons);
    const {images} = await visuals(root, lessons, true, {story: path.relative(root, storyRoot).replaceAll('\\', '/'), output: path.join(talk, 'assets'), enlarge: ' ' + say('（図を選ぶと別タブで拡大）')});

    const files = {'glossary.html': true, ...Object.fromEntries([...Object.keys(localePages), ...localeScripts.map(([file]) => file), 'progress-units.js'].map(file => [file, true]))};
    const inEnglish = file => files[file] || existsSync(path.join(output, file));

    /** リンクを英語版どうしにつなぐ。英語版がないものは日本語版のファイルを指す。 */
    function links(html, page) {
        const here = path.posix.dirname(page), depth = '../'.repeat(page.split('/').length - 1);
        const local = url => {
            if (/^(?:[a-z]+:|#|$)/i.test(url)) return {url};
            const [, file, rest] = /^([^?#]*)(.*)$/.exec(url), target = path.posix.normalize(path.posix.join(here, file));
            if (inEnglish(target)) return {url: target.endsWith('.sb3') ? `${file}?v=${versions.get(target)}` : url};
            assert.ok(existsSync(path.join(docs, target)), `${page}: missing ${url}`);
            return {url: `${depth}../${target}${rest}`, japanese: /\.(?:html|sb3|zip)$/.test(target)};
        };
        const absolute = url => {
            const plain = url.replaceAll('&amp;', '&');
            if (!plain.includes('/turbowarp-plus-editor/editor.html?')) return {url: pageCatalog.link(url)};
            const link = new URL(plain);
            for (const name of ['project_url', 'twPlusLesson']) {
                const value = link.searchParams.get(name);
                if (!value) continue;
                const [, file] = /^([^?]*)/.exec(value.slice(site.length));
                if (!inEnglish(file)) return {url, japanese: true};
                link.searchParams.set(name, `${site}${locale}/${file}${file.endsWith('.sb3') ? '?v=' + versions.get(file) : ''}`);
            }
            link.searchParams.set('lang', locale);
            return {url: link.href.replaceAll('&', '&amp;')};
        };
        return html.replace(/<a\b[^>]*>[\s\S]*?<\/a>|<[a-z][^>]*>/g, element => {
            let japanese = false;
            const result = element.replace(/(\s(?:href|src|poster|data-project|data-lesson)=")([^"]*)"/g, (_, name, url) => {
                const found = /^https?:/.test(url) ? absolute(url) : local(url);
                if (name.startsWith(' href')) japanese ||= !!found.japanese;
                return `${name}${found.url}"`;
            });
            if (!japanese || !element.startsWith('<a') || /in Japanese/i.test(element) || !element.replace(/<[^>]*>/g, '').trim()) return result;
            // 見出しや説明を持つ大きなリンクでは、最後の文（目次を開く、など）に付ける。
            return result.includes('</strong></div></a>') ? result.replace(/( <span aria-hidden="true">→<\/span>)?<\/strong><\/div><\/a>$/, `${note}$&`) :
                result.replace(/( ?[→↓↗])?(\s*<\/span>)?<\/a>$/, `${note}$&`);
        });
    }
    const versions = new Map();
    for (const file of [...(await readdir(path.join(output, 'work'))).filter(name => name.endsWith('.sb3')).map(name => 'work/' + name), 'examples/star-start.sb3'])
        versions.set(file, await revision(path.join(output, file)));
    // 英語版のある外部のページ。会話のリンクは、単元ごとの訳で変える。
    const outside = await read('links'), pageCatalog = new Catalog(locale + ' links', outside);

    const chapters = new Map(lessons.map(lesson => [source.findIndex(l => l.entry.id === lesson.entry.id) + 1, lesson]));
    const problems = [], groups = new Map();
    for (const [, group] of [...Object.entries(localePages), ...localeScripts]) if (!groups.has(group)) groups.set(group, table(`${locale}/practice/${group}.yml`, await read(group)));
    const finish = (html, page) => {
        html = html.replace('<html lang="ja"', `<html lang="${locale}"`).replace(/<p data-language[^>]*>.*?<\/p>/g, '')
            .replaceAll("searchParams.set('lang','ja')", `searchParams.set('lang','${locale}')`);
        const rest = html.replace(/<[^>]*\blang="ja"[^>]*>[^<]*/g, '');
        if (hasJapanese(rest)) problems.push(`${page}: Japanese left: ${rest.match(/[^\n<>"]*[\u3000-\u9fff\uff01-\uff60][^\n<>"]*/g).slice(0, 3).join(' / ')}`);
        return html;
    };
    for (const [page, group] of Object.entries(localePages)) {
        const {words} = groups.get(group), kept = [], keep = value => `\u0000${kept.push(value) - 1}\u0000`;
        let html = await text(path.join(docs, page));
        // 共通の案内は最後に英語で付け直す。会話は訳した台本から作る。
        html = html.replace(/<div role="navigation" aria-label="[^"]*" data-guide-up[^>]*>.*?<\/div>/gs, '')
            .replace(/<turbowarp-plus-header family-only.*?<\/turbowarp-plus-header><script type="module" data-guide-family[^>]*><\/script>/gs, '').replace(/<p data-language[^>]*>.*?<\/p>/g, '');
        if (talkPages.includes(page)) {
            html = html.replace(/(<article id="chapter-(\d+)">[\s\S]*?<details class="transcript" open><summary>[^<]*<\/summary>)[\s\S]*?(<\/details>(?:<nav class="chapter-links">|<section id="work-))/g,
                (_, before, n, after) => {
                    assert.ok(chapters.has(+n), `${locale}: no translation for unit ${n}`);
                    const body = transcript(chapters.get(+n), +n, {t: say, images, glossary, starter});
                    chapters.delete(+n);
                    return `${before}<div hidden data-transcript="${kept.push(body) - 1}"></div>${after}`;
                });
        }
        html = translateHtml(html, words, script => translateScript(script, words));
        html = html.replace(/<div hidden data-transcript="(\d+)"><\/div>/g, (_, i) => kept[i]);
        await writeFile(path.join(output, page), finish(links(html, page), page));
    }
    assert.equal(chapters.size, 0, `${locale}: units without a chapter`);

    // シミュレーターの一覧。英語版のない単元は日本語版を開く。
    const list = JSON.parse((await text(path.join(docs, 'progress-units.js'))).replace(/^[\s\S]*?=\s*/, '').replace(/;\s*$/, ''));
    const titles = new Catalog(locale + ' units', await read('units'), lessons.map(lesson => ({ja: bare(source.find(s => s.entry.id === lesson.entry.id).manifest.title), en: bare(lesson.manifest.title)})));
    const progress = list.map(({fileCheck, ...unit}) => {
        const translated = lessons.some(l => l.entry.unit === unit.unit), other = !files[unit.exercise.split('#')[0]];
        return {...unit, title: titles.text(unit.title) + (other ? note : ''), exercise: (other ? '../' : '') + unit.exercise,
            ...fileCheck ? {fileCheck: '../' + fileCheck} : {}, ...translated ? {} : {file: '../' + unit.file, talk: '../talk-lessons/' + unit.file}};
    });
    assert.deepEqual(titles.unused(await read('units')), [], `${locale}/practice/units.yml: unused translations`);
    await writeFile(path.join(output, 'progress-units.js'), '// Generated from the lesson index.\nwindow.gitUnits = ' + JSON.stringify(progress, null, 2) + ';\n');

    for (const [file, group, {keep = [], keys = [], replace = []} = {}] of localeScripts) {
        const {words, missing} = groups.get(group);
        let code = translateScript(await text(path.join(docs, file)), (key, ...rest) => keep.includes(key) ? key : words(key, ...rest));
        for (const [from, to] of replace) { assert.ok(code.includes(from), `${file}: ${from}`); code = code.replaceAll(from, to); }
        const rest = keys.reduce((all, key) => all.replaceAll(key + ':', ''), keep.reduce((all, word) => all.replaceAll(`'${word}'`, ''), code));
        if (hasJapanese(rest)) problems.push(`${file}: Japanese left: ${rest.match(/[^\n]*[\u3000-\u9fff\uff01-\uff60][^\n]*/g).slice(0, 3).join(' / ')}`);
        await writeFile(path.join(output, file), code);
    }
    // 部品ごとに訳した文は、全体の訳がないだけなので、残った日本語があるときだけ理由として示す。
    if (problems.length) problems.push(...[...groups.values()].flatMap(group => [...group.missing]).filter(hasJapanese).slice(0, 20).map(key => 'No translation: ' + key));
    for (const [group, {unused}] of groups) problems.push(...unused().map(key => `practice/${group}.yml: unused: ${key}`));
    for (const [name, words] of [['transcript', more], ['simulator-intro', more]]) problems.push(...words.catalog.unused(await read(name)).map(key => `practice/${name}.yml: unused: ${key}`));
    problems.push(...labels.catalog.unused(await read('diagrams')).map(key => `practice/diagrams.yml: unused: ${key}`));
    problems.push(...pageCatalog.unused(outside).map(key => `practice/links.yml: unused: ${key}`));
    if (problems.length) throw new Error(problems.join('\n'));

    await writeFile(path.join(output, 'glossary.html'), finish(links(glossary.page(title.title), 'glossary.html'), 'glossary.html'));
    await addGuideNavigation(root, course.id, locale);

    // どの原文から作ったかと、できたファイルの一覧。
    const sources = [...(await readdir(folder, {recursive: true})).filter(file => file.endsWith('.yml') || file.endsWith('.svg')).map(file => `story/locales/${locale}/${file.replaceAll('\\', '/')}`),
        ...['locales', 'locale', 'locale-text', 'locale-glossary', 'locale-diagrams', 'locale-pages', 'locale-practice'].map(name => `scripts/${name}.mjs`), `scripts/git-gifs.${locale}.json`].sort();
    const made = (await readdir(output, {recursive: true, withFileTypes: true})).filter(file => file.isFile() && file.name !== 'build-manifest.json')
        .map(file => path.relative(output, path.join(file.parentPath, file.name)).replaceAll('\\', '/')).sort();
    const digests = async (list, base) => Object.fromEntries(await Promise.all(list.map(async file => [file, await digest(path.join(base, file))])));
    await writeFile(path.join(talk, 'build-manifest.json'), JSON.stringify({version: 1, course: course.id, locale, lessons: units.length,
        sources: await digests(sources, root), files: await digests(made, output)}, null, 2) + '\n');
    console.log(`${locale}: ${lessons.length} units, ${Object.keys(localePages).length + 1} pages`);
}

export async function buildLocales(options) {
    for (const locale of await readLocales(root)) await buildLocale(locale, options);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildLocales({draft: process.argv.includes('--draft')});
