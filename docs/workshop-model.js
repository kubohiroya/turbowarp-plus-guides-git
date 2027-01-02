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
        predict: ['結果を予想','実行する前に、どの枝や記録が変わるか考えましょう。'],
        misplaced: ['枝を間違えた','試作用の星9個を main の C に記録してしまった！ C を試作の枝の先端に残し、main には B の内容を復元しましょう。'],
        extra: ['余計な変更','星を8個に増やしたら、間隔も30に変わっていた。間隔は B と同じにして、星の変更だけを main に1回で記録しましょう。'],
        rescue: ['一部だけ復旧','D で星を減らしすぎた。間隔40は残し、星の数だけ C と同じにしましょう。D を消さず main に修正版を記録しましょう。'],
        free: ['自由操作','好きな順に試しましょう。丸い記録を選ぶと、その版から枝を作ったり、内容を取り戻したりできます。'],
        branch: ['1　試作','本編 main を B のまま残しましょう。B から別の枝を伸ばし、星を8個、間隔を50にした版を記録しましょう。'],
        merge: ['2　統合','本編の星7個と試作の星8個がぶつかった。班の合意は星8個、間隔50。両方の履歴を main に統合しましょう。'],
        restore: ['3　復旧','C で星が減ってしまった。C を残したまま、星6個・間隔50だった過去の版を探し、その内容を main に復元しましょう。']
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
            return dirty(s)?'手元を変更しました。まだ履歴には残っていません。':'記録と同じ内容です。';
        }
        if (op==='discard') {
            move(s,now);
            return '手元を現在の記録に戻しました。';
        }
        if (op==='commit') {
            if (!dirty(s)) throw Error('星の数か間隔を変えてから記録しましょう。');
            return `${append(s,s.draft,'変更',[now])} に手元の変更を記録しました。`;
        }
        if (dirty(s)) throw Error('未記録の変更があります。先にコミットするか、変更を取り消してください。');
        if (op==='fork') {
            s.branch=s.refs.length;
            move(s,s.selected);
            return `${label(s.selected)} から新しい枝を作り、切り替えました。`;
        }
        if (op==='switch') {
            s.branch=arg;
            move(s,tip(s));
            return `${label(tip(s))} に切り替えました。ほかの枝の記録はそのままです。`;
        }
        if (op==='restore') {
            const src=s.nodes[s.selected];
            if (same(src,s.draft)) throw Error('選んだ版と手元が同じです。別の記録を選んでください。');
            const from=s.selected;
            return `${label(from)} の内容を ${append(s,src,'復元',[now],from)} に復元しました。${label(now)} も残っています。`;
        }
        if (op==='merge') {
            const plan=mergePlan(s,arg.other);
            if (plan.kind==='included') throw Error('この枝の記録はすべて取り込み済みです。');
            if (plan.kind==='ambiguous') throw Error('共通の元が複数ある複雑な統合は、この練習では扱いません。');
            if (plan.kind==='forward') {
                move(s,s.refs[arg.other]);
                return `早送りで ${label(tip(s))} に進みました。新しい記録は増えません。`;
            }
            for (const k of plan.conflicts) {
                if (!Number.isInteger(arg.choices?.[k])) throw Error('競合した項目の値を選んでください。');
                plan.merged[k]=arg.choices[k];
            }
            return `${append(s,plan.merged,'統合',[now,s.refs[arg.other]])} に二つの枝の履歴をまとめました。`;
        }
        throw Error('操作を選び直してください。');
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
