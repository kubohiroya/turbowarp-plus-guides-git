// SPDX-License-Identifier: MPL-2.0
window.gitRemoteMotion=(()=>{
    const $=id=>document.getElementById(id);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const root=document.querySelector('.places');
    const person=i=>$(i?'moko':'pura');
    const active=new Set();
    function stop(){
        for(const anim of active)anim.cancel();
        active.clear();
        root.querySelectorAll('.flight').forEach(el=>el.remove());
    }
    function preference(){
        stop();
        $('motion').checked=!reduced.matches;
        $('motion').disabled=reduced.matches;
    }
    preference();
    reduced.addEventListener('change',preference);
    $('motion').onchange=stop;
    const node=(card,id)=>card.querySelector(`[data-node="${id}"]`);
    function center(el){
        const box=el.getBoundingClientRect();
        return {x:box.left+box.width/2,y:box.top+box.height/2};
    }
    function draw(before,after,op){
        stop();
        if(!$('motion').checked||reduced.matches||!root.animate)return;
        const duration=Math.min(950,+$('speed').value*.78);
        function animate(el,frames,delay=0,length=1){
            const anim=el.animate(frames,{duration:duration*length,delay:duration*delay,easing:'ease-in-out',fill:'backwards'});
            active.add(anim);
            anim.onfinish=()=>{active.delete(anim);if(el.classList.contains('flight'))el.remove();};
        }
        function highlight(card,id,oldId,delay=0){
            const dest=node(card,id);
            if(!dest)return;
            const dot=dest.querySelector('.commit-dot');
            animate(dot,[{stroke:'#ee9b22',strokeWidth:5},{stroke:'transparent',strokeWidth:0}],delay,1-delay);
            const ring=dest.querySelector('.tip'),old=node(card,oldId);
            if(ring&&old&&id!==oldId){
                const a=center(old),b=center(dest);
                const scale=dest.getScreenCTM().a||1;
                animate(ring,[{transform:`translate(${(a.x-b.x)/scale}px,${(a.y-b.y)/scale}px)`},{transform:'translate(0,0)'}],delay,1-delay);
            }
        }
        function fly(from,to,id){
            const source=node(from,id),dest=node(to,id);
            if(!source||!dest)return;
            const box=root.getBoundingClientRect();
            const point=el=>{
                const p=center(el),bounds=el.closest('.tree').getBoundingClientRect();
                return {x:Math.max(bounds.left+17,Math.min(bounds.right-17,p.x))-box.left-17,y:p.y-box.top-17};
            };
            const a=point(source),b=point(dest);
            const el=document.createElement('span');
            el.className='flight';
            el.setAttribute('aria-hidden','true');
            el.dataset.op=op;
            el.textContent=gitWorkshop.label(id);
            el.style.left=el.style.top='0';
            root.append(el);
            const frame=(x,y,opacity)=>({transform:`translate(${x}px,${y}px)`,opacity});
            animate(el,[frame(a.x,a.y,0),{...frame(a.x,a.y,1),offset:.12},
                frame((a.x+b.x)/2,(a.y+b.y)/2-24,1),{...frame(b.x,b.y,1),offset:.91},frame(b.x,b.y,0)],0,.8);
        }
        const actor=after.actor,card=person(actor),p=after.people[actor],old=before.people[actor];
        const origin=$('origin');
        if(op==='push'&&(p.feature?after.proposal!==before.proposal:after.shared!==before.shared)){
            fly(card,origin,p.head);
            highlight(origin,p.head,before.shared,.58);
        }else if(op==='merge'){
            highlight(origin,after.shared,before.shared);
        }else if(op==='fetch'||op==='pull'){
            const incoming=p.seen!==old.seen;
            if(incoming)fly(origin,card,p.seen);
            if(p.head!==old.head)highlight(card,p.head,old.head,incoming ? .55 : 0);
            else if(incoming)highlight(card,p.seen,p.seen,.55);
        }else if(p.head!==old.head)highlight(card,p.head,old.head);
        else if(op==='edit'||op==='discard')animate(card.querySelector('.stars'),[{opacity:.1},{opacity:1}],0,.5);
    }
    return {draw,stop};
})();
