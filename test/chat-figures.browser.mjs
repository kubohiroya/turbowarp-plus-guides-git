// SPDX-License-Identifier: MPL-2.0
// Browser pilot, against a local SB3 and an actual Editor. Set E2E_EDITOR_URL to a
// built local Editor after pinning the new Workbench, or E2E_WORKBENCH_ROOT to
// mount the local Workbench module for a pre-release integration probe.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';

const base = new URL(process.env.E2E_EDITOR_URL || 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html');
const workbench = process.env.E2E_WORKBENCH_ROOT;
const root = new URL('../', import.meta.url);
const artifact = await readFile(new URL('docs/work/git-snapshot-4.0.sb3', root));
const local = new URL('__figure_qa__/', base);
const browser = await chromium.launch({headless:true,
    ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),
    ...(process.env.E2E_PROXY ? {proxy:{server:process.env.E2E_PROXY}} : {}),
    args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});

try {
    for (const mode of ['native', 'chat']) {
        const context = await browser.newContext({viewport:{width:1440,height:900},locale:'ja-JP',
            ignoreHTTPSErrors:process.env.E2E_IGNORE_CERT === '1'});
        try {
            const page = await context.newPage();
            await page.route(local.href + '**', async route => {
                const file = new URL(route.request().url()).pathname.split('/__figure_qa__/')[1];
                if (file === 'git-snapshot-4.0.sb3') return route.fulfill({body:artifact,contentType:'application/octet-stream'});
                assert.ok(workbench && /^[\w-]+\.js$/.test(file));
                return route.fulfill({body:await readFile(path.join(workbench,'dist',file)),contentType:'application/javascript'});
            });
            const url = new URL(base);
            url.search = new URLSearchParams({lang:'ja',autoplay:'1',screen:'editor',
                project_url:new URL('git-snapshot-4.0.sb3',local).href});
            await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000});
            const allow = page.getByRole('button',{name:/すべて有効にして実行|Enable all and run/});
            await Promise.race([
                allow.waitFor({state:'visible',timeout:60000}).then(()=>{throw new Error('Official course asked for extension authorization');}),
                page.locator('.plus-tutorial-chat:not([hidden])').waitFor({timeout:60000}),
            ]);
            await page.waitForFunction(()=>window.vm?.runtime?.kamishibaiChatPresentation?.getSnapshot(),{}, {timeout:60000});
            assert.equal(await allow.isVisible(), false, 'Official course must start without extension authorization');
            const original = page.locator('.plus-tutorial-chat:not([hidden])');
            let chat = original;
            if (mode === 'native') {
                await page.locator('.plus-tutorial-toolbar:visible, .plus-tutorial-chat:visible > header')
                    .getByRole('button',{name:'ステージ',exact:true}).click();
                await page.evaluate(()=>document.activeElement.blur());
            } else if (workbench) {
                await page.addStyleTag({content:(await readFile(path.join(workbench,'src/editor.css'),'utf8')).replace(/:global\(([^()]*)\)/g,'$1')});
                await page.evaluate(async moduleURL=>{
                    const old=document.querySelector('.plus-tutorial-chat:not([hidden])');
                    const stage=old.parentElement;
                    old.style.display='none';
                    const {mountTutorialChat}=await import(moduleURL);
                    window.figurePilotChat=mountTutorialChat(window.vm.runtime,stage,'ja',()=>{});
                    stage.querySelectorAll('.plus-tutorial-chat').item(1).id='figure-pilot-chat';
                },new URL('tutorial-chat.js',local).href);
                chat=page.locator('#figure-pilot-chat');
            }
            for (let i=0;i<3;i++) {
                const before=await page.evaluate(()=>window.vm.runtime.kamishibaiChatPresentation.getSnapshot().path);
                await page.keyboard.press('ArrowRight');
                await page.waitForFunction(before=>{const current=window.vm.runtime.kamishibaiChatPresentation.getSnapshot()?.path;return Boolean(current && current!==before)},before);
            }
            const current=()=>page.evaluate(()=>window.vm.runtime.kamishibaiChatPresentation.getSnapshot()?.path);
            const before=await current();
            assert.match(before,/feature/);
            const thumb = mode==='native' ? page.locator('[data-bubble-surface][visibility="visible"] [data-bubble-layer="figure"][visibility="visible"]')
                : chat.locator('.plus-tutorial-figure');
            await thumb.waitFor({timeout:20000});
            const spans = mode==='native' ? page.locator('[data-bubble-surface][visibility="visible"] tspan[fill="#1d4ed8"][font-weight="bold"]')
                : chat.locator('strong.plus-tutorial-inline');
            assert.equal((await spans.allTextContents()).join(''),'保存コミット');
            const modal=page.locator('dialog[data-dsl4-figure-viewer][open]');
            await thumb.click();await modal.waitFor();
            await page.waitForFunction(()=>document.querySelector('dialog[data-dsl4-figure-viewer] img')?.naturalWidth>0);
            const position = await modal.boundingBox();
            const {width, height} = page.viewportSize();
            assert.ok(position && Math.abs(position.x + position.width / 2 - width / 2) <= 3 &&
                Math.abs(position.y + position.height / 2 - height / 2) <= 3, 'Figure dialog is centered');
            await page.keyboard.press('ArrowRight');
            await page.keyboard.press('Escape');
            await modal.waitFor({state:'hidden'});
            assert.equal(await current(),before);
            assert.ok(await thumb.evaluate(el=>el === document.activeElement || el.contains(document.activeElement)), 'Escape restores thumbnail focus');
            await thumb.click();await modal.waitFor();
            await page.mouse.click(5,5);
            await modal.waitFor({state:'hidden'});
            assert.equal(await current(),before);
            assert.ok(await thumb.evaluate(el=>el === document.activeElement || el.contains(document.activeElement)), 'Backdrop close restores thumbnail focus');
            await page.evaluate(()=>document.activeElement.blur());
            await page.keyboard.press('ArrowRight');
            await page.waitForFunction(before=>{const current=window.vm.runtime.kamishibaiChatPresentation.getSnapshot()?.path;return Boolean(current && current!==before)},before);
            if (mode==='chat') assert.equal(await thumb.count(),1);
            console.log(mode+': PASS');
        } finally {await context.close();}
    }
} finally {await browser.close();}
