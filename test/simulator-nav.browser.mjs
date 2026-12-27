// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {origin, withCourse} from './course-page.mjs';

for (const width of [320,390,1080]) {
    await withCourse(width,async page => {
        await page.goto(origin+'practice-lab.html#start');
        const units = await page.evaluate(()=>gitUnits);
        assert.equal(units.length,25);
        const active = async u => {
            await page.waitForURL(origin+u.exercise);
            await page.waitForFunction(exercise=>document.querySelector('#all')?.value===exercise,u.exercise);
            assert.equal(await page.locator('#all option').count(),25);
            const href = id=>page.getAttribute('#simulator-nav '+id,'href');
            assert.equal(await href('#previous-unit'),units[u.n-2]?.exercise ?? null);
            assert.equal(await href('#next-unit'),units[u.n]?.exercise ?? null);
            assert.equal(await href('[data-learning]'),'progress.html#lesson-'+u.n);
            assert.equal(await href('#diagram'),u.file+'#unit-'+u.unit);
            assert.equal(await href('#lesson'),'talk-lessons/'+u.file+'#chapter-'+String(u.n).padStart(2,'0'));
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,u.exercise);
        };
        for (const u of units) {
            if (u.n>1) await page.click('#next-unit');
            await active(u);
            await page.evaluate(n=>gitLearning.simulated(n),u.n);
            await page.press('#reset','Enter');
            assert.match(await page.textContent('#all option:checked'),/^✓ /);
            assert.equal(await page.evaluate(n=>gitLearning.get(n).sim,u.n),true);
            await active(u);
        }
        await page.click('#previous-unit');
        await active(units[23]);
        await page.selectOption('#all',units[18].exercise);
        await active(units[18]);
        await page.selectOption('#stage',{index:1});
        await page.click('#missing button');
        await page.click('#reset');
        assert.equal(await page.evaluate(()=>document.querySelector('#stage').selectedIndex),0);
        assert.equal(await page.textContent('#missing [role=status]'),'');
        await page.click('#lesson');
        await page.waitForURL(origin+'talk-lessons/applied.html#chapter-19');
        if (width===1080) {
            await page.goto(origin+'index.html?editor='+encodeURIComponent(origin+'editor.html'));
            const link = await page.locator('a[data-project*="git-4.0.sb3"]').first().getAttribute('href');
            const project = new URL(link).searchParams.get('project_url');
            assert.equal(new URL(project).origin+'/',origin);
            assert.match(project,/\/work\/git-4\.0\.sb3\?v=[0-9a-f]{16}$/);
        }
        console.log('PASS',width,'25 simulators, previous/next, select, reset, progress and lesson links');
    });
}
