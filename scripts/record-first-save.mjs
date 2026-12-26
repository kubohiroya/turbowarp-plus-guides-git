// SPDX-License-Identifier: MPL-2.0
// Optional authoring tool. Run from the repository root with Playwright and ffmpeg.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const browser = await chromium.launch({headless:true, args:['--enable-unsafe-swiftshader']});
const frames = [];
try {
    const page = await browser.newPage({locale:'ja-JP',viewport:{width:1280,height:800}});
    const url = new URL('https://kubohiroya.github.io/turbowarp-plus-editor/editor.html');
    const work = new URL('examples/star-start.sb3','https://kubohiroya.github.io/turbowarp-plus-guides-git/');
    const body = await readFile('docs/examples/star-start.sb3');
    await page.route(work.href, route => route.fulfill({body,contentType:'application/octet-stream'}));
    url.search = new URLSearchParams({lang:'ja',screen:'editor',project_url:work.href});
    await page.goto(url.href, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.vm?.runtime.targets.length>1);
    await page.waitForTimeout(1500);
    await page.evaluate(()=>{
        const label=document.createElement('div');
        label.id='save-instruction';
        label.style.cssText='position:fixed;inset:auto 0 0;z-index:2147483647;background:#182650;color:white;padding:15px;font:bold 26px/1.5 sans-serif;text-align:center;pointer-events:none';
        document.body.append(label);
        const style=document.createElement('style');
        style.textContent='[data-save-highlight]{outline:4px solid #d51447!important;outline-offset:2px!important;box-shadow:0 0 0 7px white!important;}';
        document.head.append(style);
    });
    const record = async (target, caption) => {
        await target.waitFor({state:'visible'});
        await page.waitForTimeout(400);
        const box=await target.boundingBox();
        assert.ok(box && box.y+box.height<730,caption);
        await target.evaluate((el,caption)=>{
            document.getElementById('save-instruction').textContent=caption;
            el.setAttribute('data-save-highlight','');
        },caption);
        for(let i=0;i<6;i++) frames.push(await page.screenshot());
        frames.push(...Array(27).fill(frames.at(-1)));
        await target.evaluate(el=>el.removeAttribute('data-save-highlight'));
        console.log(caption);
    };
    const button = name => page.getByRole('button',{name,exact:true}).first();
    const file = page.getByText('ファイル',{exact:true}).first();
    await record(file,'1　星集めの作品を開いて「ファイル」を選ぶ');
    await file.click();
    const copy = page.getByRole('button',{name:/^プロジェクトのコピーを保存/}).first();
    await record(copy,'2　「プロジェクトのコピーを保存…」を選ぶ');
    await copy.click();
    const dialog=page.getByRole('dialog').last();
    await dialog.locator('input:not([type=radio])').first().fill('星集めの練習');
    const git=dialog.locator('input[name="destination"][value="browser-git"]');
    await git.check();
    await record(git.locator('..'),'3　コピーに名前を付け「Git 有効化」の付いた保存先を選ぶ');
    const save=dialog.locator('button[type=submit]');
    await record(save,'4　「ブラウザー内に保存…」を押す');
    await save.click();
    const open=button('保存したコピーを開く');
    await record(open,'5　「保存したコピーを開く」で、練習する作品に切り替える');
    await open.click();
    const gitHistory=page.locator('[title="Git 履歴"]:visible').first();
    await gitHistory.waitFor();
    await page.waitForTimeout(1000);
    if(!await page.getByText(/作業中のブランチは/).first().isVisible()){
        await record(gitHistory,'6　左の「Git 履歴」を開く');
        await gitHistory.click();
    }
    await record(page.getByText(/作業中のブランチは/).first(),'「Git 履歴」が空なら準備完了。最初の記録は第2単元で作ろう');
} finally {
    await browser.close();
}
const encoder = spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','12','-i','-','-an',
    '-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-movflags','+faststart','docs/examples/first-save.mp4'],
    {stdio:['pipe','ignore','inherit']});
const finished=once(encoder,'close');
for(const frame of frames) if(!encoder.stdin.write(frame)) await once(encoder.stdin,'drain');
encoder.stdin.end();
assert.equal((await finished)[0],0);
