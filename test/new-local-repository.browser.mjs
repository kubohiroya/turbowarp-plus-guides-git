// SPDX-License-Identifier: MPL-2.0
// Uses an isolated Chromium browser's private OPFS, no authentication or remote writes.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'],...(process.env.E2E_PROXY?{proxy:{server:process.env.E2E_PROXY}}:{})});
try{
 const context=await browser.newContext({ignoreHTTPSErrors:process.env.E2E_IGNORE_CERT==='1',viewport:{width:1440,height:900},locale:'ja-JP'});
 const page=await context.newPage();
 await page.goto('https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>window.vm?.runtime?.getTargetForStage(),{},{timeout:90000});
 await page.getByText('ファイル',{exact:true}).first().click();
 await page.getByText('新しいプロジェクトを作成…',{exact:true}).click();
 await page.getByText('ブラウザー内のプロジェクトフォルダ（Git 有効化）',{exact:true}).click();
 await page.locator('input[name=title]').fill('git-course-acceptance');
 await page.getByRole('button',{name:'作成',exact:true}).click();
 let result=[];
 for(let i=0;i<60;i++){result=await page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory(),base=await root.getDirectoryHandle('turbowarp-plus'),projects=await base.getDirectoryHandle('projects');const out=[];
  for await(const [name,dir] of projects.entries()){if(dir.kind!=='directory')continue;
   const entries=[];for await(const [e] of dir.entries())entries.push(e);
   try { const g=await dir.getDirectoryHandle('.git');const gitFiles=[];for await(const [entry] of g.entries())gitFiles.push(entry);entries.push(...gitFiles.map(e=>'.git/'+e)); const head=await(await(await g.getFileHandle('HEAD')).getFile()).text();
   const refs=[];try{let heads=await(await g.getDirectoryHandle('refs')).getDirectoryHandle('heads');for await(const [ref] of heads.entries())refs.push(ref);}catch(e){if(e.name!=='NotFoundError')throw e;}
   let config='';try{config=await(await(await g.getFileHandle('config')).getFile()).text();}catch(e){if(e.name!=='NotFoundError')throw e;}
   const gitEntries=[];for await(const [entry] of g.entries())gitEntries.push(entry);
   const project=JSON.parse(await(await(await dir.getFileHandle('project.source.json')).getFile()).text());
   out.push({head:head.trim(),refs,gitEntries,remote:/\[remote\s/.test(config),targets:project.targets.length});}catch(e){if(e.name!=='NotFoundError')throw e;out.push({name,entries,error:e.message});}
  }return out;
 });if(result.some(x=>x.head))break;await page.waitForTimeout(1000);}
 console.log('OPFS',JSON.stringify(result));assert.equal(result.length,1);assert.equal(result[0].head,'ref: refs/heads/main');assert.deepEqual(result[0].refs,[]);assert.equal(result[0].remote,false);assert.ok(result[0].targets>0);
 console.log('PASS NEW LOCAL REPOSITORY: unborn main, project source stored, no remotes');
}finally{await browser.close();}
