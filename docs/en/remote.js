// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const {modes,names,clean,reachable,plan,apply,passed,replay}=gitRemote;
    const {label}=gitWorkshop;
    const summary=n=>`${n.stars} stars, gap ${n.space}`;
    const key=mode=>'remote-'+mode;
    const {questions,example,describe}=gitRemotePractice;
    let mode,s,log,position,timer,correct,question,showingAfter;
    const record=id=>`${label(id)}: ${summary(s.nodes[id])}`;
    const status=(message,error=false)=>{
        $('feedback').textContent=message;
        $('feedback').classList.toggle('error',error);
        if(error&&s&&mode!=='predict'){
            const p=s.people[s.actor];
            const detail=message.includes('Can\'t push')?
                `Compare ${label(p.head)} in your copy with ${label(s.shared)} on the remote. Take in the other person's change, then push again.`:
                message.includes('nrecorded')?`Your copy has ${summary(p.draft)}, and the last record has ${summary(s.nodes[p.head])}.`:
                mode==='publish'?`${label(s.release)} is published, and the remote is at ${label(s.shared)}. Checking and publishing are separate steps.`:
                mode==='pair'?'Moko checks, and Pura proposes. In the proposal, compare the latest version with what was asked for.':'';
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
        return `<div class="tree" tabindex="0"><svg viewBox="0 0 ${width} 106" width="${width}" height="106" role="img" aria-label="History ${ids.map(label).join(', ')}, tip ${label(head)}">${lines.join('')}${dots.join('')}</svg></div>`;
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
            button.textContent=active?`Working as ${names[i]}`:mode==='predict'?names[i]:`Switch to ${names[i]}`;
            card.classList.toggle('active',active);
            const changed=!clean(s,p);
            card.querySelector('.info').innerHTML=`<strong>${p.feature?'stars':'main'} ${label(p.head)}</strong>
                <span>${changed?'Unrecorded changes':'Recorded'}</span>${graph(p.head,p.seen)}
                ${preview(p.draft)}<b>${summary(p.draft)}</b><p>Fetched origin/main: ${label(p.seen)}</p>
                ${p.localStars!=null&&p.localStars!==s.proposal?`<p>Only in your copy: stars ${label(p.localStars)}</p>`:''}`;
        });
        $('origin').querySelector('.info').innerHTML=`<strong>main ${label(s.shared)}</strong>
            <span>${s.mode==='pair'?`stars ${s.proposal===null?'Not sent':label(s.proposal)}`:'The group\'s shared version'}</span>
            ${graph(s.shared,s.proposal)}${preview(s.nodes[s.shared])}<b>${summary(s.nodes[s.shared])}</b>
            <p>${s.mode==='publish'?`Published: ${label(s.release)}`:'Updated by pushes and merges'}</p>`;
        for(const tree of document.querySelectorAll('.tree')) tree.scrollLeft=tree.scrollWidth;
    }
    function review(){
        const stage={'':'Not proposed yet',open:'Waiting for review',changes:'Fix requested',updated:'Waiting for another review',approved:'Approved',merged:'Merged'};
        $('stage').textContent=stage[s.pr];
        const base=s.mergeBase??s.shared;
        $('diff').textContent=`main ${record(base)} ← stars ${s.proposal===null?'Not shared yet':record(s.proposal)}`;
        $('review-note').textContent=s.pr==='merged'?'Merged. Get main to match in both copies and on the remote.':
            s.requested!=null?`Moko's comment on ${label(s.requested)}: "Make it playable with 8 stars and a gap of 50, please."`:
            'Pura pushes stars and makes a proposal. Moko compares it with main and asks for a fix.';
        $('pr').hidden=s.actor!==0||!!s.pr;
        $('main').hidden=!s.people[s.actor].feature||s.pr!=='merged';
        for(const id of ['request','approve','merge']) $(id).hidden=s.actor!==1||s.pr==='merged';
    }
    function render(){
        const p=s.people[s.actor];
        $('goal').textContent=modes[mode][1];
        $('win').textContent=gitLearning.workshop(key(mode)).passed?' ✓ Achieved':'';
        $(mode).textContent=(gitLearning.workshop(key(mode)).passed?'✓ ':'')+modes[mode][0];
        timeline();
        $('check').hidden=mode==='sync';
        $('working').textContent=`${names[s.actor]}'s copy: ${p.feature?'stars':'main'}`;
        $('stars').value=p.draft.stars;
        $('space').value=p.draft.space;
        $('discard').disabled=clean(s,p);
        for(const id of ['stars','space','commit','push','pull']){
            $(id).disabled=!!p.feature&&s.pr==='merged';
        }
        $('revert').hidden=!['wrong','publish'].includes(mode);
        $('target').textContent=p.feature&&s.pr==='merged'?'It\'s merged. Press "Back to main" before you pull.':
            p.feature?'A push goes to stars. A pull takes main on the remote into stars.':'You push to and pull from main on the remote.';
        $('publication').hidden=mode!=='publish';
        $('review').hidden=mode!=='pair';
        if(mode==='pair') review();
        if(mode==='publish') $('release').textContent=`Published: ${record(s.release)} / Check of the remote: ${s.tested===s.shared?'passed':'not checked'}`;
        $('storage').textContent=gitLearning.temporary()?'It can\'t be saved. The practice lasts only while this screen is open.':'Each practice is saved in this browser.';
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
            status('The history has reached 3000 steps. Go back one step, or start this practice over.',true);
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
        $('base').textContent=`The common version is ${record(m.base)}. Choose the values to keep.`;
        $('choices').replaceChildren();
        for(const field of m.conflicts){
            const box=document.createElement('fieldset');
            box.innerHTML='<legend>'+(field==='stars'?'Number of stars':'Gap')+'</legend>';
            for(const [id,owner] of [[h,'Your copy'],[s.shared,'Remote']]){
                const value=s.nodes[id][field];
                box.insertAdjacentHTML('beforeend',`<label><input type="radio" required name="${field}" value="${value}">${owner}: ${value}</label>`);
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
    const aborted=()=>status('You stopped the merge. The information you fetched is still there.');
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
        case 'push':return `Push: ${actor} → remote, ${p.feature?'stars':'main'} ${label(p.head)}`;
        case 'fetch':return `Fetch: remote → ${actor}, fetched ${label(p.seen)} / own copy ${label(p.head)}`;
        case 'pull':return `Pull: remote → ${actor}, own copy ${label(p.head)}`;
        default:return `${actor}: ${describe(action)}`;
        }
    }
    // Scrubbing in reflection mode never changes the saved cursor or redo history.
    let reflecting=false;
    function setReflection(enabled){
        reflecting=enabled;
        $('reflect').hidden=enabled;
        $('live').hidden=!enabled;
        $('review-status').textContent=enabled?'You\'re looking back. The practice records don\'t change.':
            'While you look back, the practice records don\'t change.';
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
        status('You\'re back to where you were before looking back. Go on with the practice.');
        $('reflect').focus({preventScroll:true});
    };
    function timeline(){
        const total=log.length;
        $('rewind').disabled=$('back').disabled=!position;
        $('redo').disabled=position===total;
        $('seek').disabled=$('play').disabled=!total;
        $('seek').max=total;
        $('seek').value=position;
        $('position').textContent=`${position} / ${total} steps`;
        $('play').textContent=timer?'Ⅱ Pause':total&&position===total?'▶ Play from the start':'▶ Play';
        $('reflect').disabled=!total;
        $('future').hidden=reflecting||position===total;
        $('action-label').textContent=position?
            `Step ${position}. ${caption(log[position-1])}`:'History at the start';
    }
    function jump(index,animate=false){
        if(index<0||index>log.length)return;
        const old=s;
        const forward=index===position+1;
        const current=forward?structuredClone(s):replay(mode,log.slice(0,Math.max(0,index-1)));
        const last=log[index-1];
        const message=index?apply(current,last):'This is how it starts.';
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
        $('compare').textContent=after?'See before':'See after';
        $('action-label').textContent=after?
            `After: ${q.rejected?'Push: rejected, no change in the history':caption([q.op])}`:
            `Before: ${names[s.actor]}: ${describe([q.op])}`;
        if(after)gitRemoteMotion.draw(before,s,q.op);
    }
    function score(){
        $('correct-count').textContent=`${correct.size} of ${questions.length} correct`;
    }
    function ask(index){
        question=index;
        const q=questions[index];
        $('question-no').textContent=`Question ${index+1} of ${questions.length}`;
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
        $('your-guess').textContent=`Your prediction: ${q.options[answer]}`;
        $('verdict').textContent=(ok?'✓ Correct! ':'The answer: ')+q.options[q.correct];
        $('verdict').classList.toggle('miss',!ok);
        $('reason').textContent=q.why;
        $('next-question').textContent=question+1<questions.length?'Next question →':
            correct.size===questions.length?'To the first question':'To a question you missed';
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
        status('The thick ring is the record you\'re at now. When you switch, the other person\'s work stays as it is.');
    }
    $('as-pura').onclick=()=>{if(s.actor)act('actor',0);};
    $('as-moko').onclick=()=>{if(!s.actor)act('actor',1);};
    for(let n=2;n<=10;n++)$('stars').add(new Option(`${n}`,n));
    for(let n=30;n<=70;n+=10)$('space').add(new Option(n,n));
    $('stars').onchange=$('space').onchange=()=>act('edit',+$('stars').value,+$('space').value);
    for(const id of ['commit','discard','revert','push','fetch','pull','pr','request','approve','merge','main','test','deploy']){
        $(id).onclick=()=>act(id);
    }
    $('check').onclick=()=>{
        if(passed(s)){
            save(true);
            status('✓ Achieved! main is at the same version on the remote and in both copies.');
        } else {
            const hint=mode==='pair'&&s.pr!=='merged'?'Have you done it all: asking for a fix, checking again and merging?':
                mode==='publish'&&s.release!==s.shared?'Did you publish the latest version you checked?':
                mode==='behind'?'Keep the history of both changes, with 8 stars and a gap of 40.':'Compare the records you need with what\'s in the copies.';
            status(`Not finished yet. ${hint} Also check the letters of main on the remote and in both copies.`,true);
        }
    };
    $('reset').onclick=()=>$('confirm').showModal();
    $('restart').onclick=()=>{
        position=0;
        log=[];
        s=replay(mode,log);
        save();
        status('Back to how it was at the start.');
    };
    window.addEventListener('hashchange',load);
    window.addEventListener('git-learning-change',load);
    load();
})();
