// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const {results,score,exercises,question,paint}=gitStudy;
    const parts=[['前編',0,10],['後編',10,15],['応用編',15,25]];
    const topics=[
        ['保存・差分・コミット',[1,2,3,4]],
        ['履歴の比較と復元',[5,6,7]],
        ['分岐・統合・競合',[8,9,10,21,23]],
        ['複製と同期',[11,12,17]],
        ['分担・提案・レビュー',[13,14,20,22]],
        ['紙芝居の制作',[16,18,19]],
        ['検査と公開',[15,24,25]]
    ];
    const count=(a,v)=>a.filter(i=>i===v).length;
    const meter=(title,correct,total,retry=0)=>`<div class="meter"><div class="row"><strong>${title}</strong><span>${correct} / ${total}${retry?'　再挑戦 '+retry:''}</span></div>
        <div class="scale"><i style="width:${100*correct/total}%"></i><i style="width:${100*retry/total}%"></i></div></div>`;
    function render(){
        const rows=gitUnits.map(u=>gitLearning.get(u.n));
        const items=rows.flatMap(results);
        const pass=count(items,'pass'), retry=count(items,'retry');
        $('stamp').textContent='プラとモコのGit教室　／　'+new Date().toLocaleDateString('ja-JP')+' 時点';
        $('source').textContent=gitLearning.temporary()?'保存領域にアクセスできません。この画面で確認できる記録だけを表示しています。':
            'このブラウザーの記録です。保存すると、今の結果を HTML ファイルで残せます。';
        $('total').textContent=pass;
        $('ring').style.setProperty('--pass',pass/75*100+'%');
        $('ring').style.setProperty('--answered',(pass+retry)/75*100+'%');
        $('key').innerHTML=`<div>正解　${pass}問</div><div>再挑戦　${retry}問</div><div>未回答　${count(items,'')}問</div>`;
        $('parts').innerHTML=parts.map(([part,start,end])=>{
            const data=rows.slice(start,end).flatMap(results);
            return meter(part,count(data,'pass'),data.length,count(data,'retry'));
        }).join('');
        $('topics').innerHTML=topics.map(([name,ids])=>{
            const data=ids.flatMap(n=>results(rows[n-1]));
            const right=count(data,'pass'), wrong=count(data,'retry');
            const ratio=right+wrong ? wrong/(right+wrong) : -1;
            const target=ids.find(n=>results(rows[n-1]).includes('retry'));
            const link=target ? `<a href="${question(target,results(rows[target-1]).indexOf('retry'))}">${name} ↗</a>` : name;
            return {ratio,html:meter(link,right,data.length,wrong)};
        }).sort((a,b)=>b.ratio-a.ratio).map(item=>item.html).join('');
        $('counts').innerHTML=[['閲覧',r=>r.view],['全問正解',r=>score(r)===3],['模擬練習',r=>r.sim],
            ['実操作・自己申告',r=>r.task==='manual'],['実操作・ファイル確認',r=>r.task==='files']]
            .map(([name,filter])=>meter(name,rows.filter(filter).length,'25')).join('');
        const answered=gitLearning.workshop('predict').state?.correct?.length||0;
        const remote=gitLearning.workshop('remote-predict').state?.correct?.length||0;
        const solved=[['misplaced','枝を間違えた'],['extra','余計な変更'],['rescue','一部だけ復旧']];
        $('practice-results').textContent='手元の予想問題 '+answered+' / 6 問正解済み　／　リモートの予想問題 '+remote+' / 6 問正解済み　／　'+solved.map(([key,title])=>
            title+' '+(gitLearning.workshop(key).passed?'✓ 達成':'未達成')).join('　／　');
        $('achievements').innerHTML=exercises.map(e=>`<a href="${gitStudy.exerciseUrl(e)}">${gitLearning.workshop(e.mode).passed?'✓ 達成':'未達成'}　${e.title}</a>`).join('');
        paint($('advice'));
        $('units').innerHTML=gitUnits.map(({title,n},j)=>{
            const r=rows[j];
            const quiz=results(r).map((answer,i)=>{
                const [sign,desc]=answer==='pass'?['○','正解']:answer==='retry'?['△','再挑戦']:['―','未回答'];
                return `<td><a class="${answer}" href="${question(n,i)}" aria-label="第${n}単元 問${i+1} ${desc}">${sign}</a></td>`;
            }).join('');
            return `<tr><th scope="row"><a href="progress.html#lesson-${n}">${r.flag?'★ ':''}${n}　${title}</a></th>${quiz}<td>${r.sim?'完了':'―'}</td><td>${r.task==='files'?'ファイル確認':r.task?'自己申告':'―'}</td></tr>`;
        }).join('');
    }
    $('print').onclick=()=>window.print();
    $('save').onclick=()=>{
        const main=document.querySelector('main').cloneNode(true);
        main.querySelectorAll('[data-guide-up],.jump,.route,#source').forEach(n=>n.remove());
        main.querySelectorAll('a').forEach(a=>a.replaceWith(a.textContent.replace(' ↗','')));
        const css=[...document.querySelectorAll('link[rel=stylesheet]')].flatMap(link=>[...link.sheet.cssRules].map(rule=>rule.cssText)).join('\n');
        const snapshot='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Git教室の学習成果</title><style>'+css+'</style>'+main.outerHTML+'</html>';
        const a=document.createElement('a');
        a.download='git-report-'+new Date().toLocaleDateString('sv-SE')+'.html';
        a.href=URL.createObjectURL(new Blob([snapshot],{type:'text/html;charset=utf-8'}));
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    };
    window.addEventListener('git-learning-change',render);
    window.addEventListener('pageshow',render);
    render();
})();
