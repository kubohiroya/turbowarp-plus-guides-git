// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const units=window.gitUnits;
    const {get,set}=window.gitLearning;
    const {results,score,review}=gitStudy;
    const quizFor=gitQuestions;
    const mistakes=()=>units.flatMap(u=>results(get(u.n)).flatMap((v,i)=>v==='retry'?[{u,i}]:[]));
    function firstQuestion(r) {
        const answers=results(r);
        return answers.includes('retry') ? answers.indexOf('retry') : Math.max(0,answers.indexOf(''));
    }
    const order=new Map();
    let questionIndex;
    const requested=()=>Number(location.hash.match(/^#lesson-(\d+)(?:-q[123])?$/)?.[1]);
    let current = units.find(u=>u.n===requested()) || units.find(u=>review(get(u.n))) ||
        units.find(u=>results(get(u.n)).includes('')) || units[0];
    const parts={'local.html':'Part 1','github.html':'Part 2','applied.html':'Advanced'};
    function list() {
        const f=$('filter').value, part=$('part').value;
        return units.filter(u=>{
            if(part!=='all'&&u.file!==part+'.html')return false;
            const r=get(u.n);
            return {all:true,retry:review(r),todo:results(r).includes(''),sim:!r.sim,task:!r.task}[f];
        });
    }
    function rows() {
        gitStudy.paint($('advice'),quizFor);
        const records=units.map(u=>get(u.n));
        const counts=[['Viewed',records.filter(r=>r.view).length,units.length],
            ['Mock practice',records.filter(r=>r.sim).length,units.length],
            ['Real practice recorded',records.filter(r=>r.task).length,units.length],
            ['All 3 right',records.filter(r=>score(r)===3).length,units.length]];
        $('totals').innerHTML=counts.map(([label,count,total])=>`<div>${label}<strong>${count} / ${total}</strong><progress aria-label="${label}" value="${count}" max="${total}"></progress></div>`).join('');
        const filtered=list();
        $('count').textContent=`List of units: ${filtered.length}`;
        $('rows').replaceChildren();
        for(const u of filtered) {
            const r=get(u.n);
            const button=document.createElement('button');
            button.dataset.lesson=u.n;
            if(u===current)button.setAttribute('aria-current','true');
            const labels=[
                [r.view?'✓ Viewed':'Not viewed',r.view],
                [r.sim?'✓ Mock practice':'No mock practice',r.sim],
                [r.task==='files'?'✓ Files checked':r.task?'✓ Own report':'No real practice',r.task],
                [`Right ${score(r)}/3${results(r).includes('retry')?' · try again':''}`,score(r)===3]
            ];
            button.textContent=`${String(u.n).padStart(2,'0')}: ${u.title}`;
            const group=document.createElement('span');
            group.className='metrics';
            for(const [label,ok] of labels){
                const span=document.createElement('span');
                if(ok)span.className='yes';
                span.textContent=label;
                group.append(span);
            }
            if(review(r))group.insertAdjacentHTML('beforeend','<b class="review">Review</b>');
            button.append(group);
            button.onclick=()=>choose(u);
            $('rows').append(button);
        }
        if(!filtered.length)$('rows').textContent='No units match. Try changing the filter.';
        $('next').textContent=`To review (${records.filter(review).length})`;
        const count=mistakes().length;
        $('mistakes').disabled=!count;
        $('mistakes').textContent=`Answer the ones you got wrong again (${count})`;
        $('storage').className=gitLearning.temporary()?'warn':'';
        $('storage').textContent=gitLearning.temporary()?'The storage area can\'t be used, so the records stay only on this screen.':'Saved automatically in this browser. Mock and real practice of all 25 units are recorded separately.';
    }
    function detail(index=firstQuestion(get(current.n)),retry=false) {
        const u=current,r=get(u.n);
        $('num').textContent=`${parts[u.file]} / Unit ${u.n}`;
        $('lesson-title').textContent=u.title;
        $('links').replaceChildren();
        for(const [label,url] of [['Pictures',u.file+'#unit-'+u.unit],['Conversations and explanations','talk-lessons/'+u.file+'#chapter-'+String(u.n).padStart(2,'0')],['Check real files',u.fileCheck],['Open the mock practice',u.exercise]]){
            if(!url)continue;
            const a=document.createElement('a');
            a.href=url;
            a.textContent=label;
            $('links').append(a);
        }
        for(const field of ['view','task','flag']) $(field).checked=Boolean(r[field]);
        $('evidence').textContent=(r.sim?'Mock practice: finished. ':'Mock practice: not finished. ')+
            (r.task==='files'?'Real practice: the result was checked from the files.':r.task?'Real practice: recorded from your own report.':'Just reading the material doesn\'t record real practice. When you\'ve tried it yourself, you can record it on your own.');
        questionIndex=index;
        const bank=quizFor(u);
        const [q,right,wrong,why]=bank[index];
        const answers=results(r);
        $('score').textContent=`${score(r)} / 3 right`;
        $('items').replaceChildren();
        answers.forEach((value,i)=>{
            const tab=document.createElement('button');
            tab.textContent=`Q${i+1} ${value==='pass'?'✓':value==='retry'?'Try again':'Unanswered'}`;
            tab.setAttribute('aria-label',`Question ${i+1}${value==='pass'?' right':value==='retry'?' try again':' unanswered'}`);
            if(i===index)tab.setAttribute('aria-current','step');
            tab.onclick=()=>openQuestion(i,value==='retry');
            $('items').append(tab);
        });
        $('question').textContent=q;
        $('answers').replaceChildren();
        $('feedback').textContent='';
        $('coaching').replaceChildren();
        $('coaching').hidden=true;
        const result=retry?'':answers[index];
        $('again').hidden=!result;
        const target=[1,2].map(d=>(index+d)%3).find(i=>!answers[i]);
        $('advance').hidden=target===undefined;
        $('advance').textContent='Next unanswered one';
        $('advance').onclick=()=>openQuestion(target);
        $('review-item').hidden=!mistakes().some(item=>item.u!==u || item.i!==index);
        $('review-item').textContent='Next one you got wrong';
        // Keep the options stable while the learner is working on this page.
        const choices=order.get(q) ?? (Math.random()<0.5?[right,wrong]:[wrong,right]);
        order.set(q,choices);
        for(const answer of choices){
            const b=document.createElement('button');
            b.textContent=answer;
            b.disabled=Boolean(result);
            b.classList.toggle('correct',Boolean(result)&&answer===right);
            b.onclick=()=>{
                const fresh=results(get(u.n));
                fresh[index]=answer===right?'pass':'retry';
                set(u.n,{quiz:fresh[0],followup:fresh.slice(1)});
                rows();
                detail(index);
                $('feedback').focus();
            };
            $('answers').append(b);
        }
        if(result){
            const correct=result==='pass';
            $('feedback').className=correct?'correct':'wrong';
            $('feedback').textContent=(correct?'✓ Right. ':`Added to your review. The right answer is "${right}". `)+why+
                (score(r)===3?' You got everything right in this unit!':'');
            if(!correct){
                const host=$('coaching');
                host.hidden=false;
                host.textContent=`Moko: If you thought "${wrong}", look here.`;
                gitCoach.explain(host,u.n,index);
                const link=document.createElement('a');
                link.href=u.exercise;
                link.textContent=`Check it in the practice of Unit ${u.n} →`;
                host.append(link);
            }
        }
        $('action-status').textContent='';
    }
    function openQuestion(index,retry=false){
        detail(index,retry);
        $('question').focus();
    }
    function retryMistake(next){
        const pending=mistakes();
        if(!pending.length)return;
        const target=(next && pending.find(({u,i})=>u.n>current.n||(u===current&&i>questionIndex))) || pending[0];
        $('part').value='all';
        $('filter').value='retry';
        choose(target.u);
        openQuestion(target.i,true);
    }
    $('mistakes').onclick=()=>retryMistake(false);
    $('review-item').onclick=()=>retryMistake(true);
    function choose(unit) {
        current=unit;
        history.replaceState(null,'','#lesson-'+unit.n);
        rows();
        detail(firstQuestion(get(unit.n)),results(get(unit.n)).includes('retry'));
        const selected=$('rows').querySelector('[aria-current]');
        if(selected)$('rows').scrollTop=selected.offsetTop-$('rows').offsetTop;
        $('lesson-title').focus({preventScroll:true});
        document.querySelector('.focus').scrollIntoView({block:'nearest'});
    }
    function update() {rows();detail();}
    for(const name of ['view','task','flag']) $(name).onchange=()=>{
        const checked=$(name).checked;
        set(current.n,{[name]:name==='task'?(checked?'manual':''):checked});
        rows();detail(questionIndex);
    };
    $('again').onclick=()=>openQuestion(questionIndex,true);
    for(const id of ['part','filter']) $(id).onchange=()=>{
        rows();
        const filtered=list();
        if(filtered.length&&!filtered.includes(current)){current=filtered[0];detail();rows();history.replaceState(null,'','#lesson-'+current.n);}
    };
    $('next').onclick=()=>{
        $('part').value='all';
        $('filter').value='retry';
        const first=list()[0];
        if(first) choose(first);
        else {rows();$('action-status').textContent='You haven\'t added any units to your review.';}
    };
    $('continue').onclick=()=>{
        const filtered=list();
        if(!filtered.length){$('action-status').textContent='You\'ve checked all the units that match the filter.';return;}
        choose(filtered.find(u=>u.n>current.n)||filtered[0]);
    };
    $('clear').onclick=()=>{$('confirm').hidden=false;$('cancel').focus();};
    $('cancel').onclick=()=>{$('confirm').hidden=true;};
    $('erase').onclick=()=>{
        gitLearning.clear();
        $('part').value=$('filter').value='all';
        $('confirm').hidden=true;
        choose(units[0]);
    };
    $('export').onclick=()=>{
        const data=[['Unit','Title','Viewed','Mock practice','Real','Quiz','Review','Q1','Q2','Q3']];
        for(const u of units){
            const r=get(u.n);
            data.push([String(u.n),u.title,r.view?'Viewed':'Not viewed',r.sim?'Finished':'Not finished',
                r.task==='files'?'Files checked':r.task?'Own report':'Not recorded',score(r)===3?'All right':`${score(r)}/3 right`,review(r)?'Review':'',
                ...results(r).map(v=>v==='pass'?'Right':v==='retry'?'Try again':'Unanswered')]);
        }
        const csv=data.map(row=>row.map(cell=>'"'+cell.replaceAll('"','""')+'"').join(',')).join('\r\n');
        const a=document.createElement('a');
        a.download='git-course-progress.csv';
        a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    };
    window.addEventListener('git-learning-change',update);
    window.addEventListener('pageshow',e=>{if(e.persisted)update();});
    function followLink(){
        const unit=units.find(u=>u.n===requested());
        if (!unit) return;
        const q=location.hash.match(/-q([123])$/);
        $('part').value=$('filter').value='all';
        choose(unit);
        if (q) openQuestion(Number(q[1])-1,true);
    }
    window.addEventListener('hashchange',followLink);
    update();
    if(requested()) followLink();
})();
