// SPDX-License-Identifier: MPL-2.0
// 「画面を操作した後」の図の定義。写すのは scripts/render-screen-figures.mjs。
// 配布ZIPの練習フォルダを Plus Editor で開き、会話の順に実際に操作する。
import assert from 'node:assert/strict';
import {branch,git,openFolder} from './practice-folder.mjs';
const wide={width:1600,height:900};
/** t は画面と作品の言葉の訳（日本語ならそのまま）。ZIPもその言語のものを使う。 */
export function screensFor(t=text=>text,locale){
const zip=`docs/${locale?locale+'/':''}examples/practice-repositories.zip`;
const start=(p,folder)=>openFolder(p,zip,folder,t('練習-')+folder,wide,t);
const tab=async(q,name)=>{await q.locator('.dv-tab',{hasText:name}).first().click();await q.waitForTimeout(1800)};
const step=async(q,name)=>{await q.getByText(name,{exact:true}).filter({visible:true}).last().click();await q.waitForTimeout(1800)};
const panel=q=>branch(q,t).boundingBox();
/** 履歴の引出しの中の、コミットの行。 */
const row=(q,text)=>q.locator('text='+JSON.stringify(text)).filter({visible:true}).first();
/** 引出しの幅いっぱいで、説明の下から last の行まで。 */
const history=async(q,last,extra=[])=>{const a=await panel(q),b=await row(q,last).boundingBox();return [{x:4,y:a.y+a.height+8,width:294,height:b.y+b.height+24-a.y-a.height-8},...extra]};
const menu=async(q,text)=>{const r=await row(q,text).boundingBox(),all=q.locator('button:visible',{hasText:/^\s*⋯\s*$/});for(let i=0;i<await all.count();i++){const b=await all.nth(i).boundingBox();if(b.x<300&&Math.abs(b.y+b.height/2-r.y-r.height/2-10)<22){await all.nth(i).click();await q.waitForTimeout(600);return}}assert.fail('menu '+text)};
const item=(q,text)=>q.getByText(text,{exact:true}).filter({visible:true}).last();
const dialog=q=>q.locator('dialog[open]').last();
/** 呼び出しの数を書き換える。 */
const edit=async(q,from,to)=>{const [x,y]=await q.evaluate(from=>{const t=[...document.querySelectorAll('.blocklyBlockCanvas text')].filter(t=>t.textContent.trim()===from).map(t=>t.getBoundingClientRect()).sort((a,b)=>a.y-b.y)[0];return [t.x+t.width/2,t.y+t.height/2]},from);await q.mouse.click(x,y);await q.waitForTimeout(500);await q.keyboard.press('ControlOrMeta+A');await q.keyboard.type(to);await q.keyboard.press('Enter');await q.waitForTimeout(900);await q.mouse.move(1300,820);await q.waitForTimeout(500)};
const save=async q=>{await q.keyboard.press('ControlOrMeta+S');await q.waitForTimeout(3500)};
const commit=async(q,message)=>{await tab(q,t('ローカル Git'));await step(q,t('コミット'));const c=q.locator('input[type=checkbox]:visible');await c.first().check();await q.locator('textarea:visible').first().fill(message);await q.getByRole('button',{name:t('コミットの実行')}).click();await q.waitForTimeout(4000)};
/** gキーのかたまり（いちばん左上）。 */
const key=q=>q.evaluate(hat=>{const g=[...document.querySelectorAll('.blocklyBlockCanvas > .blocklyDraggable')].find(g=>g.textContent.replace(/\s/g,'').includes(hat)&&g.getBoundingClientRect().width).getBoundingClientRect();return {x:g.x,y:g.y,width:g.width,height:g.height}},t('キーが押されたとき').replace(/\s/g,''));
/** ローカル Git の画面の、段階の行から下。 */
const work=async(q,height,left=0,width)=>{const b=await q.getByText(t('ファイルの保存'),{exact:true}).filter({visible:true}).first().boundingBox();return {x:b.x-34+left,y:b.y-12,width:width??1600-b.x+30-left,height}};
const list=async q=>q.getByText(t('変更されているもの'),{exact:true}).filter({visible:true}).first().boundingBox();
return {
 'git-repository':{
  'practice-0':{open:true,caption:'コピーを保存する画面：保存先は「Git 有効化」と付いたフォルダ',alt:'「プロジェクトのコピーを保存」の画面。保存先の「ブラウザー内のプロジェクトフォルダ（Git 有効化）」が選ばれ、赤い枠で囲まれている。',
   async steps(p){await p.getByText(t('ファイル'),{exact:true}).first().click();await p.waitForTimeout(500);await p.getByRole('button',{name:new RegExp('^'+t('プロジェクトのコピーを保存'))}).first().click();await p.waitForTimeout(900);const d=dialog(p),r=d.getByText(t('ブラウザー内のプロジェクトフォルダ（Git 有効化）'));await r.click();return {clip:[d],marks:[r],text:[t('Git 有効化'),t('保存先')]}}},
  'practice-1':{caption:'コピーを保存した後：「保存したコピーを開く」を選ぶ',alt:'作業を続けるプロジェクトを選ぶ画面。「元のプロジェクトで続ける」の隣の「保存したコピーを開く」が赤い枠で囲まれている。',
   async steps(p){await dialog(p).getByRole('button',{name:t('ブラウザー内に保存…')}).click();const d=p.getByRole('dialog',{name:t('プロジェクトのコピーを保存しました')}),r=d.getByRole('button',{name:t('保存したコピーを開く')});await r.waitFor();return {clip:[d],marks:[r],text:[t('保存したコピーを開く')]}}},
  'practice-2':{open:true,caption:'「Git 履歴」の画面：コミットがまだないので、一覧は空',alt:'左の引出しで「Git 履歴」が選ばれている。作業中のブランチは main で、コミットの一覧には何もない。',
   async steps(p){const q=await start(p,'03-start'),a=await panel(q);return {page:q,clip:[{x:0,y:48,width:300,height:a.y+a.height+90-48}],marks:[git(q,t)],text:['main']}}}},
 'git-snapshot':{
  'practice-1':{open:true,caption:'数を6に直した直後：左上の作品名の横に「*」が付き、まだ保存していない',alt:'画面の左上で、作品名の右に赤い「*」が付き、赤い枠で囲まれている。下の呼び出しのブロックは「星を並べる 6 60」になっている。',
   steps:[async p=>{const q=await start(p,'03-start');await edit(q,'5','6');const m=q.getByText('*',{exact:true}).filter({visible:true}).first();return {page:q,label:t('左上の作品名'),clip:[{x:0,y:0,width:330,height:48}],marks:[m],text:[t('練習-')+'03-start','*']}},async q=>({label:t('直したブロック'),clip:[await key(q)],pad:8,text:[t('星を並べる'),'6']})]},
  'practice-3':{open:true,caption:'二つ目を記録した後：B が上、A が下に並ぶ',alt:'履歴に、上から B: 星6個・間隔60、A: 星5個・間隔60 が並ぶ。B に「main (現在)」と付いている。',
   async steps(p){const q=await start(p,'04-history');return {page:q,clip:await history(q,t('A: 星5個・間隔60')),text:[t('main (現在)'),t('B: 星6個・間隔60'),t('A: 星5個・間隔60')]}}}},
 'git-diff':{
  'practice-2':{open:true,caption:'未保存の変更：「ファイルの保存」に 1 と出て、選ぶと差分が見える',alt:'ローカル Git の画面。「ファイルの保存」の数が1になり、赤い枠で囲まれている。project.source.json を選び、変更前と変更後のブロックが並んでいる。',
   async steps(p){const q=await start(p,'04-history');await edit(q,'60','50');await tab(q,t('ローカル Git'));await step(q,t('ファイルの保存'));await item(q,'project.source.json').click();await q.waitForTimeout(2500);await q.getByText(locale?t('差分の一覧のキーが押されたとき'):'キーが押されたとき',{exact:true}).filter({visible:true}).last().click();await q.waitForTimeout(3500);return {page:q,clip:[await work(q,640)],marks:[q.getByText(t('ファイルの保存'),{exact:true}).filter({visible:true}).first()],text:['project.source.json',t('未保存のファイルを保存'),t('変更前'),t('変更後')]}}},
  'practice-3':{caption:'保存した後：変更は「コミット」の側へ移り、60から50への差分が読める',alt:'「ファイルの保存」は0、「コミット」は1。「コード: 1 か所」を選び、変更前は「星を並べる 6 60」、変更後は「星を並べる 6 50」のブロックが並んでいる。',
   async steps(q){await save(q);await step(q,t('コミット'));await item(q,t('コード: 1 か所')).click();await q.waitForTimeout(2500);await q.mouse.move(1390,850);const l=await list(q);return {clip:[{x:l.x-14,y:l.y-14,width:960,height:380}],marks:[item(q,t('コード: 1 か所'))],text:[t('変更前'),t('変更後'),t('コード: 1 か所')],wait:4500}}}},
 'git-stage':{
  'practice-1':{open:true,caption:'コードだけを選んだ画面：background-draft.svg のチェックは空けておく',alt:'「変更されているもの」で「コード: 1 か所」にチェックが入り「コミットに含める」と出ている。下の background-draft.svg は「未追跡」で、チェックは入っていない。',
   async steps(p){const q=await start(p,'05-select');await tab(q,t('ローカル Git'));await step(q,t('コミット'));await q.locator('input[type=checkbox]:visible').first().check();await q.waitForTimeout(1200);const l=await list(q),d=q.getByText('background-draft.svg').filter({visible:true}).first();return {page:q,clip:[{x:l.x-14,y:l.y-14,width:312,height:345}],marks:[item(q,t('コード: 1 か所'))],text:[t('変更されているもの'),t('コミットに含める'),t('未追跡'),'background-draft.svg']}}},
  'practice-3':{caption:'メッセージを入れると「コミットの実行」が押せる',alt:'選択したファイルは1件。コミットメッセージに「C: 星が重ならないよう間隔を50に変更」と入り、「コミットの実行」が赤い枠で囲まれている。',
   async steps(q){const area=q.locator('textarea:visible').first();await area.fill(t('C: 星が重ならないよう間隔を50に変更'));const b=await area.boundingBox(),go=q.getByRole('button',{name:t('コミットの実行')});return {clip:[{x:b.x-14,y:b.y-62,width:b.width+28,height:b.height+118}],marks:[go],text:[t('選択したファイル 1 件'),t('コミットの実行'),t('間隔を50に変更')]}}},
  'practice-4':{caption:'コミットした後：履歴に C が増え、背景案は「未追跡」のまま残る',alt:'左の履歴のいちばん上に、新しいコミット C がある。右の一覧には background-draft.svg だけが「未追跡」で残っている。',
   steps:[async q=>{await q.getByRole('button',{name:t('コミットの実行')}).click();await q.waitForTimeout(4500);return {label:t('履歴'),clip:await history(q,t('A: 星5個・間隔60')),text:[t('C: 星が重ならない'),t('B: 星6個')]}},async q=>{const l=await list(q);return {label:t('まだコミットしていないファイル'),clip:[{x:l.x-14,y:l.y-14,width:312,height:270}],text:['background-draft.svg',t('未追跡')]}}]}},
 'git-history':{
  'practice-0':{open:true,caption:'Git履歴：いちばん上が最新の C、下へ行くほど古い',alt:'履歴に、上から C: 星6個・間隔50、B: 星6個・間隔60、A: 星5個・間隔60 が並ぶ。C の行に「main (現在)」と出ている。',
   async steps(p){const q=await start(p,'06-history');return {page:q,clip:await history(q,t('A: 星5個・間隔60')),text:[t('main (現在)'),t('C: 星6個・間隔50'),t('B: 星6個・間隔60'),t('A: 星5個・間隔60')]}}},
  'practice-3':{caption:'B の右端の「⋯」を押すと出るメニュー：「この版を開く」',alt:'B の行の「⋯」から出たメニュー。「この版を開く」が赤い枠で囲まれている。その下に「この版に戻す…」「ここからブランチを作る…」がある。',
   async steps(q){await menu(q,t('B: 星6個・間隔60'));return {clip:await history(q,t('A: 星5個・間隔60'),[item(q,t('コミットの ID をコピー'))]),pad:6,marks:[item(q,t('この版を開く'))],text:[t('この版を開く'),t('この版に戻す')]}}}},
 'git-history-intro':{
  'practice-2':{open:true,caption:'「この版に戻す…」の確認：変わるファイルを読み、いったんキャンセル',alt:'「この版に戻す…」の画面。「変更 project.source.json」と書かれ、「キャンセル」が赤い枠で囲まれている。隣に「復元してコミット」がある。',
   async steps(p){const q=await start(p,'06-history');await menu(q,t('A: 星5個・間隔60'));await item(q,t('この版に戻す…')).click();await q.waitForTimeout(2500);const d=dialog(q);return {page:q,clip:[d],marks:[d.getByRole('button',{name:t('キャンセル')})],text:['project.source.json',t('キャンセル'),t('復元してコミット')]}}},
  'practice-3':{caption:'復元した後：C の 6・50 が、A と同じ 5・60 に戻る',alt:'呼び出しのブロックが「星を並べる 5 60」になっている。',
   async steps(q){const d=dialog(q);await d.getByRole('button',{name:t('復元してコミット')}).click();await q.waitForTimeout(5000);return {clip:[await key(q)],pad:10,text:[t('星を並べる'),'5','60']}}},
  'practice-4':{caption:'復元後の履歴：A・B・C は残り、上に復元のコミット R が増える',alt:'履歴のいちばん上に「Restore project from…」という新しいコミットがあり、その下に C、B、A が残っている。',
   async steps(q){return {clip:await history(q,t('A: 星5個・間隔60')),text:['Restore',t('C: 星6個・間隔50'),t('B: 星6個・間隔60'),t('A: 星5個・間隔60')]}}}},
 'git-recovery':{
  'practice-2':{open:true,caption:'B の「⋯」から「この版に戻す…」を選ぶ',alt:'B の行の「⋯」から出たメニュー。「この版に戻す…」が赤い枠で囲まれている。',
   async steps(p){const q=await start(p,'07-recovery');await menu(q,t('B: 星6個・間隔60'));return {page:q,clip:await history(q,t('A: 星5個・間隔60'),[item(q,t('コミットの ID をコピー'))]),pad:6,marks:[item(q,t('この版に戻す…'))],text:[t('この版に戻す'),t('B: 星6個・間隔60')]}}},
  'practice-3':{caption:'復元を確定した後：間隔が50から60に戻る',alt:'上は戻す前で「星を並べる 6 50」。下は復元した後で「星を並べる 6 60」。',
   steps:[async q=>{await q.keyboard.press('Escape');await q.waitForTimeout(400);return {label:t('戻す前（C）'),clip:[await key(q)],pad:8,text:['50']}},async q=>{await menu(q,t('B: 星6個・間隔60'));await item(q,t('この版に戻す…')).click();await q.waitForTimeout(2500);await dialog(q).getByRole('button',{name:t('復元してコミット')}).click();await q.waitForTimeout(5000);return {label:t('復元した後'),clip:[await key(q)],pad:8,text:['60']}}]},
  'practice-4':{caption:'C は消えず、その上に新しいコミット R が増える',alt:'履歴に、上から復元のコミット、C: 星6個・間隔50、B、A が並ぶ。',
   async steps(q){return {clip:await history(q,t('A: 星5個・間隔60')),text:['Restore',t('C: 星6個・間隔50'),t('B: 星6個・間隔60')]}}}},
 'git-branch':{
  'practice-1':{open:true,caption:'B の「⋯」→「ここからブランチを作る…」：名前を入れ、「作ったら切り替える」のまま作る',alt:'新しいブランチの名前に experiment と入り、「作ったら切り替える」にチェックが入っている。「ブランチを作る」が赤い枠で囲まれている。',
   async steps(p){const q=await start(p,'08-branch');await menu(q,t('B: 星6個・間隔60'));await item(q,t('ここからブランチを作る…')).click();await q.waitForTimeout(700);const i=q.locator('input:visible:focus');await i.fill('experiment');const go=q.getByRole('button',{name:t('ブランチを作る'),exact:true});return {page:q,clip:[item(q,t('新しいブランチの名前')),row(q,t('B: 星6個・間隔60')),go,item(q,t('作ったら切り替える'))],pad:12,marks:[go],text:[t('新しいブランチの名前'),'experiment',t('作ったら切り替える')]}}},
  'practice-2':{caption:'D を記録した後：experiment が一つ先へ進み、main は B のまま',alt:'履歴のいちばん上の D に「experiment (現在)」、その下の B に「main」と付いている。',
   async steps(q){await q.getByRole('button',{name:t('ブランチを作る'),exact:true}).click();await q.waitForTimeout(4000);await edit(q,'60','50');await save(q);await commit(q,t('D: 間隔50'));return {clip:await history(q,t('A: 星5個・間隔60')),text:[t('experiment (現在)'),t('D: 間隔50'),'main',t('B: 星6個・間隔60')]}}},
  'practice-4':{open:true,caption:'D と E は、同じ B から分かれた二本の枝になる',alt:'履歴で、D と E の二つのコミットが別々の線にあり、どちらも B につながっている。',
   async steps(p){const q=await start(p,'09-merge');return {page:q,clip:await history(q,t('A: 星5個・間隔60')),text:[t('D: 間隔50'),t('E: 背景案の説明'),t('B: 星6個・間隔60'),'experiment','main']}}}},
};
}
