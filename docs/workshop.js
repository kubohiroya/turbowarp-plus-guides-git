// SPDX-License-Identifier: MPL-2.0
(() => {
    const {tasks,start,label,mergePlan,tip,dirty,achieved}=gitWorkshop;
    const $=id=>document.getElementById(id);
    const name=i=>i===0?'main':`試作${i}`;
    // 保存する記録の種類（kind）は言語によらず同じ値。画面に出す名前だけをここで決める。
    const kinds={開始:'開始',変更:'変更',統合:'統合',復元:'復元'};
    const summary=n=>`星${n.stars}個・間隔${n.space}`;
    let timeline,timer,question,correct,showAfter;
    const {Timeline,questions,example,describe}=gitPractice;
    function drawTimeline() {
        const {steps,position}=timeline;
        $('undo').disabled=$('rewind').disabled=position===0;
        $('redo').disabled=position===steps.length;
        $('play').disabled=$('seek').disabled=!steps.length;
        $('seek').max=steps.length;
        $('seek').value=position;
        $('position').textContent=`${position} / ${steps.length} 手`;
        $('action-label').textContent=describe(s,steps[position-1]);
        $('future').hidden=position===steps.length||Boolean(timer);
        $('play').textContent=timer?'Ⅱ 一時停止':steps.length&&position===steps.length?'▶ 最初から再生':'▶ 再生';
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
        $('compare').textContent=after?'操作前を見る':'操作後を見る';
        $('example-state').textContent=(after?'操作後　':'操作前　')+name(s.branch)+'　'+summary(s.draft);
    }
    function countCorrect() {
        $('correct-count').textContent='正解済み '+correct.size+' / '+questions.length;
    }
    function ask(index) {
        question=index;
        const q=questions[index];
        $('question-no').textContent='予想問題 '+(index+1)+' / '+questions.length;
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
        $('next-question').textContent='次の問題へ →';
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
        $('your-guess').textContent=q.prompt+'　あなたの予想：'+q.options[answer];
        $('verdict').textContent=(ok?'✓ 予想どおり！':'予想と違いましたね。')+'　'+q.options[q.correct];
        $('verdict').classList.toggle('miss',!ok);
        $('reason').textContent=q.why;
        $('next-question').textContent=question+1<questions.length?'次の問題へ →':
            correct.size<questions.length?'未正解の問題へ →':'自由操作で試す →';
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
    const fields={stars:'星の数',space:'間隔'};
    for (let n=2;n<=10;n++) $('stars').add(new Option(`${n}個`,n));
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
            b.title=[label(i),...refs,summary(node)].join('　');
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
                notice('表示する記録を選びました。手元の作品は変わりません。');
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
        $('selection').textContent=label(s.selected)+'　'+summary(node);
        const refs=s.refs.flatMap((id,i)=>id===s.selected?[name(i)]:[]);
        $('comparison').textContent=[
            node.parents.length?'親の記録 '+node.parents.map(label).join(' と '):'最初の記録',
            node.from!==undefined?`${label(node.from)} から復元`:'',
            refs.length?'枝の先端 '+refs.join('、'):'',
            ...Object.keys(fields).filter(k=>s.draft[k]!==node[k]).map(k=>`${fields[k]}が手元と違います`)
        ].filter(Boolean).join(' ／ ');
    }
    function preview() {
        const {stars,space}=s.draft;
        $('stars').value=stars;
        $('space').value=space;
        const step=space*.46;
        $('sky').innerHTML='<path d="M0 122 Q90 71 184 121 T348 102 V148 H0Z" fill="#5750ad"/><path d="M0 120 Q50 155 185 121 T348 122 V148 H0Z" fill="#8c83e4"/>'+
            Array.from({length:stars},(_,i)=>`<path fill="#ffda62" transform="translate(${170+(i-(stars-1)/2)*step} ${63-15*Math.sin(i*1.35)})" d="M0 -10 L3 -3 10 -3 5 2 6 9 0 5 -6 9 -5 2 -10 -3 -3 -3Z"/>`).join('');
        $('sky').setAttribute('aria-label',summary(s.draft));
        $('badge').textContent=dirty(s)?'未記録':'記録済み';
        $('badge').className=dirty(s)?'changed':'';
        $('discard').disabled=!dirty(s);
        const base=s.nodes[tip(s)];
        $('changes').textContent=dirty(s)?Object.keys(fields).filter(k=>base[k]!==s.draft[k])
            .map(k=>fields[k]+'　'+base[k]+' → '+s.draft[k]).join(' ／ '):`記録 ${label(tip(s))} と同じです。`;
    }
    function render(added) {
        if(mode!=='predict')drawTimeline();
        $('storage').textContent=gitLearning.temporary()?'保存できないため、この画面だけで練習できます。':'練習ごとにこのブラウザーに保存します。';
        $('win').textContent=gitLearning.workshop(mode).passed?'✓ 達成済み':'';
        for (const a of document.querySelectorAll('.modes a')){
            const key=a.hash.slice(1);
            a.textContent=(gitLearning.workshop(key).passed?'✓ ':'')+tasks[key][0];
            if(key===mode)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
        }
        $('op-branch').replaceChildren();
        $('other').replaceChildren();
        s.refs.forEach((id,i)=>{
            const text=`${name(i)}（${label(id)}）`;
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
        $('direction').textContent=other<0?'記録を選んで新しい枝を作れます。':`${name(other)} の変更を ${name(s.branch)} に取り込みます。`;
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
        $('title').textContent=mode==='free'?'星を増やしたり、間隔を変えたりしよう':
            (trouble?'トラブル解決　':predicting?'':'総合演習 ')+tasks[mode][0];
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
        notice('HEAD は今いる枝を示します。丸を選んで内容を比べましょう。');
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
        $('base').textContent=`共通の記録 ${label(plan.base)} は${summary(s.nodes[plan.base])}。残す値を選びましょう。`;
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
                choice.append(radio,` ${name(branch)} の ${value}`);
                field.append(choice);
            }
            $('conflict-fields').append(field);
        }
        $('conflict').showModal();
    };
    $('abort').onclick=()=>{
        $('conflict').close();
        notice('統合を中止しました。両方の枝が残っています。');
    };
    $('conflict').oncancel=()=>notice('統合を中止しました。両方の枝が残っています。');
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
        save('この練習の最初の状態に戻しました。');
    };
    $('check').onclick=()=>{
        if (achieved(s,mode)) save('✓ 達成！　'+({
            misplaced:'試作の記録を別の枝に残し、main の内容を戻せました。',
            extra:'間隔を変えずに星だけを増やせました。',
            rescue:'新しい間隔を保ちながら星の数を取り戻せました。',
            branch:'本編を残して別の枝で試せました。',merge:'二つの変更履歴を残して合意した版にできました。',restore:'失敗した記録も残し、前の内容を復元できました。'})[mode],undefined,true);
        else notice(dirty(s)&&mode!=='extra'?'未記録の変更があります。記録した内容で判定します。':({
            misplaced:'C から試作の枝を作ると、その枝に C を残せます。復元する前に main に戻ったか確かめましょう。',
            extra:'B と手元の間隔を比べましょう。余計な変更を記録した場合は、一手戻してから直せます。',
            rescue:'C の星の数と D の間隔を組み合わせます。C を丸ごと復元した場合は間隔も見直しましょう。',
            branch:'main は B のままですか？　別の枝が B を引き継ぎ、星8個・間隔50か見てみましょう。',
            merge:'main の履歴に C と D の両方がありますか？　星の数と間隔も確認しましょう。',
            restore:'main に C を残して、以前の版から復元した記録を作りましょう。'
        })[mode],true);
    };
    matchMedia('(max-width:480px)').addEventListener('change',()=>{graph();inspect();});
    window.addEventListener('hashchange',load);
    window.addEventListener('git-learning-change',load);
    load();
})();
