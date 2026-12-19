// SPDX-License-Identifier: MPL-2.0
// Optional live integration test, no account or remote writes.
// npx playwright install chromium && node test/merge-conflict.browser.mjs 09-merge
// CHROMIUM_PATH and E2E_PROXY are optional. E2E_IGNORE_CERT=1 is for isolated test proxy only.
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, readFile, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {unzipSync} from 'fflate';
const root=await mkdtemp(path.join(tmpdir(),'git-merge-e2e-'));
const scenario=process.argv[2]??'09-merge';
assert.ok(['09-fast-forward','09-merge','10-conflict'].includes(scenario));
const archive=unzipSync(await readFile(new URL('../docs/examples/practice-repositories.zip',import.meta.url)));
for(const [name,data] of Object.entries(archive)){if(!name.startsWith(scenario+'/'))continue;const filename=path.join(root,name);if(name.endsWith('/'))await mkdir(filename,{recursive:true});else{await mkdir(path.dirname(filename),{recursive:true});await writeFile(filename,data);}}
const dir=path.join(root,scenario);
const git=(...args)=>execFileSync('git',['--no-optional-locks','-C',dir,...args],{encoding:'utf8'}).trim();
const current=git('rev-parse','HEAD'),other=git('rev-parse','experiment');
const gitSafe=(...args)=>git('-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null',...args);
if(scenario==='10-conflict'){
 assert.throws(()=>gitSafe('merge','experiment'));assert.match(git('status','--short'),/UU project.source.json/);
 gitSafe('merge','--abort');assert.equal(git('rev-parse','HEAD'),current);assert.equal(git('status','--short'),'');
 assert.throws(()=>gitSafe('merge','experiment'));gitSafe('restore','--source=HEAD','--','project.source.json');gitSafe('add','project.source.json');gitSafe('commit','-m','Agree on 7 stars');
}else if(scenario==='09-fast-forward'){gitSafe('merge','--ff-only','experiment');assert.equal(git('rev-parse','HEAD'),other);}
else {gitSafe('merge','--no-edit','experiment');assert.match(await readFile(path.join(dir,'background-note.txt'),'utf8'),/夕方の空/);}
if(scenario!=='09-fast-forward'){assert.equal(git('rev-parse','HEAD^1'),current);assert.equal(git('rev-parse','HEAD^2'),other);}
assert.equal(git('status','--short'),'');assert.equal(git('branch','--show-current'),'main');const merged=git('rev-parse','HEAD');
const expected=scenario==='10-conflict'?[7,60]:[6,50];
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
assert.deepEqual(await editor.evaluate(vmCount),expected);await run(editor,expected);
assert.equal(git('rev-parse','HEAD'),merged);assert.equal(git('status','--short'),'');console.log('MERGE/CONFLICT PASS',scenario,expected,git('rev-list','--parents','-n','1','HEAD'));
}catch(e){if(editor){console.log('FAIL BODY',await editor.evaluate(()=>document.body.innerText.slice(0,3500)).catch(()=>''));if(process.env.E2E_SCREENSHOT)await editor.screenshot({path:process.env.E2E_SCREENSHOT}).catch(()=>{});}throw e;}
finally{await browser.close();await rm(root,{recursive:true,force:true});}
