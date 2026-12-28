// SPDX-License-Identifier: MPL-2.0
(() => {
    const $=id=>document.getElementById(id);
    const {read,limit}=gitLearningFile;
    const units=gitUnits.map(u=>({...u,bank:gitQuestions(u)}));
    const rate=({pass,retry})=>pass+retry?Math.round(100*pass/(pass+retry))+'%':'―';
    const node=(tag,text)=>{
        const el=document.createElement(tag);
        el.textContent=text;
        return el;
    };
    let revision=0,rows=[],questions=[];
    function clear(){
        revision++;
        rows=[];
        questions=[];
        $('files').value='';
        $('status').textContent='ファイルを選ぶと結果が表示されます。';
        $('result').hidden=true;
        $('clear').disabled=$('export').disabled=true;
        $('pick').value='retry';
        for(const id of ['errors','totals','rows','questions'])$(id).replaceChildren();
    }
    const counters=()=>({pass:0,retry:0,empty:0});
    function renderQuestions(){
        const key=$('pick').value;
        const list=key==='all'?questions:questions.filter(q=>q[key]).sort((a,b)=>b[key]-a[key]);
        const area=$('questions');
        area.replaceChildren();
        if(!list.length)area.textContent='該当する問題はありません。';
        for(const {u,i,pass,retry,empty} of list){
            const [question,right,wrong,why]=u.bank[i];
            const detail=document.createElement('details');
            const summary=node('summary',`第${u.n}単元・問${i+1}　${question}`);
            summary.append(node('span',`再挑戦 ${retry}　正解 ${pass}　未回答 ${empty}`));
            const link=node('a','模擬練習を開く →');
            link.href=u.exercise;
            link.target='_blank';
            link.rel='noopener noreferrer';
            detail.append(summary,node('p',`誤答の選択肢　${wrong}`),node('p',`正解　${right}。${why}`),
                node('p',`問いかけ　${gitCoach.prompt(u.n,i)}`),link);
            area.append(detail);
        }
    }
    const values=r=>[rate(r),r.pass,r.retry,r.empty,r.sim,r.manual,r.files];
    function display(total){
        const counts=rows.reduce((a,r)=>{
            for(const k of Object.keys(a))a[k]+=r[k];
            return a;
        },counters());
        for(const [name,value] of [['記録数',total],['正答率',rate(counts)],['再挑戦',counts.retry],['未回答',counts.empty]]){
            const item=node('div',name);
            item.append(node('b',value));
            $('totals').append(item);
        }
        for(const r of rows){
            const row=document.createElement('tr');
            const heading=node('th',`${r.u.n}　${r.u.title}`);
            heading.scope='row';
            row.append(heading,...values(r).map(v=>node('td',v)));
            $('rows').append(row);
        }
        renderQuestions();
        $('result').hidden=false;
        $('export').disabled=false;
    }
    let sample=false;
    $('files').onchange=()=>aggregate(Array.from($('files').files),false);
    $('sample').onclick=()=>{
        const examples=[
            {1:{sim:true,quiz:'pass',followup:['pass','retry']},8:{quiz:'retry'},12:{quiz:'pass',task:'manual'}},
            {1:{sim:true,quiz:'pass',followup:['pass','pass']},8:{sim:true,quiz:'retry'},12:{quiz:'retry'}},
            {1:{sim:true,quiz:'pass',followup:['pass','pass'],task:'files'},8:{quiz:'pass'},12:{sim:true}}
        ];
        aggregate(examples.map(data=>new Blob([JSON.stringify({format:gitLearningFile.format,version:1,data})])),true);
    };
    async function aggregate(files,isSample){
        if(!files.length)return;
        clear();
        const token=revision;
        sample=isSample;
        $('clear').disabled=false;
        const valid=units.map(u=>({u,...counters(),sim:0,manual:0,files:0}));
        const items=units.flatMap(u=>u.bank.map((_,i)=>({u,i,...counters()})));
        let total=0;
        for(const [index,file] of files.entries()){
            if(token!==revision)return;
            $('status').textContent=`確認中　${index+1} / ${files.length}`;
            try{
                if(file.size>limit)throw Error();
                const raw=await file.text();
                if(token!==revision)return;
                const data=read(raw);
                for(const r of valid){
                    const a=data[r.u.n]||{};
                    if(a.sim)r.sim++;
                    if(a.task)r[a.task]++;
                    for(let i=0;i<3;i++){
                        const key=(i===0?a.quiz:a.followup?.[i-1])||'empty';
                        r[key]++;
                        items[3*(r.u.n-1)+i][key]++;
                    }
                }
                total++;
            }catch{
                if(token!==revision)return;
                $('errors').append(node('div',(index+1)+'件目を除外しました。'+
                    (file.size>limit?'2MBを超えています。':'形式または内容を確認してください。')));
            }
        }
        $('status').textContent=sample?'見本を表示中です。架空の3人が第1・8・12単元に取り組みました。':
            `${total}件を集計、${files.length-total}件を除外しました。同じ人の記録を複数選ぶと別々に数えます。`;
        if(!total)return;
        rows=valid;
        questions=items;
        display(total);
    }
    $('pick').onchange=renderQuestions;
    $('clear').onclick=clear;
    window.addEventListener('pagehide',clear);
    $('export').onclick=()=>{
        const data=[[sample?'単元（見本）':'単元','題名','正答率','正解','再挑戦','未回答','模擬完了','実操作（自己申告）','実操作（ファイル確認）'],
            ...rows.map(r=>[r.u.n,r.u.title,...values(r)]),[],
            ['単元','問','問題','正答率','正解','再挑戦','未回答'],
            ...questions.map(q=>[q.u.n,q.i+1,q.u.bank[q.i][0],rate(q),q.pass,q.retry,q.empty])];
        const csv=data.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
        const link=document.createElement('a');
        link.download=sample?'git-classroom-sample.csv':'git-classroom.csv';
        link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    };
})();
