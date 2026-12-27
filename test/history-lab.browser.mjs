// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const site='https://history.test/';
const docs=new URL('../docs/',import.meta.url);
const keys=['branch','merge','conflict','clone','remote'];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
try {
    for (const width of [320,390,1080]) {
        const reduced=width===320;
        const p=await browser.newPage({viewport:{width,height:820},colorScheme:width===390?'dark':'light',
            reducedMotion:reduced?'reduce':'no-preference'});
        p.setDefaultTimeout(5500);
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        await p.route('**/*',route=>{
            const url=new URL(route.request().url());
            const file=new URL(url.pathname.slice(1),docs);
            if(url.origin+'/'!==site || !file.href.startsWith(docs.href))return route.abort();
            return route.fulfill({path:fileURLToPath(file)});
        });
        const fit=async()=>{
            assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,p.url());
            const clipped=await p.evaluate(()=>{
                const graph=document.getElementById('graph').getBoundingClientRect();
                return [...document.querySelectorAll('#graph button,.ref,.lane,.caption,.empty')].filter(el=>{
                    const r=el.getBoundingClientRect();
                    return r.left<graph.left || r.right>graph.right || r.top<graph.top || r.bottom>graph.bottom;
                }).map(el=>el.innerText);
            });
            assert.deepEqual(clipped,[],await p.innerText('#task'));
        };
        const state=n=>p.evaluate(n=>gitLearning.get(n),n);
        const click=async selector=>{await p.click(selector);await fit();};
        const action=id=>click('#act-'+id);
        const pick=id=>click('[data-id="'+id+'"]');
        const hint=async text=>assert.match(await p.innerText('#feedback'),text);
        const match=async (selector,pattern)=>assert.match(await p.innerText(selector),pattern);
        const active=async id=>assert.equal(await p.getAttribute('#graph [aria-pressed=true]','data-id'),id);
        const workOnRow=async id=>{
            const top=async name=>(await p.locator('[data-id="'+name+'"]').boundingBox()).y;
            assert.ok(Math.abs(await top(id)-await top('work'))<6);
        };
        const complete=async n=>{
            await match('#step',/練習完了/);
            assert.deepEqual(await state(n),{view:true,sim:true,task:'',flag:false,quiz:''});
            assert.equal(await p.getAttribute('#actions a:first-child','href'),'progress.html#lesson-'+n);
        };
        const next=async n=>{
            await click('#actions a:last-child');
            await p.waitForURL(site+'history-lab.html#'+keys[n-8]);
            await p.locator('#step').filter({hasText:'第'+n+'単元'}).waitFor();
            assert.equal((await state(n)).sim,false);
        };
        for(const route of ['local','github']){
            const hrefs=keys.slice(route==='local'?0:3,route==='local'?3:5).map(k=>'history-lab.html#'+k);
            for(const prefix of ['','talk-lessons/']){
                await p.goto(site+prefix+route+'.html');
                assert.deepEqual(await p.locator('a[href*="history-lab.html#"]').evaluateAll(as=>as.map(a=>a.href)),
                    hrefs.flatMap(h=>prefix?[site+h,site+h]:[site+h]));
                if(prefix) assert.deepEqual(await p.locator('.sim-action a[href*="history-lab.html#"]').evaluateAll(as=>as.map(a=>a.href)),
                    hrefs.map(h=>site+h));
            }
        }
        await p.goto(site+'history-lab.html#branch');
        await fit();
        assert.equal(await p.isChecked('#still'),reduced);
        await pick('A');
        await hint(/5個/);
        await p.locator('[data-id="B"]').press('Enter');
        await action('edit-main');
        await hint(/本編/);
        await action('branch');
        await match('.ref.alt',/HEAD.*experiment/);
        assert.equal(await p.locator('#graph button').count(),2);
        await action('narrow');
        await active('work');
        await pick('B');
        await match('#values',/間隔 60/);
        await pick('work');
        await match('#values',/間隔 50/);
        await action('switch-early');
        await hint(/未記録/);
        await action('commit');
        await active('D');
        await click('#back');
        await active('work');
        await action('commit');
        if(reduced){
            assert.equal(await p.evaluate(()=>document.getAnimations().length),0);
            assert.ok(await p.isDisabled('#replay'));
        }else{
            await click('#replay');
            assert.ok(await p.evaluate(()=>document.querySelector('.edge.alt').getAnimations().length));
            await click('#still');
            assert.equal(await p.evaluate(()=>document.getAnimations().length),0);
            await click('#still');
        }
        await action('main');
        await active('B');
        await action('note');
        await active('E');
        await action('switch');
        await active('D');
        await complete(8);
        await pick('E');
        await match('#note',/説明/);
        await match('.ref.alt',/HEAD/);
        await next(9);
        await action('reverse');
        await hint(/本編/);
        await action('ff');
        await active('D');
        const nodes=await p.locator('#graph button').evaluateAll(btns=>btns.map(b=>b.getBoundingClientRect().y));
        assert.equal(nodes.length,3);
        assert.equal(new Set(nodes).size,1);
        if(!reduced)assert.ok(await p.evaluate(()=>document.querySelector('[data-branch=main]').getAnimations().length));
        await action('split');
        await action('try-ff');
        await match('#result',/停止/);
        await action('replace');
        await hint(/説明/);
        await action('merge');
        await active('M');
        assert.equal(await p.locator('#graph path').count(),5);
        await pick('B');
        await hint(/一つだけ/);
        const parents=width===390?['D','E']:['E','D'];
        await pick(parents[0]);
        await pick(parents[0]);
        assert.equal((await state(9)).sim,false);
        await pick(parents[1]);
        await complete(9);
        await next(10);
        await action('merge');
        await action('eight');
        await hint(/7個/);
        assert.equal(await p.locator('.edge.pending').count(),2);
        await action('abort');
        await active('E');
        assert.equal(await p.locator('.alert').count(),0);
        assert.equal((await state(10)).sim,false);
        await action('merge');
        await action('resolve');
        await action('early');
        await hint(/未解決/);
        await action('add');
        await action('commit');
        await match('#values',/7個.*60/);
        await action('seven');
        await complete(10);
        await next(11);
        await action('zip');
        await hint(/履歴/);
        await action('clone');
        await active('3B');
        assert.equal(await p.locator('#graph button').count(),8);
        await action('origin');
        await action('shared');
        await hint(/受け渡し/);
        await action('edit');
        await workOnRow('3B');
        await match('#values',/7個/);
        await pick('0B');
        await hint(/モコ/);
        await pick('2B');
        await match('#values',/6個/);
        await action('all');
        await hint(/自動/);
        await action('alone');
        await complete(11);
        await next(12);
        await action('origin');
        await action('save');
        await workOnRow('0B');
        await action('early');
        await hint(/コミット/);
        await action('commit');
        await action('fetch-early');
        await hint(/共有先/);
        await action('push');
        await active('1C');
        if(!reduced) {
            const distance=await p.evaluate(()=>{
                const packet=document.querySelector('.packet');
                const flight=packet.getAnimations()[0];
                flight.pause();
                flight.currentTime=0;
                const top=packet.getBoundingClientRect().top;
                flight.currentTime=425;
                return packet.getBoundingClientRect().top-top;
            });
            assert.ok(distance>30 && distance<42,'push moves from the first row towards the second');
        }
        await action('pull-early');
        await hint(/取り込み/);
        await action('fetch');
        await active('2C');
        assert.equal(await p.locator('[data-id="3C"]').count(),0);
        await pick('2C');
        await hint(/作業中/);
        await pick('3B');
        await match('#values',/間隔 60/);
        await action('pull');
        await active('3C');
        await match('#values',/間隔 50/);
        await action('diverge');
        await action('stop');
        await match('#result',/停止/);
        await active('3Q');
        await action('force');
        await hint(/上書き/);
        assert.equal((await state(12)).sim,false);
        await action('consult');
        await complete(12);
        await click('#reset');
        await active('0B');
        assert.equal((await state(12)).sim,true);
        await p.click('a[data-learning]');
        await p.waitForURL(site+'progress.html#lesson-12');
        await match('#totals',/5\s*\/\s*25/);
        for(let n=8;n<=12;n++){
            await p.click('[data-lesson="'+n+'"]');
            await match('#evidence',/模擬練習は完了/);
            assert.equal(await p.getAttribute('#links a:last-child','href'),'history-lab.html#'+keys[n-8]);
        }
        await p.click('#links a:last-child');
        await p.waitForURL(site+'history-lab.html#remote');
        await active('0B');
        assert.deepEqual(errors,[]);
        await p.close();
        console.log('PASS',width,'history graph, five exercises, motion, recovery, links and progress');
    }
} finally {await browser.close();}
