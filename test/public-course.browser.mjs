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
// The first bubble can precede Workspace Hub's edit lock. Even after the
// lock is held, the input gate blocks events until the tab has caught up.
async function waitForInput(page) {
  // Poll the asynchronous Locks API explicitly. This Playwright version's
  // waitForFunction treats a pending Promise as a truthy predicate.
  await page.evaluate(async () => {
    const deadline=performance.now()+20000;
    while(performance.now()<deadline){
      const {held}=await navigator.locks.query();
      // Probe the window gate without sending a keydown to the document.
      if(document.hasFocus() && held.some(lock=>lock.name.startsWith('tw-plus-workspace-hub:edit:')) &&
          window.dispatchEvent(new Event('keypress',{cancelable:true}))) return;
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
    throw new Error('Workspace input was not enabled within 20 seconds');
  });
}
const results=[];
try {
 const queue=[...selected];
 const worker=async()=>{while(queue.length){
  const item=queue.shift();
  const lesson=await read(item.file);
  const first=lesson.sections[0].steps[0].text, second=lesson.sections[0].steps[1].text;
  const context=await browser.newContext({viewport:{width:1280,height:900},ignoreHTTPSErrors:process.env.E2E_IGNORE_CERT==='1'});
  const page=await context.newPage();
  let operation='load';
  const press=async key=>{
    operation=key;
    await page.keyboard.press(key);
  };
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  try {
   const url=new URL(item.project,'https://kubohiroya.github.io/turbowarp-plus-guides-git/talk-lessons/index.html');
   const editor='https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&autoplay=1&screen=editor&project_url='+encodeURIComponent(url.href);
   await page.goto(editor,{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.vm?.runtime?.targets?.some(t=>t.getName()==='Moko'),{},{timeout:90000});
   await page.getByText(first,{exact:true}).first().waitFor({state:'visible',timeout:60000});
   operation='wait for workspace input';
   await waitForInput(page);
   // Actual keyboard input on the published player, without calling VM methods.
   await press('ArrowRight');
   await page.getByText(second,{exact:true}).first().waitFor({state:'visible',timeout:20000});
   await press('ArrowLeft');
   await page.getByText(first,{exact:true}).first().waitFor({state:'visible',timeout:15000});
   await page.getByText(second,{exact:true}).first().waitFor({state:'hidden',timeout:15000});
   const sections=item.id==='git-complete'&&process.env.E2E_COMPLETE_ALL_SCENES==='1'?(await Promise.all(index.lessons.map(entry=>read(entry.file)))).flatMap(entry=>entry.sections):lesson.sections;
   for(const [position,section] of sections.slice(1).entries()){
     await press('ArrowDown');
     operation+=' to scene '+(position+2);
     await page.getByText(section.steps[0].text.split('\n')[0],{exact:false}).first().waitFor({state:'visible',timeout:20000});
     if(process.env.E2E_COMPLETE_ALL_SCENES==='1')console.log('SCENE',position+2,'/',sections.length,section.id);
   }
   await press('ArrowUp');
   await page.getByText(sections.at(-2).steps[0].text.split('\n')[0],{exact:false}).first().waitFor({state:'visible',timeout:15000});
   assert.deepEqual(errors,[]);
   results.push({id:item.id,status:'pass'});console.log('PASS',item.id);
  }catch(e){
    const state=await page.evaluate(async()=>({
      focused:document.hasFocus(),
      editLock:(await navigator.locks?.query())?.held.some(lock=>lock.name.startsWith('tw-plus-workspace-hub:edit:')),
      speech:window.vm?.runtime?.kamishibaiChatPresentation?.getSnapshot()?.path
    })).catch(()=>null);
    results.push({id:item.id,status:'fail',operation,state,error:e.message});
    console.log('FAIL',item.id,operation,state,e.message.split('\n')[0]);
  }
  finally{await context.close();}
 }};
 await Promise.all(Array.from({length:Number(process.env.E2E_WORKERS??3)},worker));
}finally{await browser.close();}
console.log(JSON.stringify(results));
assert.equal(results.filter(x=>x.status==='pass').length,selected.length);
