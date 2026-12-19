// SPDX-License-Identifier: MPL-2.0
// Optional live integration test: npx playwright install chromium && node test/first-commit.browser.mjs
// Uses an independent temporary copy of the ZIP and writes no remote repository.
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, readFile, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {unzipSync} from 'fflate';
const root=await mkdtemp(path.join(tmpdir(),'git-first-commit-e2e-'));
const archive=unzipSync(await readFile(new URL('../docs/examples/practice-repositories.zip',import.meta.url)));
for(const [name,data] of Object.entries(archive)){if(!name.startsWith('03-start/'))continue;const filename=path.join(root,name);if(name.endsWith('/'))await mkdir(filename,{recursive:true});else{await mkdir(path.dirname(filename),{recursive:true});await writeFile(filename,data);}}
const dir=path.join(root,'03-start');
const git=(...args)=>execFileSync('git',['--no-optional-locks','-C',dir,...args],{encoding:'utf8'}).trim();
assert.throws(()=>git('rev-parse','--verify','HEAD'));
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
console.log('OPEN UNBORN MAIN OK');
await editor.getByRole('tab',{name:'Local Git',exact:true}).click();
const panel=editor.locator('.twgit-panel');
const commit=panel.getByRole('button',{name:'Commit',exact:true});
if(await commit.getAttribute('aria-expanded')!=='true')await commit.click();
const pane=panel.getByRole('region',{name:'Commit',exact:true});
console.log('INITIAL COMMIT PANEL',await pane.innerText());
const readValue=()=>{const p=JSON.parse(git('show','HEAD:project.source.json'));const b=Object.values(p.targets.find(t=>!t.isStage).blocks).find(b=>b.opcode==='procedures_call');return JSON.parse(b.mutation.argumentids).map(id=>Number(b.inputs[id][1][1]));};
async function record(message,previous){
 const fileView=panel.getByRole('region',{name:'Changes by project element'}).getByText('List by file',{exact:true});
 if(previous===null){await fileView.waitFor({timeout:30000});await fileView.click();}else if(await fileView.isVisible())await fileView.click();
 const checks=pane.getByRole('checkbox',{name:/^Include in commit:/});
 if(previous===null){for(const file of git('ls-files','--others','--exclude-standard').split('\n')){
   const check=pane.getByRole('checkbox',{name:'Include in commit: '+file,exact:true});await check.waitFor({timeout:30000});await check.check();
 }}else{const changed=pane.getByRole('checkbox',{name:'Include in commit: project.source.json',exact:true});await changed.waitFor({timeout:30000});await changed.check();}
 await pane.getByLabel('Commit message').fill(message);await pane.getByRole('button',{name:'Run commit',exact:true}).click();
 for(let i=0;i<60;i++){let head;try{head=git('rev-parse','--verify','HEAD')}catch{}if(head&&head!==previous)return head;await editor.waitForTimeout(500);}
 throw Error('Commit did not create a new HEAD');
}
const first=await record('A: 5 stars',null);assert.deepEqual(readValue(),[5,60]);assert.equal(git('status','--short'),'');
await editor.evaluate(()=>{const vm=window.vm;const t=vm.runtime.targets.find(t=>t.isOriginal&&t.getName()==='講座：星集め');vm.setEditingTarget(t.id);const call=Object.values(t.blocks._blocks).find(b=>b.opcode==='procedures_call');const id=Object.values(call.inputs)[0].block;vm.blockListener({type:'change',blockId:id,element:'field',name:'NUM',newValue:'6'});});
await editor.getByText('File',{exact:true}).click();await editor.getByRole('button',{name:'Save Project',exact:true}).click();
await editor.waitForFunction(()=>document.querySelector('[data-project-folder-status]')?.textContent?.match(/saved/i),{},{timeout:15000});
assert.equal(git('rev-parse','HEAD'),first);assert.deepEqual(readValue(),[5,60]);assert.match(git('status','--short'),/M project.source.json/);
if(await commit.getAttribute('aria-expanded')!=='true')await commit.click();
const second=await record('B: 6 stars',first);assert.equal(git('rev-parse','HEAD^'),first);assert.deepEqual(readValue(),[6,60]);assert.equal(git('status','--short'),'');console.log('FIRST/SAVE/SECOND COMMIT PASS',first,second);
}catch(e){if(editor){console.log('FAIL BODY',await editor.evaluate(()=>document.body.innerText.slice(0,3500)).catch(()=>''));if(process.env.E2E_SCREENSHOT)await editor.screenshot({path:process.env.E2E_SCREENSHOT}).catch(()=>{});}throw e;}
finally{await browser.close();await rm(root,{recursive:true,force:true});}
