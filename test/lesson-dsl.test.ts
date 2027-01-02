// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile, readdir} from 'node:fs/promises';
import {projectRevision} from '../scripts/build-lesson-pages.ts';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import YAML from 'yaml';
import omggif from 'omggif';
import {appliedPlan, checkRoutes} from '../scripts/git-routes.ts';
import {exercise, unitDiagrams} from '../scripts/git-index.ts';
import {gifDigest, gifTiming} from '../scripts/git-gifs.ts';
import {createHash} from 'node:crypto';
import {unzipSync, strFromU8} from 'fflate';
import {readCourse, lessonManifest, sectionIds, combineCourse} from '../scripts/lesson-dsl.ts';
import {isolatePractice, lessonWorkspace} from '../scripts/build-dsl-lessons.ts';
import {staleAppVersionLabels, withAppVersion} from '@kubohiroya/turbowarp-plus-guides-template/src/app-version-labels.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const {course, lessons} = await readCourse(root);
// Omit Space to inherit play/pause from the App. A null binding disables the shortcut.
const navigation = {ArrowLeft: 'history.previousAction', ArrowRight: 'navigation.nextAction',
            ArrowUp: 'history.previousScene', ArrowDown: 'navigation.nextScene'};
const sha = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');
const readJSON = async (file: string) => JSON.parse(await readFile(path.join(root, file), 'utf8'));

function assertPresentation(project: any, source: string, filename: string) {
    const author = YAML.parse(source);
    assert.equal(author.stage.mode, 'short');
    assert.equal(author.presentation.layout, 'chat');
    const marker = ' // _twconfig_';
    const config = Object.values(project.targets[0].comments).flatMap((comment: any) =>
        comment.text.split('\n')).find(line => line.endsWith(marker));
    assert.ok(config, filename);
    const options = JSON.parse(config.slice(0, -marker.length));
    assert.deepEqual(options.plusStage, {backdrop: 'original', ...author.stage});
    // Units whose lines carry `point` also name the practice sprite for the popout guide.
    assert.equal(options.plusPresentation.guideAutoPopout, filename === 'git-rally-4.0.sb3' ? undefined : true);
    const {guideAutoPopout, guidePractices, lessonNavigation, ...presentation} = options.plusPresentation;
    // Each unit leads to the next one in course order; the last unit and the combined project offer only the index.
    const index = lessons.findIndex(({entry}) => entry.id + '-4.0.sb3' === filename);
    const expected = filename === 'git-rally-4.0.sb3' ? undefined :
        {course: course.id, next: index >= 0 ? lessons[index + 1]?.entry.id ?? null : null};
    assert.deepEqual(lessonNavigation, expected, filename);
    assert.equal(!!guidePractices, /^\s+point:/m.test(source), filename + ': guidePractices follows point');
    for (const binding of Object.values(guidePractices ?? {}) as any[]) assert.ok(project.targets.some((t: any) => t.name === binding.name));
    assert.deepEqual(presentation, {layout: 'chat', history: true, chatTitle: 'プラとモコ',
        speakers: [{target: 'Pura', name: 'プラ', side: 'left'}, {target: 'Moko', name: 'モコ', side: 'right'}]});
}

const routeCounts = [10,5,lessons.length - 15].filter(count => count > 0);
test('planned units reserve numbers without shifting old links or leaving holes in the glossary', () => {
    const original = lessons.slice(0,15).map(({entry})=>entry);
    const applied = appliedPlan.map(([unit])=>({unit, id:'git-' + unit, part:4}));
    const full = [...original,...applied];
    const ids = full.map(item=>item.id);
    for (let end = 15; end <= 25; end++) checkRoutes(full.slice(0,end),ids.slice(0,end));
    assert.throws(()=>checkRoutes([...original,applied[1]],ids.slice(0,16)));
    assert.throws(()=>checkRoutes(full,ids.slice(0,15)));
    assert.throws(()=>checkRoutes([...original,{...applied[0],part:3}],ids.slice(0,16)));
});

const parts = ['local.html','github.html','applied.html'];
const sections = async (prefix: string) => (await Promise.all(parts.map(file =>
    readFile(path.join(root, 'docs', prefix, file), 'utf8')))).join('\n');

test('all unit conversations are generated from the editable DSL', async () => {
    assert.equal(lessons.length, course.lessons.length);
    const page = await sections('talk-lessons');
    const catalog = await sections('');
    assert.doesNotMatch(page, /twPlusStandardLayout/);
    assert.equal(catalog.match(/name="git-index(?:-github|-applied)?-route"/g)?.length, routeCounts.length * 4);
    for (let i = 1; i <= lessons.length; i++) {
        assert.equal(page.split('href="#chapter-' + String(i).padStart(2, '0') + '"').length - 1, 1);
    }
    assert.equal((page + catalog).match(/autoplay=1&amp;screen=editor&amp;project_url=/g)?.length, lessons.length * 9 + 1);
    for (const [i, {entry, document, manifest}] of lessons.entries()) {
        assert.deepEqual(await readJSON('docs/talk-lessons/' + entry.file), {...manifest, simulator: '../' + exercise(i + 1)!.url, diagrams: unitDiagrams(entry.unit)});
        assert.deepEqual(document.controls.keymaps.tutorial, navigation);
        assert.deepEqual(Object.keys(document.actors), ['Pura', 'Moko', 'Heading']);
        for (const id of sectionIds) {
            const actions = document.scenes[id];
            assert.deepEqual(actions[1]['Pura.show'], {skin: 'PuraExplain', x: -85, y: -95, scale: 22});
            assert.deepEqual(actions[2]['Moko.show'], {skin: 'MokoThink', x: 85, y: -95, scale: 22});
            assert.ok(actions.filter((a: any) => a['Pura.show'] || a['Moko.show']).length === 2);
            assert.equal(actions[0].stage, 'board');
            const heading = actions.find((a: any) => a['Heading.setText'])['Heading.setText'];
            assert.deepEqual(heading.text.interpolate.join[1].join[1], {variable: id + '_title'});
        }
    }
});

test('the three diagram indexes explain each unit from four angles with three selectable frames', async () => {
    const talk = await sections('talk-lessons');
    const catalog = await sections('');
    const units = await Promise.all(lessons.map(({entry}) => readJSON('docs/talk-lessons/' + entry.file)));
    for (const [index, {diagrams}] of units.entries()) {
        const hasComparison = [1,8,11,16].includes(index + 1);
        assert.equal(diagrams.length, hasComparison ? 5 : 4);
        if (hasComparison) {
            const item = diagrams[4];
            assert.equal(item.category, '練習');
            const gif = new omggif.GifReader(await readFile(path.join(root, 'docs/talk-lessons', item.src)));
            assert.equal(gif.numFrames(), item.captions.length);
            assert.equal(gif.numFrames(), 3);
        }
    }
    const panels = [...catalog.matchAll(/<ul id="git-index(?:-github|-applied)?-panel-\d" class="git-grid" aria-label="([^"]+)">([\s\S]+?)<\/ul>/g)];
    assert.deepEqual(panels.map(match => match[1]), routeCounts.flatMap(() => ['Gitの機能', 'Git・GitHubの用語', 'Plus Editorの機能', 'FAQ']));
    const scenes = new Set<string>();
    const diagrams = new Set<string>();
    for (const [category, [, name, panel]] of panels.entries()) {
        const cards = [...panel.matchAll(/<li class="git-card" data-scene="([^"]+)"[^>]*>([\s\S]*?<\/div>\s*)<\/li>/g)];
        const route = Math.floor(category / 4);
        assert.equal(cards.length, routeCounts[route]);
        for (const [offset, [, scene, card]] of cards.entries()) {
            const i = offset + [0,10,15][route];
            const page = 'talk-lessons/' + parts[route];
            const id = 'chapter-' + String(i+1).padStart(2, '0');
            scenes.add(scene);
            assert.ok(card.includes(`href="${page}#${id}"`), scene);
            assert.ok(talk.includes(`<article id="${id}">`));
            assert.match(card, /<p>[^<]+。<\/p>/);
            const file = `git-${scene}.gif`;
            const item = units[i].diagrams[category % 4];
            assert.equal(item.category, name);
            assert.equal(item.src, 'assets/' + file);
            for (const text of [item.title, item.description, ...item.captions]) assert.ok(card.includes(text), text);
            assert.equal(item.captions.length, 3);
            // The image links to its unit, with a static alternative for reduced motion.
            const launches = [...card.matchAll(/class="git-(?:gif|open)" href="([^"]+)"/g)];
            assert.equal(launches.length, 2);
            for (const [, href] of launches) {
                const url = new URL(href.replaceAll('&amp;', '&'));
                assert.equal(url.pathname, '/turbowarp-plus-editor/editor.html');
                assert.equal(url.searchParams.get('project_url'),
                    'https://kubohiroya.github.io/turbowarp-plus-guides-git/work/' + lessons[i].entry.id + '-4.0.sb3?v=' +
                    sha(await readFile(path.join(root, 'docs/work', lessons[i].entry.id + '-4.0.sb3'))).slice(0,16));
            }
            assert.ok(card.includes(`<img src="talk-lessons/assets/${file}"`), scene);
            diagrams.add(file);
            assert.doesNotMatch(card, /<button|data-frame=|download|git-controls/, scene);
            assert.match(card, /<canvas width="640" height="328"/, scene);
            assert.equal([...card.matchAll(/<li>/g)].length, 3, scene);
        }
    }
    assert.equal(scenes.size, lessons.length * 4);
    assert.equal(diagrams.size, lessons.length * 4);
});

test('each captioned GIF loops, changes the plot and can resume at each of its three steps', async () => {
    const {source, files} = await readJSON('scripts/git-gifs.json');
    assert.equal(source, await gifDigest());
    assert.equal(Object.keys(files).length, lessons.length * 4);
    const unique = new Set<string>();
    for (const scene of Object.keys(files)) {
        const data = await readFile(path.join(root, 'docs/talk-lessons/assets', `git-${scene}.gif`));
        const {offsets, sha256} = files[scene];
        assert.equal(sha(data), sha256, scene);
        unique.add(sha256);
        const gif = new omggif.GifReader(data);
        assert.deepEqual([gif.width, gif.height, gif.loopCount()], [640, 328, 0], scene);
        const steps = gifTiming.tweenMs / gifTiming.frameMs + 1;
        assert.equal(gif.numFrames(), 1 + 2 * steps, scene);
        const canvas = Buffer.alloc(gif.width * gif.height * 4);
        const split = gif.width * 264 * 4;
        const plots = new Set<string>(), captions = new Set<string>();
        let elapsed = 0;
        for (let i = 0; i < gif.numFrames(); i++) {
            const info = gif.frameInfo(i);
            gif.decodeAndBlitFrameRGBA(i, canvas);
            elapsed += info.delay * 10;
            if (i % steps) continue;
            const step = i / steps;
            assert.equal(elapsed, (step + 1) * gifTiming.stepMs, scene);
            plots.add(sha(canvas.subarray(0, split)));
            captions.add(sha(canvas.subarray(split)));
            const resumed = new omggif.GifReader(Buffer.concat([data.subarray(0, offsets[0]), data.subarray(offsets[step])]));
            const still = Buffer.alloc(canvas.length);
            resumed.decodeAndBlitFrameRGBA(0, still);
            assert.ok(still.equals(canvas), scene + ' step ' + step);
        }
        assert.equal(plots.size, 3, scene);
        assert.equal(captions.size, 3, scene);
    }
    assert.equal(unique.size, lessons.length * 4);
});

test('authors can insert and edit a speech without a duplicate conversation source', () => {
    const lesson = lessons[0], document = structuredClone(lesson.document);
    document.scenes.motivation.splice(6, 0, {'Moko.say': {anchor: 'new-question', text: '別の方法も試せる？', styles: ['moko'], waitFor: 'advance'}});
    const manifest = lessonManifest(document, lesson.presentation);
    assert.equal(manifest.sections[0].steps[1].text, '別の方法も試せる？');
    assert.deepEqual(manifest.sections[0].steps[1].placement, lesson.presentation.placement);
    document.scenes.motivation[6]['Moko.say'].text = '自分で編集した質問だよ。';
    assert.equal(lessonManifest(document, lesson.presentation).sections[0].steps[1].text, '自分で編集した質問だよ。');
});

test('each speaker keeps its own bubble colour', () => {
    for (const {document} of lessons) {
        assert.deepEqual(document.bubbleStyles, {pura: {fillColor: '#cfe2ff'}, moko: {fillColor: '#d3f1c8'}});
    }
    const lesson = lessons[0], document = structuredClone(lesson.document);
    document.scenes.motivation.splice(6, 0, {'Pura.say': {anchor: 'uncoloured', text: '色がないよ。', waitFor: 'advance'}});
    assert.throws(() => lessonManifest(document, lesson.presentation), /needs styles: \[pura\]/);
});

test('broken transitions, duplicate speech IDs and removed operation waits are rejected', () => {
    const lesson = lessons[0], transition = structuredClone(lesson.document), duplicate = structuredClone(lesson.document);
    transition.scenes.motivation.pop();
    assert.throws(() => lessonManifest(transition, lesson.presentation), /missing section transition/);
    duplicate.scenes.motivation.splice(6, 0, duplicate.scenes.motivation[5]);
    assert.throws(() => lessonManifest(duplicate, lesson.presentation), /Duplicate utterance/);
    for (const lesson of lessons.filter(l => Object.keys(l.presentation.operationWaits).length)) {
        const document = structuredClone(lesson.document);
        for (const id of sectionIds) document.scenes[id] = document.scenes[id].filter((a: any) => !a.broadcastMessageAndWait);
        assert.throws(() => lessonManifest(document, lesson.presentation), /Lost real operation wait/);
    }
});

test('the whole course preserves every scene and connects units in order', () => {
    const {document, waits} = combineCourse(course, lessons);
    assert.equal(Object.keys(document.scenes).length, lessons.length * 4);
    for (const [i, lesson] of lessons.entries()) {
        const last = document.scenes[lesson.entry.id + '__more'].at(-1);
        if (i < lessons.length - 1) assert.equal(last.goto, lessons[i + 1].entry.id + '__motivation');
        else assert.ok(!last.goto);
    }
    const heading = document.scenes[lessons[0].entry.id + '__feature'].find((a: any) => a['Heading.setText'])['Heading.setText'];
    assert.equal(heading.text, `${lessons[0].document.variables.title}\n2 ${lessons[0].document.variables.feature_title}`);
    assert.equal(Object.keys(waits).length, lessons.reduce((sum, l) => sum + Object.keys(l.presentation.operationWaits).length, 0));
});

test('shared practice blocks and broadcast receivers retain matching references after isolation', () => {
    const fixture = {blocks: {hat: {next: 'send', fields: {BROADCAST_OPTION: ['go', 'msg']}},
        send: {parent: 'hat', inputs: {BROADCAST_INPUT: [1, [11, 'go', 'msg']]}}},
        broadcasts: {msg: 'go'}, variables: {score: ['得点', 0]}, lists: {}, comments: {}};
    const first = isolatePractice(fixture, 'first:'), second = isolatePractice(fixture, 'second:');
    assert.equal(first.blocks['first:hat'].next, 'first:send');
    assert.deepEqual(first.blocks['first:hat'].fields.BROADCAST_OPTION, ['first:go', 'first:msg']);
    assert.deepEqual(first.blocks['first:send'].inputs.BROADCAST_INPUT[1], [11, 'first:go', 'first:msg']);
    assert.equal(first.broadcasts['first:msg'], 'first:go');
    assert.notEqual(first.broadcasts['first:msg'], second.broadcasts['second:msg']);
    assert.equal(fixture.blocks.hat.next, 'send');
});

test('every SB3 starts on practice blocks beside the stage and keeps its editable source', async () => {
    const build = await readJSON('docs/work/dsl-build-manifest.json');
    // All four diagram categories launch the same project for a lesson.
    const projects = [...lessons.map(lesson => lesson.entry.id), course.legacyName];
    assert.deepEqual(build.artifacts.map(({filename}) => filename).sort(),
        projects.map(id => id + '-4.0.sb3').sort());
    for (const artifact of build.artifacts) {
        const source = await readFile(path.join(root, artifact.source), 'utf8');
        const bytes = await readFile(path.join(root, 'docs/work', artifact.filename));
        assert.equal(sha(bytes), artifact.sha256); assert.equal(bytes.length, artifact.bytes);
        assert.equal(sha(source), artifact.sourceSha256);
        const files = unzipSync(bytes), project = JSON.parse(strFromU8(files['project.json']));
        assert.ok(project.monitors.every((monitor: any) => !monitor.visible), 'Stage should be clear of variable monitors');
        const component = project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
        const sourceName = path.basename(artifact.source);
        assert.equal(component.application.startup, 'story');
        assert.equal(component.artifact.controlProfile, 'tutorial');
        assert.equal(component.artifact.historyNavigationEnabled, true);
        assert.deepEqual(component.artifact.resolvedKeymap, navigation);
        assert.deepEqual(YAML.parse(component.source.text).controls.keymaps.tutorial, navigation);
        const board = project.targets[0].costumes.find((costume: any) => costume.name === 'board');
        assert.match(strFromU8(files[board.md5ext]), /ステージをクリックして進む　Space で一時停止・再生/);
        assert.equal(component.sourceDocuments.entryPath, sourceName);
        assert.equal(component.sourceDocuments.files[sourceName].source, source);
        assertPresentation(project, source, artifact.filename);
        assert.deepEqual(project.targets.map((t: any) => t.name), artifact.targets);
        assert.ok(!project.targets.some((t: any) => /LibrarySlot|AdvanceCue|Answer[AB]|^Unit\d+$/.test(t.name)));
        assert.deepEqual(project.targets[0].costumes.map((c: any) => c.name).filter((n: string) => n !== 'Backdrop'), ['board']);
        for (const actor of ['Pura', 'Moko', 'Heading']) {
            const target = project.targets.find((t: any) => t.name === actor);
            assert.ok(target); assert.deepEqual(target.blocks, {});
        }
        const workspace = JSON.parse(strFromU8(files['tw-plus/workspace.json']));
        assert.deepEqual(workspace, lessonWorkspace(project, 'kamishibai-dsl4', 'file:' + sourceName, project.targets[1].name));
        const layout = workspace.slices.workspace;
        const [code, stageView] = layout.grid.root.data.map((leaf: any) => leaf.data);
        assert.equal(layout.activeGroup, code.id);
        assert.deepEqual(code.views, ['lesson-source', 'lesson-practice']);
        assert.equal(code.activeView, 'lesson-practice', artifact.filename);
        assert.equal(layout.editingView, code.activeView);
        assert.deepEqual(layout.panels[code.activeView], {
            kind: 'sprite', name: project.targets[1].name, stage: false, section: 0,
            pane: {code: {scale: 0.625, x: 0, y: 50}}
        });
        assert.ok(Object.values(project.targets[1].blocks).some((block: any) => block.topLevel));
        assert.equal(stageView.activeView, 'tw-plus-stage-display');
        const stage = project.targets[0];
        assert.equal(stage.blocks.titleFlagShow.opcode, 'kubohiroyakamishibai4_kubohiroyakamishibairuntime4__startStory');
        const waits = Object.values(stage.blocks).filter((b: any) => b.opcode === 'kubohiroyaeditorguide_showAndWait');
        assert.equal(waits.length, artifact.operationWaits);
        for (const wait of waits as any[]) assert.ok(['click', 'event:workspace.changed'].includes(wait.inputs.ACTION[1][1]));
        assert.equal(project.extensionURLs?.kubohiroyakamishibai4, undefined);
        const url = `https://cdn.jsdelivr.net/npm/@kubohiroya/turbowarp-kamishibai-app@${build.app.version}/dist/builder/generated/dsl4-playback-runtime-extension.js`;
        assert.equal(build.app.runtimeUrl, url);
        assert.deepEqual(project.turboWarpPlus.extensions, [{id: 'kubohiroyakamishibai4',
            source: {type: 'remote-cacheable', url}, execution: 'unsandboxed', sha256: build.app.runtimeSha256}]);
        for (const target of project.targets) for (const asset of [...target.costumes, ...target.sounds]) assert.ok(files[asset.md5ext]);
    }
});

test('pages name the App release the SB3 is built from', async () => {
    assert.deepEqual(await staleAppVersionLabels(root), [], 'run npm run build to update the App version labels');
    const {version} = await readJSON('app-release.json');
    assert.equal(
        withAppVersion('[Kamishibai App 4.0.39](https://github.com/kubohiroya/turbowarp-kamishibai-app/releases/tag/v4.0.39) · Kamishibai App 4.0.0-rc.12', version),
        `[Kamishibai App ${version}](https://github.com/kubohiroya/turbowarp-kamishibai-app/releases/tag/v${version}) · Kamishibai App ${version}`,
    );
});

test('the rally opens directly and its editable sources accompany the complete illustration assets', async () => {
    const files = unzipSync(await readFile('docs/work/git-rally-4.0.sb3'));
    const {panels} = JSON.parse(strFromU8(files['tw-plus/workspace.json'])).slices.workspace;
    assert.equal(panels['lesson-practice'].pane, undefined);
    const project = JSON.parse(strFromU8(files['project.json']));
    const component = project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
    assert.equal(component.application.startup, 'story');
    assert.deepEqual(component.artifact.resolvedKeymap, navigation);
    assert.deepEqual(YAML.parse(component.source.text).controls.keymaps.tutorial, navigation);
    assert.ok(project.targets[0].blocks.titleFlagShow.opcode.endsWith('__startStory'));
    assert.equal(project.extensionURLs?.kubohiroyakamishibai4, undefined);
    assert.equal(project.turboWarpPlus.extensions[0].source.type, 'remote-cacheable');
    assertPresentation(project, component.sourceDocuments.files['git-rally.k4.yml'].source, 'git-rally-4.0.sb3');
    const sources = unzipSync(await readFile('docs/work/git-rally-dsl4.zip'));
    for (const name of ['git-rally.k4.yml', 'common.k4.yml', 'artwork.k4.yml']) {
        assert.equal(strFromU8(sources[name]), await readFile('story/rally/' + name, 'utf8'));
        assert.equal(component.sourceDocuments.files[name].source, strFromU8(sources[name]));
    }
    for (const asset of Object.values({...YAML.parse(strFromU8(sources['common.k4.yml'])).assets,
        ...YAML.parse(strFromU8(sources['artwork.k4.yml'])).assets}) as any[]) assert.ok(sources[asset.file], asset.file);
    assert.ok(sources['NOTICE.md'] && sources['LICENSE.MPL-2.0']);
});

test('snapshot explanation preserves text, named styles and figure when combining units', () => {
    const lesson = lessons.find(({entry}) => entry.id === 'git-snapshot');
    assert.ok(lesson);
    const action = lesson.document.scenes.feature.find(a => a['Pura.say']?.anchor === 'capability')['Pura.say'];
    assert.equal(action.text.filter(run => run.span).length, 2);
    assert.equal(action.figure.asset, 'git_snapshot');
    assert.equal(lesson.manifest.sections[1].steps.find(step => step.id === 'capability').text,
        '保存は今編集中の作品をファイルに書く操作です。コミットは保存された内容をGitの履歴に新しい版として記録する操作です。');
    const {document} = combineCourse(course, lessons);
    assert.deepEqual(document.inlineStyles, lesson.document.inlineStyles);
    assert.equal(document.assets.git_snapshot.file, 'lessons/figures/snapshot.svg');
    const combined = document.scenes['git-snapshot__feature'].find(a => a['Pura.say']?.anchor === 'git-snapshot__capability')['Pura.say'];
    assert.deepEqual(combined.figure, action.figure);
});

test('block figures show the practice scripts as static SVG beside the lines that read or edit them', async () => {
    // Drawn from the real Plus Editor by npm run figures:blocks; no raster screenshots.
    const dir = path.join(root, 'story/lessons');
    const spec = YAML.parse(await readFile(path.join(dir, 'block-figures.yml'), 'utf8'));
    const {readdir} = await import('node:fs/promises');
    const sources = (await readdir(dir)).filter(name => name.endsWith('.k4.yml'));
    const listed = new Set<string>();
    for (const [unit, figures] of Object.entries<any[]>(spec.figures)) {
        const source = sources.find(name => name.endsWith('-' + unit + '.k4.yml') || name === unit + '.k4.yml');
        assert.ok(source, unit);
        const document = YAML.parse(await readFile(path.join(dir, source!), 'utf8'));
        const says = Object.values<any[]>(document.scenes).flat().map(action => Object.values(action)[0] as any);
        for (const figure of figures) {
            const asset = 'blocks_' + figure.file.replace(/\.svg$/, '').replaceAll('-', '_');
            assert.deepEqual(document.assets[asset], {kind: 'image', file: `${spec.output}/${figure.file}`,
                delivery: 'embedded', loading: 'eager', retention: 'story'}, asset);
            for (const anchor of figure.anchors) {
                const say = says.find(item => item?.anchor === anchor);
                assert.deepEqual(say?.figure, {asset, alt: figure.alt, caption: figure.caption}, `${unit} ${anchor}`);
            }
            assert.ok(figure.alt && figure.caption && figure.highlight.length, figure.file);
            const svg = await readFile(path.join(dir, spec.output, figure.file), 'utf8');
            listed.add(figure.file);
            assert.ok(svg.length < 1_000_000, figure.file);
            assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+" viewBox="[^"]+" role="img">/);
            // The App's figure viewer refuses these.
            assert.doesNotMatch(svg, /<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|<(script|style|image|foreignObject|iframe|object|embed|link|animate|set)\b|\son\w+=|href="(?!#)|url\(\s*['"]?(?!#)/i, figure.file);
            assert.equal(svg.match(/stroke="#e5243b"/g)?.length ?? 0, figure.highlight.length, figure.file);
        }
    }
    assert.deepEqual((await readdir(path.join(dir, spec.output))).sort(), [...listed].sort());
});

test('applied activities, illustrated DSL, practice cards and answers agree', async () => {
    const exercises = await readJSON('story/applied-practice.json');
    const route = await readFile(path.join(root, 'docs/talk-lessons/applied.html'), 'utf8');
    const guide = await readFile(path.join(root, 'docs/practice-guide.html'), 'utf8');
    const preparation = guide.match(/<section id="applied">([\s\S]*?)<\/section>/)?.[1];
    assert.ok(preparation, 'Applied practice preparation is missing');
    const entries = [...preparation.matchAll(/href="talk-lessons\/applied.html#chapter-(\d+)">第(\d+)単元<\/a>/g)];
    assert.deepEqual(entries.map(m => [Number(m[1]), Number(m[2])]), appliedPlan.map((_, i) => [16+i, 16+i]));
    assert.equal(exercises.length, appliedPlan.length);
    assert.doesNotMatch(route, /practice-repositories\.zip|href="#git-index-github"/);
    for (const [i, {entry, manifest, document}] of lessons.slice(15).entries()) {
        const practice = exercises[i], n = i + 16;
        assert.equal(entry.start, practice.start);
        assert.equal(entry.end, practice.end);
        const byId = new Map(manifest.sections.flatMap(section => section.steps.map(step => [step.id, step.text])));
        assert.deepEqual([0,1,2].map(k => byId.get('practice-' + k)), practice.steps);
        assert.equal(byId.get('explanation'), practice.answer);
        assert.equal(byId.get('recovery'), practice.recovery);
        assert.ok(String(byId.get('question')).startsWith(practice.question));
        const line = document.scenes.feature.find(action => action['Pura.say'])['Pura.say'];
        assert.ok(line.text.some(run => run.span?.style === 'keyword'));
        const asset = document.assets[line.figure.asset];
        assert.equal(asset.kind, 'image');
        assert.equal(asset.file, 'figures/' + entry.unit + '.svg');
        const panel = route.split('id="work-' + n + '"')[1]?.split('</section>')[0];
        assert.ok(panel?.includes('href="../practice-guide.html#applied"'), 'Missing preparation link for unit ' + n);
        assert.ok(route.includes('href="applied.html#chapter-' + n + '"'));
    }
});

test('every unit has concrete cues and an illustrated dialogue within the App bundle limit', async () => {
    const {document} = combineCourse(course, lessons);
    // The embedded player pinned at 4.0.124 checks this at startup, after packaging succeeds.
    const images = Object.values(document.assets).filter((a: any) => a.kind === 'image');
    assert.ok(images.length <= 64, 'The combined story exceeds the embedded image file limit');
    for (const {entry, document, manifest} of lessons) {
        const points = manifest.sections.flatMap(section => section.steps).filter(step => step.point);
        assert.ok(points.length >= 3, entry.id);
        assert.ok(points.some(step => step.point.block), entry.id);
        const route = entry.part < 3 ? 'local' : entry.part === 3 ? 'github' : 'applied';
        const page = await readFile(path.join(root, 'docs/talk-lessons', route + '.html'), 'utf8');
        const card = page.split('<article ').find(card => card.includes('work/' + entry.id + '-4.0.sb3'));
        assert.ok(card?.includes('class="walkthrough"'), entry.id);
        const figures = Object.values(document.scenes).flat().flatMap((action: any) => {
            const line = action['Pura.say'] ?? action['Moko.say'];
            return line?.figure ? [line.figure] : [];
        });
        assert.ok(figures.length, entry.id);
        assert.equal(card.match(/class="still"/g)?.length, figures.length);
        for (const {asset} of figures) {
            const file = document.assets[asset].file;
            const src = 'assets/' + file.replaceAll('/', '--');
            assert.ok(card.includes('src="' + src + '"'), src);
            assert.deepEqual(await readFile(path.join(root, 'docs/talk-lessons', src)),
                await readFile(path.join(root, 'story/lessons', file)));
        }
    }
});

test('every editor launch pins the nested project URL to the matching SB3 contents', async () => {
    const base = 'https://kubohiroya.github.io/turbowarp-plus-guides-git/';
    const expected = new Map<string,string>();
    for (const name of [...lessons.map(({entry}) => entry.id), course.legacyName, 'git-rally', 'star-start']) {
        const file = name === 'star-start' ? 'examples/star-start.sb3' : 'work/'+name+'-4.0.sb3';
        const bytes = await readFile(path.join(root, 'docs', file));
        const hash = sha(bytes).slice(0,16);
        assert.equal(projectRevision(bytes), hash);
        assert.notEqual(projectRevision(bytes.subarray(1)), hash);
        expected.set(base+file, base+file+'?v='+hash);
    }
    const seen = new Set<string>();
    for (const dir of ['', 'work/', 'talk-lessons/', 'talk-lessons/scripts/']) {
        for (const file of await readdir(path.join(root, 'docs', dir))) {
            if (!file.endsWith('.html')) continue;
            const html = await readFile(path.join(root, 'docs', dir, file), 'utf8');
            for (const [,href] of html.matchAll(/href="([^"]+\.sb3(?:\?[^"]*)?)" download/g)) {
                const fileUrl = new URL(href,base+dir+file);
                assert.equal(fileUrl.href,expected.get(fileUrl.origin+fileUrl.pathname));
            }
            for (const [tag] of html.matchAll(/<a\b[^>]*\bhref="[^"]*project_url=[^"]*"[^>]*>/g)) {
                const href = tag.match(/\bhref="([^"]*)"/)![1].replaceAll('&amp;', '&');
                const editor = new URL(href, base+dir+file);
                const project = new URL(editor.searchParams.get('project_url')!);
                const key = project.origin+project.pathname;
                assert.equal(project.href, expected.get(key), dir+file+' '+key);
                const local = tag.match(/data-project="([^"]+)"/)?.[1];
                if (local) assert.equal(new URL(local, base+dir+file).href, project.href);
                seen.add(key);
            }
        }
    }
    assert.equal(expected.size,28);
    assert.deepEqual(seen,new Set(expected.keys()));
    for (const item of (await readJSON('docs/talk-lessons/index.json')).lessons) {
        assert.equal(new URL(item.project,base+'talk-lessons/').href,expected.get(base+'work/'+item.id+'-4.0.sb3'));
    }
});
