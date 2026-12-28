// SPDX-License-Identifier: MPL-2.0
// The three repositories share immutable commit IDs. Only the refs move on a transfer.
window.gitRemote = (() => {
    const {label,mergePlan}=gitWorkshop;
    const modes={
        sync:['Try freely','Change the stars in one copy, record it, and send it to the remote. Switch to the other person and see how fetching and merging differ.'],
        pair:['Two roles','Pura proposes 7 stars. Moko points something out, so change it to 8 stars with a gap of 50. Check again, merge, and get both people\'s main to match.'],
        wrong:['4. Wrong push','Pura pushed the trial C to main by mistake. Keep C in the history, bring back the right content of B, and get both copies to match.'],
        behind:['5. Forgot to pull','Moko changed to 8 stars. Not knowing that, Pura changed the gap to 40. Keep both records, and get main on the remote and in both copies to match.'],
        publish:['6. Fix the published version','The wrong version C is published. Share the right content of B as a new record, and publish the version you checked. Update both copies, too.']
    };
    const names=['Pura','Moko'];
    const copy=({stars,space})=>({stars,space});
    const same=(a,b)=>a.stars===b.stars&&a.space===b.space;
    const valid=(stars,space)=>Number.isInteger(stars)&&stars>=2&&stars<=10&&[30,40,50,60,70].includes(space);
    function check(ok,message='The step data can\'t be read.'){
        if (!ok) throw Error(message);
    }
    function start(mode) {
        check(Object.hasOwn(modes,mode));
        const nodes=[
            {stars:5,space:60,parents:[],owner:2},
            {stars:6,space:50,parents:[0],owner:2}
        ];
        const person=()=>({head:1,seen:1,draft:copy(nodes[1])});
        const s={mode,nodes,shared:1,people:[person(),person()],actor:0,proposal:null,pr:'',release:null,tested:null};
        if(mode==='pair') {
            s.people[0].feature=true;
            nodes.push({stars:7,space:50,parents:[1],owner:0});
            move(s,s.people[0],2);
        } else if(mode==='behind') {
            nodes.push({stars:8,space:50,parents:[1],owner:1},{stars:6,space:40,parents:[1],owner:0});
            s.people[1].seen=s.shared=2;
            move(s,s.people[1],2);
            move(s,s.people[0],3);
        } else if(mode!=='sync') {
            nodes.push({stars:3,space:70,parents:[1],owner:0});
            s.people[0].seen=s.shared=2;
            move(s,s.people[0],2);
            if(mode==='publish') s.release=2;
        }
        return s;
    }
    function move(s,p,id){
        p.head=id;
        p.draft=copy(s.nodes[id]);
    }
    const plan=(s,a,b)=>mergePlan({nodes:s.nodes,branch:0,refs:[a,b]},1);
    const clean=(s,p)=>same(p.draft,s.nodes[p.head]);
    function append(s,p,data,parents,extra={}){
        const id=s.nodes.push({...copy(data),parents,owner:s.actor,...extra})-1;
        move(s,p,id);
        return label(id);
    }
    function reachable(s,head){
        const ids=new Set(), stack=[head];
        while(stack.length){
            const id=stack.pop();
            if(ids.has(id)) continue;
            ids.add(id);
            stack.push(...s.nodes[id].parents);
        }
        return ids;
    }
    function apply(s,action){
        check(Array.isArray(action)&&typeof action[0]==='string');
        const [op,a,b]=action;
        const p=s.people[s.actor], h=p.head, r=s.shared;
        const target=p.feature?'stars':'main';
        const pristine=()=>check(clean(s,p),'There are unrecorded changes in your copy. Commit them or undo them.');
        const count={actor:2,edit:3,resolve:3};
        check(action.length===(Object.hasOwn(count,op)?count[op]:1));
        if(p.feature&&s.pr==='merged'&&['edit','commit','push','pull','resolve'].includes(op)){
            throw Error('The proposal is already merged. Go back to main and take it in.');
        }
        switch(op){
        case 'actor':
            check(a===0||a===1);
            s.actor=a;
            return `Switched to ${names[a]}. Switching alone doesn't update that copy.`;
        case 'edit':
            check(valid(a,b));
            p.draft={stars:a,space:b};
            return 'You changed only the stars in your copy. Commit to keep it in the history.';
        case 'discard':
            move(s,p,h);
            return `Your copy is back to record ${label(h)}.`;
        case 'commit':
            check(!clean(s,p),'Change the number of stars or the gap first.');
            return `Recorded ${append(s,p,p.draft,[h])} in your copy. It hasn't reached the remote yet.`;
        case 'revert':
            check(['wrong','publish'].includes(s.mode));
            pristine();
            check(!same(s.nodes[h],s.nodes[1]),'It already has the same content as B.');
            return `Recorded the content of B in your copy as a new record, ${append(s,p,s.nodes[1],[h],{restored:true})}.`;
        case 'push': {
            const old=p.feature?s.proposal:r;
            check(old!==h,clean(s,p)?'There are no new records to send.':'Unrecorded changes can\'t be sent. Commit them first.');
            check(old===null||reachable(s,h).has(old),`Can't push. Your copy doesn't include ${label(old)} from the remote. Check with a fetch, then take it in with a pull.`);
            if(p.feature){
                s.proposal=h;
                if(s.pr) s.pr='updated';
            } else {
                s.shared=h;
                p.seen=h;
                if(s.pr==='approved') s.pr='updated';
            }
            return `Sent ${label(h)} to ${target}. ${!clean(s,p)?'The unrecorded changes stayed only in your copy.':'The other person\'s copy hasn\'t changed yet.'}`;
        }
        case 'fetch':
            p.seen=r;
            return `origin/main is ${label(r)}. ${target} in your copy stays at ${label(h)}.`;
        case 'pull':
        case 'resolve': {
            pristine();
            const m=plan(s,h,r);
            check(m.kind!=='ambiguous','This practice doesn\'t handle merges with more than one common starting point.');
            if(op==='resolve') check(m.conflicts?.length&&valid(a,b));
            p.seen=r;
            if(m.kind==='included') return 'Your copy already includes all the records on the remote.';
            if(m.kind==='forward'){
                move(s,p,r);
                return `${target} fast-forwarded to ${label(r)}.`;
            }
            if(m.conflicts.length){
                if(op==='pull') return 'There\'s a conflict. Decide which value to keep.';
                for(const k of ['stars','space']){
                    const value=k==='stars'?a:b;
                    check(m.conflicts.includes(k)?[s.nodes[h][k],s.nodes[r][k]].includes(value):value===m.merged[k]);
                    m.merged[k]=value;
                }
            }
            return `${append(s,p,m.merged,[h,r])} brings both histories together. Push to share it.`;
        }
        case 'pr':
            check(p.feature&&!s.pr,'Pura makes the proposal from the branch for it.');
            check(s.proposal===h&&clean(s,p),'Commit your changes and push them to stars, the branch for the proposal.');
            check(!reachable(s,r).has(h),'There are no new changes.');
            s.pr='open';
            return 'You made a proposal. Switch to Moko and look at the diff.';
        case 'request':
            check(s.actor===1&&['open','updated'].includes(s.pr),'Moko reads the proposal and asks for a fix.');
            s.pr='changes';
            s.requested=s.proposal;
            return 'Moko: "I\'d like 8 stars and a gap of 50." Switch to Pura and fix it.';
        case 'approve':
            check(s.actor===1&&s.pr==='updated'&&s.requested!=null&&s.proposal!==s.requested,'Check again after Moko has asked for a fix and Pura\'s new record has arrived.');
            check(s.nodes[s.proposal].stars===8&&s.nodes[s.proposal].space===50,'The latest proposal doesn\'t have 8 stars and a gap of 50 yet.');
            check(plan(s,r,s.proposal).kind==='forward','On Pura\'s stars, take in the latest main, resolve the conflict and push again.');
            s.pr='approved';
            return 'Moko approved the latest proposal. Check the version once more before merging.';
        case 'merge':
            check(s.actor===1&&s.pr==='approved','Moko needs to approve the latest proposal.');
            s.shared=s.nodes.push({...copy(s.nodes[s.proposal]),parents:[r,s.proposal],owner:2})-1;
            s.mergeBase=r;
            s.pr='merged';
            return 'Merged into main on the remote. Both of you, take in main.';
        case 'main':
            check(s.pr==='merged'&&p.feature);
            pristine();
            p.localStars=h;
            p.feature=false;
            move(s,p,1);
            return `${h===s.proposal?'':'The records you haven\'t sent stay on stars in your copy.'} Pura is back on main. Take in the merged version with a pull.`;
        case 'test':
            check(s.mode==='publish');
            check(same(s.nodes[r],s.nodes[1]),'The check failed. main on the remote doesn\'t have 6 stars and a gap of 50. The published version doesn\'t change.');
            s.tested=r;
            return `${label(r)} passed the check. The published version hasn't changed yet.`;
        case 'deploy':
            check(s.mode==='publish'&&s.tested===r,'Check the current main before you publish it.');
            s.release=r;
            return `Published ${label(r)} inside the practice screen.`;
        default: throw Error('This step isn\'t supported.');
        }
    }
    function passed(s){
        const r=s.shared, ids=reachable(s,r), node=s.nodes[r];
        if(!s.people.every(p=>p.head===r&&!p.feature&&clean(s,p)))return false;
        if(s.mode==='pair')return s.pr==='merged'&&ids.has(s.proposal)&&node.stars===8&&node.space===50;
        if(s.mode==='behind')return ids.has(2)&&ids.has(3)&&node.stars===8&&node.space===40;
        if(s.mode==='wrong'||s.mode==='publish')return ids.has(2)&&same(node,s.nodes[1])&&
            [...ids].some(i=>s.nodes[i].restored&&reachable(s,i).has(2))&&(s.mode!=='publish'||s.release===r);
        return false;
    }
    function replay(mode,log){
        check(Array.isArray(log));
        const s=start(mode);
        for(const action of log) apply(s,action);
        return s;
    }
    return {modes,names,valid,clean,reachable,plan,apply,passed,replay};
})();
