// SPDX-License-Identifier: MPL-2.0
(() => {
    const bar = document.getElementById('simulator-nav');
    bar.innerHTML = `<div class="switch-unit">
        <a id="previous-unit" aria-label="前の単元">← <span>前の単元</span></a>
        <select id="all" aria-label="練習する単元を選ぶ"></select>
        <a id="next-unit" aria-label="次の単元"><span>次の単元</span> →</a>
    </div>
    <div class="unit-links">
        <a id="diagram">図解に戻る</a>
        <a id="lesson"></a>
        <a data-learning href="progress.html">進捗と確認問題</a>
        <button type="button" id="reset" title="保存済みの学習記録は残ります"><span aria-hidden="true">↺</span> この単元をやり直す</button>
    </div>`;
    const select = bar.querySelector('#all');
    for (const u of gitUnits) select.add(new Option(u.title,u.exercise));
    select.onchange = () => { location.href = select.value; };

    function adjacent(id, unit) {
        const link = bar.querySelector(id);
        if (unit) {
            link.href = unit.exercise;
            link.title = `第${unit.n}単元　${unit.title}`;
            link.removeAttribute('aria-disabled');
        } else {
            link.removeAttribute('href');
            link.removeAttribute('title');
            link.setAttribute('aria-disabled','true');
        }
    }
    window.addEventListener('git-learning-refresh', ({detail:n}) => {
        for (const item of gitUnits) {
            const mark = gitLearning.get(item.n).sim ? '✓ ' : '';
            select.options[item.n-1].text = `${mark}第${item.n}単元　${item.title}`;
        }
        const u = gitUnits[n-1];
        select.value = u.exercise;
        adjacent('#previous-unit',gitUnits[n-2]);
        adjacent('#next-unit',gitUnits[n]);
        bar.querySelector('#diagram').href = u.file+'#unit-'+u.unit;
        const lesson = bar.querySelector('#lesson');
        lesson.href = (u.talk||'talk-lessons/'+u.file)+'#chapter-'+String(n).padStart(2,'0');
        lesson.textContent = `第${n}単元の会話と解説`;
    });
})();

// Each tab may only reply to the launch for its original unit.
(() => {
    const url=new URL(location.href);
    if(!window.BroadcastChannel)return;
    const slot='git-practice-return';
    let attempt=url.searchParams.get('practice'),route=url.pathname+url.hash;
    // Return from another unit in the same tab without forwarding the token in every link.
    try{
        if(attempt)sessionStorage.setItem(slot,JSON.stringify({attempt,route}));
        else ({attempt,route}=JSON.parse(sessionStorage.getItem(slot)||'{}'));
    }catch{/* A direct launch still works when storage is blocked. */}
    if(typeof attempt!=='string'||!/^[a-f0-9-]{36}$/.test(attempt))return;
    const unit=gitUnits.find(u=>{
        const target=new URL(u.exercise,url);
        return target.pathname+target.hash===route;
    });
    if(!unit)return;
    const status=document.createElement('div');
    status.className='practice-return';
    status.setAttribute('role','status');
    document.getElementById('simulator-nav').after(status);
    let done=false;
    function show(){
        status.hidden=location.pathname+location.hash!==route;
        status.textContent=done?'✓ 練習完了。元のタブに戻って、二人の会話の続きを読みましょう。':
            '第'+unit.n+'単元の会話と連動中。今回の練習を最後まで進めましょう。';
    }
    show();
    window.addEventListener('hashchange',show);
    window.addEventListener('git-practice-complete',({detail:n})=>{
        if(done||n!==unit.n||location.pathname+location.hash!==route)return;
        const channel=new BroadcastChannel('git-practice-'+attempt);
        channel.postMessage({route,n,prompt:gitCoach.prompt(n)});
        try{sessionStorage.removeItem(slot);}catch{/* Storage is optional. */}
        channel.close();
        done=true;
        show();
        status.scrollIntoView({block:'nearest'});
    });
})();
