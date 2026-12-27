// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {origin,withCourse} from './course-page.mjs';

import {completePractice} from './complete-practice.mjs';

// Exercise the launch, actual completion and return path together for every unit.
await withCourse(1080,async page=>{
    await page.goto(origin+'progress.html');
    const units=await page.evaluate(()=>gitUnits);
    const errors=[];
    for(const u of units){
        const route=origin+'talk-lessons/'+u.file;
        if(page.url()!==route)await page.goto(route);
        const article=page.locator('#chapter-'+String(u.n).padStart(2,'0'));
        const launch=async()=>{
            const opened=page.context().waitForEvent('page',{timeout:6000});
            await article.locator('.sim-action a').click();
            const tab=await opened;
            tab.on('pageerror',err=>errors.push(err.message));
            tab.setDefaultTimeout(6000);
            await tab.waitForSelector('.practice-return');
            return tab;
        };
        // A previous completion must not advance a newly opened practice.
        await page.evaluate(n=>gitLearning.set(n,{sim:true}),u.n);
        const tab=await launch();
        const reply=article.locator('.practice-conversation');
        assert.equal(await reply.count(),0);
        assert.equal(await tab.evaluate(()=>window.opener),null);
        assert.equal(new URL(tab.url()).hash,new URL(u.exercise,origin).hash);
        if(u.n===1){
            await tab.click('#save');
            assert.match(await tab.textContent('.practice-tip'),/保存先/);
            await tab.click('#copy');
            await tab.check('input[value="2"]');
            for(const id of ['store','open','history','one'])await tab.click('#'+id);
            assert.equal(await reply.count(),0);
            await tab.click('#zero');
        }else{
            if(u.n===2){
                await tab.click('#next-unit');
                await tab.waitForURL(/#diff$/);
                await completePractice(tab,3);
                assert.equal(await reply.count(),0);
                await tab.click('#previous-unit');
                await tab.waitForURL(/#save$/);
                await tab.waitForFunction(()=>document.querySelector('#all').value.endsWith('#save'));
                await tab.waitForSelector('.practice-return');
            }
            await completePractice(tab,u.n);
        }
        await reply.waitFor({timeout:3500});
        assert.equal(await tab.evaluate(n=>gitLearning.get(n).task,u.n),'');
        assert.ok((await reply.innerText()).includes(await tab.evaluate(n=>gitCoach.prompt(n),u.n)));
        assert.equal(await reply.locator('a').getAttribute('href'),'../progress.html#lesson-'+u.n);
        await reply.locator('button').click();
        assert.equal(await page.evaluate(()=>document.activeElement.tagName),'H3');
        await tab.close();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS all 25 links, fresh completion, unit matching, continuation, old completion ignored');
});
const record=data=>Buffer.from(JSON.stringify({format:'turbowarp-plus-git-course',version:1,data}));
for(const width of [320,390,1080])await withCourse(width,async page=>{
    const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await page.goto(origin+'remote.html#sync');
    await page.selectOption('#stars','8');
    for(const id of ['commit','push','as-moko','fetch','pull'])await page.click('#'+id);
    const saved=await page.evaluate(()=>gitLearning.snapshot());
    await page.click('#reflect');
    assert.ok(await page.isDisabled('#as-moko'));
    assert.match(await page.textContent('#origin .info'),/main　B/);
    await page.click('#redo');
    assert.match(await page.textContent('#feedback'),/変更/);
    assert.deepEqual(await page.evaluate(()=>gitLearning.snapshot()),saved);
    await page.click('#play');
    await page.click('#play');
    assert.match(await page.textContent('#play'),/再生/);
    await page.locator('#seek').fill('5');
    assert.match(await page.textContent('#moko .info'),/main　B/);
    assert.match(await page.textContent('#moko .info'),/origin\/main　C/);
    await page.selectOption('#speed','700');
    await page.click('#play');
    await page.waitForFunction(()=>document.getElementById('seek').value==='6');
    await page.click('#live');
    assert.match(await page.textContent('#moko .info'),/main　C/);
    assert.deepEqual(await page.evaluate(()=>gitLearning.snapshot()),saved);
    await page.click('#back');
    const resumed=await page.evaluate(()=>gitLearning.snapshot());
    await page.reload();
    await page.click('#reflect');
    await page.locator('#seek').fill('2');
    await page.click('#live');
    assert.equal(await page.inputValue('#seek'),'5');
    assert.deepEqual(await page.evaluate(()=>gitLearning.snapshot()),resumed);
    await page.reload();
    await page.click('#redo');
    assert.match(await page.textContent('#moko .info'),/main　C/);
    await fit();
    await page.goto(origin+'classroom.html');
    const before=await page.evaluate(()=>JSON.stringify(localStorage));
    await page.click('#sample');
    await page.waitForSelector('#result');
    assert.match(await page.textContent('#status'),/見本/);
    assert.match(await page.locator('#questions summary').first().innerText(),/第8単元・問1[\s\S]*再挑戦 2/);
    const replay={...resumed.workshop,'remote-predict':{state:{correct:[1,3]},passed:false}};
    const invalid={...replay,'remote-sync':{...replay['remote-sync'],timeline:{future:[['merge']]}}};
    const files=[record({workshop:replay,1:{sim:true,quiz:'retry',followup:['pass',''],task:'files'}}),
        record({1:{quiz:'pass',task:'manual'}}),record({workshop:invalid}),Buffer.from('{"invalid":true}')];
    await page.setInputFiles('#files',files.map((buffer,i)=>({buffer,name:'private-'+i+'.json',mimeType:'application/json'})));
    await page.waitForSelector('#result');
    assert.match(await page.textContent('#status'),/2件を集計、2件を除外/);
    assert.deepEqual(await page.locator('#rows tr:first-child td').allTextContents(),['67%','2','1','3','1','1','1']);
    assert.equal(await page.locator('#questions details').count(),1);
    await page.click('#questions summary');
    await fit();
    await page.selectOption('#pick','all');
    assert.equal(await page.locator('#questions details').count(),75);
    const download=page.waitForEvent('download');
    await page.click('#export');
    const csv=await readFile(await (await download).path(),'utf8');
    assert.ok(!csv.includes('private-'));
    assert.equal(csv.split('\r\n').length,103);
    await page.click('#clear');
    assert.equal(await page.locator('#rows tr').count(),0);
    assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before);
    console.log('PASS',width,'replay, seek, pause, restore, teacher counts, invalid record, CSV, no persistence');
});
