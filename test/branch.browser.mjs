// SPDX-License-Identifier: MPL-2.0
// Optional live integration test, no account or remote writes.
// npx playwright install chromium && node test/branch.browser.mjs
// CHROMIUM_PATH and E2E_PROXY are optional. E2E_IGNORE_CERT=1 is for isolated test proxy only.
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, readFile, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {unzipSync} from 'fflate';
const root=await mkdtemp(path.join(tmpdir(),'git-branch-e2e-'));
const create=process.env.E2E_CREATE_BRANCH==='1';
const fixture=create?'08-branch':'09-fast-forward';
const archive=unzipSync(await readFile(new URL('../docs/examples/practice-repositories.zip',import.meta.url)));
for(const [name,data] of Object.entries(archive)){if(!name.startsWith(fixture+'/'))continue;const filename=path.join(root,name);if(name.endsWith('/'))await mkdir(filename,{recursive:true});else{await mkdir(path.dirname(filename),{recursive:true});await writeFile(filename,data);}}
const dir=path.join(root,fixture);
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
assert.deepEqual(await editor.evaluate(vmCount),[6,60]);await run(editor,[6,60]);await editor.evaluate(()=>window.vm.stopAll());
const branch=name=>editor.getByRole('button',{name:'Branch: '+name,exact:true});
async function select(from,to,expected){
 await branch(from).click();
 await editor.getByRole('menu',{name:'Branches'}).getByRole('menuitemradio',{name:to,exact:true}).click();
 await branch(to).waitFor({timeout:30000});
 assert.equal(git('branch','--show-current'),to);
 const reload=editor.getByRole('button',{name:/^Reload (Whole )?Project$/});
 if(await reload.first().isVisible())await reload.first().click();
 for(let i=0;i<30;i++){if(JSON.stringify(await editor.evaluate(vmCount))===JSON.stringify(expected))break;await editor.waitForTimeout(500);}
 assert.deepEqual(await editor.evaluate(vmCount),expected);
 await run(editor,expected);await editor.evaluate(()=>window.vm.stopAll());
}
if(create){
 const views=editor.getByRole('toolbar',{name:'Drawer views'});await views.getByRole('button',{name:'Git history',exact:true}).click();
 const history=editor.locator('.twgit-history-view');const actions=history.getByRole('button',{name:/^Actions: B: 星6個/});await actions.click();
 await history.getByRole('menuitem',{name:'Create branch here…'}).click();const dialog=history.getByRole('dialog',{name:'Create branch here…'});
 await dialog.getByLabel('New branch name').fill('experiment');await dialog.getByRole('checkbox').check();
 await dialog.getByRole('button',{name:'Create Branch',exact:true}).click();await branch('experiment').waitFor({timeout:30000});
 assert.equal(git('rev-parse','experiment'),current);assert.equal(git('rev-parse','main'),current);assert.equal(git('branch','--show-current'),'experiment');
 await select('experiment','main',[6,60]);console.log('CREATE BRANCH FROM HISTORY PASS');
}else{await select('main','experiment',[6,50]);await select('experiment','main',[6,60]);}
assert.equal(git('rev-parse','HEAD'),current);assert.equal(git('status','--short'),'');console.log('BRANCH SWITCH PASS');
}catch(e){if(editor){console.log('FAIL BODY',await editor.evaluate(()=>document.body.innerText.slice(0,3500)).catch(()=>''));if(process.env.E2E_SCREENSHOT)await editor.screenshot({path:process.env.E2E_SCREENSHOT}).catch(()=>{});}throw e;}
finally{await browser.close();await rm(root,{recursive:true,force:true});}
