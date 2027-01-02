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
    const parts={'local.html':'前編','github.html':'後編','applied.html':'応用編'};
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
        const counts=[['閲覧',records.filter(r=>r.view).length,units.length],
            ['模擬練習',records.filter(r=>r.sim).length,units.length],
            ['実操作の記録',records.filter(r=>r.task).length,units.length],
            ['全3問に正解',records.filter(r=>score(r)===3).length,units.length]];
        $('totals').innerHTML=counts.map(([label,count,total])=>`<div>${label}<strong>${count} / ${total}</strong><progress aria-label="${label}" value="${count}" max="${total}"></progress></div>`).join('');
        const filtered=list();
        $('count').textContent=`単元一覧　${filtered.length}件`;
        $('rows').replaceChildren();
        for(const u of filtered) {
            const r=get(u.n);
            const button=document.createElement('button');
            button.dataset.lesson=u.n;
            if(u===current)button.setAttribute('aria-current','true');
            const labels=[
                [r.view?'✓ 閲覧':'未閲覧',r.view],
                [r.sim?'✓ 模擬':'模擬未完',r.sim],
                [r.task==='files'?'✓ ファイル確認':r.task?'✓ 自己申告':'実操作未記録',r.task],
                [`正解 ${score(r)}/3${results(r).includes('retry')?'・再挑戦':''}`,score(r)===3]
            ];
            button.textContent=`${String(u.n).padStart(2,'0')}　${u.title}`;
            const group=document.createElement('span');
            group.className='metrics';
            for(const [label,ok] of labels){
                const span=document.createElement('span');
                if(ok)span.className='yes';
                span.textContent=label;
                group.append(span);
            }
            if(review(r))group.insertAdjacentHTML('beforeend','<b class="review">復習</b>');
            button.append(group);
            button.onclick=()=>choose(u);
            $('rows').append(button);
        }
        if(!filtered.length)$('rows').textContent='該当する単元はありません。絞り込みを変えてみましょう。';
        $('next').textContent=`復習する（${records.filter(review).length}）`;
        const count=mistakes().length;
        $('mistakes').disabled=!count;
        $('mistakes').textContent=`誤答を解き直す（${count}問）`;
        $('storage').className=gitLearning.temporary()?'warn':'';
        $('storage').textContent=gitLearning.temporary()?'保存領域を使えないため、記録はこの画面限りです。':'このブラウザーに自動保存します。全25単元の模擬練習と実操作を別々に記録します。';
    }
    function detail(index=firstQuestion(get(current.n)),retry=false) {
        const u=current,r=get(u.n);
        $('num').textContent=`${parts[u.file]}　／　第${u.n}単元`;
        $('lesson-title').textContent=u.title;
        $('links').replaceChildren();
        for(const [label,url] of [['図解',u.file+'#unit-'+u.unit],['会話と解説','talk-lessons/'+u.file+'#chapter-'+String(u.n).padStart(2,'0')],['実ファイルを確認',u.fileCheck],['模擬練習を開く',u.exercise]]){
            if(!url)continue;
            const a=document.createElement('a');
            a.href=url;
            a.textContent=label;
            $('links').append(a);
        }
        for(const field of ['view','task','flag']) $(field).checked=Boolean(r[field]);
        $('evidence').textContent=(r.sim?'模擬練習は完了。':'模擬練習は未完了。')+
            (r.task==='files'?'実操作はファイルから結果を確認済み。':r.task?'実操作は自己申告で記録済み。':'教材を読んだだけでは実操作は記録されません。手元で試したら自分でも記録できます。');
        questionIndex=index;
        const bank=quizFor(u);
        const [q,right,wrong,why]=bank[index];
        const answers=results(r);
        $('score').textContent=`${score(r)} / 3 正解`;
        $('items').replaceChildren();
        answers.forEach((value,i)=>{
            const tab=document.createElement('button');
            tab.textContent=`問${i+1} ${value==='pass'?'✓':value==='retry'?'再挑戦':'未回答'}`;
            tab.setAttribute('aria-label',`問${i+1}${value==='pass'?' 正解':value==='retry'?' 再挑戦':' 未回答'}`);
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
        $('advance').textContent='次の未回答へ';
        $('advance').onclick=()=>openQuestion(target);
        $('review-item').hidden=!mistakes().some(item=>item.u!==u || item.i!==index);
        $('review-item').textContent='次の誤答へ';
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
            $('feedback').textContent=(correct?'✓ 正解。':`復習に追加しました。正解は「${right}」。`)+why+
                (score(r)===3?'　この単元は全問正解！':'');
            if(!correct){
                const host=$('coaching');
                host.hidden=false;
                host.textContent=`モコ「${wrong}」と考えたときは、ここに注目してくださいね。`;
                gitCoach.explain(host,u.n,index);
                const link=document.createElement('a');
                link.href=u.exercise;
                link.textContent=`第${u.n}単元の練習で確かめる →`;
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
        else {rows();$('action-status').textContent='復習に追加した単元はありません。';}
    };
    $('continue').onclick=()=>{
        const filtered=list();
        if(!filtered.length){$('action-status').textContent='選択した条件の単元はすべて確認しました。';return;}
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
        const data=[['単元','題名','閲覧','模擬練習','実操作','確認問題','復習','問1','問2','問3']];
        for(const u of units){
            const r=get(u.n);
            data.push([String(u.n),u.title,r.view?'閲覧':'未閲覧',r.sim?'完了':'未完了',
                r.task==='files'?'ファイル確認':r.task?'自己申告':'未記録',score(r)===3?'全問正解':`${score(r)}/3 正解`,review(r)?'復習':'',
                ...results(r).map(v=>v==='pass'?'正解':v==='retry'?'再挑戦':'未回答')]);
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
