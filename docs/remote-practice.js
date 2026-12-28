// SPDX-License-Identifier: MPL-2.0
window.gitRemotePractice=(()=>{
    const prepared=[['edit',8,50],['commit']];
    const sent=[...prepared,['push'],['actor',1]];
    const questions=[
        {
            setup:prepared.slice(0,1),op:'commit',
            prompt:'プラが星を8個に変えました。コミットすると、どこに記録 C ができますか？',
            options:['プラと共有先の両方','プラの手元だけ'],correct:1,
            why:'コミットは手元に記録を作ります。プラは C、共有先とモコは B のままです。'
        },{
            setup:prepared,op:'push',
            prompt:'プラが C を push すると、モコの星も8個に変わりますか？',
            options:['共有先だけが C に進み、モコは星6個のまま','モコも C に進んで星8個になる'],correct:0,
            why:'送信先は共有先です。モコの手元にはまだ C が届いていません。'
        },{
            setup:sent,op:'fetch',
            prompt:'共有先は C、モコは B です。モコが fetch するとどうなりますか？',
            options:['モコの main が C に進む','モコの origin/main だけが C に進む'],correct:1,
            why:'点線の C は取得済みの記録です。手元の main の太枠は B にあり、作品は星6個のままです。'
        },{
            setup:[...sent,['fetch']],op:'pull',
            prompt:'モコは C を取得済みです。モコが pull するとどうなりますか？',
            options:['モコの main が C に進み、星8個になる','すでに取得したので、星6個のまま'],correct:0,
            why:'pull は取得した変更を手元に取り込みます。今回はモコ独自の記録がないので、太枠が B から C に進みます。'
        },{
            mode:'behind',setup:[],op:'push',rejected:true,
            prompt:'二人は B から別々に変更しました。プラが D をそのまま push すると？',
            options:['送信は拒否され、共有先は C のまま','共有先が自動で C と D をまとめる'],correct:0,
            why:'プラの D に共有先の C が含まれていません。相手の記録を失わないように送信が止まります。'
        },{
            mode:'behind',setup:[],op:'pull',
            prompt:'モコは星を8個に、プラは間隔を40にしました。プラが pull すると？',
            options:['プラの間隔は50に戻る','プラの手元に星8個・間隔40の E ができる'],correct:1,
            why:'変更した項目が違うので、両方を取り込めます。E の親は D と C。まだ push していないので共有先は C です。'
        }
    ];
    function example(index,after){
        const q=questions[index];
        const s=gitRemote.replay(q.mode||'sync',q.setup);
        if(after){
            try {gitRemote.apply(s,[q.op]);}
            catch(e){if(q.rejected&&e.message.startsWith('送信できません'))return s;throw e;}
            if(q.rejected)throw Error('送信が拒否されるはずです。');
        }
        return s;
    }
    function describe([op,a,b]){
        if(op==='actor')return `${gitRemote.names[a]}に交代`;
        if(op==='edit'||op==='resolve')return `${op==='edit'?'変更':'競合解消'}　星${a}個・間隔${b}`;
        return {commit:'コミット',discard:'変更を取り消す',revert:'B の内容を新しく記録',
            push:'push　送信',fetch:'fetch　取得',pull:'pull　取得して統合',pr:'提案を作成',
            request:'修正を依頼',approve:'再確認して承認',merge:'main に統合',main:'main に戻る',
            test:'共有先を点検',deploy:'点検した版を公開'}[op];
    }
    return {questions,example,describe};
})();
