// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const {results,score,exercises,question,paint}=gitStudy;
    const parts=[['Part 1',0,10],['Part 2',10,15],['Advanced',15,25]];
    const topics=[
        ['Saving, diffs and commits',[1,2,3,4]],
        ['Comparing and restoring history',[5,6,7]],
        ['Branches, merges and conflicts',[8,9,10,21,23]],
        ['Cloning and syncing',[11,12,17]],
        ['Sharing work, proposals and reviews',[13,14,20,22]],
        ['Making a kamishibai',[16,18,19]],
        ['Checking and publishing',[15,24,25]]
    ];
    const count=(a,v)=>a.filter(i=>i===v).length;
    const meter=(title,correct,total,retry=0)=>`<div class="meter"><div class="row"><strong>${title}</strong><span>${correct} / ${total}${retry?` · try again ${retry}`:''}</span></div>
        <div class="scale"><i style="width:${100*correct/total}%"></i><i style="width:${100*retry/total}%"></i></div></div>`;
    function render(){
        const rows=gitUnits.map(u=>gitLearning.get(u.n));
        const items=rows.flatMap(results);
        const pass=count(items,'pass'), retry=count(items,'retry');
        $('stamp').textContent=`Pura and Moko's Git Course / as of ${new Date().toLocaleDateString('en')}`;
        $('source').textContent=gitLearning.temporary()?'The storage area can\'t be reached. Only the records available on this screen are shown.':
            'These are the records in this browser. When you save, your results so far are kept as an HTML file.';
        $('total').textContent=pass;
        $('ring').style.setProperty('--pass',pass/75*100+'%');
        $('ring').style.setProperty('--answered',(pass+retry)/75*100+'%');
        $('key').innerHTML=`<div>Right: ${pass}</div><div>Try again: ${retry}</div><div>Unanswered: ${count(items,'')}</div>`;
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
        $('counts').innerHTML=[['Viewed',r=>r.view],['All right',r=>score(r)===3],['Mock practice',r=>r.sim],
            ['Real practice: own report',r=>r.task==='manual'],['Real practice: files checked',r=>r.task==='files']]
            .map(([name,filter])=>meter(name,rows.filter(filter).length,'25')).join('');
        const answered=gitLearning.workshop('predict').state?.correct?.length||0;
        const remote=gitLearning.workshop('remote-predict').state?.correct?.length||0;
        const solved=[['misplaced','Wrong branch'],['extra','Extra change'],['rescue','Recover one part']];
        $('practice-results').textContent=`Local prediction questions: ${answered} / 6 right · Remote prediction questions: ${remote} / 6 right · ${solved.map(([key,title])=>
            title+' '+(gitLearning.workshop(key).passed?'✓':'(not done)')).join(' / ')}`;
        $('achievements').innerHTML=exercises.map(e=>`<a href="${gitStudy.exerciseUrl(e)}">${gitLearning.workshop(e.mode).passed?'✓':'(not done)'} ${e.title}</a>`).join('');
        paint($('advice'));
        $('units').innerHTML=gitUnits.map(({title,n},j)=>{
            const r=rows[j];
            const quiz=results(r).map((answer,i)=>{
                const [sign,desc]=answer==='pass'?['○','Right']:answer==='retry'?['△','Try again']:['―','Unanswered'];
                return `<td><a class="${answer}" href="${question(n,i)}" aria-label="Unit ${n}, question ${i+1}: ${desc}">${sign}</a></td>`;
            }).join('');
            return `<tr><th scope="row"><a href="progress.html#lesson-${n}">${r.flag?'★ ':''}${n} ${title}</a></th>${quiz}<td>${r.sim?'Finished':'―'}</td><td>${r.task==='files'?'Files checked':r.task?'Own report':'―'}</td></tr>`;
        }).join('');
    }
    $('print').onclick=()=>window.print();
    $('save').onclick=()=>{
        const main=document.querySelector('main').cloneNode(true);
        main.querySelectorAll('[data-guide-up],.jump,.route,#source').forEach(n=>n.remove());
        main.querySelectorAll('a').forEach(a=>a.replaceWith(a.textContent.replace(' ↗','')));
        const css=[...document.querySelectorAll('link[rel=stylesheet]')].flatMap(link=>[...link.sheet.cssRules].map(rule=>rule.cssText)).join('\n');
        const snapshot=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Git Course learning results</title><style>${css}</style>${main.outerHTML}</html>`;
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
