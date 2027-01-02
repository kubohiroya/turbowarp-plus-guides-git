// SPDX-License-Identifier: MPL-2.0
// The three repositories share immutable commit IDs. Only the refs move on a transfer.
window.gitRemote = (() => {
    const {label,mergePlan}=gitWorkshop;
    const modes={
        sync:['自由操作','片方で星を変えて記録し、共有先に送ってみましょう。もう一人に交代して、取得と取り込みの違いを確かめましょう。'],
        pair:['一人二役','プラの提案は星7個。モコの指摘を受けて星8個・間隔50に直し、再確認と統合を経て二人の main をそろえましょう。'],
        wrong:['4　誤送信','プラが試作品 C を main に送ってしまった。C を履歴に残したまま、正しかった B の内容に戻し、二人の手元もそろえましょう。'],
        behind:['5　取り込み忘れ','モコが星を8個に変更。プラはそれを知らずに間隔を40にした。両方の記録を残して、共有先と二人の main をそろえましょう。'],
        publish:['6　公開版の復旧','間違った C が公開中。正しい B の内容を新しい記録として共有し、点検した版を再公開しましょう。二人の手元も更新しましょう。']
    };
    const names=['プラ','モコ'];
    const copy=({stars,space})=>({stars,space});
    const same=(a,b)=>a.stars===b.stars&&a.space===b.space;
    const valid=(stars,space)=>Number.isInteger(stars)&&stars>=2&&stars<=10&&[30,40,50,60,70].includes(space);
    function check(ok,message='操作データを読み取れません。'){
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
        const pristine=()=>check(clean(s,p),'手元に未記録の変更があります。コミットするか、変更を取り消しましょう。');
        const count={actor:2,edit:3,resolve:3};
        check(action.length===(Object.hasOwn(count,op)?count[op]:1));
        if(p.feature&&s.pr==='merged'&&['edit','commit','push','pull','resolve'].includes(op)){
            throw Error('提案は統合済みです。main に戻って取り込みましょう。');
        }
        switch(op){
        case 'actor':
            check(a===0||a===1);
            s.actor=a;
            return `${names[a]} に交代しました。交代するだけでは手元は更新されません。`;
        case 'edit':
            check(valid(a,b));
            p.draft={stars:a,space:b};
            return '手元の星だけを変更しました。コミットすると履歴に残ります。';
        case 'discard':
            move(s,p,h);
            return `手元を記録 ${label(h)} に戻しました。`;
        case 'commit':
            check(!clean(s,p),'先に星の数か間隔を変えましょう。');
            return `${append(s,p,p.draft,[h])} を手元に記録しました。まだ共有先には届いていません。`;
        case 'revert':
            check(['wrong','publish'].includes(s.mode));
            pristine();
            check(!same(s.nodes[h],s.nodes[1]),'すでに B と同じ内容です。');
            return `B の内容を新しい ${append(s,p,s.nodes[1],[h],{restored:true})} として手元に記録しました。`;
        case 'push': {
            const old=p.feature?s.proposal:r;
            check(old!==h,clean(s,p)?'送る新しい記録はありません。':'未記録の変更は送れません。先にコミットしましょう。');
            check(old===null||reachable(s,h).has(old),`送信できません。共有先の ${label(old)} を含まないためです。fetch で確認し、pull で取り込みましょう。`);
            if(p.feature){
                s.proposal=h;
                if(s.pr) s.pr='updated';
            } else {
                s.shared=h;
                p.seen=h;
                if(s.pr==='approved') s.pr='updated';
            }
            return `${target} に ${label(h)} を送りました。${!clean(s,p)?'未記録の変更は手元だけに残りました。':'相手の手元はまだ変わりません。'}`;
        }
        case 'fetch':
            p.seen=r;
            return `origin/main は ${label(r)}。手元の ${target} は ${label(h)} のままです。`;
        case 'pull':
        case 'resolve': {
            pristine();
            const m=plan(s,h,r);
            check(m.kind!=='ambiguous','共通の元が複数ある統合はこの練習では扱いません。');
            if(op==='resolve') check(m.conflicts?.length&&valid(a,b));
            p.seen=r;
            if(m.kind==='included') return '共有先の記録は手元にすべて含まれています。';
            if(m.kind==='forward'){
                move(s,p,r);
                return `早送りで ${target} が ${label(r)} に進みました。`;
            }
            if(m.conflicts.length){
                if(op==='pull') return '競合しています。どちらの値を残すか決めましょう。';
                for(const k of ['stars','space']){
                    const value=k==='stars'?a:b;
                    check(m.conflicts.includes(k)?[s.nodes[h][k],s.nodes[r][k]].includes(value):value===m.merged[k]);
                    m.merged[k]=value;
                }
            }
            return `${append(s,p,m.merged,[h,r])} に両方の履歴をまとめました。共有するには push します。`;
        }
        case 'pr':
            check(p.feature&&!s.pr,'プラが提案用の枝から作成します。');
            check(s.proposal===h&&clean(s,p),'変更をコミットして提案用の stars に push しましょう。');
            check(!reachable(s,r).has(h),'新しい変更がありません。');
            s.pr='open';
            return '提案を作成しました。モコに交代して差分を見ましょう。';
        case 'request':
            check(s.actor===1&&['open','updated'].includes(s.pr),'モコが提案を読んで修正を依頼します。');
            s.pr='changes';
            s.requested=s.proposal;
            return 'モコ「星を8個、間隔を50にしてほしいな」。プラに交代して修正しましょう。';
        case 'approve':
            check(s.actor===1&&s.pr==='updated'&&s.requested!=null&&s.proposal!==s.requested,'モコが修正を依頼し、プラの新しい記録が届いてから再確認しましょう。');
            check(s.nodes[s.proposal].stars===8&&s.nodes[s.proposal].space===50,'最新の提案はまだ星8個・間隔50になっていません。');
            check(plan(s,r,s.proposal).kind==='forward','プラの stars で最新の main を取り込み、競合を解消して再送しましょう。');
            s.pr='approved';
            return 'モコが最新の提案を承認しました。統合前にもう一度版を確認しましょう。';
        case 'merge':
            check(s.actor===1&&s.pr==='approved','モコによる最新の提案の承認が必要です。');
            s.shared=s.nodes.push({...copy(s.nodes[s.proposal]),parents:[r,s.proposal],owner:2})-1;
            s.mergeBase=r;
            s.pr='merged';
            return '共有先の main に統合しました。二人とも main を取り込みましょう。';
        case 'main':
            check(s.pr==='merged'&&p.feature);
            pristine();
            p.localStars=h;
            p.feature=false;
            move(s,p,1);
            return `${h===s.proposal?'':'未送信の記録は手元の stars に残ります。'}プラの main に戻りました。pull で統合版を取り込みましょう。`;
        case 'test':
            check(s.mode==='publish');
            check(same(s.nodes[r],s.nodes[1]),'検査失敗。共有先の main は星6個・間隔50ではありません。公開版は変わりません。');
            s.tested=r;
            return `${label(r)} は検査に合格。公開版はまだ変わっていません。`;
        case 'deploy':
            check(s.mode==='publish'&&s.tested===r,'今の main を点検してから公開してください。');
            s.release=r;
            return `${label(r)} を練習画面の中で公開しました。`;
        default: throw Error('未対応の操作です。');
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
