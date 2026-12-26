// SPDX-License-Identifier: MPL-2.0
// Optional live integration test, no account or remote writes.
// npx playwright install chromium && node test/recovery.browser.mjs
// CHROMIUM_PATH and E2E_PROXY are optional. E2E_IGNORE_CERT=1 is for isolated test proxy only.
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, readFile, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {unzipSync} from 'fflate';
const root=await mkdtemp(path.join(tmpdir(),'git-recovery-e2e-'));
const fixture=process.env.E2E_FIXTURE??'07-recovery';
assert.ok(['01-history','07-recovery'].includes(fixture));
const latestValue=fixture==='01-history'?[6,60]:[6,50];
const pastValue=fixture==='01-history'?[5,60]:[6,60];
const archive=unzipSync(await readFile(new URL('../docs/examples/practice-repositories.zip',import.meta.url)));
for(const [name,data] of Object.entries(archive)){if(!name.startsWith(fixture+'/'))continue;const filename=path.join(root,name);if(name.endsWith('/'))await mkdir(filename,{recursive:true});else{await mkdir(path.dirname(filename),{recursive:true});await writeFile(filename,data);}}
const dir=path.join(root,fixture);
const git=(...args)=>execFileSync('git',['--no-optional-locks','-C',dir,...args],{encoding:'utf8'}).trim();
const past=git('rev-parse','HEAD^');
const outside=process.env.E2E_OUTSIDE_NOTE==='1';
if(outside){
 await writeFile(path.join(dir,'teacher-note.txt'),'Independent note: keep this file.\n');
 git('add','teacher-note.txt');git('-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null','commit','-m','D: independent note');
}
const current=git('rev-parse','HEAD');
const launch={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--enable-experimental-web-platform-features'],...(process.env.E2E_PROXY?{proxy:{server:process.env.E2E_PROXY}}:{})};
const browser=await chromium.launch(launch);
let editor;
try {
const context=await browser.newContext({hasTouch:process.env.E2E_TOUCH==='1',ignoreHTTPSErrors:process.env.E2E_IGNORE_CERT==='1',viewport:{width:1280,height:900}});
await context.addInitScript(()=>{if(window.parent!==window || typeof FileSystemFileHandle==='undefined')return;window.showDirectoryPicker=async()=>window.testDirectory;for(const type of ['dragenter','dragover','drop'])window.addEventListener(type,async e=>{if(window.testDirectory)return;e.preventDefault();e.stopImmediatePropagation();if(type==='drop')window.testDirectory=await e.dataTransfer.items[0].getAsFileSystemHandle();},true);});
const page=await context.newPage();await page.goto('https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=en&twPlusStandardLayout=1',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForFunction(()=>window.vm?.runtime?.getTargetForStage(),{},{timeout:90000});
await page.getByText('File',{exact:true}).click();await page.getByRole('button',{name:'Open from Another Location',exact:true}).click();
const popup=context.waitForEvent('page');await page.getByRole('button',{name:'Open Folder…',exact:true}).click();editor=await popup;
const choose=editor.getByRole('dialog').getByRole('button',{name:'Choose a folder',exact:true});await choose.waitFor({timeout:30000});
const cdp=await context.newCDPSession(editor);
for(const type of ['dragEnter','dragOver','drop'])await cdp.send('Input.dispatchDragEvent',{type,x:100,y:100,data:{items:[],files:[dir],dragOperationsMask:1}});
await editor.waitForFunction(()=>window.testDirectory?.kind==='directory',{},{timeout:15000});await choose.click();
await editor.waitForFunction(()=>window.vm?.runtime?.targets?.some(t=>t.getName()==='講座：星集め'),{},{timeout:60000});
await editor.getByRole('button',{name:'Branch: main',exact:true}).waitFor({timeout:60000});
console.log('OPEN FOLDER + BRANCH OK',git('log','--oneline','-3'));
const vmCount=()=>{const blocks=window.vm.runtime.targets.find(t=>t.getName()==='講座：星集め').blocks._blocks;const call=Object.values(blocks).find(b=>b.opcode==='procedures_call');return Object.values(call.inputs).map(i=>Number(blocks[i.block].fields.NUM.value));};
const run=async(p,expected)=>{await p.evaluate(()=>window.vm.runtime.startHats('event_whenkeypressed',{KEY_OPTION:'g'}));await p.waitForFunction(([n,interval])=>{const t=window.vm.runtime.targets.find(t=>t.isOriginal&&t.getName()==='講座：星集め');const vals=Object.values(t.variables);const v=name=>Number(vals.find(v=>v.name===name)?.value);return v('表示した数')===n&&v('最後の個数')===n&&v('最後の間隔')===interval;},expected,{timeout:10000});console.log('VM EXECUTED',expected);};
assert.deepEqual(await editor.evaluate(vmCount),latestValue);console.log('CURRENT VM',latestValue);
const originalSource=await readFile(path.join(dir,'project.source.json'));
const originalRefs=git('show-ref');
await run(editor,latestValue);await editor.evaluate(()=>window.vm.stopAll());
// Open past version first; verify that it does not change the current project.
const views=editor.getByRole('toolbar',{name:'Drawer views'});await views.getByRole('button',{name:'Git history',exact:true}).click();
const history=editor.locator('.twgit-history-view');
await history.getByRole('button',{name:fixture==='01-history'?/^B: 星6個/:/^C: 星6個/}).waitFor({timeout:45000});
const actions=history.getByRole('button',{name:fixture==='01-history'?/^Actions: A: 星5個/:/^Actions: B: 星6個/});
await actions.click();await history.getByRole('menuitem',{name:'Open This Version'}).click();
const preview=editor.getByRole('dialog',{name:'Project version · '+past.slice(0,12)});await preview.waitFor({timeout:20000});const frame=await (await preview.locator('iframe').elementHandle()).contentFrame();
await frame.waitForFunction(()=>window.vm?.runtime?.targets?.some(t=>t.getName()==='講座：星集め'),{},{timeout:30000});
assert.deepEqual(await frame.evaluate(vmCount),pastValue);console.log('PREVIEW VM',pastValue);
// Actual stage controls and keyboard input, not a direct call to runtime.startHats.
const go=frame.getByTitle('Go',{exact:true}).first();await go.waitFor({timeout:20000});
if(process.env.E2E_TOUCH==='1')await go.tap();else await go.click();
await frame.locator('canvas').first().click();await editor.keyboard.press('g');
await frame.waitForFunction(([n,interval])=>{const t=window.vm.runtime.targets.find(t=>t.isOriginal&&t.getName()==='講座：星集め');const v=name=>Number(Object.values(t.variables).find(v=>v.name===name)?.value);return v('表示した数')===n&&v('最後の個数')===n&&v('最後の間隔')===interval;},pastValue,{timeout:15000});
console.log('PREVIEW REAL INPUT PASS',pastValue);
assert.equal(await frame.getByText('This project is being edited in another tab.',{exact:false}).count(),0);
const stop=frame.getByTitle('Stop',{exact:true}).first();if(await stop.isVisible()){await stop.click();console.log('PREVIEW STOP CLICK');}
assert.deepEqual(await editor.evaluate(vmCount),latestValue);assert.equal(git('rev-parse','HEAD'),current);assert.equal(git('show-ref'),originalRefs);assert.deepEqual(await readFile(path.join(dir,'project.source.json')),originalSource);assert.equal(git('status','--short'),'');console.log('PREVIEW DID NOT ALTER CURRENT');
await preview.getByRole('button',{name:'Close',exact:true}).click();
await actions.click();await history.getByRole('menuitem',{name:'Restore This Version…'}).click();
const confirmation=editor.getByRole('dialog',{name:'Restore This Version…'});
await confirmation.waitFor({timeout:10000}).catch(()=>{});if(!await confirmation.isVisible()){console.log('RESTORE GUARD',await history.innerText());throw Error('restore confirmation did not appear');}
await confirmation.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(git('rev-parse','HEAD'),current);
await actions.click();await history.getByRole('menuitem',{name:'Restore This Version…'}).click();await confirmation.getByRole('button',{name:'Restore and Record',exact:true}).click();
for(let i=0;i<60&&git('rev-parse','HEAD')===current;i++)await editor.waitForTimeout(500);
assert.equal(git('rev-parse','HEAD^'),current);if(outside){assert.equal(git('diff',past,'HEAD','--','project.source.json','assets','embedded-extensions.json','sb3-source.json'),'');assert.equal(git('show','HEAD:teacher-note.txt'),'Independent note: keep this file.');assert.equal(git('diff',current,'HEAD','--','teacher-note.txt'),'');}else assert.equal(git('diff',past,'HEAD'),'');console.log('RESTORE COMMIT OK',git('log','--oneline','-4'));
await editor.waitForTimeout(3000);
console.log('POST RESTORE STATUS',await editor.locator('[data-project-folder-status]').innerText().catch(()=>''));
const reload=editor.getByRole('button',{name:'Reload Whole Project',exact:true});
if(await reload.isVisible()){await reload.click();await editor.waitForTimeout(2000);}
console.log('POST RESTORE VM',await editor.evaluate(vmCount));
assert.deepEqual(await editor.evaluate(vmCount),pastValue);await run(editor,pastValue);console.log('RECOVERY PASS',fixture);
if (fixture === '07-recovery') {
    const lab = await context.newPage();
    await lab.route(/^https?:/, route => route.abort());
    await lab.goto(new URL('../docs/star-lab.html#practice', import.meta.url).href);
    await lab.locator('#original').setInputFiles({
        name: 'project.source.json', mimeType: 'application/json',
        buffer: Buffer.from(archive[fixture + '/project.source.json'])
    });
    await lab.locator('#restored').setInputFiles(path.join(dir, 'project.source.json'));
    await lab.locator('#result').filter({hasText: '数値の確認は完了'}).waitFor({timeout: 5000});
    console.log('RESTORED COPY', await lab.locator('#result').innerText());
    await lab.close();
}
 // Dirty VM must reject another restoration without changing the new HEAD.
 const restored=git('rev-parse','HEAD');const beforeDirty=await readFile(path.join(dir,'project.source.json'));
 await editor.evaluate(()=>{const vm=window.vm;vm.stopAll();const t=vm.runtime.targets.find(t=>t.isOriginal&&t.getName()==='講座：星集め');t.setXY(31,0);vm.runtime.emitProjectChanged();});
 await actions.click();await history.getByRole('menuitem',{name:'Restore This Version…'}).click();
 await history.getByRole('status').filter({hasText:/Stop the project|save or record/i}).waitFor({timeout:10000});
 assert.equal(git('rev-parse','HEAD'),restored);assert.deepEqual(await readFile(path.join(dir,'project.source.json')),beforeDirty);console.log('DIRTY RESTORE REFUSED');
}catch(e){if(editor){console.log('FAIL BODY',await editor.evaluate(()=>document.body.innerText.slice(0,3500)).catch(()=>''));if(process.env.E2E_SCREENSHOT)await editor.screenshot({path:process.env.E2E_SCREENSHOT}).catch(()=>{});}throw e;}
finally{await browser.close();await rm(root,{recursive:true,force:true});}
