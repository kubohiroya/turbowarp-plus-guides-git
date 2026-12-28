// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const {snapshot,replace}=gitLearning;
    const {format,limit,read,validate}=gitLearningFile;
    const units=Array.from({length:25},(_,i)=>String(i+1));
    const remoteModes=Object.keys(gitRemote.modes).map(m=>'remote-'+m);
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
            incoming=read(text);
            before=snapshot();
            refresh();
            message(`${file.name} の内容を確認してください。まだ取り込んでいません。`);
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
