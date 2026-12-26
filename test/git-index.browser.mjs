// SPDX-License-Identifier: MPL-2.0
// Run with npx playwright install chromium, or CHROMIUM_PATH=/path/to/chromium.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const countApplied = JSON.parse(await readFile('docs/talk-lessons/index.json','utf8')).lessons.length - 15;
const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
try {
    for (const width of [320, 390, 1024]) {
        const page = await browser.newPage({viewport:{width,height:844},colorScheme:width===390?"dark":"light", reducedMotion:'reduce'});
        const errors=[];page.on('pageerror',error=>errors.push(error.message));
        await page.route('http://guide.test/**', async route => {
            const filename = path.resolve('docs','.'+new URL(route.request().url()).pathname);
            const data = await readFile(filename).catch(()=>null);
            const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.gif':'image/gif','.png':'image/png','.svg':'image/svg+xml','.js':'text/javascript','.mp4':'video/mp4'};
            await route.fulfill(data ? {body:data,contentType:mime[path.extname(filename)]||'application/octet-stream'} : {status:404});
        });
        for (const prefix of ['talk-lessons/', '']) {
            await page.goto('http://guide.test/'+prefix+'index.html');
            assert.equal(await page.locator('.choice').count(),3);
            assert.equal(await page.locator('.modes, header a[href*="talk-lessons/"]').count(),0);
            assert.equal(await page.locator('article,.git-card').count(),0);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        }
        await page.locator('.choice[href="local.html"]').click();
        assert.equal(new URL(page.url()).pathname,'/local.html');
        assert.equal(await page.locator('.git-card').count(),40);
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
        await page.emulateMedia({reducedMotion:'no-preference'});
        assert.equal(await first.locator('img').isVisible(),true);
        assert.equal(await first.locator('canvas').isVisible(),false);
        await first.locator('ol').waitFor({state:'hidden'});
        assert.match(await first.locator('img').getAttribute('src'),/\.gif$/);
        await page.context().route('https://kubohiroya.github.io/**', route => route.fulfill({body:'Editor'}));
        const opened = page.waitForEvent('popup');
        await first.locator('.git-gif').press('Enter');
        const editor = await opened;
        assert.match(new URL(editor.url()).searchParams.get('project_url'), /git-repository-4\.0\.sb3$/);
        await editor.close();
        await first.locator('.git-details').press('Enter');
        await page.waitForURL('**/talk-lessons/local.html#chapter-01');
        for (const [file,count,start] of [['local.html',10,'01'],['github.html',5,'11'],['applied.html',countApplied,'16']]) {
            await page.goto('http://guide.test/'+file);
            assert.equal(await page.locator('.git-card').count(),count*4);
            if (count) {
                assert.equal(await page.locator('.git-number').first().textContent(),start);
                for (const radio of await page.locator('.git-routes input').all()) {
                    await radio.check();
                    assert.equal(await page.locator('.git-grid:visible').count(),1);
                    assert.equal(await page.locator('.git-grid:visible .git-card').count(),count);
                    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
                }
            }
            assert.equal(await page.locator('.modes').count(),0);
            if (!count) continue;
            const read = page.locator('.git-grid:visible .git-details').first();
            assert.equal(await read.textContent(),'会話と解説を読む');
            await read.click();
            await page.waitForURL('**/talk-lessons/'+file+'#chapter-'+start);
            assert.equal(await page.locator('.modes').count(),0);
            assert.equal(new URL(page.url()).pathname,'/talk-lessons/'+file);
            assert.equal(await page.locator('article[id^="chapter-"]').count(),count);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
            const walks = page.locator('article .walkthrough');
            assert.equal(await walks.count(), count);
            const walk = walks.first();
            const frames = walk.locator('.frames button');
            await frames.last().focus();
            await page.keyboard.press('Enter');
            assert.equal(await walk.getAttribute('data-step'), '2');
            assert.equal(await frames.last().getAttribute('aria-pressed'), 'true');
            await walk.getByRole('button', {name: 'もう一度再生'}).click();
            await walk.getByRole('button', {name: '一時停止'}).click();
            assert.equal(await walk.getAttribute('data-step'), '0');
            if (width === 320) {
                await page.emulateMedia({reducedMotion:'reduce'});
                await frames.nth(1).click();
                assert.equal(await walk.locator('.reveal').first().evaluate(el=>getComputedStyle(el).transitionDuration), '0s');
            }
            if (width === 1024) {
                await page.locator('.still img').evaluateAll(images => {
                    for (const image of images) image.loading = 'eager';
                });
                await page.waitForFunction(() => Array.from(document.querySelectorAll('.still img'))
                    .every(image => image.complete && image.naturalWidth > 0), null, {timeout:10000});
                assert.equal(await page.locator('.still img:not([alt])').count(), 0);
                if (file === 'local.html') {
                    const video = page.locator('#first-save video');
                    assert.equal(await video.getAttribute('src'), '../examples/first-save.mp4');
                    assert.ok(await video.evaluate(el => el.controls && !el.autoplay));
                }
                if (file === 'applied.html') {
                    assert.equal(await page.locator('article a[href^="../solo-review.html#"]').count(), 3);
                }
            }
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
            await page.locator('article:target .chapter-links a[data-catalog]').click();
            assert.equal(new URL(page.url()).pathname,'/'+file);
            await page.locator('.git-card:target').waitFor();
            await page.goto('http://guide.test/talk-lessons/index.html');
            await page.locator('.choice[href="'+file+'"]').click();
            // The browser scrolls once before the hashchange handler chooses the final alignment.
            await page.evaluate(() => {
                window.addEventListener('hashchange', () => { window.changedHash = location.hash; }, {once: true});
            });
            await page.locator('.lesson-list a').first().click();
            await page.waitForFunction(hash => window.changedHash === hash, '#chapter-' + start);
            // A long, expanded chapter must land on its heading, not halfway down its transcript.
            const chapter = page.locator('#chapter-'+start);
            const heading = await chapter.locator('h2').boundingBox();
            assert.ok(heading.y >= 0 && heading.y + heading.height <= page.viewportSize().height,
                file+' heading at '+heading.y+'px on '+width+'px viewport');
            const transcript = chapter.locator('details.transcript');
            await transcript.locator('summary').click();
            assert.equal(await transcript.evaluate(el=>el.open),false);
            const line = transcript.locator('li[id]').first();
            const lineId = await line.getAttribute('id');
            await page.goto(new URL('#' + lineId, page.url()).href);
            await line.waitFor({state:'visible'});
            const box = await line.boundingBox();
            assert.ok(Math.abs(box.y+box.height/2-page.viewportSize().height/2)<60, file+' line centered');
        }
        await page.goto('http://guide.test/talk-lessons/applied.html');
        assert.equal(await page.locator('[data-planned] li').count(),10-countApplied);
        assert.equal(await page.locator('[data-planned] a').count(),0);
        await page.locator('.start summary').evaluate(el=>el.parentNode.open=true);
        await page.locator('a[href$="practice-guide.html#applied"]').first().click();
        assert.equal(new URL(page.url()).hash,'#applied');
        const preparation = page.locator('#applied');
        await preparation.getByText('途中参加の人と先生へ', {exact:true}).click();
        const chapters = preparation.locator('a[href^="talk-lessons/applied.html#chapter-"]');
        assert.equal(await chapters.count(),countApplied);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        if (countApplied) {
            await chapters.last().click();
            assert.equal(new URL(page.url()).hash,'#chapter-'+(15+countApplied));
            await page.locator('article:target').waitFor();
            await page.locator('#work-'+(15+countApplied)+' a[href="../practice-guide.html#applied"]').click();
            assert.equal(new URL(page.url()).hash,'#applied');
            await preparation.waitFor();
        }
        await page.goto('http://guide.test/practice-guide.html');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.deepEqual(errors,[]);
        await page.close();
        console.log('PASS',width,'px: static reduced-motion canvas/captions, keyboard link, normal-motion GIF, route, layout');
    }
} finally {await browser.close();}
