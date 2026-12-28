// SPDX-License-Identifier: MPL-2.0
// Commit ids are indexes in an append-only DAG. Edits stay outside the graph.
window.gitWorkshop = (() => {
    const label = id => id < 26 ? String.fromCharCode(65 + id) : 'C' + (id + 1);
    const fields = ['stars','space'];
    const same = (a,b) => fields.every(k => a[k] === b[k]);
    const tip = s => s.refs[s.branch];
    const dirty = s => !same(s.draft,s.nodes[tip(s)]);
    const values = ({stars,space}) => ({stars,space});
    const tasks = {
        predict: ['Predict the result','Before you run it, think about which branches and records will change.'],
        misplaced: ['Wrong branch','You recorded a trial with 9 stars as C on main! Keep C at the tip of a trial branch, and restore the content of B on main.'],
        extra: ['Extra change','When you raised the stars to 8, the gap changed to 30, too. Keep the gap the same as B, and record only the star change on main, in one commit.'],
        rescue: ['Recover one part','D took away too many stars. Keep the gap of 40, and make only the number of stars the same as C. Don\'t delete D, and record the fixed version on main.'],
        free: ['Try freely','Try things in any order you like. Choose a round record to make a branch from that version or get its content back.'],
        branch: ['1. Trial','Keep the main line, main, at B. Grow another branch from B, and record a version with 8 stars and a gap of 50.'],
        merge: ['2. Merge','7 stars on the main line and 8 on the trial are in conflict. The group agreed on 8 stars and a gap of 50. Merge both histories into main.'],
        restore: ['3. Recovery','C has fewer stars. Leave C there, find the earlier version with 6 stars and a gap of 50, and restore its content on main.']
    };
    function start(mode) {
        const nodes = [
            {stars:5,space:60,parents:[],branch:0,kind:'開始'},
            {stars:6,space:50,parents:[0],branch:0,kind:'変更'}
        ];
        const refs = [1];
        if (mode === 'free' || mode === 'merge') {
            nodes.push({stars:8,space:50,parents:[1],branch:1,kind:'変更'},
                {stars:mode==='merge'?7:6,space:mode==='merge'?50:40,parents:[1],branch:0,kind:'変更'});
            refs[0]=3;
            refs[1]=2;
        }
        if (mode === 'restore') {
            nodes.push({stars:3,space:40,parents:[1],branch:0,kind:'変更'});
            refs[0]=2;
        }
        if (mode==='misplaced') {
            nodes.push({stars:9,space:50,parents:[1],branch:0,kind:'変更'});
            refs[0]=2;
        }
        if (mode==='rescue') {
            nodes.push({stars:8,space:50,parents:[1],branch:0,kind:'変更'},
                {stars:3,space:40,parents:[2],branch:0,kind:'変更'});
            refs[0]=3;
        }
        const draft=mode==='extra'?{stars:8,space:30}:values(nodes[refs[0]]);
        return {nodes,refs,branch:0,selected:refs[0],draft};
    }
    function ancestors(s,id) {
        const stack=[id], seen=new Set();
        while (stack.length) {
            const i=stack.pop();
            if (seen.has(i)) continue;
            seen.add(i);
            stack.push(...s.nodes[i].parents);
        }
        return seen;
    }
    function mergePlan(s,other) {
        const a=tip(s), b=s.refs[other];
        const left=ancestors(s,a), right=ancestors(s,b);
        if (left.has(b)) return {kind:'included'};
        if (right.has(a)) return {kind:'forward'};
        const common=[...left].filter(i=>right.has(i)).sort((x,y)=>y-x);
        // A criss-cross merge may have several incomparable merge bases.
        const base=common[0], previous=ancestors(s,base);
        if (common.some(i=>!previous.has(i))) return {kind:'ambiguous'};
        const merged={}, conflicts=[];
        for (const k of fields) {
            const x=s.nodes[a][k], y=s.nodes[b][k], z=s.nodes[base][k];
            if (x!==y && x!==z && y!==z) conflicts.push(k);
            merged[k]=x===z?y:x;
        }
        return {kind:'merge',merged,conflicts,base};
    }
    function move(s,id) {
        s.refs[s.branch]=s.selected=id;
        s.draft=values(s.nodes[id]);
    }
    function append(s,data,kind,parents,from) {
        const id=s.nodes.length;
        const node={...values(data),kind,parents,branch:s.branch};
        if (from!==undefined) node.from=from;
        s.nodes.push(node);
        move(s,id);
        return label(id);
    }
    // Mutations run on a copy. Rejected attempts leave both tips and the draft intact.
    function apply(s,op,arg) {
        const now=tip(s);
        if (op==='edit') {
            s.draft=values(arg);
            return dirty(s)?'You changed the project on your device. It isn\'t in the history yet.':'It\'s the same as the record.';
        }
        if (op==='discard') {
            move(s,now);
            return 'Your device is back to the current record.';
        }
        if (op==='commit') {
            if (!dirty(s)) throw Error('Change the number of stars or the gap before you record.');
            return `Recorded the changes on your device as ${append(s,s.draft,'変更',[now])}.`;
        }
        if (dirty(s)) throw Error('There are unrecorded changes. Commit them or undo them first.');
        if (op==='fork') {
            s.branch=s.refs.length;
            move(s,s.selected);
            return `Made a new branch from ${label(s.selected)} and switched to it.`;
        }
        if (op==='switch') {
            s.branch=arg;
            move(s,tip(s));
            return `Switched to ${label(tip(s))}. The records on the other branches stay as they are.`;
        }
        if (op==='restore') {
            const src=s.nodes[s.selected];
            if (same(src,s.draft)) throw Error('The version you chose is the same as your device. Choose another record.');
            const from=s.selected;
            return `Restored the content of ${label(from)} as ${append(s,src,'復元',[now],from)}. ${label(now)} is still there, too.`;
        }
        if (op==='merge') {
            const plan=mergePlan(s,arg.other);
            if (plan.kind==='included') throw Error('All the records of this branch have already been merged.');
            if (plan.kind==='ambiguous') throw Error('This practice doesn\'t cover complex merges with more than one common base.');
            if (plan.kind==='forward') {
                move(s,s.refs[arg.other]);
                return `Fast-forwarded to ${label(tip(s))}. No new record is added.`;
            }
            for (const k of plan.conflicts) {
                if (!Number.isInteger(arg.choices?.[k])) throw Error('Choose a value for each item in conflict.');
                plan.merged[k]=arg.choices[k];
            }
            return `${append(s,plan.merged,'統合',[now,s.refs[arg.other]])} brings the histories of the two branches together.`;
        }
        throw Error('Choose again what to do.');
    }
    function achieved(s,mode) {
        if (dirty(s)) return false;
        const main=s.nodes[s.refs[0]];
        if (mode==='misplaced') return s.refs.slice(1).includes(2) && main.kind==='復元' &&
            main.from===1 && ancestors(s,s.refs[0]).has(2);
        if (mode==='extra') return main.kind==='変更' && main.parents[0]===1 &&
            main.branch===0 && main.stars===8 && main.space===s.nodes[1].space;
        if (mode==='rescue') return main.stars===s.nodes[2].stars && main.space===s.nodes[3].space &&
            ancestors(s,s.refs[0]).has(3);
        if (mode==='branch') return s.refs[0]===1 && s.refs.slice(1).some(i=>
            same(s.nodes[i],{stars:8,space:50}) && ancestors(s,i).has(1));
        if (mode==='merge') {
            const ids=ancestors(s,s.refs[0]);
            return ids.has(2)&&ids.has(3)&&same(main,{stars:8,space:50});
        }
        if (mode==='restore') return main.kind==='復元' && main.from===1 && ancestors(s,s.refs[0]).has(2);
        return false;
    }
    return {start,label,tip,dirty,apply,mergePlan,achieved,tasks};
})();
