// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {origin, withCourse} from './course-page.mjs';

// Keep this answer key independent of the live question bank and random choice order.
const key = JSON.parse(await readFile(new URL('quiz-answers.json',import.meta.url),'utf8'));
assert.equal(Object.keys(key).length,25);
await withCourse(390, async page => {
    await page.goto(origin+'progress.html');
    const attempt = async retry => page.evaluate(({key,retry}) => {
        const $ = selector => document.querySelector(selector);
        const log = [];
        if (retry) $('#mistakes').click();
        for (const {n,unit} of gitUnits) {
            if (!retry) $('#rows [data-lesson="'+n+'"]').click();
            for (let i=0; i<3; i++) {
                const check = (ok,msg) => {
                    if (!ok) throw new Error(unit+' Q'+(i+1)+' '+msg);
                };
                if (!retry) $('#items').children[i].click();
                else if (log.length) {
                    check(!$('#review-item').hidden, 'missing review link');
                    $('#review-item').click();
                }
                check(location.hash==='#lesson-'+n && $('#items').children[i].hasAttribute('aria-current'),'wrong question');
                const right = key[unit][i];
                const question = $('#question').textContent.trim();
                const buttons = Array.from($('#answers').children);
                const options = buttons.map(b=>b.textContent.trim());
                check(question && buttons.length===2 && options.every(Boolean) && options.includes(right) &&
                    new Set(options).size===2 && buttons.every(b=>!b.disabled),'invalid choices');
                buttons[options.findIndex(a=>(a===right)===retry)].click();
                const feedback = $('#feedback');
                const prefix = retry?'✓ 正解。':'復習に追加しました。正解は「'+right+'」。';
                check(feedback.matches(retry?'.correct':'.wrong') && feedback.textContent.startsWith(prefix),'feedback');
                const why = feedback.textContent.slice(prefix.length).split('　この単元は全問正解！')[0].trim();
                check(why && $('#answers .correct')?.textContent===right && !$('#answers button:enabled'),'missing explanation or incorrect key');
                check($('#coaching').hidden===retry,'coaching visibility');
                if(!retry)check($('#coaching').textContent.includes(options.find(o=>o!==right)) &&
                    $('#coaching a').getAttribute('href')===gitUnits[n-1].exercise,'exercise feedback');
                if(!retry)check($('#coaching .practice-tip').textContent.includes(gitCoach.prompt(n,i)),'specific prompt');
                const row = gitLearning.get(n);
                check([row.quiz,...row.followup][i]===(retry?'pass':'retry'),'wrong stored answer');
                log.push({unit,question,why});
            }
        }
        return log;
    },{key,retry});
    const verifySaved = async passed => {
        await page.reload();
        const record = await page.evaluate(()=>gitUnits.flatMap(({n})=>{
            const {quiz,followup} = gitLearning.get(n);
            return [quiz,...followup];
        }));
        assert.deepEqual(record,Array(75).fill(passed?'pass':'retry'));
        assert.equal(await page.isDisabled('#mistakes'),passed);
        assert.equal(await page.textContent('#mistakes'),'誤答を解き直す（'+(passed?0:75)+'問）');
        assert.equal(await page.getAttribute('#totals progress[aria-label="全3問に正解"]','value'),passed?'25':'0');
    };
    const wrong = await attempt(false);
    assert.equal(new Set(wrong.map(item=>item.question)).size,75);
    await verifySaved(false);
    assert.deepEqual(await attempt(true),wrong);
    await verifySaved(true);
    await page.click('details summary');
    const download = page.waitForEvent('download');
    await page.click('#export');
    const csv = await readFile(await (await download).path(),'utf8');
    assert.equal(csv.split('\r\n').filter(line=>line.endsWith('"全問正解","","正解","正解","正解"')).length,25);
    console.log('PASS 75 unique questions, wrong answers, explanations, review, corrections, reload and CSV');
});
