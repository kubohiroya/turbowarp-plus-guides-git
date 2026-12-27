// SPDX-License-Identifier: MPL-2.0
// Run with node test/practice-sheets.browser.mjs after the lesson pages exist.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH});
try {
    const context = await browser.newContext({reducedMotion: 'reduce'});
    await context.route(/^https?:/, route => route.abort());
    const page = await context.newPage();
    const guide = new URL('../docs/practice-guide.html', import.meta.url);
    await page.goto(guide.href);
    for (const file of ['solo-review.html', 'teacher-guide.html']) {
        assert.ok(await page.locator('a[href="' + file + '"]').count(), file);
    }
    const units=JSON.parse((await readFile('docs/progress-units.js','utf8')).split(' = ')[1].trim().slice(0,-1));
    for (const file of ['practice-guide.html','solo-review.html', 'teacher-guide.html']) {
        await page.goto(new URL(file, guide).href);
        if(file!=='solo-review.html'){
            const cards=page.locator('#practice-map li');
            assert.equal(await cards.count(),25);
            assert.deepEqual(await cards.locator('a:first-child').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),
                units.map(u=>u.exercise));
            if(file==='teacher-guide.html')assert.equal(await cards.locator('p').count(),25);
            else assert.equal(await cards.locator('a[href^="progress.html#lesson-"]').count(),25);
        }
        for (const href of await page.locator(file==='practice-guide.html'?'#practice-map a:not(li a)':'a:not(#practice-map li a)').evaluateAll(links => links.map(a => a.href))) {
            const url = new URL(href);
            if (url.protocol !== 'file:') continue;
            const content = await readFile(url, 'utf8');
            if (url.hash) assert.ok(content.includes('id="' + url.hash.slice(1) + '"'), href);
        }
        if(file==='practice-guide.html'){
            for(const summary of await page.locator('#practice-map summary').all())await summary.click();
            for(const width of [320,390,1024]){
                await page.setViewportSize({width,height:800});
                assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,file);
            }
            console.log(file,'OK');
            continue;
        }
        assert.equal(await page.locator('form').count(), 0);
        assert.ok(await page.getByRole('textbox', {name: /.+/}).count());
        for (const detail of await page.locator('details').all()) {
            assert.equal(await detail.getAttribute('open'), null);
            await detail.locator('summary').press('Enter');
            assert.notEqual(await detail.getAttribute('open'), null);
        }
        for (const width of [320, 390, 700, 1024]) {
            await page.setViewportSize({width, height: 820});
            await page.emulateMedia({colorScheme: width <= 390 ? 'dark' : 'light'});
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, file);
        }
        if (file === 'solo-review.html') {
            const retry = page.locator('.retry');
            const match = page.locator('.match');
            assert.ok(!await retry.isVisible() && !await match.isVisible());
            await page.getByRole('radio', {name: '取り込んでよい'}).press('Space');
            assert.ok(await retry.isVisible() && !await match.isVisible());
            await page.keyboard.press('ArrowRight');
            assert.ok(!await retry.isVisible() && await match.isVisible());
            assert.equal(await page.locator('.box.opened').count(), 2);
            assert.equal(await page.locator('.box:not(.opened)').count(), 1);
        } else {
            await page.emulateMedia({media: 'print', colorScheme: 'dark'});
            assert.equal(await page.locator('#record').evaluate(el => getComputedStyle(el).breakBefore), 'page');
            assert.equal(await page.locator('#record').getByRole('textbox').count(), 7);
            assert.ok(await page.locator('.no-print').isHidden());
        }
        console.log(file, 'OK');
    }
} finally {
    await browser.close();
}
