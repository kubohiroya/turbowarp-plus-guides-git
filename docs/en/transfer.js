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
        const names=['Units viewed','Mock practice finished','Real practice recorded','Questions you got right','Questions to try again','Review marks you added','Local prediction questions right','Steps in trying freely, local','Remote prediction questions right','Steps in all remote practice','Challenges done'];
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
        if(gitLearning.temporary())message('The storage area can\'t be used, so you can\'t move records on this screen.',true);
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
            if(blob.size>limit) throw Error('The records are over 2 MB.');
            const a=document.createElement('a');
            a.download='git-learning-'+new Date().toLocaleDateString('sv-SE')+'.json';
            a.href=URL.createObjectURL(blob);
            a.click();
            setTimeout(()=>URL.revokeObjectURL(a.href),1500);
            message('Started saving the JSON. Check where it\'s saved.');
        }catch(e){message(e.message,true);}
    };
    $('file').onchange=async()=>{
        const file=$('file').files[0];
        cancel();
        if(!file)return;
        const token=revision;
        try{
            if(file.size>limit)throw Error('Choose a record file of 2 MB or less.');
            const text=await file.text();
            if(token!==revision)return;
            incoming=read(text);
            before=snapshot();
            refresh();
            message(`Check what's in ${file.name}. Nothing has been replaced yet.`);
        }catch(e){
            if(token!==revision)return;
            cancel();
            message(e instanceof SyntaxError?'The JSON can\'t be read. Your records haven\'t changed.':e.message,true);
        }
    };
    $('agree').onchange=()=>{$('apply').disabled=!$('agree').checked;};
    $('cancel').onclick=()=>{cancel();message('Stopped. Nothing was replaced.');};
    $('apply').onclick=()=>{
        if(!incoming||!$('agree').checked)return;
        try{
            replace(before,incoming);
            undo={old:before,current:incoming};
            cancel();
            message('Your records are replaced. You can go on learning.');
        }catch(e){cancel();message(e.message,true);}
    };
    $('undo').onclick=()=>{
        if(!undo)return;
        try{
            replace(undo.current,undo.old);
            undo=null;
            cancel();
            message('Put back the records from before.');
        }catch(e){message(e.message,true);}
    };
    window.addEventListener('git-learning-change',()=>{
        if(!before&&!undo){refresh();return;}
        if(JSON.stringify(snapshot())!==JSON.stringify(before||undo?.current)){
            undo=null;
            cancel();
            message('The records changed on another screen. Check the records you have now.');
        }
    });
    refresh();
})();
