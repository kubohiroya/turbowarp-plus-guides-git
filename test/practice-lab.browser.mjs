// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const origin='https://practice.test/';
const docs=new URL('../docs/',import.meta.url);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
try {
    for (const width of [320,390,1080]) {
        const page=await browser.newPage({viewport:{width,height:880},colorScheme:width===390?'dark':'light',
            reducedMotion:width===320?'reduce':'no-preference'});
        const errors=[];
        page.setDefaultTimeout(6000);
        page.on('pageerror',err=>errors.push(err.message));
        await page.route('**/*',route=>{
            const request=route.request();
            const url=new URL(request.url());
            const file=new URL(url.pathname.slice(1),docs);
            if(request.method()!=='GET')errors.push(request.method());
            if(url.origin+'/'!==origin || !file.href.startsWith(docs.href))return route.abort();
            return route.fulfill({path:fileURLToPath(file)});
        });
        const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,page.url());
        const state=n=>page.evaluate(n=>gitLearning.get(n),n);
        const click=async(...ids)=>{
            for(const id of ids){
                await page.locator('#'+id).click();
                await fit();
            }
        };
        const check=async (id,pattern)=>assert.match(await page.innerText('#'+id),pattern);
        const reject=async (id,pattern)=>{
            await click(id);
            await check('feedback',pattern);
        };
        const choose=(id,v)=>page.selectOption('#'+id,v);
        await page.goto(origin+'practice-lab.html#start');
        const units=await page.evaluate(()=>gitUnits);
        assert.equal(units.length,25);
        assert.equal(new Set(units.map(u=>u.exercise)).size,25);
        assert.equal(await page.locator('#all option').count(),25);
        const enter=async n=>{
            const u=units[n-1];
            await choose('all',u.exercise);
            await page.waitForURL(origin+u.exercise);
            await page.locator('#lesson').filter({hasText:'第'+n+'単元'}).waitFor();
            assert.equal(await page.getAttribute('#diagram','href'),u.file+'#unit-'+u.unit);
            assert.equal((await state(n)).sim,false);
            await fit();
        };
        const complete=async n=>{
            await check('task',/練習完了/);
            const r=await state(n);
            assert.deepEqual(r,{view:true,sim:true,task:n===18&&width===390?'manual':'',flag:false,quiz:''});
            assert.equal(await page.getAttribute('#controls a:first-child','href'),'progress.html#lesson-'+n);
            assert.equal(await page.getAttribute('#controls a:last-child','href'),units[n].exercise);
        };
        const play=async (line,open)=>{
            await check('viewer',line);
            await click('forward','previous','forward');
            await check('viewer',/はい、約束します/);
            await click('forward','forward');
            await check('viewer',/浜辺/);
            assert.match(await page.getAttribute('#viewer .person','alt'),open?/煙/:/閉じた/);
            assert.ok(await page.evaluate(async()=>{
                await Promise.all([...document.querySelectorAll('#viewer img')].map(i=>i.decode()));
                return [...document.querySelectorAll('#viewer img')].every(i=>i.naturalWidth>0);
            }));
            await click('forward');
        };
        await reject('save',/別の練習/);
        await page.locator('#copy').press('Enter');
        assert.ok(await page.isDisabled('#store'));
        await page.check('input[value="0"]');
        await reject('store',/Git 有効化/);
        await page.check('input[value="4"]');
        await reject('store',/ブラウザー内/);
        await page.check('input[value="2"]');
        await click('store');
        await check('controls',/どちらのプロジェクトで作業を続けますか/);
        await click('original');
        await check('viewer',/元の作品/);
        assert.equal((await state(1)).sim,false);
        await click('retry','open','history');
        await reject('one',/コミットは別/);
        await click('zero');
        await complete(1);
        await click('reset');
        assert.equal((await state(1)).sim,true);
        await enter(13);
        await reject('local',/届きません/);
        await click('push');
        await reject('compare',/逆/);
        await choose('head','stars');
        await reject('compare',/同じ/);
        await choose('base','main');
        await click('compare');
        await reject('draft',/番号/);
        await choose('subject',{index:1});
        await reject('draft',/間隔/);
        await choose('change',{index:1});
        await reject('draft',/キー/);
        await choose('how',{index:1});
        await click('draft');
        await reject('skip',/統合/);
        assert.equal((await state(13)).sim,false);
        await click('create-pr');
        await complete(13);
        await enter(14);
        await reject('force',/失敗/);
        await click('fix');
        await reject('old',/最新/);
        await click('review');
        await reject('close-pr',/閉じるだけ/);
        await click('merge');
        await reject('test',/手元/);
        assert.equal((await state(14)).sim,false);
        await click('pull','test');
        await complete(14);
        assert.equal((await state(22)).sim,false);
        await enter(15);
        await choose('repo','other');
        await reject('check',/権限/);
        await choose('repo','team');
        await choose('access','public');
        await reject('check',/班だけ/);
        await choose('access','team');
        await choose('author','real');
        await reject('check',/作者情報/);
        await choose('author','dummy');
        await click('check','ignore');
        await reject('none',/追跡/);
        await click('tracked');
        await check('controls',/DUMMY_NOT_A_SECRET/);
        await reject('erase',/過去/);
        await click('stop');
        await reject('size',/作者名/);
        await click('credit');
        await reject('publish',/許可/);
        assert.equal((await state(15)).sim,false);
        await click('hold');
        await complete(15);
        await enter(16);
        await reject('course',/講座/);
        await click('story');
        await page.locator('.princess').evaluate(img=>img.decode());
        await play(/乙姫/,true);
        await reject('beach',/最後/);
        await click('castle');
        await play(/乙姫/,false);
        await reject('words',/箱を開けて/);
        assert.equal((await state(16)).sim,false);
        await click('both');
        await complete(16);
        if(width===390){
            await page.goto(origin+'progress.html#lesson-18');
            await click('task');
            await page.click('#links a:last-child');
        } else await enter(18);
        await page.fill('#line','テスト用の一言');
        await reject('save-line',/見本/);
        await click('fill','save-line');
        await play(/この玉手箱は、開けないでね/,true);
        await click('source');
        await reject('stage-line',/両方/);
        await click('meta','layout');
        await reject('stage-line',/画面設定/);
        await click('layout','stage-line');
        await reject('vague',/後から/);
        await click('commit');
        await reject('restore-source',/元の B/);
        await reject('view',/履歴/);
        await click('restore','source-b');
        await check('viewer',/この玉手箱は/);
        await reject('verify',/一つずつ/);
        assert.equal((await state(18)).sim,false);
        await click('copy-r');
        await check('viewer',/この箱は開けない/);
        await click('verify');
        await complete(18);
        assert.equal(await page.getAttribute('#real','href'),'story-lab.html#lines');
        assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(localStorage)),/テスト用の一言|この玉手箱/);
        await enter(21);
        await reject('direct',/試作用/);
        await click('fork');
        await choose('thought',{index:1});
        await choose('last',{index:1});
        await click('play');
        await play(/乙姫/,true);
        await check('feedback',/衣装/);
        await choose('skin',{index:1});
        await click('play');
        await play(/乙姫/,false);
        await reject('switch',/記録/);
        await click('record','play-main');
        await play(/乙姫/,true);
        await reject('finish',/二つの枝/);
        assert.equal((await state(21)).sim,false);
        await click('play-branch');
        await play(/乙姫/,false);
        await click('finish');
        await complete(21);
        await page.reload();
        await page.click('a[data-learning]');
        await page.waitForURL(origin+'progress.html#lesson-21');
        await check('totals',/7\s*\/\s*25/);
        await choose('filter','sim');
        assert.equal(await page.locator('#rows button').count(),18);
        await choose('filter','all');
        for (const u of units){
            await page.click('[data-lesson="'+u.n+'"]');
            assert.equal(await page.getAttribute('#links a:last-child','href'),u.exercise);
            if(u.n===18)assert.equal(await page.locator('#links a[href="story-lab.html#lines"]').count(),1);
        }
        if(width===1080){
            for (const file of ['local.html','github.html','applied.html']){
                for(const prefix of ['','talk-lessons/']){
                    await page.goto(origin+prefix+file);
                    for (const u of units.filter(u=>u.file===file)) {
                        const card=prefix?'#chapter-'+String(u.n).padStart(2,'0'):'#unit-'+u.unit;
                        if(prefix){
                            const trigger=page.locator(card+' .sim-action a');
                            assert.equal(await trigger.getAttribute('target'),'_blank');
                            assert.equal(await trigger.evaluate(a=>a.href),origin+u.exercise);
                            const intro=page.locator(card+' .sim-compare');
                            if([1,8,11,16].includes(u.n)){
                                assert.equal(await intro.locator('.frames button').count(),3);
                                await intro.locator('.frames button').last().click();
                                assert.equal(await intro.getAttribute('data-step'),'2');
                                await intro.locator('.play').click();
                                await intro.locator('.play').click();
                                assert.equal(await intro.getAttribute('data-step'),'0');
                            } else assert.equal(await intro.count(),0);
                        }
                        for(const url of [u.exercise,u.fileCheck].filter(Boolean)){
                            const href=await page.locator(card+' a[href$="'+url+'"]').first().evaluate(a=>a.href);
                            assert.equal(href,origin+url);
                        }
                    }
                }
            }
        }
        assert.deepEqual(errors,[]);
        console.log('PASS',width,'seven simulations, recovery, separate file checks, 25 routes and progress');
        await page.close();
    }
} finally {await browser.close();}
