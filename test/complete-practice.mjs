// SPDX-License-Identifier: MPL-2.0
// Drive the same controls a learner uses, without sending a completion signal from the test.
export async function completePractice(page,n) {
    const buttons=async(...names)=>{
        for(const name of names)await page.getByRole('button',{name,exact:true}).click();
    };
    const ids=async list=>{
        for(const id of list.split(' '))await page.click('#'+id);
    };
    const select=(id,value)=>page.selectOption('#'+id,value);
    const watch=()=>ids('forward forward forward forward');
    const history=async list=>{
        for(const step of list.split(' ')){
            await page.click(step.startsWith('@')?'[data-id="'+step.slice(1)+'"]':'#act-'+step);
        }
    };
    const review=async(...steps)=>{
        for(const step of steps){
            if(step==='play')await ids('play play');
            else await page.click('#review-task button:nth-child('+step+')');
        }
    };
    switch(n){
    case 1:
        await ids('copy');
        await page.check('input[value="2"]');
        return ids('store open history zero');
    case 2:return buttons('保存','コピーを保存','コピー先','コピー元','5個の版のまま');
    case 3:return buttons('Aとの差分を開く','60 → 50','6個・間隔60');
    case 4:return buttons('差分を見る','個数だけ','Gキーで試す','6個・間隔60','コミットする','① 星の数だけを選ぶ','ゴールまで届くよう星を5個から6個に増やした');
    case 5:return buttons('B　ゴールに届くよう1個増やす','C　間隔を縮める','間隔が60から50になった');
    case 6:return buttons('Bを別プレイヤーで開く','Gキーで実行','Cのまま閉じる','Bを選んで「この版に戻す…」');
    case 7:return buttons('未保存の作業を保護し、フォルダを複製する','複製したフォルダで試す','Bを開く','Cのまま','Bを選ぶ','6個のまま、間隔が50から60になる','A → B → C → R');
    case 8:return history('@B branch narrow commit main note switch');
    case 9:return history('ff split try-ff merge @E @D');
    case 10:return history('merge resolve add commit seven');
    case 11:return history('clone origin edit @2B alone');
    case 12:return history('origin save commit push fetch @3B pull diverge stop consult');
    case 13:
        await ids('push');
        await select('head','stars');
        await select('base','main');
        await ids('compare');
        for(const id of ['subject','change','how'])await select(id,{index:1});
        return ids('draft create-pr');
    case 14:return ids('fix review merge pull test');
    case 15:
        await select('repo','team');
        await select('access','team');
        await select('author','dummy');
        return ids('check ignore tracked stop credit hold');
    case 16:
        await ids('story');
        await watch();
        await ids('castle');
        await watch();
        return ids('both');
    case 17:
        await select('owner','team-sea');
        await select('scope','private');
        await select('members','pair');
        await ids('create clone');
        await select('revision','valid');
        return ids('compare moko moko pura pura confirm');
    case 18:
        await ids('fill save-line');
        await watch();
        return ids('source meta stage-line commit restore source-b copy-r verify');
    case 19:
        await select('stage','Beach1');
        await select('sound','Ocean Wave');
        await ids('original');
        await page.click('#rights button:nth-child(1)');
        return page.click('#missing button:nth-child(2)');
    case 20:
        await page.fill('#title','最後の場面を直す');
        await page.fill('#reason','約束を大切にしたい');
        await select('criteria','test');
        await ids('submit');
        for(const [i,name] of ['プラ','モコ','先生'].entries())await select('person'+i,name);
        await ids('assign');
        await select('sequence','text');
        await select('reviewer','先生');
        return ids('schedule do0 do1 do2 show-end accept');
    case 21:
        await ids('fork');
        for(const id of ['thought','last','skin'])await select(id,{index:1});
        await ids('play');
        await watch();
        await ids('record play-main');
        await watch();
        await ids('play-branch');
        await watch();
        return ids('finish');
    case 22:return review('play',2,1,3,'play',1);
    case 23:return ids('merge-a merge-b both sample resolve pura moko compare ending');
    case 24:
        await ids('copy-path remove open-log missing');
        await select('restore','gong');
        return ids('repair silent silent after');
    case 25:
        await ids('privacy rights internal');
        await select('version','A');
        await ids('deliver test-0 test-1 test-2');
        await page.fill('#copy-line','持って帰ります！');
        await ids('apply revise revert recheck send-back festival');
        await page.fill('#idea','公開前に箱の絵を確認する');
        return ids('log-issue');
    default:throw Error('Unknown unit '+n);
    }
}
