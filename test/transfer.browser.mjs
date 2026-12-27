// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {origin,withCourse} from './course-page.mjs';

const url=origin+'transfer.html';
const current=page=>page.evaluate(()=>gitLearning.snapshot());
let file,expected;
await withCourse(1080,async page=>{
    await page.goto(origin+'remote.html#pair');
    for(const id of ['push','pr','as-moko','request'])await page.click('#'+id);
    await page.click('#back');
    await page.goto(origin+'remote.html#predict');
    await page.check('#answers input[value="1"]');
    await page.click('#execute');
    // Retain both undo and redo while moving progress to a fresh browser.
    await page.goto(origin+'workshop.html#free');
    await page.selectOption('#stars','9');
    await page.click('#commit');
    await page.click('#undo');
    await page.goto(origin+'workshop.html#predict');
    await page.check('#answers input[value="1"]');
    await page.click('#execute');
    await page.goto(url);
    await page.evaluate(()=>{
        for(let i=1;i<=25;i++){
            gitLearning.set(i,{view:true,quiz:'pass',followup:['retry','pass'],flag:i===4,
                sim:i%2===0,task:i===2?'manual':i===3?'files':''});
        }
        for(const mode of Object.keys(gitWorkshop.tasks)){
            if(!['free','predict'].includes(mode))gitLearning.saveWorkshop(mode,gitWorkshop.start(mode),mode==='merge');
        }
        localStorage.setItem('unrelated','not-in-export');
    });
    expected=await current(page);
    const download=page.waitForEvent('download',{timeout:5000});
    await page.click('#download');
    file=await readFile(await (await download).path());
    assert.deepEqual(JSON.parse(file).data,expected);
    assert.ok(!file.includes('not-in-export'));
});
for(const width of [320,390,1080])await withCourse(width,async page=>{
    await page.goto(url);
    const upload=buffer=>page.setInputFiles('#file',{name:'progress.json',mimeType:'application/json',buffer});
    const stage=async()=>{
        await upload(file);
        await page.waitForSelector('#preview');
        assert.equal(await page.isDisabled('#apply'),true);
        assert.match(await page.textContent('#summary'),/正解した問題050/);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    };
    const accept=async()=>{
        await page.check('#agree');
        await page.click('#apply');
    };
    assert.deepEqual(await current(page),{});
    await page.click('#download');
    assert.match(await page.textContent('#status'),/移行する学習記録がありません/);
    await page.evaluate(()=>gitLearning.set(1,{quiz:'retry'}));
    const old=await current(page);
    await stage();
    await page.click('#cancel');
    assert.deepEqual(await current(page),old);
    const bad=[Buffer.from('{'),Buffer.alloc(2097153)];
    for(const mutate of [
        r=>r.version=999,
        r=>r.data={},
        r=>r.data={workshop:{}},
        r=>r.data={1:{}},
        r=>r.data[1].quiz='unknown',
        r=>r.data[2].followup=['pass'],
        r=>r.data[3].secret='unexpected',
        r=>r.data.workshop.free.state.nodes[1].parents=[1],
        r=>r.data.workshop.predict.state.correct=[0,0],
        r=>r.data.workshop.predict.state.correct=[6],
        r=>r.data.workshop.free.timeline.position=4,
        r=>r.data.workshop.free.timeline.steps[1].op='unknown',
        r=>r.data.workshop.free.timeline.steps[0].arg.stars=5,
        r=>r.data.workshop.free.timeline.steps[1].selected=100,
        r=>r.data.workshop.free.timeline.first.refs[0]=999,
        r=>r.data.workshop.free.timeline.steps[0].arg.space='bad',
        r=>r.data.workshop['remote-predict'].state.correct=[6],
        r=>r.data.workshop['remote-predict'].state.correct=[0,0],
        r=>r.data.workshop['remote-pair'].timeline.future=[['merge']],
        r=>r.data.workshop['remote-pair'].timeline.future=null,
        r=>r.data.workshop['remote-pair'].timeline.future=Array(3000).fill(['fetch']),
        r=>r.data.workshop['remote-pair'].state.push(['deploy']),
        r=>r.data.workshop['remote-pair'].state.push(['actor',3])
    ]){
        const obj=JSON.parse(file);
        mutate(obj);
        bad.push(Buffer.from(JSON.stringify(obj)));
    }
    for(const invalid of bad){
        await page.evaluate(()=>document.getElementById('status').classList.remove('error'));
        await upload(invalid);
        await page.waitForSelector('#status.error');
        assert.ok(await page.isHidden('#preview'));
        assert.deepEqual(await current(page),old);
    }
    await stage();
    await accept();
    assert.deepEqual(await current(page),expected);
    await page.click('#undo');
    assert.deepEqual(await current(page),old);
    await stage();
    await page.evaluate(()=>gitLearning.set(9,{flag:true}));
    await accept();
    assert.match(await page.textContent('#status'),/別の画面/);
    assert.equal((await current(page))[9].flag,true);
    await stage();
    await accept();
    await page.reload();
    assert.deepEqual(await current(page),expected);
    assert.ok(await page.isHidden('#undo'));
    await page.goto(origin+'workshop.html#predict');
    assert.match(await page.textContent('#correct-count'),/1 \/ 6/);
    await page.goto(origin+'workshop.html#free');
    assert.equal(await page.inputValue('#seek'),'1');
    await page.click('#redo');
    assert.equal(await page.locator('.dot').count(),5);
    assert.equal(await page.inputValue('#stars'),'9');
    await page.goto(origin+'remote.html#pair');
    assert.equal(await page.textContent('#stage'),'確認待ち');
    assert.equal(await page.inputValue('#seek'),'3');
    await page.click('#redo');
    assert.equal(await page.textContent('#stage'),'修正依頼中');
    assert.equal(await page.getAttribute('#as-moko','aria-pressed'),'true');
    await page.goto(origin+'remote.html#predict');
    assert.match(await page.textContent('#correct-count'),/1 \/ 6/);
    await page.goto(url);
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
    await page.reload();
    assert.ok(await page.isDisabled('#file'));
    assert.ok(await page.isDisabled('#download'));
    console.log('PASS',width,'independent browser, JSON round trip, invalid data, stale preview, rollback, resume, blocked storage');
});
