// SPDX-License-Identifier: MPL-2.0
(() => {
    // Key each question by lesson slug, not its position in the list.
    const questions = {
        repository:['Gitで最初の版を残す準備は？','Gitを有効にしたコピーを開く','元の作品で作業を続ける','コピー保存後に「保存したコピーを開く」を選ぶと、履歴を作る側へ移れるよ。'],
        snapshot:['作品を保存した。Gitの履歴も増えた？','コミットすると増える','保存のたびに必ず増える','保存は作業中の作品を更新する操作。コミットで履歴に残すよ。'],
        diff:['星の数を5から6に直した。意図しない変更はどこで探す？','変更前後の差分','作品のタイトル','前と今を比べると、間隔などの別の変更も見つけられるよ。'],
        stage:['個数と間隔を別々の理由で変えた。個数だけ記録するには？','個数の変更だけを選んでコミット','すべてを選んで個数とだけ書く','記録に含める変更と理由をそろえよう。'],
        history:['似た名前の版から昨日の修正を探すには？','記録の説明と差分を比べる','最新の版を選べばよい','何を直したかに加え、どの版かをIDでも区別できるよ。'],
        'history-intro':['今の作品を変えずに過去の動きを見るには？','この版を開く','この版に戻す','まず別の画面で動きを確認し、戻すかどうかを決めよう。'],
        recovery:['CからBに復元した。Cの記録は？','残り、その後に復元の記録が増える','Cの記録は消える','作業中の変更を保護してから、復元前後の履歴を比べよう。'],
        branch:['本編を保って新しい演出を試すには？','開始版から試作用の枝を作る','本編の名前だけを変える','ブランチを分けると、試作の記録を本編と分けて進められるよ。'],
        merge:['試作を本編に取り込む。受け取る側は？','本編','試作の枝','取り込む先を確認してから、取り込む枝を選ぼう。'],
        conflict:['同じ場所を二人が変更し競合した。どうする？','両方の意図を確認して解消する','新しい方を無条件で残す','同じ場所でも変更理由は違うかもしれないね。'],
        clone:['作業コピーの送信先はどこで見分ける？','所有者とリポジトリ名を含むURL','作品名だけ','同名の作品があっても、所有者が違えば別の送信先だよ。'],
        remote:['手元のコミットを仲間に届けるには？','送信先を確認してプッシュ','手元で保存するだけ','プッシュで共有先に記録を送り、仲間はそこから変更を取得するよ。'],
        'pr-review':['レビューの指摘として役立つのは？','場所・実際の動き・期待した動きを伝える','変だったとだけ伝える','相手が同じ状態を再現できると、直した後も比べやすいよ。'],
        'pr-merge':['承認後に修正が加わった。統合前に見るのは？','最新の差分と検査・承認の状態','修正前の承認だけ','確認した版と取り込む版が一致するか見よう。'],
        'publish-safely':['履歴に秘密情報を見つけたら？','公開を止めて管理者に相談する','最新版から消してすぐ公開する','過去の記録にも残るよ。必要な失効や再発行を相談しよう。'],
        'story-tour':['紙芝居の結末を改作するのはどちら？','班の練習用作品','プラとモコの講座そのもの','講座を読む場所と、作品を編集する場所を分けよう。'],
        'story-home':['同じ班の二人の開始版が一致するか確かめるには？','班の送信先とコミットIDを照合','二人のフォルダー名だけを照合','同じ作品名でも中身は異なることがあるよ。上演して結果も比べよう。'],
        'story-lines':['一言だけ変えたのに台本のバイト数や整合性情報も変化した。なぜ？','台本に合わせて自動更新された','別の人が必ず書き換えた','実際のセリフの差と、自動更新された情報を区別しよう。'],
        'story-assets':['背景を替えたとき、差分のほかに見るのは？','場面の変化と音の間を上演で確認','変更した行数だけを確認','絵と音で印象が変わるよ。出典と利用条件も調べよう。'],
        'story-issues':['担当者以外にも判定できる完了条件は？','最後に箱が閉じていて煙が出ない','結末をもっとよくする','場面と目で見える変化を書くと、別の人も同じ条件で確かめられるよ。'],
        'story-ending':['元の結末と新しい結末を比べる準備は？','同じ開始版から別の枝で改作','元の結末の履歴を消す','元の作品を残せば、変更の効果を同じ条件で比べられるよ。'],
        'story-review':['持ち帰ると言うのに箱から煙が出た。修正後の確認は？','修正版を取得して最後まで上演','最初の提案の画面を再確認','指摘した箇所が実際に直ったか、新しい版を見よう。'],
        'story-conflict':['競合を解消した後、二人の作品もそろえるには？','両方で統合版を取得して上演','片方で保存したら終了','本編が変わっても、各自の手元は更新が必要だよ。'],
        'story-checks':['検査が成功したら音のタイミングも適切？','上演して順番や大きさを確かめる','成功していれば必ず適切','ファイルがあることと、聞きやすいことは別々に確かめよう。'],
        'story-publish':['改訂後に文化祭で上演した版を探すには？','文化祭のタグとコミットIDを照合','今の公開URLだけを見る','公開先が同じでも内容は更新されるよ。タグでその日の版を探そう。']
    };
    const $=id=>document.getElementById(id);
    const units=window.gitUnits;
    const {get,set}=window.gitLearning;
    const simulation=u=>Boolean(u.exercise && u.n!==18);
    const review=r=>r.flag||r.quiz==='retry';
    const requested=()=>Number(location.hash.match(/^#lesson-(\d+)$/)?.[1]);
    let current = units.find(u=>u.n===requested()) || units.find(u=>review(get(u.n))) ||
        units.find(u=>!get(u.n).quiz) || units[0];
    const parts={'local.html':'前編','github.html':'後編','applied.html':'応用編'};
    function list() {
        const f=$('filter').value, part=$('part').value;
        return units.filter(u=>{
            if(part!=='all'&&u.file!==part+'.html')return false;
            const r=get(u.n);
            return {all:true,retry:review(r),todo:!r.quiz,sim:simulation(u)&&!r.sim,task:!r.task}[f];
        });
    }
    function rows() {
        const records=units.map(u=>get(u.n));
        const counts=[['閲覧',records.filter(r=>r.view).length,units.length],
            ['模擬練習',units.filter(u=>simulation(u)&&get(u.n).sim).length,units.filter(simulation).length],
            ['実操作の記録',records.filter(r=>r.task).length,units.length],
            ['確認問題に正解',records.filter(r=>r.quiz==='pass').length,units.length]];
        $('totals').innerHTML=counts.map(([label,count,total])=>`<div>${label}<strong>${count} / ${total}</strong><progress aria-label="${label}" value="${count}" max="${total}"></progress></div>`).join('');
        const filtered=list();
        $('count').textContent='単元一覧　'+filtered.length+'件';
        $('rows').replaceChildren();
        for(const u of filtered) {
            const r=get(u.n);
            const button=document.createElement('button');
            button.dataset.lesson=u.n;
            if(u===current)button.setAttribute('aria-current','true');
            const labels=[
                [r.view?'✓ 閲覧':'未閲覧',r.view],
                [!simulation(u)?'模擬対象外':r.sim?'✓ 模擬':'模擬未完',r.sim],
                [r.task==='files'?'✓ ファイル確認':r.task?'✓ 自己申告':'実操作未記録',r.task],
                [r.quiz==='pass'?'✓ 正解':r.quiz==='retry'?'再挑戦':'未回答',r.quiz==='pass']
            ];
            button.textContent=String(u.n).padStart(2,'0')+'　'+u.title;
            const group=document.createElement('span');
            group.className='metrics';
            for(const [label,ok] of labels){
                const span=document.createElement('span');
                if(ok)span.className='yes';
                span.textContent=label;
                group.append(span);
            }
            if(review(r))group.insertAdjacentHTML('beforeend','<b class="review">復習</b>');
            button.append(group);
            button.onclick=()=>choose(u);
            $('rows').append(button);
        }
        if(!filtered.length)$('rows').textContent='該当する単元はありません。絞り込みを変えてみよう。';
        $('next').textContent='復習する（'+records.filter(review).length+'）';
        $('storage').className=gitLearning.temporary()?'warn':'';
        $('storage').textContent=gitLearning.temporary()?'保存領域を使えないため、記録はこの画面限りです。':'このブラウザーに自動保存します。模擬練習の分母は対応する単元数です。';
    }
    function detail(retry=false) {
        const u=current,r=get(u.n);
        $('num').textContent=parts[u.file]+'　／　第'+u.n+'単元';
        $('lesson-title').textContent=u.title;
        $('links').replaceChildren();
        for(const [label,url] of [['図解',u.file+'#unit-'+u.unit],['会話と解説','talk-lessons/'+u.file+'#chapter-'+String(u.n).padStart(2,'0')],[u.n===18?'復元の練習':'練習を開く',u.exercise]]){
            if(!url)continue;
            const a=document.createElement('a');
            a.href=url;
            a.textContent=label;
            $('links').append(a);
        }
        for(const field of ['view','task','flag']) $(field).checked=Boolean(r[field]);
        $('evidence').textContent=(simulation(u)?r.sim?'模擬練習は完了。':'模擬練習は未完了。':'模擬練習の集計対象外。')+
            (r.task==='files'?'実操作はファイルから結果を確認済み。':r.task?'実操作は自己申告で記録済み。':'教材を読んだだけでは実操作は記録されません。手元で試したら自分でも記録できます。');
        const [q,right,wrong,why]=questions[u.unit];
        $('question').textContent=q;
        $('answers').replaceChildren();
        $('feedback').textContent='';
        $('again').hidden=true;
        const choices=u.n%3===1?[right,wrong]:[wrong,right];
        function show(correct) {
            for(const b of $('answers').children){
                b.disabled=true;
                b.classList.toggle('correct',b.textContent===right);
            }
            $('feedback').className=correct?'correct':'wrong';
            $('feedback').textContent=(correct?'✓ 正解。':'復習に追加しました。')+why;
            $('again').hidden=false;
        }
        for(const answer of choices){
            const b=document.createElement('button');
            b.textContent=answer;
            b.onclick=()=>{
                const ok=answer===right;
                set(u.n,{quiz:ok?'pass':'retry'});
                show(ok);
                rows();
            };
            $('answers').append(b);
        }
        if(r.quiz && !retry)show(r.quiz==='pass');
        $('action-status').textContent='';
    }
    function choose(unit) {
        current=unit;
        history.replaceState(null,'','#lesson-'+unit.n);
        rows();
        detail();
        const selected=$('rows').querySelector('[aria-current]');
        if(selected)$('rows').scrollTop=selected.offsetTop-$('rows').offsetTop;
        $('lesson-title').focus({preventScroll:true});
        document.querySelector('.focus').scrollIntoView({block:'nearest'});
    }
    function update() {rows();detail();}
    for(const name of ['view','task','flag']) $(name).onchange=()=>{
        const checked=$(name).checked;
        set(current.n,{[name]:name==='task'?(checked?'manual':''):checked});
        update();
    };
    $('again').onclick=()=>{detail(true);$('answers').firstChild.focus();};
    for(const id of ['part','filter']) $(id).onchange=()=>{
        rows();
        const filtered=list();
        if(filtered.length&&!filtered.includes(current)){current=filtered[0];detail();rows();history.replaceState(null,'','#lesson-'+current.n);}
    };
    $('next').onclick=()=>{
        $('part').value='all';
        $('filter').value='retry';
        const first=list()[0];
        if(first) choose(first);
        else {rows();$('action-status').textContent='復習に追加した単元はありません。';}
    };
    $('continue').onclick=()=>{
        const filtered=list();
        if(!filtered.length){$('action-status').textContent='選択した条件の単元はすべて確認しました。';return;}
        choose(filtered.find(u=>u.n>current.n)||filtered[0]);
    };
    $('clear').onclick=()=>{$('confirm').hidden=false;$('cancel').focus();};
    $('cancel').onclick=()=>{$('confirm').hidden=true;};
    $('erase').onclick=()=>{
        gitLearning.clear();
        $('part').value=$('filter').value='all';
        $('confirm').hidden=true;
        choose(units[0]);
    };
    $('export').onclick=()=>{
        const data=[['単元','題名','閲覧','模擬練習','実操作','確認問題','復習']];
        for(const u of units){
            const r=get(u.n);
            data.push([String(u.n),u.title,r.view?'閲覧':'未閲覧',!simulation(u)?'対象外':r.sim?'完了':'未完了',
                r.task==='files'?'ファイル確認':r.task?'自己申告':'未記録',r.quiz==='pass'?'正解':r.quiz==='retry'?'再挑戦':'未回答',review(r)?'復習':'']);
        }
        const csv=data.map(row=>row.map(cell=>'"'+cell.replaceAll('"','""')+'"').join(',')).join('\r\n');
        const a=document.createElement('a');
        a.download='git-course-progress.csv';
        a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    };
    window.addEventListener('git-learning-change',update);
    window.addEventListener('pageshow',e=>{if(e.persisted)update();});
    window.addEventListener('hashchange',()=>choose(units.find(u=>u.n===requested())||current));
    update();
    if(requested()) choose(current);
})();
