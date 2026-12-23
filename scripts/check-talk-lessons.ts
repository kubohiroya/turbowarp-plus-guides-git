// SPDX-License-Identifier: MPL-2.0
import {checkRoutes, appliedPlan} from './git-routes.ts';
import {readGlossary} from './glossary.ts';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {unzipSync, strFromU8} from 'fflate';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'docs/talk-lessons');
const readJSON = async (file: string) => JSON.parse(await readFile(file, 'utf8'));
const index = await readJSON(path.join(out, 'index.json'));
const build = await readJSON(path.join(out, 'build-manifest.json'));
const checks = await readJSON(path.join(out, 'practice-checks.json'));
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
checkRoutes(index.lessons, (await readGlossary(root)).scope.units);
const appliedCount = index.lessons.length - 15;
assert.equal(build.lessons, index.lessons.length);
assert.deepEqual(index.lessons.slice(0,7).map((x:any)=>x.id), ['git-repository','git-snapshot','git-diff','git-stage','git-history','git-history-intro','git-recovery']); assert.equal(checks.length, index.lessons.length);
for (const [base, entries] of [[root, build.sources], [out, build.files]] as const) {
    for (const [file, expected] of Object.entries(entries)) assert.equal(hash(await readFile(path.join(base, file))), expected, file + ' must be rebuilt');
}
for (const file of ['../index.html', 'index.html']) {
    const page = await readFile(path.join(out, file), 'utf8');
    const nav = page.match(/data-guide-up[^>]*>(.*?)<\/div>/s)?.[1];
    assert.ok(nav, file);
    // The breadcrumb runs from the whole project down to this course.
    const order = ['href="https://kubohiroya.github.io/turbowarp-plus-packages/">TurboWarp Plus プロジェクト</a>',
        'href="https://kubohiroya.github.io/turbowarp-plus-packages/courses.html">全講座一覧</a>',
        'href="https://kubohiroya.github.io/turbowarp-plus-guides-intro/talk-lessons/specialists.html">専門講座一覧</a>'];
    const at = order.map(link => nav.indexOf(link));
    assert.ok(at.every((n, i) => n >= 0 && (i === 0 || n > at[i - 1])), file);
}
const home = await readFile(path.join(root, 'docs/index.html'), 'utf8');
const header = home.slice(0, home.indexOf('</header>'));
for (const href of ['local.html','github.html','applied.html','learning-path.html','practice-guide.html#prerequisites']) assert.ok(header.includes('href="' + href + '"'), 'top-page route: ' + href);
for (const [file, count] of [['local.html', 10], ['github.html', 5], ['applied.html', appliedCount]] as const) {
    const route = await readFile(path.join(root,'docs',file),'utf8');
    assert.equal([...route.matchAll(/<article id="unit-/g)].length,count,file);
    assert.ok(route.includes('learning-path.html'));
    const expected = index.lessons.filter((item:any)=>file==='local.html'?item.part<3:item.part===(file==='github.html'?3:4));
    for (const item of expected) assert.ok(route.includes('id="unit-'+item.unit+'"'),item.id);
}
// The independent conversation pages must not include the other route's units.
for (const [file, expected] of [['local.html', index.lessons.filter((item:any)=>item.part<3)], ['github.html', index.lessons.filter((item:any)=>item.part===3)], ['applied.html', index.lessons.filter((item:any)=>item.part===4)]] as const) {
    const page = await readFile(path.join(out,file),'utf8');
    const chapters = expected.map((item:any)=>String(index.lessons.indexOf(item)+1).padStart(2,'0'));
    assert.deepEqual([...page.matchAll(/<article id="chapter-(\d+)"/g)].map(m=>m[1]),chapters,file);
    const details = [...page.matchAll(/class="git-details" href="#chapter-(\d+)"/g)].map(m=>m[1]);
    assert.equal(details.length, chapters.length*4,file);
    assert.deepEqual([...new Set(details)].sort(),chapters,file);
}
const combined = await readFile(path.join(out,'index.html'),'utf8');
assert.deepEqual([...combined.matchAll(/<article id="chapter-(\d+)"/g)].map(m=>m[1]),index.lessons.map((_:any,i:number)=>String(i+1).padStart(2,'0')));
for (const file of ['../applied.html','applied.html','index.html']) {
    const page = await readFile(path.join(out,file),'utf8');
    const preview = page.match(/<section data-planned>(.*?)<\/section>/s)?.[1] ?? '';
    assert.deepEqual([...preview.matchAll(/<li>(.*?)（準備中）<\/li>/g)].map(m=>m[1]), appliedPlan.slice(appliedCount).map(([,title])=>title));
    assert.doesNotMatch(preview, /<a |data-project/);
    assert.ok(page.includes('practice-guide.html#applied'));
}
assert.ok(combined.includes('id="route-applied"'));
assert.ok(combined.includes('id="route-local"') && combined.includes('id="route-github"'));
const targets = new Set(['editor.greenFlag', 'sprite.list', 'project.search', 'code.find', 'code.workspace',
    'editor.fileMenu', 'editor.pair', 'editor.account']);
let steps = 0, references = 0, blocks = 0;
async function localReference(url: string, base: string) {
    let resolved: string | undefined;
    const href = new URL(url, 'https://lesson.invalid/talk-lessons/' + base);
    if (href.host === 'lesson.invalid') resolved = path.join(root, 'docs', decodeURIComponent(href.pathname));
    const introPrefix = 'https://kubohiroya.github.io/turbowarp-plus-guides-intro/features/';
    if (url.startsWith(introPrefix) && process.env.INTRO_FEATURE_DOCS) {
        resolved = path.join(process.env.INTRO_FEATURE_DOCS, decodeURIComponent(new URL(url).pathname.split('/features/')[1]!));
    }
    if (!resolved) {assert.equal(href.protocol, 'https:'); return;}
    if (href.pathname.endsWith('/')) resolved = path.join(resolved, 'index.html');
    const data = await readFile(resolved);
    if (href.hash) assert.ok(data.toString().includes('id="' + decodeURIComponent(href.hash.slice(1)) + '"'), url + ' fragment');
}
for (const url of ['../applied.html','applied.html','../practice-guide.html#applied','../learning-path.html','../glossary.html']) await localReference(url,'index.html');
for (const item of index.lessons) {
    const lesson = await readJSON(path.join(out, item.file));
    assert.equal(lesson.version, 1); assert.equal(lesson.id, item.id);
    assert.equal(lesson.isolateBroadcasts, true); assert.equal(lesson.title, item.title);
    assert.ok(lesson.summary.length > 15 && !lesson.summary.includes('\n'));
    assert.deepEqual(lesson.sections.map((section: any) => section.id), ['motivation', 'feature', 'practice', 'more']);
    assert.deepEqual(lesson.sections.map((section: any) => section.title), ['動機', '機能', '使い方', '補足']);
    const motivation = lesson.sections[0].steps;
    assert.equal(motivation[0].actor, 'moko');
    assert.equal(motivation.at(-1).actor, 'moko');
    assert.ok(motivation.some((step: any) => step.actor === 'pura'));
    if (lesson.id === 'git-repository') {
        const dialog = motivation.map((step: any) => step.text).join('\n');
        assert.match(dialog, /Git（ギット）/); assert.match(dialog, /Gitって何/);
        assert.match(dialog, /バージョン管理/); assert.match(dialog, /GitHub（ギットハブ）/);
    }
    assert.equal(lesson.sections[1].steps.at(-1).actor, 'moko');
    assert.ok(lesson.sections[2].steps.length >= 5);
    const stepIds = new Set();
    for (const section of lesson.sections) for (const step of section.steps) {
        assert.ok(!stepIds.has(step.id), lesson.id + ' duplicate step'); stepIds.add(step.id); steps++;
        assert.ok(step.text.trim().length > 5 && ['pura', 'moko'].includes(step.actor));
        assert.ok(!step.text.includes('作品全体検索') && !step.text.includes('作品全体の検索'), lesson.id + ' search wording');
        for (const actor of ['pura', 'moko']) assert.ok(targets.has(step.placement[actor].target), step.id + ' target');
        assert.deepEqual(step.placement.pura, step.placement.moko, lesson.id + ' companions must share an anchor');
        if (step.stamp) await localReference(step.stamp.src, item.file);
        const urls = new Set();
        for (const reference of step.links || []) {
            assert.ok(reference.label); assert.ok(!urls.has(reference.url), lesson.id + ' duplicate reference in ' + step.id);
            urls.add(reference.url); await localReference(reference.url, item.file); references++;
        }
    }
    for (const actor of Object.values(lesson.actors) as any[]) {
        await localReference(actor.icon, item.file);
        const archive = unzipSync(await readFile(path.join(out, actor.sprite)));
        const sprite = JSON.parse(strFromU8(archive['sprite.json']));
        assert.equal(sprite.isStage, false); assert.equal(sprite.visible, false);
        assert.equal(Object.keys(sprite.blocks).length, 0);
        for (const costume of sprite.costumes) {assert.ok(archive[costume.md5ext]); assert.equal(costume.dataFormat, 'svg', 'Characters are drawings');}
    }
    const archive = unzipSync(await readFile(path.join(out, lesson.sprite)));
    const sprite = JSON.parse(strFromU8(archive['sprite.json']));
    assert.equal(sprite.isStage, false); assert.ok(sprite.name.startsWith('講座：'));
    assert.ok(Object.keys(sprite.blocks).length >= 8); blocks += Object.keys(sprite.blocks).length;
    const variableIds = new Set(Object.keys(sprite.variables)), listIds = new Set(Object.keys(sprite.lists));
    const messages = sprite.broadcasts;
    const definitions = new Set(Object.values(sprite.blocks).filter((b: any) => b.opcode === 'procedures_prototype').map((b: any) => b.mutation.proccode));
    for (const [id, b] of Object.entries(sprite.blocks) as Array<[string, any]>) {
        assert.ok(b.opcode); assert.equal(b.topLevel, b.parent === null);
        for (const ref of [b.next, b.parent]) if (ref) assert.ok(sprite.blocks[ref], id + ' dangling edge');
        if (b.fields.VARIABLE) assert.ok(variableIds.has(b.fields.VARIABLE[1]), id + ' variable must be local');
        if (b.fields.LIST) assert.ok(listIds.has(b.fields.LIST[1]), id + ' list must be local');
        if (b.fields.BROADCAST_OPTION) assert.equal(messages[b.fields.BROADCAST_OPTION[1]], b.fields.BROADCAST_OPTION[0]);
        if (b.opcode === 'procedures_call') assert.ok(definitions.has(b.mutation.proccode), id + ' missing procedure');
        for (const input of Object.values(b.inputs) as any[]) for (const value of input.slice(1)) {
            if (typeof value === 'string') assert.ok(sprite.blocks[value], id + ' dangling input');
            if (Array.isArray(value) && value[0] === 11) assert.equal(messages[value[2]], value[1]);
        }
    }
    for (const costume of sprite.costumes) assert.ok(archive[costume.md5ext]);
    const check = checks.find((check: any) => check.id === lesson.id);
    assert.ok(check?.key); assert.equal(check.fixture, lesson.sprite);
    for (const name of Object.keys(check.variables || {})) assert.ok(Object.values(sprite.variables).some((variable: any) => variable[0] === name));
}
console.log(JSON.stringify({course: index.course, lessons: index.lessons.length, sections: index.lessons.length * 4, steps, references, blocks, status: 'passed'}));
