// SPDX-License-Identifier: MPL-2.0
// Optional live integration test: npx playwright install chromium && node test/select-commit.browser.mjs
// Uses an independent temporary copy of the ZIP and writes no remote repository.
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, readFile, mkdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {unzipSync} from 'fflate';
const root=await mkdtemp(path.join(tmpdir(),'git-select-e2e-'));
const archive=unzipSync(await readFile(new URL('../docs/examples/practice-repositories.zip',import.meta.url)));
for(const [name,data] of Object.entries(archive)){if(!name.startsWith('05-select/'))continue;const filename=path.join(root,name);if(name.endsWith('/'))await mkdir(filename,{recursive:true});else{await mkdir(path.dirname(filename),{recursive:true});await writeFile(filename,data);}}
const dir=path.join(root,'05-select');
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
const branch=editor.getByRole('button',{name:'Branch: main',exact:true});
await branch.click();
if(await editor.getByRole('menuitem',{name:'Open Local Git'}).isVisible()) await editor.getByRole('menuitem',{name:'Open Local Git'}).click();
await editor.getByRole('tab',{name:'Local Git',exact:true}).click();
const panel=editor.locator('.twgit-panel');
console.log('PANEL', await panel.innerText().catch(()=>''));
const commit=panel.getByRole('button',{name:'Commit',exact:true});
if(await commit.getAttribute('aria-expanded')!=='true') await commit.click();
const changes=panel.getByRole('region',{name:'Changes by project element'});
await changes.getByText('List by file',{exact:true}).click();
const pane=panel.getByRole('region',{name:'Commit',exact:true});
const select=pane.getByRole('checkbox',{name:'Include in commit: project.source.json',exact:true});
const draft=pane.getByRole('checkbox',{name:'Include in commit: background-draft.svg',exact:true});
await select.waitFor({timeout:45000});await draft.waitFor({timeout:45000});
const indexBefore=await readFile(path.join(dir,'.git','index'));
await select.check();await draft.uncheck();
assert.deepEqual(await readFile(path.join(dir,'.git','index')),indexBefore);
await pane.getByRole('button',{name:/^project\.source\.json/}).click();
console.log('DIFF UI', (await pane.innerText()).slice(0,2000));
await pane.getByLabel('Commit message').fill('C: spacing 50');
await pane.getByRole('button',{name:'Run commit',exact:true}).click();
for(let i=0;i<60&&git('rev-parse','HEAD')===current;i++)await editor.waitForTimeout(500);
assert.equal(git('rev-parse','HEAD^'),current);assert.equal(git('diff-tree','--no-commit-id','--name-only','-r','HEAD'),'project.source.json');
assert.match(git('status','--porcelain'),/\?\? background-draft.svg/);
console.log('SELECT COMMIT PASS',git('log','--oneline','-3'),git('status','--short'));
// The committed source references only already-tracked assets, not the unused draft.
const project=JSON.parse(git('show','HEAD:project.source.json'));
const tracked=git('ls-tree','-r','--name-only','HEAD').split('\n');
for(const t of project.targets)for(const asset of [...t.costumes,...t.sounds])assert.ok(tracked.includes('assets/'+asset.md5ext));
assert.ok(!tracked.includes('background-draft.svg'));
const codeCommit=git('rev-parse','HEAD');
await draft.waitFor({timeout:30000});await draft.check();
await pane.getByLabel('Commit message').fill('Separate background draft');await pane.getByRole('button',{name:'Run commit',exact:true}).click();
for(let i=0;i<60&&git('rev-parse','HEAD')===codeCommit;i++)await editor.waitForTimeout(500);
assert.equal(git('rev-parse','HEAD^'),codeCommit);assert.equal(git('diff-tree','--no-commit-id','--name-only','-r','HEAD'),'background-draft.svg');assert.equal(git('status','--short'),'');console.log('SEPARATE DRAFT COMMIT PASS');
}catch(e){if(editor){console.log('FAIL BODY',await editor.evaluate(()=>document.body.innerText.slice(0,3500)).catch(()=>''));if(process.env.E2E_SCREENSHOT)await editor.screenshot({path:process.env.E2E_SCREENSHOT}).catch(()=>{});}throw e;}
finally{await browser.close();await rm(root,{recursive:true,force:true});}
