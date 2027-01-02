// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {unzipSync} from 'fflate';

const bytes = unzipSync(await readFile('docs/examples/tamatebako.zip'));
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
const dir = await mkdtemp(join(tmpdir(),'git-story-lab-'));
const source = 'project.source.json';
const record = 'tamatebako/' + source;
const git = (...args) => execFileSync('git',['-c','core.hooksPath=/dev/null','-c','commit.gpgsign=false',...args],
    {cwd:dir, encoding:'utf8',env:{PATH:process.env.PATH,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'}}).trim();
const commit = message => git('commit','-qm',message,'--',source);
const save = async replace => {
    const project = JSON.parse(new TextDecoder().decode(bytes[record]));
    const runtime = project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
    const text = replace(runtime.source.text);
    runtime.source.text = text;
    runtime.source.byteLength = Buffer.byteLength(text);
    runtime.source.integrity = runtime.artifact.sourceIntegrity = 'sha256-' + createHash('sha256').update(text).digest('base64');
    await writeFile(join(dir,source),JSON.stringify(project));
};
try {
    for (const [key,data] of Object.entries(bytes)) {
        assert.match(key,/^tamatebako\/[a-zA-Z0-9._/-]+$/);
        assert.ok(!key.split('/').includes('..'));
        const file = join(dir,key.slice('tamatebako/'.length));
        await mkdir(dirname(file),{recursive:true});
        await writeFile(file,data);
    }
    assert.equal(git('status','--short'),'');
    assert.equal(git('remote'),'');
    const start = git('rev-parse','HEAD');
    for (const width of [320,390,1050]) {
        const page = await browser.newPage({viewport:{width,height:880},colorScheme:width === 390 ? 'dark' : 'light'});
        page.setDefaultTimeout(5000);
        await page.route(/^https?:/,r=>r.abort());
        const errors = [];
        page.on('pageerror',e=>errors.push(e.message));
        const fit = async () => assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        const click = async selector => {await page.click(selector);await fit();};
        const choose = async i => click('#review-task button:nth-child('+i+')');
        const play = async () => {await click('#play');await click('#play');};
        const wait = (selector, text) => page.locator(selector).filter({hasText:text}).waitFor();
        const result = text => wait('#result',text);
        await page.goto(new URL('../docs/applied.html',import.meta.url).href);
        await click('.story-practice[href$="#media"]');
        await page.selectOption('#stage','Beach1');
        await wait('#comparison','背景だけ');
        await page.selectOption('#sound','Ocean Wave');
        await wait('#comparison','背景と音');
        await page.waitForFunction(()=>[...document.querySelectorAll('audio')].every(a=>a.duration > 4));
        await click('#original');
        await wait('#comparison','開始版');
        await click('#missing button:nth-child(1)');
        await wait('#missing p','画像は戻りません');
        await click('#rights button:nth-child(1)');
        await wait('#rights p','✓');
        const progress = n=>page.evaluate(n=>gitLearning.get(n),n);
        assert.equal((await progress(19)).sim,false);
        await click('#missing button:nth-child(2)');
        assert.equal((await progress(19)).sim,true);
        assert.equal((await progress(19)).task,'');
        await page.fill('#memo','波の音');
        await page.selectOption('#all','story-lab.html#review');
        await choose(2);
        await wait('#feedback','最後まで再生');
        await play();
        await wait('#speech','持って帰ろう');
        assert.match(await page.getAttribute('#actor','alt'),/煙/);
        await choose(1);
        await wait('#feedback','ふた');
        await choose(2);
        await choose(2);
        await wait('#feedback','どの版');
        await choose(1);
        await choose(1);
        await wait('#feedback','姿が残り');
        await choose(3);
        await choose(1);
        await wait('#feedback','修正版も最後まで');
        await play();
        assert.match(await page.getAttribute('#actor','alt'),/閉じた/);
        await choose(2);
        await wait('#feedback','もう一度');
        await choose(1);
        await wait('#review-task','レビュー完了');
        assert.equal((await progress(22)).sim,true);
        assert.equal(await page.locator('#progress .done').count(),3);
        const downloading = page.waitForEvent('download');
        await click('#save-note');
        const notes = await readFile(await (await downloading).path(),'utf8');
        assert.match(notes,/模擬レビュー.*\n✓ 指摘\n✓ 修正\n✓ 再確認/);
        assert.ok(!notes.includes('波の音'));
        await click('#reset');
        assert.equal(await page.locator('#progress .done').count(),0);
        await click('a[href="#lines"]');
        await page.locator('#lines').waitFor();
        await click('#drop summary');
        await page.setInputFiles('#json',join(dir,source));
        await result('台本のみ');
        assert.equal((await progress(18)).task,'');
        await fit();
        if (width === 1050) {
            const session = await page.context().newCDPSession(page);
            const drop = async () => {
                await page.locator('#drop').scrollIntoViewIfNeeded();
                const {x,y} = await page.locator('#drop').boundingBox();
                for (const type of ['dragEnter','dragOver','drop']) {
                    await session.send('Input.dispatchDragEvent',{type,x:x+12,y:y+12,
                        data:{items:[],files:[dir],dragOperationsMask:1}});
                }
            };
            const check = async text => {await click('#again');await result(text);};
            await drop();
            await result('開始版Aだけ');
            const change = text => text.replace('この箱は開けないでくださいね。','この玉手箱は、開けないでね。');
            await save(text=>change(text).replace('はい、約束します。','はい。'));
            await check('ほかの行');
            await save(change);
            await check('まだAのまま');
            commit('B: 箱の名前を伝える');
            await check('Bを記録しました');
            await writeFile(join(dir,source),bytes[record]);
            await check('書き戻すだけ');
            commit('手で書き直した');
            await check('復元した記録が見つかりません');
            assert.equal((await progress(18)).task,'');
            git('switch','-qc','restored','HEAD^');
            await writeFile(join(dir,source),bytes[record]);
            commit('Restore project from '+start);
            git('branch','-M','main');
            await check('A → B → 復元');
            assert.equal((await progress(18)).task,'files');
            assert.equal((await progress(18)).sim,false);
            await page.selectOption('#all','story-lab.html#media');
            await page.locator('#media').waitFor();
            assert.equal(await page.inputValue('#memo'),'波の音');
            const beach = text => text.replace('stage: Dragon Castle','stage: Beach1');
            await save(beach);
            await drop();
            await result('背景だけ替わりました');
            assert.equal((await progress(19)).task,'');
            await save(text=>beach(text).replace('sound: Gong','sound: Ocean Wave'));
            await check('背景と音が替わり');
            assert.equal((await progress(19)).task,'files');
            const file = await page.evaluate(()=>storyFixture.media.Beach1.file);
            await writeFile(join(dir,'assets',file),'wrong');
            await check('Beach1 のファイル');
        }
        assert.deepEqual(errors,[]);
        await page.close();
        console.log('story-lab OK',width);
    }
} finally {
    await browser.close();
    await rm(dir,{recursive:true,force:true});
}
