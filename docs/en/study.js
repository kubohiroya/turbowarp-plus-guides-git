// SPDX-License-Identifier: MPL-2.0
// The original question and two follow-ups share the same three outcomes.
window.gitStudy = (() => {
    const results=r=>[r.quiz,...(r.followup||['',''])];
    const score=r=>results(r).filter(v=>v==='pass').length;
    const review=r=>r.flag||results(r).includes('retry');
    const exercises=[
        {mode:'branch',title:'Trial',lessons:[3,4,8]},
        {mode:'merge',title:'Merge',lessons:[8,9,10]},
        {mode:'restore',title:'Recovery',lessons:[5,6,7]},
        {mode:'remote-pair',title:'Two roles',lessons:[13,14,22]},
        {mode:'remote-wrong',title:'Wrong push',lessons:[7,11]},
        {mode:'remote-behind',title:'Forgot to pull',lessons:[11,12,23]},
        {mode:'remote-publish',title:'Fix the published version',lessons:[24,25]}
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
            return task?{title:`Try the full exercise "${task.title}"`,reason:'You answered all 75 questions correctly and finished the mock practice of every unit. Now combine the steps.',links:[['Open the challenge',exerciseUrl(task)]]}:
                {title:'Next, make a challenge yourself',reason:'You finished the full exercises, too. How does the history change if you merge in a different order?',links:[['Try freely','workshop.html#free']]};
        }
        const {u,r}=chosen;
        const links=[['Look at the pictures',u.file+'#unit-'+u.unit],['Practice',u.exercise]];
        const title=`Unit ${u.n}: ${u.title}`;
        if (retry.length){
            const i=results(r).indexOf('retry');
            links.unshift([`Answer question ${i+1} again`,question(u.n,i)]);
            return {title,reason:`You got ${results(r).filter(v=>v==='retry').length} wrong in this unit. Check with the pictures and the practice, then think again.`,links,n:u.n,i};
        }
        if (flagged) {
            links.unshift(['See the review mark','progress.html#lesson-'+u.n]);
            return {title,reason:'You added this unit to your review yourself. When you can explain why each step is needed, take the mark off.',links};
        }
        if (pending){
            const i=results(r).indexOf('');
            links.push([`Answer question ${i+1}`,question(u.n,i)]);
            return {title,reason:!r.view&&!score(r)&&!r.sim?'Read the pictures first, then go on to the practice and the questions.':`There are questions you haven't answered yet. Go on from question ${i+1}.`,links};
        }
        return {title,reason:'You got all the questions right. Next, do it yourself and check the result.',links:links.reverse()};
    }
    function paint(container,bank){
        const item=advice();
        const title=document.createElement('strong'), message=document.createElement('p'), actions=document.createElement('div');
        title.textContent=item.title;
        message.textContent=item.reason;
        if(item.n && bank) message.textContent+=` Question ${item.i+1}: "${bank(gitUnits[item.n-1])[item.i][0]}"`;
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
