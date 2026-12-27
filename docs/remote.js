// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const {modes,names,clean,reachable,plan,apply,passed,replay}=gitRemote;
    const {label}=gitWorkshop;
    const summary=n=>'星'+n.stars+'個・間隔'+n.space;
    const key=mode=>'remote-'+mode;
    let mode,s,log;
    const record=id=>label(id)+'　'+summary(s.nodes[id]);
    const status=(message,error=false)=>{
        $('feedback').textContent=message;
        $('feedback').classList.toggle('error',error);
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
            dots.push(`<g transform="translate(${x},${y})"><title>${record(id)}</title>${head===id?'<circle r="20" class="tip"/>':''}<circle r="15" fill="${['#6047bb','#0b796b','#3c6490'][n.owner]}"/><text y="5">${label(id)}</text></g>`);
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
        s.people.forEach((p,i)=>{
            const card=$(i?'moko':'pura'),active=s.actor===i;
            const button=card.querySelector('button');
            button.setAttribute('aria-pressed',String(active));
            button.textContent=names[i]+(active?' 操作中':'に交代');
            card.classList.toggle('active',active);
            const changed=!clean(s,p);
            card.querySelector('.info').innerHTML=`<strong>${p.feature?'stars':'main'}　${label(p.head)}</strong>
                <span>${changed?'未記録の変更あり':'記録済み'}</span>${graph(p.head,p.seen)}
                ${preview(p.draft)}<b>${summary(p.draft)}</b><p>取得済み origin/main　${label(p.seen)}</p>
                ${p.localStars!=null&&p.localStars!==s.proposal?`<p>手元だけの stars　${label(p.localStars)}</p>`:''}`;
        });
        $('origin').querySelector('.info').innerHTML=`<strong>main　${label(s.shared)}</strong>
            <span>${s.mode==='pair'?'stars　'+(s.proposal===null?'未送信':label(s.proposal)):'班の共有版'}</span>
            ${graph(s.shared,s.proposal)}${preview(s.nodes[s.shared])}<b>${summary(s.nodes[s.shared])}</b>
            <p>${s.mode==='publish'?'公開中　'+label(s.release):'送信・統合で更新'}</p>`;
        for(const tree of document.querySelectorAll('.tree')) tree.scrollLeft=tree.scrollWidth;
    }
    function review(){
        const stage={'':'提案前',open:'確認待ち',changes:'修正依頼中',updated:'再確認待ち',approved:'承認済み',merged:'統合済み'};
        $('stage').textContent=stage[s.pr];
        const base=s.mergeBase??s.shared;
        $('diff').textContent='main　'+record(base)+'　←　stars　'+(s.proposal===null?'まだ共有されていません':record(s.proposal));
        $('review-note').textContent=s.pr==='merged'?'統合済み。二人の main と共有先をそろえよう。':
            s.requested!=null?'モコから '+label(s.requested)+' への指摘「星8個・間隔50で遊べるようにしてね」':
            'プラが stars を送信して提案し、モコは main との差を比べて修正を依頼します。';
        $('pr').hidden=s.actor!==0||!!s.pr;
        $('main').hidden=!s.people[s.actor].feature||s.pr!=='merged';
        for(const id of ['request','approve','merge']) $(id).hidden=s.actor!==1||s.pr==='merged';
    }
    function render(){
        const p=s.people[s.actor];
        $('goal').textContent=modes[mode][1];
        $('win').textContent=gitLearning.workshop(key(mode)).passed?'　✓ 達成済み':'';
        for(const a of document.querySelectorAll('.modes a')){
            a.textContent=(gitLearning.workshop(key(a.id)).passed?'✓ ':'')+modes[a.id][0];
            if(a.id===mode)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
        }
        $('check').hidden=mode==='sync';
        $('working').textContent=names[s.actor]+'の手元　'+(p.feature?'stars':'main');
        $('stars').value=p.draft.stars;
        $('space').value=p.draft.space;
        $('discard').disabled=clean(s,p);
        for(const id of ['stars','space','commit','push','pull']){
            $(id).disabled=!!p.feature&&s.pr==='merged';
        }
        $('revert').hidden=!['wrong','publish'].includes(mode);
        $('back').disabled=!log.length;
        $('target').textContent=p.feature&&s.pr==='merged'?'統合済みです。「main に戻る」を押してから pull しましょう。':
            p.feature?'送信先は stars。pull は共有先の main を stars に取り込みます。':'送信先・取得元は共有先の main です。';
        $('publication').hidden=mode!=='publish';
        $('review').hidden=mode!=='pair';
        if(mode==='pair') review();
        if(mode==='publish') $('release').textContent='公開中　'+record(s.release)+' ／ 共有先の点検　'+(s.tested===s.shared?'合格':'未確認');
        $('storage').textContent=gitLearning.temporary()?'保存できません。この画面限りの練習です。':'このブラウザーに練習ごとに保存します。';
        cards();
    }
    function save(ok=false){
        gitLearning.saveWorkshop(key(mode),log,ok);
        render();
    }
    function act(...action){
        if(log.length>=3000){
            render();
            status('履歴が3000手に達しました。一手戻すか、この練習を初めからやり直してください。',true);
            return;
        }
        const next=structuredClone(s);
        let message;
        try {message=apply(next,action);}
        catch(e){status(e.message,true);return;}
        const conflict=action[0]==='pull'&&plan(s,s.people[s.actor].head,s.shared).conflicts?.length;
        s=next;
        log=[...log,action];
        save();
        status(message);
        if(conflict) openConflict();
    }
    function openConflict(){
        const h=s.people[s.actor].head, m=plan(s,h,s.shared);
        $('base').textContent='共通の版 '+record(m.base)+'。残す値を選ぼう。';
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
    function load(){
        const id=location.hash.slice(1);
        mode=Object.hasOwn(modes,id)?id:'sync';
        $('conflict').close();
        $('confirm').close();
        log=gitLearning.workshop(key(mode)).state||[];
        s=replay(mode,log);
        render();
        status('太枠は今いる記録です。交代しても相手の作業はそのまま残ります。');
    }
    $('as-pura').onclick=()=>{if(s.actor)act('actor',0);};
    $('as-moko').onclick=()=>{if(!s.actor)act('actor',1);};
    for(let n=2;n<=10;n++)$('stars').add(new Option(n+'個',n));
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
                mode==='behind'?'両方の変更履歴と星8個・間隔40を残そう。':'必要な記録と手元の内容を比べよう。';
            status('まだ途中です。'+hint+'　共有先と二人の main の記号も確認しよう。',true);
        }
    };
    $('back').onclick=()=>{
        log=log.slice(0,-1);
        s=replay(mode,log);
        save();
        status('練習全体を一手戻しました。実際の送信はこの方法で取り消せません。');
    };
    $('reset').onclick=()=>$('confirm').showModal();
    $('restart').onclick=()=>{
        log=[];
        s=replay(mode,log);
        save();
        status('最初の状態に戻しました。');
    };
    window.addEventListener('hashchange',load);
    window.addEventListener('git-learning-change',load);
    load();
})();
