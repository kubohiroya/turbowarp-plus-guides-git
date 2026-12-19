// SPDX-License-Identifier: MPL-2.0
// Run with npx playwright install chromium, or CHROMIUM_PATH=/path/to/chromium.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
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
        assert.equal(await page.locator('.git-card').count(),60);
        const first=page.locator('.git-card').nth(0);
        await first.scrollIntoViewIfNeeded();
        await first.locator('img').waitFor({state:'visible'});
        await page.waitForFunction(()=>document.querySelector('.git-card img').naturalWidth===640);
        assert.equal(await first.locator('.git-play').innerText(),'再生');
        assert.match(await first.locator('img').getAttribute('src'),/^blob:/);
        await first.locator('[data-frame="1"]').click();
        await first.locator('[data-frame="1"]').press('ArrowRight');
        assert.equal(await first.locator('[data-frame="2"]').getAttribute('aria-pressed'),'true');
        await first.locator('.git-play').click();
        assert.equal(await first.locator('.git-play').innerText(),'一時停止');
        const second=page.locator('.git-card').nth(1);
        await second.locator('.git-play').click();
        assert.equal(await first.locator('.git-play').innerText(),'再生');
        assert.equal(await second.locator('.git-play').innerText(),'一時停止');
        await second.locator('.git-play').click();
        assert.equal(await second.locator('.git-play').innerText(),'再生');
        await page.locator('.git-routes input').nth(1).check();
        assert.equal(await page.locator('.git-grid:visible').count(),1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        await page.goto('http://guide.test/practice-guide.html');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.deepEqual(errors,[]);
        await page.close();
        console.log('PASS',width,'px: static, keyboard, one-at-a-time play, stop, navigation, reduced motion, layout');
    }
} finally {await browser.close();}
