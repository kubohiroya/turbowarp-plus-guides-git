// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {origin,withCourse} from './course-page.mjs';

for (const width of [320,390,1080]) {
    await withCourse(width,async page=>{
        const click=id=>page.click('#'+id);
        const select=(id,value)=>page.selectOption('#'+id,String(value));
        const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        const dot=n=>page.locator('.dot').nth(n).click();
        const state=mode=>page.evaluate(m=>gitLearning.workshop(m),mode);
        const mode=async id=>{
            await click(id);
            await page.waitForSelector('#'+id+'[aria-current]');
            await fit();
        };
        await page.goto(origin+'workshop.html#predict');
        if (width===1080) {
            const check=await page.evaluate(()=>{
                let s=gitWorkshop.start('free');
                const tape=new gitPractice.Timeline(s);
                let oldest;
                for (let i=0;i<33;i++) {
                    s=tape.record(s,'edit',{stars:i%2?8:9,space:40}).next;
                    s=tape.record(s,'commit').next;
                    if (i===2) oldest=s;
                }
                const saved=new gitPractice.Timeline(s,JSON.parse(JSON.stringify(tape)));
                const merge=gitWorkshop.start('merge');
                const conflict=new gitPractice.Timeline(merge);
                conflict.record(merge,'merge',{other:1,choices:{stars:8}});
                return {length:saved.steps.length,first:saved.seek(0),oldest,last:saved.seek(60),s,
                    before:conflict.seek(0),merge,solved:gitWorkshop.achieved(conflict.seek(1),'merge')};
            });
            assert.equal(check.length,60);
            assert.deepEqual(check.first,check.oldest);
            assert.deepEqual(check.last,check.s);
            assert.deepEqual(check.before,check.merge);
            assert.ok(check.solved);
        }
        await page.evaluate(()=>gitLearning.set(8,{quiz:'retry',task:'files'}));
        const answers=[1,0,1,0,0,1];
        const results=[[9,40,4,0],[9,40,5,0],[6,50,4,2],[8,50,4,1],[8,40,5,0],[6,50,5,0]];
        const board=()=>page.evaluate(()=>['stars','space','op-branch'].map(id=>+document.getElementById(id).value));
        for (const [i,index] of answers.entries()) {
            const before=await board();
            const guess=async j=>{
                await page.check('#answers input[value="'+j+'"]');
                await click('execute');
                await fit();
            };
            await guess(1-index);
            assert.match(await page.textContent('#verdict'),/違いました/);
            assert.equal((await state('predict')).state.correct.length,i);
            await click('compare');
            assert.deepEqual(await board(),before);
            await click('compare');
            const [stars,space,nodes,branch]=results[i];
            assert.deepEqual(await board(),[stars,space,branch]);
            assert.equal(await page.locator('.dot').count(),nodes);
            await click('retry');
            await guess(index);
            assert.match(await page.textContent('#verdict'),/予想どおり/);
            assert.ok(await page.textContent('#reason'));
            if(i===0) await page.reload();
            else await click('next-question');
        }
        await page.waitForURL(origin+'workshop.html#free');
        assert.ok((await state('predict')).passed);
        await select('stars',9);
        await click('commit');
        await dot(1);
        await click('fork');
        const final=(await state('free')).state;
        await click('rewind');
        await page.reload();
        assert.equal(await page.inputValue('#seek'),'0');
        await select('speed',700);
        await click('play');
        await page.waitForFunction(()=>document.getElementById('seek').value==='1');
        await click('play');
        await page.waitForTimeout(820);
        assert.equal(await page.inputValue('#seek'),'1');
        assert.deepEqual(await board(),[9,40,0]);
        await click('play');
        await page.waitForFunction(()=>document.getElementById('seek').value==='3');
        assert.deepEqual((await state('free')).state,final);
        await page.press('#seek','ArrowLeft');
        await click('commit');
        assert.equal(await page.getAttribute('#seek','max'),'3');
        await select('space',60);
        assert.ok(await page.isDisabled('#redo'));
        await page.reload();
        assert.deepEqual(await board(),[9,60,0]);
        await click('play');
        await mode('misplaced');
        const solve=async key=>{
            await click('check');
            assert.ok((await state(key)).passed,key);
            await fit();
        };
        await click('check');
        assert.ok(!(await state('misplaced')).passed);
        await click('fork');
        await select('op-branch',0);
        await dot(1);
        await click('op-restore');
        await solve('misplaced');
        await mode('extra');
        await click('commit');
        await click('check');
        assert.ok(!(await state('extra')).passed);
        await click('undo');
        await select('space',50);
        await click('commit');
        await solve('extra');
        await mode('rescue');
        await dot(2);
        await click('op-restore');
        await click('check');
        assert.ok(!(await state('rescue')).passed);
        await select('space',40);
        await click('commit');
        await solve('rescue');
        await page.goto(origin+'report.html');
        assert.match(await page.textContent('#practice-results'),/6 \/ 6.*✓ 達成.*✓ 達成.*✓ 達成/);
        const old=await page.evaluate(()=>gitLearning.get(8));
        assert.equal(old.quiz,'retry');
        assert.equal(old.task,'files');
        assert.equal(old.sim,false);
        await fit();
        console.log('PASS',width,'predictions, comparison, replay, alternate path, troubleshooting and progress');
    });
}
