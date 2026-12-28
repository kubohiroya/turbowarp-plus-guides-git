// SPDX-License-Identifier: MPL-2.0
window.gitPractice = (() => {
    const {start,apply,tip,label}=gitWorkshop;
    const questions=[
        {
            prompt:'At D on main, you change the stars from 6 to 9. You don\'t press commit yet. What happens?',
            options:['A new record, E, is added','Only your device has 9 stars, and D still has 6'],
            correct:1, op:'edit', arg:{stars:9,space:40},
            why:'What you edited is still only on your device. Compare D in the graph with the number of stars on your device.'
        },{
            prompt:'main has an unrecorded change to 9 stars. What happens when you press "Commit the change"?',
            options:['Only main moves on to the new E','trial 1 moves on to the same E, too'],
            correct:0, prepare:s=>apply(s,'edit',{stars:9,space:40}), op:'commit',
            why:'A commit moves the branch you\'re working on. main, which has HEAD, moves to E, and trial 1 stays at C.'
        },{
            prompt:'While working at D, you choose the old B and press "Make a branch from here". What happens?',
            options:['trial 2 starts from D','trial 2 starts from B, and main stays at D'],
            correct:1, prepare:s=>{s.selected=1;}, op:'fork',
            why:'The new branch starts from B, which you chose. No record is added, and the gap on your device changes to 50, as in B.'
        },{
            prompt:'You switch from D on main to trial 1. What about the stars and the history?',
            options:['You get the 8 stars and gap of 50 from C, and no record is added','You keep the 6 stars and gap of 40 from D, and a record is added'],
            correct:0, op:'switch', arg:1,
            why:'When you switch branches, the project at that branch\'s tip appears on your device. Go back to main and the project at D opens.'
        },{
            prompt:'From B, trial 1 changed the stars to 8, and main changed the gap to 40. What happens when you merge trial 1 into main?',
            options:['Both are in it: 8 stars, gap 40','It\'s replaced by trial 1: 8 stars, gap 50'],
            correct:0, op:'merge', arg:{other:1},
            why:'They changed different things from the original B, so both can be taken in. Follow the lines from E to its parents, C and D.'
        },{
            prompt:'At D on main, you choose B and press "Restore the content of this version". What happens?',
            options:['D disappears and main goes back to B','D stays, and E is added with the same content as B'],
            correct:1, prepare:s=>{s.selected=1;}, op:'restore',
            why:'Restoring in this lab records the content you chose anew. D stays as its parent, so you can compare them later.'
        }
    ];
    function example(index,after) {
        const q=questions[index], s=start('free');
        q.prepare?.(s);
        if (after) apply(s,q.op,q.arg);
        return s;
    }
    // Store one starting snapshot and accepted commands instead of duplicating the graph at every step.
    function advance(s,step) {
        const next=structuredClone(s);
        next.selected=step.selected;
        const text=apply(next,step.op,step.arg);
        return {next,text};
    }
    const verbs={edit:'Edited on your device',commit:'Commit',switch:'Switched branches',fork:'Made a branch',
        discard:'Undid the changes',merge:'Merge',restore:'Restored earlier content'};
    function describe(s,step) {
        const branch=s.branch?`trial ${s.branch}`:'main';
        return [step?verbs[step.op]:'Starting state',`${branch} (${label(tip(s))})`,
            `${s.draft.stars} stars, gap ${s.draft.space}`].join(' ');
    }
    class Timeline {
        constructor(s,stored) {
            this.first=stored?.first??structuredClone(s);
            this.steps=stored?.steps??[];
            this.position=stored?.position??0;
        }
        record(s,op,arg) {
            const step={op,arg,selected:s.selected};
            const result=advance(s,step);
            this.steps.splice(this.position,Infinity,step);
            if (this.steps.length>60) this.first=advance(this.first,this.steps.shift()).next;
            this.position=this.steps.length;
            return result;
        }
        seek(index) {
            let s=structuredClone(this.first);
            this.position=Math.min(this.steps.length,Math.max(0,index));
            for(let i=0;i<this.position;i++) s=advance(s,this.steps[i]).next;
            return s;
        }
    }
    return {Timeline,questions,example,describe};
})();
