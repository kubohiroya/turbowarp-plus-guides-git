// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const {modes,names,clean,reachable,plan,apply,passed,replay}=gitRemote;
    const {label}=gitWorkshop;
    const summary=n=>`星${n.stars}個・間隔${n.space}`;
    const key=mode=>'remote-'+mode;
    const {questions,example,describe}=gitRemotePractice;
    let mode,s,log,position,timer,correct,question,showingAfter;
    const record=id=>`${label(id)}　${summary(s.nodes[id])}`;
    const status=(message,error=false)=>{
        $('feedback').textContent=message;
        $('feedback').classList.toggle('error',error);
        if(error&&s&&mode!=='predict'){
            const p=s.people[s.actor];
            const detail=message.includes('送信できません')?
                `手元の ${label(p.head)} と共有先の ${label(s.shared)} を比較しましょう。相手の変更を取り込んでから送り直しましょう。`:
                message.includes('未記録')?`手元は${summary(p.draft)}、最後の記録は${summary(s.nodes[p.head])}ですよ。`:
                mode==='publish'?`公開中は ${label(s.release)}、共有先は ${label(s.shared)}。点検と公開は別の操作ですよ。`:
                mode==='pair'?'確認役はモコ、提案者はプラですよ。提案欄で最新の版と依頼内容を比べましょう。':'';
            if(detail){
                const tip=document.createElement('small');
                tip.textContent=detail;
                $('feedback').append(tip);
            }
        }
    };
    function graph(head,second){
        const solid=reachable(s,head);
        const ids=[...new Set([...solid,...(second==null?[]:reachable(s,second))])].sort((a,b)=>a-b);
        const width=Math.max(222,ids.length*53+14);
        const points=new Map(ids.map((id,i)=>[id,{x:width-32-(ids.length-i-1)*53,y:[24,81,52][s.nodes[id].owner]}]));
        const lines=[],dots=[];
        for(const id of ids){
            const {x,y}=points.get(id),n=s.nodes[id];
            for(const parent of n.parents){
                const p=points.get(parent);
                lines.push(`<path d="M${p.x} ${p.y} C${p.x+25} ${p.y} ${x-25} ${y} ${x} ${y}" ${solid.has(id)?'':'stroke-dasharray="5 4"'}/>`);
            }
            dots.push(`<g data-node="${id}" transform="translate(${x},${y})"><title>${record(id)}</title>${head===id?'<circle r="20" class="tip"/>':''}<circle class="commit-dot" r="15" fill="${['#6047bb','#0b796b','#3c6490'][n.owner]}"/><text y="5">${label(id)}</text></g>`);
        }
        return `<div class="tree" tabindex="0"><svg viewBox="0 0 ${width} 106" width="${width}" height="106" role="img" aria-label="履歴 ${ids.map(label).join('、')}　先端 ${label(head)}">${lines.join('')}${dots.join('')}</svg></div>`;
    }
    function preview(n){
        const stars=Array.from({length:n.stars},(_,i)=>{
            const x=155+(i-(n.stars-1)/2)*n.space*.45;
            return `<path transform="translate(${x} 12)" d="M0 -10 L3 -3 10 -3 5 2 6 9 0 5 -6 9 -5 2 -10 -3 -3 -3Z"/>`;
        });
        return `<svg class="stars" viewBox="0 0 310 24" aria-hidden="true">${stars.join('')}</svg>`;
    }
    function cards(){
        gitRemoteMotion.stop();
        s.people.forEach((p,i)=>{
            const card=$(i?'moko':'pura'),active=s.actor===i;
            const button=card.querySelector('button');
            button.setAttribute('aria-pressed',String(active));
            button.textContent=active?`${names[i]} 操作中`:mode==='predict'?names[i]:`${names[i]}に交代`;
            card.classList.toggle('active',active);
            const changed=!clean(s,p);
            card.querySelector('.info').innerHTML=`<strong>${p.feature?'stars':'main'}　${label(p.head)}</strong>
                <span>${changed?'未記録の変更あり':'記録済み'}</span>${graph(p.head,p.seen)}
                ${preview(p.draft)}<b>${summary(p.draft)}</b><p>取得済み origin/main　${label(p.seen)}</p>
                ${p.localStars!=null&&p.localStars!==s.proposal?`<p>手元だけの stars　${label(p.localStars)}</p>`:''}`;
        });
        $('origin').querySelector('.info').innerHTML=`<strong>main　${label(s.shared)}</strong>
            <span>${s.mode==='pair'?`stars　${s.proposal===null?'未送信':label(s.proposal)}`:'班の共有版'}</span>
            ${graph(s.shared,s.proposal)}${preview(s.nodes[s.shared])}<b>${summary(s.nodes[s.shared])}</b>
            <p>${s.mode==='publish'?`公開中　${label(s.release)}`:'送信・統合で更新'}</p>`;
        for(const tree of document.querySelectorAll('.tree')) tree.scrollLeft=tree.scrollWidth;
    }
    function review(){
        const stage={'':'提案前',open:'確認待ち',changes:'修正依頼中',updated:'再確認待ち',approved:'承認済み',merged:'統合済み'};
        $('stage').textContent=stage[s.pr];
        const base=s.mergeBase??s.shared;
        $('diff').textContent=`main　${record(base)}　←　stars　${s.proposal===null?'まだ共有されていません':record(s.proposal)}`;
        $('review-note').textContent=s.pr==='merged'?'統合済み。二人の main と共有先をそろえましょう。':
            s.requested!=null?`モコから ${label(s.requested)} への指摘「星8個・間隔50で遊べるようにしてね」`:
            'プラが stars を送信して提案し、モコは main との差を比べて修正を依頼します。';
        $('pr').hidden=s.actor!==0||!!s.pr;
        $('main').hidden=!s.people[s.actor].feature||s.pr!=='merged';
        for(const id of ['request','approve','merge']) $(id).hidden=s.actor!==1||s.pr==='merged';
    }
    function render(){
        const p=s.people[s.actor];
        $('goal').textContent=modes[mode][1];
        $('win').textContent=gitLearning.workshop(key(mode)).passed?'　✓ 達成済み':'';
        $(mode).textContent=(gitLearning.workshop(key(mode)).passed?'✓ ':'')+modes[mode][0];
        timeline();
        $('check').hidden=mode==='sync';
        $('working').textContent=`${names[s.actor]}の手元　${p.feature?'stars':'main'}`;
        $('stars').value=p.draft.stars;
        $('space').value=p.draft.space;
        $('discard').disabled=clean(s,p);
        for(const id of ['stars','space','commit','push','pull']){
            $(id).disabled=!!p.feature&&s.pr==='merged';
        }
        $('revert').hidden=!['wrong','publish'].includes(mode);
        $('target').textContent=p.feature&&s.pr==='merged'?'統合済みです。「main に戻る」を押してから pull しましょう。':
            p.feature?'送信先は stars。pull は共有先の main を stars に取り込みます。':'送信先・取得元は共有先の main です。';
        $('publication').hidden=mode!=='publish';
        $('review').hidden=mode!=='pair';
        if(mode==='pair') review();
        if(mode==='publish') $('release').textContent=`公開中　${record(s.release)} ／ 共有先の点検　${s.tested===s.shared?'合格':'未確認'}`;
        $('storage').textContent=gitLearning.temporary()?'保存できません。この画面限りの練習です。':'このブラウザーに練習ごとに保存します。';
        cards();
    }
    function save(ok=false){
        const future=position<log.length?{future:log.slice(position)}:undefined;
        gitLearning.saveWorkshop(key(mode),log.slice(0,position),ok,future);
        render();
    }
    function act(...action){
        if(reflecting)return;
        pause();
        if(position>=3000){
            render();
            status('履歴が3000手に達しました。一手戻すか、この練習を初めからやり直してください。',true);
            return;
        }
        const next=structuredClone(s);
        let message;
        try {message=apply(next,action);}
        catch(e){status(e.message,true);return;}
        const conflict=action[0]==='pull'&&plan(s,s.people[s.actor].head,s.shared).conflicts?.length;
        const previous=s;
        s=next;
        log=log.slice(0,position);
        log.push(action);
        position=log.length;
        save();
        status(message);
        if(conflict) openConflict();
        else gitRemoteMotion.draw(previous,s,action[0]);
    }
    function openConflict(){
        const h=s.people[s.actor].head, m=plan(s,h,s.shared);
        $('base').textContent=`共通の版 ${record(m.base)}。残す値を選びましょう。`;
        $('choices').replaceChildren();
        for(const field of m.conflicts){
            const box=document.createElement('fieldset');
            box.innerHTML='<legend>'+(field==='stars'?'星の数':'間隔')+'</legend>';
            for(const [id,owner] of [[h,'手元'],[s.shared,'共有先']]){
                const value=s.nodes[id][field];
                box.insertAdjacentHTML('beforeend',`<label><input type="radio" required name="${field}" value="${value}">${owner}の ${value}</label>`);
            }
            $('choices').append(box);
        }
        $('conflict').showModal();
    }
    $('resolve').onsubmit=e=>{
        e.preventDefault();
        const m=plan(s,s.people[s.actor].head,s.shared).merged;
        for(const [field,value] of new FormData(e.target))m[field]=Number(value);
        $('conflict').close();
        act('resolve',m.stars,m.space);
    };
    const aborted=()=>status('取り込みを中止しました。取得した情報は残っています。');
    $('abort').onclick=()=>{$('conflict').close();aborted();};
    $('conflict').oncancel=aborted;
    function pause(){
        clearTimeout(timer);
        timer=null;
        if(mode&&mode!=='predict')timeline();
    }
    function caption(action){
        const actor=names[s.actor],p=s.people[s.actor];
        switch(action[0]){
        case 'actor':return describe(action);
        case 'push':return `push　${actor} → 共有先　${p.feature?'stars':'main'} ${label(p.head)}`;
        case 'fetch':return `fetch　共有先 → ${actor}　取得済み ${label(p.seen)} ／ 手元 ${label(p.head)}`;
        case 'pull':return `pull　共有先 → ${actor}　手元 ${label(p.head)}`;
        default:return `${actor}　${describe(action)}`;
        }
    }
    // Scrubbing in reflection mode never changes the saved cursor or redo history.
    let reflecting=false;
    function setReflection(enabled){
        reflecting=enabled;
        $('reflect').hidden=enabled;
        $('live').hidden=!enabled;
        $('review-status').textContent=enabled?'振り返り中です。練習の記録は変わりません。':
            '振り返り中は練習の記録を変更しません。';
        for(const id of ['controls','review','publication','foot'])$(id).inert=enabled;
        for(const id of ['as-pura','as-moko','check'])$(id).disabled=enabled;
    }
    $('reflect').onclick=()=>{
        pause();
        setReflection(true);
        jump(0);
        $('play').focus({preventScroll:true});
    };
    $('live').onclick=()=>{
        load();
        status('振り返る前の状態に戻りました。練習を続けましょう。');
        $('reflect').focus({preventScroll:true});
    };
    function timeline(){
        const total=log.length;
        $('rewind').disabled=$('back').disabled=!position;
        $('redo').disabled=position===total;
        $('seek').disabled=$('play').disabled=!total;
        $('seek').max=total;
        $('seek').value=position;
        $('position').textContent=`${position} / ${total} 手`;
        $('play').textContent=timer?'Ⅱ 一時停止':total&&position===total?'▶ 最初から再生':'▶ 再生';
        $('reflect').disabled=!total;
        $('future').hidden=reflecting||position===total;
        $('action-label').textContent=position?
            `${position}手目　${caption(log[position-1])}`:'開始時の履歴';
    }
    function jump(index,animate=false){
        if(index<0||index>log.length)return;
        const old=s;
        const forward=index===position+1;
        const current=forward?structuredClone(s):replay(mode,log.slice(0,Math.max(0,index-1)));
        const last=log[index-1];
        const message=index?apply(current,last):'開始時の状態です。';
        position=index;
        s=current;
        if(position===log.length)pause();
        if(reflecting)render();else save();
        status(message);
        if(animate&&forward)gitRemoteMotion.draw(old,s,last[0]);
    }
    function schedule(){
        timer=setTimeout(()=>{
            if(position<log.length)jump(position+1,true);
            if(position<log.length)schedule();
        },+$('speed').value);
        timeline();
    }
    $('play').onclick=()=>{
        if(timer){pause();return;}
        if(position===log.length)jump(0);
        // Keep the three graphs and playback controls together on narrow screens.
        const top=$('graph-heading').getBoundingClientRect().top;
        const bottom=$('timeline').getBoundingClientRect().bottom;
        if(top<0&&bottom-top<innerHeight)$('graph-heading').scrollIntoView({block:'start'});
        schedule();
    };
    $('speed').onchange=()=>{if(timer){pause();schedule();}};
    $('seek').oninput=e=>{const index=+e.target.value;pause();jump(index);};
    $('rewind').onclick=()=>{pause();jump(0);};
    $('back').onclick=()=>{pause();jump(position-1);};
    $('redo').onclick=()=>{pause();jump(position+1,true);};
    function interrupt(e){
        if(timer&&e.target.closest('button,select,input,a,summary')&&!e.target.closest('#play,#speed'))pause();
    }
    document.addEventListener('pointerdown',interrupt,true);
    document.addEventListener('click',interrupt,true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
    window.addEventListener('pagehide',pause);

    // Predictions use a separate example and never append to a learner's log.
    function compare(after){
        const q=questions[question];
        const before=example(question,false);
        showingAfter=after;
        s=after?example(question,true):before;
        cards();
        $('compare').textContent=after?'操作前を見る':'操作後を見る';
        $('action-label').textContent=after?
            `操作後　${q.rejected?'push　送信拒否・履歴は変化なし':caption([q.op])}`:
            `操作前　${names[s.actor]}　${describe([q.op])}`;
        if(after)gitRemoteMotion.draw(before,s,q.op);
    }
    function score(){
        $('correct-count').textContent=`正解済み ${correct.size} / ${questions.length}`;
    }
    function ask(index){
        question=index;
        const q=questions[index];
        $('question-no').textContent=`予想問題 ${index+1} / ${questions.length}`;
        score();
        $('guess').hidden=false;
        if($('prediction').getBoundingClientRect().top<0)$('prediction').scrollIntoView({block:'start'});
        $('outcome').hidden=true;
        $('prompt').textContent=q.prompt;
        $('answers').replaceChildren();
        q.options.forEach((text,i)=>{
            const label=document.createElement('label'),input=document.createElement('input');
            input.type='radio';
            input.name='prediction';
            input.value=i;
            input.required=true;
            label.append(input,text);
            $('answers').append(label);
        });
        compare(false);
    }
    $('guess').onsubmit=e=>{
        e.preventDefault();
        const q=questions[question],answer=Number(new FormData(e.target).get('prediction'));
        const ok=answer===q.correct;
        if(ok){
            correct.add(question);
            gitLearning.saveWorkshop('remote-predict',{correct:[...correct]},false);
            score();
        }
        $('guess').hidden=true;
        $('outcome').hidden=false;
        $('your-guess').textContent=`あなたの予想　${q.options[answer]}`;
        $('verdict').textContent=(ok?'✓ 正解！　':'正解は　')+q.options[q.correct];
        $('verdict').classList.toggle('miss',!ok);
        $('reason').textContent=q.why;
        $('next-question').textContent=question+1<questions.length?'次の問題へ →':
            correct.size===questions.length?'最初の問題へ':'未正解の問題へ';
        $('verdict').focus({preventScroll:true});
        compare(true);
        if(document.querySelector('.places').getBoundingClientRect().bottom>innerHeight){
            $('outcome').scrollIntoView({block:'start'});
        }
    };
    $('compare').onclick=()=>compare(!showingAfter);
    $('retry').onclick=()=>ask(question);
    $('next-question').onclick=()=>{
        const next=question+1<questions.length?question+1:questions.findIndex((q,i)=>!correct.has(i));
        ask(Math.max(0,next));
        $('answers').querySelector('input').focus();
    };
    function load(){
        setReflection(false);
        pause();
        const id=location.hash.slice(1);
        const predicting=id==='predict';
        mode=predicting||Object.hasOwn(modes,id)?id:'sync';
        $('conflict').close();
        $('confirm').close();
        for(const a of document.querySelectorAll('.modes a')){
            if(a.id!=='predict')a.textContent=(gitLearning.workshop(key(a.id)).passed?'✓ ':'')+modes[a.id][0];
            if(a.id===mode)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
        }
        $('prediction').hidden=!predicting;
        for(const id of ['controls','mission','timeline','feedback','foot'])$(id).hidden=predicting;
        $('as-pura').disabled=$('as-moko').disabled=predicting;
        const item=gitLearning.workshop(key(mode));
        if(predicting){
            $('review').hidden=$('publication').hidden=true;
            correct=new Set(item.state?.correct||[]);
            const first=questions.findIndex((q,i)=>!correct.has(i));
            ask(Math.max(first,0));
            return;
        }
        position=item.state?.length||0;
        log=[...(item.state||[]),...(item.timeline?.future||[])];
        s=replay(mode,log.slice(0,position));
        render();
        status('太枠は今いる記録です。交代しても相手の作業はそのまま残ります。');
    }
    $('as-pura').onclick=()=>{if(s.actor)act('actor',0);};
    $('as-moko').onclick=()=>{if(!s.actor)act('actor',1);};
    for(let n=2;n<=10;n++)$('stars').add(new Option(`${n}個`,n));
    for(let n=30;n<=70;n+=10)$('space').add(new Option(n,n));
    $('stars').onchange=$('space').onchange=()=>act('edit',+$('stars').value,+$('space').value);
    for(const id of ['commit','discard','revert','push','fetch','pull','pr','request','approve','merge','main','test','deploy']){
        $(id).onclick=()=>act(id);
    }
    $('check').onclick=()=>{
        if(passed(s)){
            save(true);
            status('✓ 達成！　共有先と二人の main が同じ版になりました。');
        } else {
            const hint=mode==='pair'&&s.pr!=='merged'?'修正の依頼・再確認・統合までできていますか？':
                mode==='publish'&&s.release!==s.shared?'点検した最新の版を公開しましたか？':
                mode==='behind'?'両方の変更履歴と星8個・間隔40を残しましょう。':'必要な記録と手元の内容を比べましょう。';
            status(`まだ途中です。${hint}　共有先と二人の main の記号も確認しましょう。`,true);
        }
    };
    $('reset').onclick=()=>$('confirm').showModal();
    $('restart').onclick=()=>{
        position=0;
        log=[];
        s=replay(mode,log);
        save();
        status('最初の状態に戻しました。');
    };
    window.addEventListener('hashchange',load);
    window.addEventListener('git-learning-change',load);
    load();
})();
