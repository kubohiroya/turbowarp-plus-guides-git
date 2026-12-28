// SPDX-License-Identifier: MPL-2.0
// Keep course state on this origin. Never persist project files, answers or free text.
window.gitLearning = (() => {
    const key = 'kubohiroya.git-course.progress.v1';
    let active, memory = {}, temporary = false, cached;
    const valid = n => Number.isInteger(n) && n>=1 && n<=25;
    const storage = () => {
        if (!temporary) {
            try {
                const raw = localStorage.getItem(key) || '{}';
                if (raw===cached) return memory;
                const data = JSON.parse(raw);
                if (!data || typeof data!=='object' || Array.isArray(data)) throw new Error('Invalid progress');
                memory = data;
                cached = raw;
            } catch { temporary = true; }
        }
        return memory;
    };
    function get(n) {
        const row=storage()[n] || {};
        // Keep the original quiz field for question one in existing records.
        const extra = Array.isArray(row.followup) ? {followup:[0,1].map(i=>
            ['pass','retry'].includes(row.followup[i])?row.followup[i]:'')} : {};
        return {...extra,view:row.view===true, sim:row.sim===true,
            task:['manual','files'].includes(row.task)?row.task:'',
            quiz:['pass','retry'].includes(row.quiz)?row.quiz:'', flag:row.flag===true};
    }
    function refresh() {
        for (const link of document.querySelectorAll('[data-learning]')) {
            if (active && !document.body.classList.contains('school')) {
                link.href = '../progress.html#lesson-'+active;
                const row=get(active);
                const prefix=link.closest('#simulator-nav')?'':`Unit ${active}: `;
                link.textContent=prefix+'Progress and quiz (in Japanese)'+(row.sim?' ✓ mock practice': '')+(row.task==='files'?' ✓ files checked':'');
            }
            if (temporary) link.textContent='Your progress (on this screen only)';
        }
        if (active) window.dispatchEvent(new CustomEvent('git-learning-refresh',{detail:active}));
    }
    function set(n,patch) {
        if(!valid(n))return;
        const row = {...get(n),...patch};
        memory[n]=row;
        persist();
    }
    function persist() {
        try {
            if(!temporary){
                cached=JSON.stringify(memory);
                localStorage.setItem(key,cached);
            }
        }
        catch { temporary=true; }
        refresh();
    }
    // Workshop snapshots contain fixed choices and commit indexes only.
    function workshop(mode) {
        return storage().workshop?.[mode] || {};
    }
    function saveWorkshop(mode, state, passed, timeline) {
        const data=storage();
        data.workshop={...data.workshop,[mode]:{state,timeline,passed:passed || workshop(mode).passed===true}};
        persist();
    }
    // Compare the preview with the current progress before replacing the single storage item.
    function snapshot() {
        return JSON.parse(JSON.stringify(storage()));
    }
    function replace(expected,next) {
        if (JSON.stringify(storage())!==JSON.stringify(expected)) throw Error('The record was changed on another screen. Check the content again.');
        if (temporary) throw Error('This environment can\'t save.');
        const raw=JSON.stringify(next);
        try { localStorage.setItem(key,raw); }
        catch { throw Error('Couldn\'t save. Check the free space and settings of your device.'); }
        memory=JSON.parse(raw);
        cached=raw;
        refresh();
    }
    // A new channel belongs to one launch, never to previously saved progress.
    function simulated(n) {
        if(!valid(n))return;
        set(n,{sim:true});
        if(active===n)window.dispatchEvent(new CustomEvent('git-practice-complete',{detail:n}));
    }
    function enter(n) {
        if(!valid(n))return;
        active=n;
        if(!get(n).view)set(n,{view:true});
        else refresh();
    }
    function clear() {
        memory={};
        cached=undefined;
        try { localStorage.removeItem(key); } catch { temporary=true; }
        refresh();
    }
    function visit(element) {
        const item=element?.closest('[data-unit], article[id^="chapter-"]');
        if(item)enter(Number(item.dataset.unit || item.id.slice(8)));
    }
    function target() {
        visit(document.getElementById(location.hash.slice(1)));
    }
    document.addEventListener('click',event=>{
        const link=event.target.closest('a,button');
        if(link) visit(link);
    });
    window.addEventListener('hashchange',target);
    window.addEventListener('pageshow',refresh);
    window.addEventListener('storage',e=>{
        if(!e.key || e.key===key){
            refresh();
            window.dispatchEvent(new Event('git-learning-change'));
        }
    });
    target();
    return {get,set,enter,clear,workshop,saveWorkshop,snapshot,replace,temporary:()=>temporary,simulated,
        files:n=>set(n,{task:'files'})};
})();
