// SPDX-License-Identifier: MPL-2.0
// Optional live integration test: npx playwright install chromium && node test/diff.browser.mjs
// Uses an independent temporary copy of the ZIP and writes no remote repository.
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, readFile, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {unzipSync} from 'fflate';
const root=await mkdtemp(path.join(tmpdir(),'git-diff-e2e-'));
const archive=unzipSync(await readFile(new URL('../docs/examples/practice-repositories.zip',import.meta.url)));
for(const [name,data] of Object.entries(archive)){if(!name.startsWith('04-history/'))continue;const filename=path.join(root,name);if(name.endsWith('/'))await mkdir(filename,{recursive:true});else{await mkdir(path.dirname(filename),{recursive:true});await writeFile(filename,data);}}
const dir=path.join(root,'04-history');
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
await editor.evaluate(()=>{const vm=window.vm;const t=vm.runtime.targets.find(t=>t.isOriginal&&t.getName()==='講座：星集め');vm.setEditingTarget(t.id);const call=Object.values(t.blocks._blocks).find(b=>b.opcode==='procedures_call');const id=Object.values(call.inputs)[1].block;vm.blockListener({type:'change',blockId:id,element:'field',name:'NUM',newValue:'50'});vm.setEditingTarget(vm.runtime.getTargetForStage().id);vm.renameCostume(0,'夕方の背景');vm.setEditingTarget(t.id);});
assert.equal(git('status','--short'),'');assert.equal(git('rev-parse','HEAD'),current);
await editor.getByText('File',{exact:true}).click();await editor.getByRole('button',{name:'Save Project',exact:true}).click();
for(let i=0;i<40&&!git('status','--short');i++)await editor.waitForTimeout(500);
assert.match(git('status','--short'),/M project.source.json/);assert.equal(git('rev-parse','HEAD'),current);
const branch=editor.getByRole('button',{name:'Branch: main',exact:true});await branch.click();if(await editor.getByRole('menuitem',{name:'Open Local Git'}).isVisible())await editor.getByRole('menuitem',{name:'Open Local Git'}).click();await editor.getByRole('tab',{name:'Local Git',exact:true}).click();
const panel=editor.locator('.twgit-panel');const commit=panel.getByRole('button',{name:'Commit',exact:true});if(await commit.getAttribute('aria-expanded')!=='true')await commit.click();
const changes=panel.getByRole('region',{name:'Changes by project element'});await changes.getByText('List by file',{exact:true}).click();
const pane=panel.getByRole('region',{name:'Commit',exact:true});await pane.getByRole('button',{name:/^project\.source\.json/}).click();console.log('DIFF',await pane.innerText());
const old=JSON.parse(git('show','HEAD:project.source.json'));const now=JSON.parse(await readFile(path.join(dir,'project.source.json'),'utf8'));
const values=p=>{const b=Object.values(p.targets.find(t=>!t.isStage).blocks).find(b=>b.opcode==='procedures_call');return JSON.parse(b.mutation.argumentids).map(id=>Number(b.inputs[id][1][1]));};
assert.deepEqual(values(old),[6,60]);assert.deepEqual(values(now),[6,50]);assert.equal(now.targets.find(t=>t.isStage).costumes[0].name,'夕方の背景');
await editor.evaluate(()=>window.vm.runtime.startHats('event_whenkeypressed',{KEY_OPTION:'g'}));await editor.waitForFunction(()=>{const t=window.vm.runtime.targets.find(t=>t.isOriginal&&t.getName()==='講座：星集め');const v=name=>Number(Object.values(t.variables).find(v=>v.name===name)?.value);return v('表示した数')===6&&v('最後の間隔')===50;},{},{timeout:15000});assert.equal(git('rev-parse','HEAD'),current);console.log('DIFF PASS');
}catch(e){if(editor){console.log('FAIL BODY',await editor.evaluate(()=>document.body.innerText.slice(0,3500)).catch(()=>''));if(process.env.E2E_SCREENSHOT)await editor.screenshot({path:process.env.E2E_SCREENSHOT}).catch(()=>{});}throw e;}
finally{await browser.close();await rm(root,{recursive:true,force:true});}
