// SPDX-License-Identifier: MPL-2.0
// Run with npx playwright install chromium, or CHROMIUM_PATH=/path/to/chromium.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const countApplied = JSON.parse(await readFile('docs/talk-lessons/index.json','utf8')).lessons.length - 15;
const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
try {
    for (const width of [390, 1024]) {
        const page = await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
        const errors=[];page.on('pageerror',error=>errors.push(error.message));
        await page.route('http://guide.test/**', async route => {
            const filename = path.resolve('docs','.'+new URL(route.request().url()).pathname);
            const data = await readFile(filename).catch(()=>null);
            const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.gif':'image/gif','.png':'image/png','.svg':'image/svg+xml'};
            await route.fulfill(data ? {body:data,contentType:mime[path.extname(filename)]||'application/octet-stream'} : {status:404});
        });
        await page.goto('http://guide.test/talk-lessons/index.html');
        assert.equal(await page.locator('.git-card').count(),60 + 4*countApplied);
        const first=page.locator('.git-card').nth(0);
        await first.scrollIntoViewIfNeeded();
        await first.locator('canvas').waitFor({state:'visible'});
        await page.waitForFunction(()=>document.querySelector('.git-card img').naturalWidth===640);
        assert.equal(await first.locator('img').isVisible(),false);
        assert.equal(await first.locator('ol').isVisible(),true);
        assert.equal(await first.locator('ol li').count(),3);
        const still=await first.locator('canvas').evaluate(c=>c.toDataURL());
        await page.waitForTimeout(500);
        assert.equal(await first.locator('canvas').evaluate(c=>c.toDataURL()),still);
        await page.context().route('https://kubohiroya.github.io/**', route => route.fulfill({body:'Editor'}));
        const opened = page.waitForEvent('popup');
        await first.locator('.git-gif').press('Enter');
        const editor = await opened;
        assert.match(new URL(editor.url()).searchParams.get('project_url'), /git-repository-4\.0\.sb3$/);
        await editor.close();
        await first.locator('.git-details').press('Enter');
        assert.match(page.url(),/#chapter-01$/);
        await page.emulateMedia({reducedMotion:'no-preference'});
        assert.equal(await first.locator('img').isVisible(),true);
        assert.equal(await first.locator('canvas').isVisible(),false);
        await first.locator('ol').waitFor({state:'hidden'});
        assert.match(await first.locator('img').getAttribute('src'),/\.gif$/);
        await page.locator('.git-routes input').nth(1).check();
        assert.equal(await page.locator('#git-index .git-grid:visible').count(),1);
        assert.equal(await page.locator('#git-index-github .git-grid:visible').count(),1);
        assert.equal(await page.locator('#git-index .git-card').count(),40);
        assert.equal(await page.locator('#git-index-github .git-card').count(),20);
        for (const [file,count,first] of [['local.html',10,'01'],['github.html',5,'11']]) {
            await page.goto('http://guide.test/talk-lessons/'+file);
            assert.equal(await page.locator('article[id^="chapter-"]').count(),count);
            assert.equal(await page.locator('.git-card').count(),count*4);
            assert.equal(await page.locator('.git-number').first().textContent(),first);
            assert.equal(await page.locator('.git-grid:visible').count(),1);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        }
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        for (const prefix of ['', 'talk-lessons/']) {
            await page.goto('http://guide.test/'+prefix+'index.html');
            await page.locator('a[href="applied.html"]').first().click();
            assert.equal(await page.locator('article').count(), countApplied);
            assert.equal(await page.locator('[data-planned] li').count(),10-countApplied);
            assert.equal(await page.locator('[data-planned] a').count(),0);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
            await page.locator('a[href$="practice-guide.html#applied"]').first().click();
            assert.equal(new URL(page.url()).hash,'#applied');
            await page.locator('#applied').waitFor();
        }
        await page.goto('http://guide.test/practice-guide.html');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.deepEqual(errors,[]);
        await page.close();
        console.log('PASS',width,'px: static reduced-motion canvas/captions, keyboard link, normal-motion GIF, route, layout');
    }
} finally {await browser.close();}
