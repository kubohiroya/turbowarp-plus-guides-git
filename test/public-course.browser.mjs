// SPDX-License-Identifier: MPL-2.0
// Read-only live Pages smoke test. CHROMIUM_PATH/E2E_PROXY/E2E_IGNORE_CERT optional.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read = async file=>JSON.parse(await readFile(new URL('../docs/talk-lessons/'+file,import.meta.url)));
const index=await read('index.json');
const items=index.lessons.map(x=>({id:x.id, file:x.file, project:x.project}));
items.unshift({...items[0],id:'git-complete',project:'../work/git-4.0.sb3'});
const selected=process.env.E2E_ONLY?items.filter(x=>x.id===process.env.E2E_ONLY):items;
assert.ok(selected.length);
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'],...(process.env.E2E_PROXY?{proxy:{server:process.env.E2E_PROXY}}:{})});
const results=[];
try {
 const queue=[...selected];
 const worker=async()=>{while(queue.length){
  const item=queue.shift();
  const lesson=await read(item.file);
  const first=lesson.sections[0].steps[0].text, second=lesson.sections[0].steps[1].text;
  const context=await browser.newContext({viewport:{width:1280,height:900},ignoreHTTPSErrors:process.env.E2E_IGNORE_CERT==='1'});
  const page=await context.newPage();
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  try {
   const url=new URL(item.project,'https://kubohiroya.github.io/turbowarp-plus-guides-git/talk-lessons/index.html');
   const editor='https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&autoplay=1&screen=editor&project_url='+encodeURIComponent(url.href);
   await page.goto(editor,{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.vm?.runtime?.targets?.some(t=>t.getName()==='Moko'),{},{timeout:90000});
   await page.getByText(first,{exact:true}).first().waitFor({state:'visible',timeout:60000});
   // Actual keyboard input on the published player, without calling VM methods.
   await page.keyboard.press('ArrowRight');
   await page.getByText(second,{exact:true}).first().waitFor({state:'visible',timeout:20000});
   await page.keyboard.press('ArrowLeft');
   await page.getByText(first,{exact:true}).first().waitFor({state:'visible',timeout:15000});
   await page.getByText(second,{exact:true}).first().waitFor({state:'hidden',timeout:15000});
   const sections=item.id==='git-complete'&&process.env.E2E_COMPLETE_ALL_SCENES==='1'?(await Promise.all(index.lessons.map(entry=>read(entry.file)))).flatMap(entry=>entry.sections):lesson.sections;
   for(const [position,section] of sections.slice(1).entries()){
     await page.keyboard.press('ArrowDown');
     await page.getByText(section.steps[0].text.split('\n')[0],{exact:false}).first().waitFor({state:'visible',timeout:20000});
     if(process.env.E2E_COMPLETE_ALL_SCENES==='1')console.log('SCENE',position+2,'/',sections.length,section.id);
   }
   await page.keyboard.press('ArrowUp');
   await page.getByText(sections.at(-2).steps[0].text.split('\n')[0],{exact:false}).first().waitFor({state:'visible',timeout:15000});
   assert.deepEqual(errors,[]);
   results.push({id:item.id,status:'pass'});console.log('PASS',item.id);
  }catch(e){results.push({id:item.id,status:'fail',error:e.message});console.log('FAIL',item.id,e.message.split('\n')[0],(await page.evaluate(()=>document.body.innerText.slice(-600)).catch(()=>'')));}
  finally{await context.close();}
 }};
 await Promise.all(Array.from({length:Number(process.env.E2E_WORKERS??3)},worker));
}finally{await browser.close();}
console.log(JSON.stringify(results));
assert.equal(results.filter(x=>x.status==='pass').length,selected.length);
