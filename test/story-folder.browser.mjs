// SPDX-License-Identifier: MPL-2.0
// 英語版の練習用ZIPを本物の Git で編集し、玉手箱の練習室がフォルダの履歴と素材を日本語版と同じように判定することを確かめる。
// 日本語版は story-lab.browser.mjs が確かめる。フォルダのドロップは locale-mirror.mjs ではなぞれない。
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {strFromU8, unzipSync} from 'fflate';
import {chromium} from 'playwright';

const bytes = unzipSync(await readFile('docs/en/examples/tamatebako.zip')), source = 'project.source.json', original = bytes['tamatebako/' + source];
const dir = await mkdtemp(join(tmpdir(), 'git-story-folder-'));
const git = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args],
    {cwd: dir, encoding: 'utf8', env: {PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null'}}).trim();
const commit = message => git('commit', '-qm', message, '--', source);
const save = async replace => {
    const project = JSON.parse(strFromU8(original)), {source: script, artifact} = project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
    const text = replace(script.text);
    assert.notEqual(text, script.text);
    Object.assign(script, {text, byteLength: Buffer.byteLength(text), integrity: 'sha256-' + createHash('sha256').update(text).digest('base64')});
    artifact.sourceIntegrity = script.integrity;
    await writeFile(join(dir, source), JSON.stringify(project));
};
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH});
try {
    for (const [name, data] of Object.entries(bytes)) {
        assert.match(name, /^tamatebako\/[a-zA-Z0-9._/-]+$/);
        assert.ok(!name.split('/').includes('..'));
        const file = join(dir, name.slice('tamatebako/'.length));
        await mkdir(dirname(file), {recursive: true});
        await writeFile(file, data);
    }
    git('fsck', '--strict');
    assert.equal(git('status', '--short') + git('remote'), '');
    const start = git('rev-parse', 'HEAD'), page = await browser.newPage({viewport: {width: 1050, height: 880}}), errors = [];
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => route.abort());
    await page.goto(new URL('../docs/en/story-lab.html#lines', import.meta.url).href);
    const result = text => page.locator('#result').filter({hasText: text}).waitFor(), check = async text => { await page.click('#again'); await result(text); };
    const progress = n => page.evaluate(n => gitLearning.get(n), n), session = await page.context().newCDPSession(page);
    const drop = async () => {
        await page.locator('#drop').scrollIntoViewIfNeeded();
        const {x, y} = await page.locator('#drop').boundingBox();
        for (const type of ['dragEnter', 'dragOver', 'drop']) await session.send('Input.dispatchDragEvent',
            {type, x: x + 12, y: y + 12, data: {items: [], files: [dir], dragOperationsMask: 1}});
    };
    await drop();
    await result('only starting version A');
    const change = text => text.replace("Please don't open this box.", "Please don't open this tamatebako.");
    await save(text => change(text).replace('I promise.', 'Yes.'));
    await check('the other lines');
    await save(change);
    await check("It's still A");
    commit('B: Say what the box is called');
    await check('B is recorded');
    await writeFile(join(dir, source), original);
    await check("Just writing the line back doesn't leave a record");
    commit('Rewritten by hand');
    await check("There's no record of restoring");
    assert.equal((await progress(18)).task, '');
    git('switch', '-qc', 'restored', 'HEAD^');
    await writeFile(join(dir, source), original);
    commit('Restore project from ' + start);
    git('branch', '-M', 'main');
    await check('A → B → restore');
    assert.equal((await progress(18)).task, 'files');
    await page.selectOption('#all', 'story-lab.html#media');
    await page.locator('#media').waitFor();
    const beach = text => text.replace('stage: Dragon Castle', 'stage: Beach1');
    await save(beach);
    await drop();
    await result('Only the backdrop changed');
    await save(text => beach(text).replace('sound: Gong', 'sound: Ocean Wave'));
    await check('The backdrop and the sound changed');
    assert.equal((await progress(19)).task, 'files');
    await writeFile(join(dir, 'assets', await page.evaluate(() => storyFixture.media.Beach1.file)), 'wrong');
    await check('Beach1');
    assert.deepEqual(errors, []);
    console.log('en: story folder OK');
} finally {
    await browser.close();
    await rm(dir, {recursive: true, force: true});
}
