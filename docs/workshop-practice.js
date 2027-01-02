// SPDX-License-Identifier: MPL-2.0
window.gitPractice = (() => {
    const {start,apply,tip,label}=gitWorkshop;
    const questions=[
        {
            prompt:'main の D で星を6個から9個に変更します。コミットはまだ押しません。どうなる？',
            options:['新しい記録 E が増える','手元だけ星9個になり、D は星6個のまま'],
            correct:1, op:'edit', arg:{stars:9,space:40},
            why:'編集した内容はまだ手元にあります。グラフの D と、手元の星の数を比べましょう。'
        },{
            prompt:'main に星9個の未記録の変更があります。「変更をコミット」を押すと？',
            options:['main だけが新しい E に進む','試作1 も同じ E に進む'],
            correct:0, prepare:s=>apply(s,'edit',{stars:9,space:40}), op:'commit',
            why:'コミットは作業中の枝を進めます。HEAD の付いた main が E へ移り、試作1 は C に残ります。'
        },{
            prompt:'D で作業中に、古い B を選んで「ここから枝を作る」を押すと？',
            options:['D から試作2 が始まる','B から試作2 が始まり、main は D のまま'],
            correct:1, prepare:s=>{s.selected=1;}, op:'fork',
            why:'選んだ B が新しい枝の出発点です。記録は増えず、手元の間隔は B の50に変わります。'
        },{
            prompt:'main の D から試作1 に切り替えます。星の並びと履歴は？',
            options:['C の星8個・間隔50になり、記録は増えない','D の星6個・間隔40のまま、記録が増える'],
            correct:0, op:'switch', arg:1,
            why:'枝を切り替えると、その先端の作品が手元に出ます。main に戻れば D の作品が開きます。'
        },{
            prompt:'B から、試作1 は星を8個に、main は間隔を40に変更しました。試作1 を main に統合すると？',
            options:['両方が反映されて星8個・間隔40','試作1 の内容で置き換わり星8個・間隔50'],
            correct:0, op:'merge', arg:{other:1},
            why:'元の B から別々の項目を変えたので、両方を取り込めます。E から親の C と D へ線をたどりましょう。'
        },{
            prompt:'main の D で B を選んで「この版の内容を復元」を押すと？',
            options:['D が消えて main は B に戻る','D を残し、B と同じ内容の E が増える'],
            correct:1, prepare:s=>{s.selected=1;}, op:'restore',
            why:'この実験室の復元は、選んだ内容を新しく記録します。D も親として残るので、後から見比べられます。'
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
    const verbs={edit:'手元を編集',commit:'コミット',switch:'枝を切り替え',fork:'枝を作成',
        discard:'変更を取り消し',merge:'統合',restore:'過去の内容を復元'};
    function describe(s,step) {
        const branch=s.branch?`試作${s.branch}`:'main';
        return [step?verbs[step.op]:'開始状態',`${branch}（${label(tip(s))}）`,
            `星${s.draft.stars}個・間隔${s.draft.space}`].join('　');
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
