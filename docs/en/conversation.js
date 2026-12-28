// SPDX-License-Identifier: MPL-2.0
for (const figure of document.querySelectorAll('.walkthrough, .sim-compare')) {
    const frames = Array.from(figure.querySelectorAll('.frames button'));
    const play = figure.querySelector('.play');
    let timer;
    function show(step) {
        figure.classList.toggle('advancing', step > Number(figure.dataset.step));
        figure.dataset.step = step;
        frames.forEach((frame, i) => frame.setAttribute('aria-pressed', String(i === step)));
    }
    function stop() {
        clearInterval(timer);
        timer = undefined;
        play.textContent = Number(figure.dataset.step) === frames.length - 1 ? 'Play again' : 'Play in order';
    }
    frames.forEach((frame, i) => {
        frame.disabled = false;
        frame.onclick = () => { show(i); stop(); };
    });
    play.hidden = false;
    play.onclick = () => {
        if (timer) return stop();
        if (Number(figure.dataset.step) === frames.length - 1) show(0);
        play.textContent = 'Pause';
        timer = setInterval(() => {
            const step = Number(figure.dataset.step) + 1;
            show(step);
            if (step === frames.length - 1) stop();
        }, 2400);
    };
}

// The reader can still use the ordinary links without JavaScript or storage.
for(const link of document.querySelectorAll('.sim-action a')){
    const article=link.closest('article');
    const n=Number(article.id.slice(8));
    const note=link.parentElement.querySelector('small');
    let channel;
    function stop(){
        channel?.close();
        channel=undefined;
    }
    window.addEventListener('pagehide',stop);
    link.addEventListener('click',e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!window.BroadcastChannel||!crypto.randomUUID)return;
        e.preventDefault();
        stop();
        const id=crypto.randomUUID(),url=new URL(link.href);
        url.searchParams.set('practice',id);
        const current=channel=new BroadcastChannel('git-practice-'+id);
        note.textContent='Leave this tab open and take the practice through to the end. If it didn\'t open, press again.';
        article.querySelector('.practice-conversation')?.remove();
        current.onmessage=({data})=>{
            if(current!==channel||data?.n!==n||data.route!==url.pathname+url.hash)return;
            stop();
            note.textContent=`✓ You've finished the mock practice for Unit ${n}.`;
            const reply=document.createElement('div');
            reply.className='practice-conversation';
            reply.setAttribute('role','status');
            const question=document.createElement('p');
            question.textContent='Moko: I did it! Let me explain what changed.';
            const advice=document.createElement('p');
            advice.textContent='Pura: '+gitCoach.prompt(n);
            const quiz=document.createElement('a');
            quiz.textContent='Take the quiz → (in Japanese)';
            quiz.href='../../progress.html#lesson-'+n;
            const next=document.createElement('button');
            next.type='button';
            next.textContent='Read the rest of the conversation ↓';
            next.onclick=()=>{
                const heading=reply.nextElementSibling?.matches('h3')?reply.nextElementSibling:
                    [...article.querySelectorAll('h3')].find(h=>reply.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING);
                if(heading){heading.tabIndex=-1;heading.focus();heading.scrollIntoView({block:'start'});}
            };
            reply.append(question,advice,next,quiz);
            link.parentElement.after(reply);
            if(article.contains(document.activeElement))reply.scrollIntoView({block:'nearest'});
        };
        window.open(url.href,'_blank','noopener,noreferrer');
    });
}
