// SPDX-License-Identifier: MPL-2.0
// Optional read-only live playtest of CLONED practice repository copies.
// node test/pr-practice.browser.mjs 50 /absolute/path/to/clone1 /absolute/path/to/clone2
// CHROMIUM_PATH and E2E_PROXY optional; E2E_IGNORE_CERT=1 only for isolated test proxy.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const interval=Number(process.argv[2]);const dirs=process.argv.slice(3);
assert.ok([50,60].includes(interval)&&dirs.length>0,'expected interval and one or more disposable clones');
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--enable-experimental-web-platform-features'],...(process.env.E2E_PROXY?{proxy:{server:process.env.E2E_PROXY}}:{})});
try {
await Promise.all(dirs.map(async dir=>{
const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8'}).trim();
assert.equal(git('remote','get-url','origin'),'https://github.com/kubohiroya/turbowarp-plus-github-test.git','only use the disposable practice repository');
const head=git('rev-parse','HEAD');if(process.env.E2E_EXPECTED_HEAD)assert.equal(head,process.env.E2E_EXPECTED_HEAD);assert.equal(git('status','--short'),'');
const context=await browser.newContext({ignoreHTTPSErrors:process.env.E2E_IGNORE_CERT==='1',viewport:{width:1280,height:900}});
try {
await context.addInitScript(()=>{if(window.parent!==window || typeof FileSystemFileHandle==='undefined')return;window.showDirectoryPicker=async()=>window.testDirectory;for(const type of ['dragenter','dragover','drop'])window.addEventListener(type,async e=>{if(window.testDirectory)return;e.preventDefault();e.stopImmediatePropagation();if(type==='drop')window.testDirectory=await e.dataTransfer.items[0].getAsFileSystemHandle();},true);});
const page=await context.newPage();await page.goto('https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=en&twPlusStandardLayout=1',{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>window.vm?.runtime?.getTargetForStage(),{},{timeout:90000});
await page.getByText('File',{exact:true}).click();await page.getByRole('button',{name:'Open from Another Location',exact:true}).click();
const popup=context.waitForEvent('page');await page.getByRole('button',{name:'Open Folder…',exact:true}).click();const editor=await popup;
const choose=editor.getByRole('dialog').getByRole('button',{name:'Choose a folder',exact:true});await choose.waitFor({timeout:30000});
const cdp=await context.newCDPSession(editor);
for(const type of ['dragEnter','dragOver','drop'])await cdp.send('Input.dispatchDragEvent',{type,x:100,y:100,data:{items:[],files:[dir],dragOperationsMask:1}});
await editor.waitForFunction(()=>window.testDirectory?.kind==='directory',{},{timeout:15000});await choose.click();await editor.waitForFunction(()=>window.vm?.runtime?.targets?.some(t=>t.getName()==='講座：星集め'),{},{timeout:60000});
const current=await editor.evaluate(()=>{const blocks=window.vm.runtime.targets.find(t=>t.getName()==='講座：星集め').blocks._blocks;const call=Object.values(blocks).find(b=>b.opcode==='procedures_call');return Object.values(call.inputs).map(i=>Number(blocks[i.block].fields.NUM.value));});assert.deepEqual(current,[6,interval]);
const go=editor.locator('[title=Go]:visible').first();
if(!await go.isVisible()){
const menu=editor.getByRole('button',{name:'Run view opening options'});
await menu.click();
await editor.getByText('Show in the drawer',{exact:true}).click();
}
await go.waitFor({timeout:20000});await go.click();await editor.locator('canvas:visible').first().click();await editor.keyboard.press('g');
await editor.waitForFunction(expected=>{const t=window.vm.runtime.targets.find(t=>t.isOriginal&&t.getName()==='講座：星集め');const v=name=>Number(Object.values(t.variables).find(v=>v.name===name)?.value);return v('表示した数')===6&&v('最後の個数')===6&&v('最後の間隔')===expected;},interval,{timeout:15000});
await editor.locator('[title=Stop]:visible').first().click();assert.equal(git('rev-parse','HEAD'),head);assert.equal(git('status','--short'),'');console.log('PUBLIC EDITOR REAL INPUT PASS',dir,head,6,interval);
}finally{await context.close();}
}));
}finally{await browser.close();}
