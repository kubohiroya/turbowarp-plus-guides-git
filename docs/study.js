// SPDX-License-Identifier: MPL-2.0
// The original question and two follow-ups share the same three outcomes.
window.gitStudy = (() => {
    const results=r=>[r.quiz,...(r.followup||['',''])];
    const score=r=>results(r).filter(v=>v==='pass').length;
    const review=r=>r.flag||results(r).includes('retry');
    const exercises=[
        {mode:'branch',title:'試作',lessons:[3,4,8]},
        {mode:'merge',title:'統合',lessons:[8,9,10]},
        {mode:'restore',title:'復旧',lessons:[5,6,7]},
        {mode:'remote-pair',title:'一人二役',lessons:[13,14,22]},
        {mode:'remote-wrong',title:'誤送信',lessons:[7,11]},
        {mode:'remote-behind',title:'取り込み忘れ',lessons:[11,12,23]},
        {mode:'remote-publish',title:'公開版の復旧',lessons:[24,25]}
    ];
    const exerciseUrl=e=>e.mode.startsWith('remote-')?'remote.html#'+e.mode.slice(7):'workshop.html#'+e.mode;
    const question=(n,i)=>'progress.html#lesson-'+n+'-q'+(i+1);
    function advice(){
        const all=gitUnits.map(u=>({u,r:gitLearning.get(u.n)}));
        const retry=all.filter(a=>results(a.r).includes('retry')).sort((a,b)=>
            results(b.r).filter(x=>x==='retry').length-results(a.r).filter(x=>x==='retry').length);
        const flagged=all.find(a=>a.r.flag);
        const pending=all.find(a=>results(a.r).includes('') && (a.r.view||a.r.sim||score(a.r))) ||
            all.find(a=>results(a.r).includes(''));
        const chosen=retry[0] || flagged || pending || all.find(a=>!a.r.sim);
        if (!chosen){
            const task=exercises.find(e=>!gitLearning.workshop(e.mode).passed);
            return task?{title:`総合演習「${task.title}」に挑戦`,reason:'75問に正解し、全単元の模擬練習を終えました。今度は操作を組み合わせましょう。',links:[['課題を開く',exerciseUrl(task)]]}:
                {title:'次は自分で課題を作ろう',reason:'総合演習も達成しました。違う順序で統合すると、履歴はどう変わるでしょうか？',links:[['自由操作へ','workshop.html#free']]};
        }
        const {u,r}=chosen;
        const links=[['図解を見る',u.file+'#unit-'+u.unit],['練習する',u.exercise]];
        const title=`第${u.n}単元　${u.title}`;
        if (retry.length){
            const i=results(r).indexOf('retry');
            links.unshift([`問${i+1}を解き直す`,question(u.n,i)]);
            return {title,reason:`この単元で${results(r).filter(v=>v==='retry').length}問を間違えました。図解と練習で確かめてから、もう一度考えましょう。`,links,n:u.n,i};
        }
        if (flagged) {
            links.unshift(['復習印を見る','progress.html#lesson-'+u.n]);
            return {title,reason:'自分で復習に追加した単元です。操作の理由を説明できたら、復習の印を外しましょう。',links};
        }
        if (pending){
            const i=results(r).indexOf('');
            links.push([`問${i+1}に答える`,question(u.n,i)]);
            return {title,reason:!r.view&&!score(r)&&!r.sim?'まず図解を読んで、練習と確認問題に進みましょう。':`まだ答えていない問題があります。問${i+1}から続けましょう。`,links};
        }
        return {title,reason:'確認問題は全問正解です。次は自分で操作して結果を確かめましょう。',links:links.reverse()};
    }
    function paint(container,bank){
        const item=advice();
        const title=document.createElement('strong'), message=document.createElement('p'), actions=document.createElement('div');
        title.textContent=item.title;
        message.textContent=item.reason;
        if(item.n && bank) message.textContent+=`　問${item.i+1}「${bank(gitUnits[item.n-1])[item.i][0]}」`;
        actions.className='route';
        for(const [text,url] of item.links){
            const a=document.createElement('a');
            a.textContent=text;
            a.href=url;
            actions.append(a);
        }
        container.replaceChildren(title,message,actions);
    }
    return {results,score,review,exercises,exerciseUrl,question,paint};
})();
