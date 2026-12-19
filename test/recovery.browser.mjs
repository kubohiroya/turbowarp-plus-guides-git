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
const archive=unzipSync(await readFile(new URL('../docs/examples/practice-repositories.zip',import.meta.url)));
for(const [name,data] of Object.entries(archive)){if(!name.startsWith('07-recovery/'))continue;const filename=path.join(root,name);if(name.endsWith('/'))await mkdir(filename,{recursive:true});else{await mkdir(path.dirname(filename),{recursive:true});await writeFile(filename,data);}}
const dir=path.join(root,'07-recovery');
const git=(...args)=>execFileSync('git',['--no-optional-locks','-C',dir,...args],{encoding:'utf8'}).trim();
const current=git('rev-parse','HEAD'),past=git('rev-parse','HEAD^');
const launch={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--enable-experimental-web-platform-features'],...(process.env.E2E_PROXY?{proxy:{server:process.env.E2E_PROXY}}:{})};
const browser=await chromium.launch(launch);
let editor;
try {
const context=await browser.newContext({ignoreHTTPSErrors:process.env.E2E_IGNORE_CERT==='1',viewport:{width:1280,height:900}});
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
assert.deepEqual(await editor.evaluate(vmCount),[6,50]);console.log('CURRENT VM', [6,50]);
await editor.evaluate(()=>window.vm.stopAll()); // do not run the current project before restoring; run after restoration
// Open past version first; verify that it does not change the current project.
const views=editor.getByRole('toolbar',{name:'Drawer views'});await views.getByRole('button',{name:'Git history',exact:true}).click();
const history=editor.locator('.twgit-history-view');
await history.getByRole('button',{name:/^C: 星6個/}).waitFor({timeout:45000});
const actions=history.getByRole('button',{name:/^Actions: B: 星6個/});
await actions.click();await history.getByRole('menuitem',{name:'Open This Version'}).click();
const preview=editor.getByRole('dialog',{name:'Project version · '+past.slice(0,12)});await preview.waitFor({timeout:20000});const frame=await (await preview.locator('iframe').elementHandle()).contentFrame();
await frame.waitForFunction(()=>window.vm?.runtime?.targets?.some(t=>t.getName()==='講座：星集め'),{},{timeout:30000});
assert.deepEqual(await frame.evaluate(vmCount),[6,60]);console.log('PREVIEW VM',[6,60]);assert.deepEqual(await editor.evaluate(vmCount),[6,50]);assert.equal(git('rev-parse','HEAD'),current);console.log('PREVIEW DID NOT ALTER CURRENT');
await preview.getByRole('button',{name:'Close',exact:true}).click();
await actions.click();await history.getByRole('menuitem',{name:'Restore This Version…'}).click();
const confirmation=editor.getByRole('dialog',{name:'Restore This Version…'});
await confirmation.waitFor({timeout:10000}).catch(()=>{});if(!await confirmation.isVisible()){console.log('RESTORE GUARD',await history.innerText());throw Error('restore confirmation did not appear');}
await confirmation.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(git('rev-parse','HEAD'),current);
await actions.click();await history.getByRole('menuitem',{name:'Restore This Version…'}).click();await confirmation.getByRole('button',{name:'Restore and Record',exact:true}).click();
for(let i=0;i<60&&git('rev-parse','HEAD')===current;i++)await editor.waitForTimeout(500);
assert.equal(git('rev-parse','HEAD^'),current);assert.equal(git('diff',past,'HEAD'),'');console.log('RESTORE COMMIT OK',git('log','--oneline','-4'));
await editor.waitForTimeout(3000);
console.log('POST RESTORE STATUS',await editor.locator('[data-project-folder-status]').innerText().catch(()=>''));
const reload=editor.getByRole('button',{name:'Reload Whole Project',exact:true});
if(await reload.isVisible()){await reload.click();await editor.waitForTimeout(2000);}
console.log('POST RESTORE VM',await editor.evaluate(vmCount));
assert.deepEqual(await editor.evaluate(vmCount),[6,60]);await run(editor,[6,60]);console.log('RECOVERY PASS');
}catch(e){if(editor){console.log('FAIL BODY',await editor.evaluate(()=>document.body.innerText.slice(0,3500)).catch(()=>''));if(process.env.E2E_SCREENSHOT)await editor.screenshot({path:process.env.E2E_SCREENSHOT}).catch(()=>{});}throw e;}
finally{await browser.close();await rm(root,{recursive:true,force:true});}
