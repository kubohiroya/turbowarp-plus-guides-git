// SPDX-License-Identifier: MPL-2.0
(() => {
    const {tasks,start,label,mergePlan,tip,dirty,achieved}=gitWorkshop;
    const $=id=>document.getElementById(id);
    const name=i=>i===0?'main':`trial ${i}`;
    
    const kinds={開始:'Start',変更:'Change',統合:'Merge',復元:'Restore'};
    const summary=n=>`${n.stars} stars, gap ${n.space}`;
    let timeline,timer,question,correct,showAfter;
    const {Timeline,questions,example,describe}=gitPractice;
    function drawTimeline() {
        const {steps,position}=timeline;
        $('undo').disabled=$('rewind').disabled=position===0;
        $('redo').disabled=position===steps.length;
        $('play').disabled=$('seek').disabled=!steps.length;
        $('seek').max=steps.length;
        $('seek').value=position;
        $('position').textContent=`${position} / ${steps.length} steps`;
        $('action-label').textContent=describe(s,steps[position-1]);
        $('future').hidden=position===steps.length||Boolean(timer);
        $('play').textContent=timer?'Ⅱ Pause':steps.length&&position===steps.length?'▶ Play from the start':'▶ Play';
    }
    function pause() {
        if (!timer) return;
        clearInterval(timer);
        timer=null;
        drawTimeline();
    }
    function jump(index) {
        const previous=s.nodes.length;
        s=timeline.seek(index);
        if (timeline.position===timeline.steps.length) pause();
        save(describe(s,timeline.steps[timeline.position-1]),s.nodes.length>previous?tip(s):undefined);
    }
    function play() {
        if (timer) return pause();
        if (timeline.position===timeline.steps.length) jump(0);
        timer=setInterval(()=>jump(timeline.position+1),Number($('speed').value));
        drawTimeline();
    }
    $('play').onclick=play;
    $('speed').onchange=()=>{if(timer){pause();play();}};
    $('seek').oninput=()=>{pause();jump(+$('seek').value);};
    $('rewind').onclick=()=>{pause();jump(0);};
    $('undo').onclick=()=>{pause();jump(timeline.position-1);};
    $('redo').onclick=()=>{pause();jump(timeline.position+1);};
    // Stop playback before the learner inspects a node or starts an edit.
    function interrupt(e) {
        if (!e.target.closest('#play,#speed') && e.target.closest('button,select,input,a')) pause();
    }
    document.addEventListener('pointerdown',interrupt,true);
    document.addEventListener('focusin',interrupt);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
    window.addEventListener('pagehide',pause);

    function showExample(after) {
        showAfter=after;
        s=example(question,after);
        render(after&&s.nodes.length>4?tip(s):undefined);
        $('compare').textContent=after?'See before':'See after';
        $('example-state').textContent=(after?'After: ':'Before: ')+name(s.branch)+' '+summary(s.draft);
    }
    function countCorrect() {
        $('correct-count').textContent='Correct: '+correct.size+' / '+questions.length;
    }
    function ask(index) {
        question=index;
        const q=questions[index];
        $('question-no').textContent='Question '+(index+1)+' / '+questions.length;
        $('prompt').textContent=q.prompt;
        $('answers').replaceChildren();
        for (const [i,option] of q.options.entries()) {
            const label=document.createElement('label'),input=document.createElement('input');
            input.type='radio';
            input.required=true;
            input.name='prediction';
            input.value=i;
            label.append(input,' '+option);
            $('answers').append(label);
        }
        $('outcome').hidden=true;
        $('guess').hidden=false;
        $('next-question').textContent='Next question →';
        countCorrect();
        showExample(false);
    }
    $('guess').onsubmit=e=>{
        e.preventDefault();
        const q=questions[question];
        const answer=Number(new FormData(e.target).get('prediction'));
        const ok=answer===q.correct;
        if (ok) correct.add(question);
        gitLearning.saveWorkshop(mode,{correct:[...correct]},correct.size===questions.length);
        $('guess').hidden=true;
        $('outcome').hidden=false;
        $('your-guess').textContent=q.prompt+' Your prediction: '+q.options[answer];
        $('verdict').textContent=(ok?'✓ Just as you predicted!':'That\'s not what you predicted.')+' '+q.options[q.correct];
        $('verdict').classList.toggle('miss',!ok);
        $('reason').textContent=q.why;
        $('next-question').textContent=question+1<questions.length?'Next question →':
            correct.size<questions.length?'To an unsolved question →':'Try it freely →';
        countCorrect();
        showExample(true);
        $('verdict').focus({preventScroll:true});
    };
    $('compare').onclick=()=>showExample(!showAfter);
    $('retry').onclick=()=>ask(question);
    $('next-question').onclick=()=>{
        if (question+1<questions.length) ask(question+1);
        else if(correct.size<questions.length) ask(questions.findIndex((_,i)=>!correct.has(i)));
        else location.hash='free';
    };
    let mode, s, other, pending;
    const fields={stars:'Number of stars',space:'Gap'};
    for (let n=2;n<=10;n++) $('stars').add(new Option(`${n}`,n));
    for (let n=30;n<=70;n+=10) $('space').add(new Option(n,n));
    const notice=(message,error=false)=>{
        $('notice').textContent=message;
        $('notice').classList.toggle('error',error);
        $('notice').classList.remove('quiet');
    };
    function graph(added) {
        const tracks=$('tracks');
        const compact=matchMedia('(max-width:480px)').matches;
        const gap=compact?58:87, margin=compact?40:64;
        const width=margin*2+(s.nodes.length-1)*gap, height=24+s.refs.length*88;
        const x=i=>margin+i*gap, y=j=>56+j*88;
        const ns='http://www.w3.org/2000/svg';
        const svg=document.createElementNS(ns,'svg');
        svg.setAttribute('width',width);
        svg.setAttribute('height',height);
        svg.setAttribute('aria-hidden','true');
        tracks.style.width=width+'px';
        tracks.style.height=height+'px';
        tracks.replaceChildren(svg);
        const palette=['#6552ca','#088373','#cc5d17','#386fbf','#b73579'];
        s.nodes.forEach((node,i)=>{
            const top=y(node.branch), color=palette[node.branch%palette.length];
            for (const parent of node.parents) {
                const bottom=y(s.nodes[parent].branch);
                const edge=document.createElementNS(ns,'path');
                edge.setAttribute('d',`M${x(parent)} ${bottom} C${x(parent)+gap*.55} ${bottom} ${x(i)-gap*.55} ${top} ${x(i)} ${top}`);
                edge.setAttribute('stroke',color);
                if (added===i) edge.classList.add('new');
                svg.append(edge);
            }
            const b=document.createElement('button');
            b.type='button';
            b.textContent=label(i);
            b.className='dot'+(added===i?' new':'');
            b.style.cssText=`left:${x(i)}px;top:${top}px;--dot:${color}`;
            const refs=s.refs.flatMap((id,j)=>id===i?[(j===s.branch?'HEAD → ':'')+name(j)]:[]);
            b.title=[label(i),...refs,summary(node)].join(' ');
            b.setAttribute('aria-label',b.title);
            b.setAttribute('aria-pressed',String(i===s.selected));
            const caption=document.createElement('span');
            caption.className='caption';
            caption.textContent=i===tip(s)?'HEAD':kinds[node.kind];
            b.append(caption);
            if (refs.length) {
                const tag=document.createElement('span');
                tag.className='tag';
                tag.textContent=name(i===tip(s)?s.branch:s.refs.indexOf(i))+(refs.length>1?' +'+(refs.length-1):'');
                b.append(tag);
            }
            b.onclick=()=>{
                s.selected=i;
                inspect();
                notice('You chose which record to show. The project on your device doesn\'t change.');
            };
            tracks.append(b);
        });
        const view=$('graph'), here=x(s.selected);
        if (here>view.scrollLeft+view.clientWidth-44 || here<view.scrollLeft+44) view.scrollLeft=here-view.clientWidth/2;
        view.scrollTop=y(s.nodes[s.selected].branch)-view.clientHeight/2;
    }
    function inspect() {
        const node=s.nodes[s.selected];
        [...$('tracks').querySelectorAll('button')].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===s.selected)));
        $('selection').textContent=label(s.selected)+' '+summary(node);
        const refs=s.refs.flatMap((id,i)=>id===s.selected?[name(i)]:[]);
        $('comparison').textContent=[
            node.parents.length?'Parent record: '+node.parents.map(label).join(' and '):'First record',
            node.from!==undefined?`restored from ${label(node.from)}`:'',
            refs.length?'Tip of '+refs.join(', '):'',
            ...Object.keys(fields).filter(k=>s.draft[k]!==node[k]).map(k=>`${fields[k]} differs from your device`)
        ].filter(Boolean).join(' / ');
    }
    function preview() {
        const {stars,space}=s.draft;
        $('stars').value=stars;
        $('space').value=space;
        const step=space*.46;
        $('sky').innerHTML='<path d="M0 122 Q90 71 184 121 T348 102 V148 H0Z" fill="#5750ad"/><path d="M0 120 Q50 155 185 121 T348 122 V148 H0Z" fill="#8c83e4"/>'+
            Array.from({length:stars},(_,i)=>`<path fill="#ffda62" transform="translate(${170+(i-(stars-1)/2)*step} ${63-15*Math.sin(i*1.35)})" d="M0 -10 L3 -3 10 -3 5 2 6 9 0 5 -6 9 -5 2 -10 -3 -3 -3Z"/>`).join('');
        $('sky').setAttribute('aria-label',summary(s.draft));
        $('badge').textContent=dirty(s)?'Not recorded':'Recorded';
        $('badge').className=dirty(s)?'changed':'';
        $('discard').disabled=!dirty(s);
        const base=s.nodes[tip(s)];
        $('changes').textContent=dirty(s)?Object.keys(fields).filter(k=>base[k]!==s.draft[k])
            .map(k=>fields[k]+' '+base[k]+' → '+s.draft[k]).join(' / '):`The same as record ${label(tip(s))}.`;
    }
    function render(added) {
        if(mode!=='predict')drawTimeline();
        $('storage').textContent=gitLearning.temporary()?'This can\'t be saved, so you can practice on this screen only.':'Each practice is saved in this browser.';
        $('win').textContent=gitLearning.workshop(mode).passed?'✓ Achieved':'';
        for (const a of document.querySelectorAll('.modes a')){
            const key=a.hash.slice(1);
            a.textContent=(gitLearning.workshop(key).passed?'✓ ':'')+tasks[key][0];
            if(key===mode)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
        }
        $('op-branch').replaceChildren();
        $('other').replaceChildren();
        s.refs.forEach((id,i)=>{
            const text=`${name(i)} (${label(id)})`;
            $('op-branch').add(new Option(text,i));
            if (i!==s.branch) $('other').add(new Option(text,i));
        });
        $('op-branch').value=s.branch;
        if (s.refs[other]===undefined || other===s.branch) other=s.refs.findIndex((_,i)=>i!==s.branch);
        $('other').disabled=$('op-merge').disabled=other<0;
        $('other').value=other;
        $('head').textContent='HEAD → '+name(s.branch);
        direction();
        graph(added);
        inspect();
        preview();
    }
    function direction(){
        $('direction').textContent=other<0?'Choose a record to make a new branch.':`Brings the changes of ${name(other)} into ${name(s.branch)}.`;
    }
    function load(){
        pause();
        mode=Object.hasOwn(tasks,location.hash.slice(1))?location.hash.slice(1):'free';
        const saved=gitLearning.workshop(mode);
        const predicting=mode==='predict';
        document.querySelector('.studio').classList.toggle('predicting',predicting);
        $('prediction').hidden=!predicting;
        other=-1;
        $('conflict').close();
        $('confirm').close();
        const trouble=['extra','misplaced','rescue'].includes(mode);
        $('title').textContent=mode==='free'?'Add stars or change the gap':
            (trouble?'Problem: ':predicting?'':'Full exercise: ')+tasks[mode][0];
        $('goal').textContent=tasks[mode][1];
        $('check').hidden=mode==='free'||predicting;
        if(predicting) {
            correct=new Set(saved.state?.correct||[]);
            ask(Math.max(0,questions.findIndex((_,i)=>!correct.has(i))));
            return;
        }
        s=saved.state || start(mode);
        timeline=new Timeline(s,saved.timeline);
        render();
        notice('HEAD shows the branch you\'re on. Choose circles and compare what\'s in them.');
        $('notice').classList.add('quiet');
    }
    function save(message,added,passed=false){
        gitLearning.saveWorkshop(mode,s,passed,timeline);
        render(added);
        notice(message);
    }
    function act(op,arg){
        pause();
        let next,text;
        try { ({next,text}=timeline.record(s,op,arg)); }
        catch (e) {
            $('op-branch').value=s.branch;
            notice(e.message,true);
            return;
        }
        const added=next.nodes.length>s.nodes.length?tip(next):undefined;
        s=next;
        save(text,added);
    }
    $('stars').onchange=$('space').onchange=()=>act('edit',{stars:+$('stars').value,space:+$('space').value});
    $('op-branch').onchange=()=>act('switch',+$('op-branch').value);
    $('other').onchange=()=>{other=+$('other').value;direction();};
    $('op-restore').onclick=()=>act('restore');
    for (const op of ['fork','commit','discard']) $(op).onclick=()=>act(op);
    $('op-merge').onclick=()=>{
        const plan=mergePlan(s,other);
        if (dirty(s)||!plan.conflicts?.length) return act('merge',{other});
        pending=plan.conflicts;
        $('base').textContent=`The common record ${label(plan.base)} has ${summary(s.nodes[plan.base])}. Choose the values to keep.`;
        $('conflict-fields').replaceChildren();
        for (const k of pending) {
            const field=document.createElement('fieldset');
            field.innerHTML='<legend>'+fields[k]+'</legend>';
            for (const branch of [s.branch,other]) {
                const value=s.nodes[s.refs[branch]][k];
                const choice=document.createElement('label');
                const radio=document.createElement('input');
                radio.type='radio';
                radio.name=k;
                radio.value=value;
                radio.required=true;
                choice.append(radio,` ${name(branch)}: ${value}`);
                field.append(choice);
            }
            $('conflict-fields').append(field);
        }
        $('conflict').showModal();
    };
    $('abort').onclick=()=>{
        $('conflict').close();
        notice('You stopped the merge. Both branches are still there.');
    };
    $('conflict').oncancel=()=>notice('You stopped the merge. Both branches are still there.');
    $('resolve').onsubmit=e=>{
        e.preventDefault();
        const data=new FormData(e.target);
        $('conflict').close();
        act('merge',{other,choices:Object.fromEntries(pending.map(k=>[k,Number(data.get(k))]))});
    };
    $('reset').onclick=()=>$('confirm').showModal();
    $('restart').onclick=()=>{
        s=start(mode);
        timeline=new Timeline(s);
        other=-1;
        save('This practice is back to how it started.');
    };
    $('check').onclick=()=>{
        if (achieved(s,mode)) save('✓ Achieved! '+({
            misplaced:'You kept the trial\'s record on another branch, and put main back to its earlier content.',
            extra:'You added only stars and didn\'t change the gap.',
            rescue:'You got the number of stars back and kept the new gap.',
            branch:'You kept the main line and tried things on another branch.',merge:'You kept the history of both changes and made the version you agreed on.',restore:'You kept the record that went wrong, too, and restored the earlier content.'})[mode],undefined,true);
        else notice(dirty(s)&&mode!=='extra'?'There are unrecorded changes. The check uses what\'s recorded.':({
            misplaced:'If you make a trial branch from C, that branch keeps C. Check that you went back to main before you restored.',
            extra:'Compare the gap in B with the one on your device. If you\'ve recorded an extra change, undo one step and fix it.',
            rescue:'Combine the number of stars in C with the gap in D. If you restored the whole of C, look at the gap again, too.',
            branch:'Is main still at B? See whether another branch goes on from B with 8 stars and a gap of 50.',
            merge:'Are both C and D in main\'s history? Check the number of stars and the gap, too.',
            restore:'Leave C on main, and make a record restored from an earlier version.'
        })[mode],true);
    };
    matchMedia('(max-width:480px)').addEventListener('change',()=>{graph();inspect();});
    window.addEventListener('hashchange',load);
    window.addEventListener('git-learning-change',load);
    load();
})();
