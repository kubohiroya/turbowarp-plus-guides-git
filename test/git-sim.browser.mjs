// SPDX-License-Identifier: MPL-2.0
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
try {
    for (const width of [320,390,1080]) {
        const page = await browser.newPage({viewport:{width,height:860},colorScheme:width===390?'dark':'light'});
        page.setDefaultTimeout(6000);
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        await page.route(/^https?:/,route=>route.abort());
        const element = id=>page.locator('#'+id);
        const check = async (id,part)=>element(id).filter({hasText:part}).waitFor();
        const fit = async ()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        const click = async (...ids)=>{
            for (const id of ids) {
                await element(id).click();
                await fit();
            }
        };
        const download = async ()=>{
            const downloaded=page.waitForEvent('download');
            await click('save');
            return readFile(await (await downloaded).path(),'utf8');
        };
        for (const file of ['talk-lessons/applied.html','applied.html']) {
            await page.goto(new URL('../docs/'+file,import.meta.url).href);
            assert.deepEqual(await page.locator('.git-simulator').evaluateAll(links=>links.map(a=>a.hash)),
                ['#home','#issues','#conflict','#checks','#release']);
        }
        await page.locator('.git-simulator[href$="#conflict"]').click();
        await click('merge-b');
        await check('feedback','先に');
        await click('merge-a','merge-b','abort');
        assert.ok(await element('merge-a').isDisabled());
        await click('merge-b','one');
        await check('feedback','食い違い');
        await click('both','resolve');
        await check('feedback','三つ');
        await element('line').fill('<<<<<<< HEAD 約束 玉手箱は開けない');
        await click('resolve');
        await check('feedback','競合印');
        await click('sample','resolve','pura','compare');
        await check('feedback','更新前');
        await click('moko','compare','ending');
        await check('task','練習完了');
        await element('memo').fill('二人の意図');
        assert.match(await download(),/統合を中止[\s\S]+二人の意図/);
        await page.selectOption('#all','git-sim.html#checks');
        await click('remove');
        await check('feedback','先に記録');
        await click('copy-path','remove','merge');
        await check('feedback','止めまし');
        await click('missing');
        await check('feedback','ログ');
        await click('open-log','last');
        await check('viewer','ENOENT');
        await click('missing','retry');
        await check('feedback','同じ版');
        await element('restore').selectOption('wave');
        await click('repair','open-log');
        await check('viewer','失敗　検査 2');
        await click('missing');
        await element('restore').selectOption('gong');
        await click('repair','after');
        await check('controls','成功　検査 3');
        await check('feedback','上演');
        if(width===1080) {
            await click('listen');
            await page.locator('.balloon').filter({hasText:'この箱'}).waitFor({timeout:11000});
        } else await click('silent','silent');
        await click('during','after');
        await check('task','練習完了');
        assert.match(await download(),/ENOENT[\s\S]+C3[\s\S]+Gong の後/);
        await page.selectOption('#all','git-sim.html#conflict');
        await check('task','二人の版が一致');
        assert.equal(await element('memo').inputValue(),'二人の意図');
        await page.selectOption('#all','git-sim.html#release');
        await check('task','文化祭');
        for (const internal of [true,false]) {
            await click('public');
            await check('feedback','履歴');
            await click('privacy','rights','public');
            await check('feedback','許可');
            if (internal) await click('internal');
            else await click('ask','public');
            await element('version').selectOption('draft');
            await click('deliver');
            await check('feedback','検査待ち');
            await element('version').selectOption('A');
            await click('deliver','test-2');
            await check('feedback','取得');
            await click('test-0','revise');
            await check('feedback','すべて');
            await click('test-1','test-2','apply');
            await check('feedback','別の言い方');
            await element('copy-line').fill('持って帰ります！');
            await click('apply');
            await check('copy','持って帰ります！');
            await check('viewer','このまま持って帰ろう。');
            await click('revise','retag');
            await check('feedback','探しにくく');
            await click('revert','send-back');
            await check('feedback','Bのまま');
            await click('recheck');
            await check('viewer','revision-2');
            await click('send-back','latest');
            await check('feedback','別ですよ');
            await click('festival','log-issue');
            await check('feedback','再発');
            await element('idea').fill('公開前に箱の絵を確かめる');
            await click('log-issue');
            await check('task','練習完了');
            await check('viewer','repair-3');
            const report=await download();
            assert.ok(report.includes(internal?'班内に限定':'模擬公開を選択'));
            assert.match(report,/festival-1[\s\S]+revision-2[\s\S]+repair-3[\s\S]+公開前に箱の絵/);
            assert.ok(!report.includes('二人の意図'));
            await click('reset');
            assert.equal(await element('events').locator('li').count(),0);
        }
        assert.deepEqual(errors,[]);
        console.log('PASS',width,'conflict, checks, release (private and public simulation), reset, records');
        await page.close();
    }
} finally {
    await browser.close();
}
