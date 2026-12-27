// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const {snapshot,replace}=gitLearning;
    const format='turbowarp-plus-git-course';
    const units=Array.from({length:25},(_,i)=>String(i+1));
    const localModes=Object.keys(gitWorkshop.tasks);
    const remoteModes=Object.keys(gitRemote.modes).map(m=>'remote-'+m);
    const validAnswer=x=>['','pass','retry'].includes(x);
    const integer=(x,limit)=>Number.isInteger(x)&&x>=0&&x<limit;
    const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
    const only=(obj,keys)=>object(obj)&&Object.keys(obj).every(k=>keys.includes(k));
    function ensure(ok){
        if(!ok)throw Error('形式や記録の内容が正しくありません。Git教室で保存した JSON を選んでください。');
    }
    function validateLocal(mode,s){
        ensure(only(s,['refs','nodes','branch','draft','selected'])&&Array.isArray(s.nodes)&&Array.isArray(s.refs));
        const {nodes,refs}=s;
        const start=gitWorkshop.start(mode);
        const initial=start.nodes;
        const number=id=>integer(id,nodes.length);
        const values=x=>only(x,['stars','space'])&&gitRemote.valid(x.stars,x.space);
        ensure(nodes.length>=initial.length&&nodes.length<=3000&&refs.length>=start.refs.length&&refs.length<=3000&&refs.every(number));
        ensure(integer(s.branch,refs.length)&&number(s.selected)&&values(s.draft));
        nodes.forEach((node,i)=>{
            ensure(only(node,['stars','space','parents','kind','branch','from'])&&gitRemote.valid(node.stars,node.space));
            ensure(integer(node.branch,refs.length)&&Array.isArray(node.parents)&&node.parents.every(p=>integer(p,i)));
            ensure(['開始','変更','復元','統合'].includes(node.kind));
            ensure(node.parents.length===(node.kind==='開始'?0:node.kind==='統合'?2:1));
            ensure(node.kind==='復元'?integer(node.from,i):node.from===undefined);
            if(node.kind==='統合')ensure(node.parents[0]!==node.parents[1]);
            if(i<initial.length){
                const n=initial[i];
                ensure(n.kind===node.kind&&n.stars===node.stars&&n.space===node.space&&n.branch===node.branch&&n.parents.join()===node.parents.join());
            }else ensure(node.kind!=='開始');
        });
    }
    // Rebuild the entire tape, including redo steps, without touching the learner's progress.
    function validateTimeline(mode,item){
        const {first,steps,position}=item.timeline;
        ensure(only(item.timeline,['first','steps','position']) && Array.isArray(steps) &&
            steps.length<=60 && integer(position,steps.length+1));
        validateLocal(mode,first);
        const tape=new gitPractice.Timeline(first);
        let s=first;
        for (const step of steps){
            ensure(only(step,['selected','op','arg']) && integer(step.selected,s.nodes.length));
            const {op,arg}=step;
            if(op==='edit')ensure(only(arg,['stars','space'])&&gitRemote.valid(arg.stars,arg.space));
            else if(op==='switch')ensure(integer(arg,s.refs.length)&&arg!==s.branch);
            else if(op==='merge'){
                ensure(only(arg,['other','choices'])&&integer(arg.other,s.refs.length)&&arg.other!==s.branch);
                const fields=gitWorkshop.mergePlan(s,arg.other).conflicts||[];
                if(fields.length){
                    ensure(only(arg.choices,fields));
                    for(const field of fields){
                        const options=[s.branch,arg.other].map(i=>s.nodes[s.refs[i]][field]);
                        ensure(options.includes(arg.choices[field]));
                    }
                }else ensure(arg.choices===undefined);
            }else ensure(['commit','discard','fork','restore'].includes(op)&&arg===undefined);
            s.selected=step.selected;
            s=tape.record(s,op,arg).next;
        }
        const restored=tape.seek(position);
        // The learner can inspect a different commit without recording a new action.
        restored.selected=item.state.selected;
        const canonical=value=>JSON.stringify(value,(_,v)=>object(v)?
            Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
        ensure(canonical(restored)===canonical(item.state));
    }
    function validate(data){
        ensure(only(data,[...units,'workshop']));
        if(!units.some(k=>Object.hasOwn(data,k)) && !Object.keys(data.workshop||{}).length){
            throw Error('移行する学習記録がありません。');
        }
        for(const key of units){
            if(!Object.hasOwn(data,key))continue;
            const r=data[key];
            ensure(only(r,['view','sim','task','quiz','flag','followup'])&&Object.keys(r).length>0);
            for(const k of ['view','sim','flag'])ensure(r[k]===undefined||typeof r[k]==='boolean');
            ensure(['','manual','files',undefined].includes(r.task)&&(r.quiz===undefined||validAnswer(r.quiz)));
            ensure(r.followup===undefined||(Array.isArray(r.followup)&&r.followup.length===2&&r.followup.every(validAnswer)));
        }
        if(data.workshop!==undefined){
            ensure(only(data.workshop,[...localModes,...remoteModes,'remote-predict']));
            for(const [mode,item] of Object.entries(data.workshop)){
                ensure(only(item,['state','passed','timeline'])&&typeof item.passed==='boolean'&&Object.hasOwn(item,'state'));
                if(mode==='predict'||mode==='remote-predict'){
                    const questions=mode==='predict'?gitPractice.questions:gitRemotePractice.questions;
                    ensure(item.timeline===undefined&&only(item.state,['correct']));
                    const {correct}=item.state;
                    ensure(Array.isArray(correct)&&correct.every(i=>integer(i,questions.length))&&
                        new Set(correct).size===correct.length);
                }else if(localModes.includes(mode)){
                    if(item.state!==null) validateLocal(mode,item.state);
                    if(item.timeline!==undefined){
                        ensure(item.state&&object(item.timeline));
                        validateTimeline(mode,item);
                    }
                }else{
                    const future=item.timeline===undefined?[]:item.timeline?.future;
                    ensure(item.timeline===undefined||only(item.timeline,['future']));
                    ensure(Array.isArray(item.state)&&Array.isArray(future)&&item.state.length+future.length<=3000);
                    // Check every action, including redo, on a detached model.
                    gitRemote.replay(mode.slice(7),[...item.state,...future]);
                }
            }
        }
        return data;
    }
    function counts(d){
        const rows=units.map(k=>d[k]||{});
        const results=rows.flatMap(r=>[r.quiz,...(r.followup||[])]);
        const tasks=Object.values(d.workshop||{});
        return [rows.filter(r=>r.view).length,rows.filter(r=>r.sim).length,rows.filter(r=>r.task).length,
            results.filter(v=>v==='pass').length,results.filter(v=>v==='retry').length,
            rows.filter(r=>r.flag).length,d.workshop?.predict?.state?.correct?.length||0,
            d.workshop?.free?.timeline?.steps?.length||0,
            d.workshop?.['remote-predict']?.state?.correct?.length||0,
            remoteModes.reduce((n,k)=>n+(d.workshop?.[k]?.state?.length||0)+(d.workshop?.[k]?.timeline?.future?.length||0),0),
            tasks.filter(t=>t.passed).length];
    }
    function table(){
        const current=counts(snapshot()), file=incoming&&counts(incoming);
        const names=['閲覧した単元','模擬練習を完了','実操作を記録','正解した問題','再挑戦の問題','手動の復習印','手元の予想問題の正解数','手元の自由操作の手順数','リモートの予想問題の正解数','リモートの全練習の手順数','達成した課題'];
        $('summary').innerHTML=names.map((label,i)=>`<tr><th scope="row">${label}</th><td>${current[i]}</td><td>${file?file[i]:'―'}</td></tr>`).join('');
    }
    let incoming,before,undo,revision=0;
    const message=(text,error=false)=>{
        $('status').textContent=text;
        $('status').classList.toggle('error',error);
    };
    function refresh(){
        table();
        $('preview').hidden=!incoming;
        $('agree').checked=false;
        $('apply').disabled=true;
        $('rollback').hidden=!undo;
        $('download').disabled=$('file').disabled=gitLearning.temporary();
        if(gitLearning.temporary())message('保存領域を利用できないため、この画面では移行できません。',true);
    }
    function cancel(){
        revision++;
        incoming=before=null;
        $('file').value='';
        refresh();
    }
    const limit=2*1024*1024;
    $('download').onclick=()=>{
        try{
            const data=validate(snapshot());
            const blob=new Blob([JSON.stringify({format,version:1,data})],{type:'application/json'});
            if(blob.size>limit) throw Error('記録が2MBを超えています。');
            const a=document.createElement('a');
            a.download='git-learning-'+new Date().toLocaleDateString('sv-SE')+'.json';
            a.href=URL.createObjectURL(blob);
            a.click();
            setTimeout(()=>URL.revokeObjectURL(a.href),1500);
            message('JSON の保存を開始しました。保存先を確認してください。');
        }catch(e){message(e.message,true);}
    };
    $('file').onchange=async()=>{
        const file=$('file').files[0];
        cancel();
        if(!file)return;
        const token=revision;
        try{
            if(file.size>limit)throw Error('2MB以下の記録ファイルを選んでください。');
            const text=await file.text();
            if(token!==revision)return;
            const raw=JSON.parse(text);
            ensure(only(raw,['format','version','data'])&&raw.format===format&&raw.version===1);
            incoming=validate(raw.data);
            before=snapshot();
            refresh();
            message(file.name+' の内容を確認してください。まだ取り込んでいません。');
        }catch(e){
            if(token!==revision)return;
            cancel();
            message(e instanceof SyntaxError?'JSON を読み取れません。記録は変わっていません。':e.message,true);
        }
    };
    $('agree').onchange=()=>{$('apply').disabled=!$('agree').checked;};
    $('cancel').onclick=()=>{cancel();message('取り込みを中止しました。');};
    $('apply').onclick=()=>{
        if(!incoming||!$('agree').checked)return;
        try{
            replace(before,incoming);
            undo={old:before,current:incoming};
            cancel();
            message('取り込みました。学習を再開できます。');
        }catch(e){cancel();message(e.message,true);}
    };
    $('undo').onclick=()=>{
        if(!undo)return;
        try{
            replace(undo.current,undo.old);
            undo=null;
            cancel();
            message('取り込み前の記録に戻しました。');
        }catch(e){message(e.message,true);}
    };
    window.addEventListener('git-learning-change',()=>{
        if(!before&&!undo){refresh();return;}
        if(JSON.stringify(snapshot())!==JSON.stringify(before||undo?.current)){
            undo=null;
            cancel();
            message('ほかの画面で記録が変わりました。現在の記録を確認してください。');
        }
    });
    refresh();
})();
