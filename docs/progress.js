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
    const followups = {
        'repository': [
            ["コピーで履歴を開くと0件。失敗した？", "まだ最初の記録を作っていない", "保存先が必ず間違っている", "Gitを有効にした直後は、最初のコミットを作る準備ができたところだよ。"],
            ["元の作品で続ける方を選んだ。コピーは？", "保存先にあるので開き直せる", "自動的に取り消された", "保存が済んだ後で選ぶのは、どちらを編集するかだよ。"]
        ],
        'snapshot': [
            ["5個の版を残し、6個の作品を保存。履歴の先頭は？", "5個のまま", "6個に入れ替わる", "履歴にはコミットした時点の内容が残るよ。"],
            ["元のファイルを保ったまま別名を付けたい。どれを使う？", "コピーを保存", "元のファイルに上書き", "コピーなら元と別の保存先を指定できるよ。"]
        ],
        'diff': [
            ["差分に「− 間隔60」「＋ 間隔50」。今の値は？", "50", "60", "−は変更前、＋は変更後の値だよ。"],
            ["星を1個増やす依頼で、間隔も狭まった。次は？", "間隔を元に戻して再比較する", "個数が合うのでそのまま記録", "意図した変更だけが残ったかもう一度見よう。"]
        ],
        'stage': [
            ["後から探しやすい説明は？", "ゴールに届くよう星を1個増やす", "いろいろ修正", "目的と変更点の両方を書くと、似た記録から探せるよ。"],
            ["差分の数字が合った。ゴールに届くかを確かめるには？", "Gキーで実行する", "コミットの名前を読み直す", "コードの値と画面上の結果を両方確かめよう。"]
        ],
        'history': [
            ["Bの個数6、Cの個数6。変わったのは間隔だけ。個数が増えた版を探すには？", "Bとその前のAを比べる", "Cだけをもう一度開く", "増えた直後と直前の組を見つけよう。"],
            ["過去のコードを読んで閉じた。今のコードは？", "そのまま", "過去の版になる", "見る操作では作業中の版は変わらないよ。"]
        ],
        'history-intro': [
            ["現在はC。別プレイヤーでBを実行して閉じた直後は？", "Cを編集している", "Bを編集している", "プレイヤーと編集画面を区別しよう。"],
            ["試したBを作業コピーにも反映するには？", "作業を保護して「この版に戻す」", "もう一度「この版を開く」", "復元先と未保存の変更を確かめてから戻そう。"]
        ],
        'recovery': [
            ["復元したいが、今の作業が未保存。まずどうする？", "今の作業を保護する", "そのまま復元を確定", "記録されていない作業は、履歴だけでは救えないよ。"],
            ["個数6のまま間隔だけ60に戻したい。確認画面は5個。どうする？", "取り消して対象の版を選び直す", "間隔が合っているので確定", "意図しない変更があれば、確定前に止まろう。"]
        ],
        'branch': [
            ["試作の枝でコミットした直後、本編は？", "元の版のまま", "同じ変更が自動で入る", "記録は作業中の枝で進むよ。"],
            ["今どの枝にいるか確かめる目印は？", "現在の枝を指すHEAD", "一番長い枝の名前", "このグラフのHEADは今作業している位置を示すよ。"]
        ],
        'merge': [
            ["分岐後に本編は進んでいない。早送りでは？", "本編の先端を試作の先端に進める", "必ず両方の版を消す", "本編の続きに試作が並ぶときは先端を移動できるよ。"],
            ["統合コミットMに親が二つある理由は？", "別々に進んだ履歴を結んだ", "同じ作業を二度保存した", "二つの親からそれぞれの変更をたどれるよ。"]
        ],
        'conflict': [
            ["どちらの数を残すか合意できない。どうする？", "統合を中止して相談する", "競合印ごと記録する", "中止すると統合前の状態に戻して考え直せるよ。"],
            ["競合印を消したら、実行しなくてもいい？", "実行して合意した動作か確認する", "印がなければ必ず正しい", "印が消えても、意図と違うコードが残ることはあるよ。"]
        ],
        'clone': [
            ["仲間の手元で保存しただけの変更は、自分の複製にも届く？", "届かない", "すぐ届く", "作業コピーは別々。共有先に送ってから受け取るよ。"],
            ["履歴をたどって作業を始めたい。どちらを選ぶ？", "リポジトリを複製する", "最新ファイルだけを取得する", "複製では履歴も一緒に取得できるよ。"]
        ],
        'remote': [
            ["fetchで取得しただけで作業中の枝に入る？", "取り込みは別に必要", "必ず入る", "取得した共有先の状態と手元の枝を見比べよう。"],
            ["双方で別々の変更を記録し、送信が止まった。まずは？", "取得して分岐点を確認する", "相手の変更を上書きする", "仲間の履歴を確認し、両方を残す方法を考えよう。"]
        ],
        'pr-review': [
            ["試作starsを本編に提案する。受け取る側のbaseは？", "main", "stars", "headは変更を持つ枝、baseは受け取る枝だよ。"],
            ["提案を作成した直後、本編は？", "統合するまでは変わらない", "すぐに試作に置き換わる", "提案を読んで確認する時間があるよ。"]
        ],
        'pr-merge': [
            ["承認はあるが必須の検査が失敗。どうする？", "修正と再検査を待つ", "承認があるので統合", "何が失敗したかを読み、直した版で検査しよう。"],
            ["共有先で統合した後、自分のmainで試すには？", "手元の作業を保護して更新する", "手元で保存するだけ", "共有先での統合と手元の更新は別の操作だよ。"]
        ],
        'publish-safely': [
            ["追跡済みのファイルを.gitignoreに追加した。過去の版は？", "引き続き読める", "すべて消える", "未追跡ファイルを無視する設定で過去の記録は消えないよ。"],
            ["素材の作者名を記載した。班内限定の作品を一般公開できる？", "公開範囲の許可も確認する", "作者名を書けば公開できる", "素材の利用条件と班の許可をそれぞれ確認しよう。"]
        ],
        'story-tour': [
            ["開始版で開けないように頼む場面は？", "竜宮城の乙姫", "浜辺の浦島", "どこで誰が約束を交わしたか、最初の場面を見直そう。"],
            ["完成見本と開始版の結末をどう比べる？", "最後の言葉と箱の絵を見比べる", "題名だけを見る", "同じ作品名でも演出や結末は変えられるよ。"]
        ],
        'story-home': [
            ["原作を保ったまま班で改作する。送信先は？", "許可された班のリポジトリ", "原作者のリポジトリ", "所有者と送信先をペアで確認しよう。"],
            ["開始版が同じでも絵が欠ける。次に見るのは？", "素材ファイルの有無", "フォルダの表示色", "台本が参照する素材がそろって初めて上演できるよ。"]
        ],
        'story-lines': [
            ["一言だけ変えた。次の場面も見るのはなぜ？", "意図しない変更を見つけるため", "コミット数を増やすため", "続く返事や演出が変わっていないか確認しよう。"],
            ["コピーだけをAに戻した。元の作品の最新記録は？", "変更を残したB", "復元版R", "復元したのはコピーだけ。二つの作品を別々に上演して確かめよう。"]
        ],
        'story-assets': [
            ["背景と音を替えた。音だけの効果を知るには？", "同じ背景で音を切り替える", "背景と音を同時に変える", "一つずつ条件を変えると違いを説明しやすいよ。"],
            ["素材名だけを記録すれば仲間も再生できる？", "参照先の実ファイルも必要", "名前が合えば必ず再生できる", "共有先から別のコピーを取得して確かめよう。"]
        ],
        'story-issues': [
            ["二人が同じ場面を編集する。着手前に決めるのは？", "順序と確認役", "完成後のファイル名だけ", "先の変更を受け取ってから次の作業に入ろう。"],
            ["班のIssueに理由を書く目的は？", "変更が必要な背景を共有する", "文字数を増やす", "担当が替わっても判断の根拠をたどれるよ。"]
        ],
        'story-ending': [
            ["持ち帰るセリフなのに煙が出た。次に見るのは？", "最後の衣装", "作品のタイトル", "開けた姿が指定されたままかもしれないよ。"],
            ["枝を二つ作ると観客も途中で結末を選べる？", "台本に選択と行き先が必要", "自動で選べる", "制作者が切り替える枝と、観客が使う選択肢は別だよ。"]
        ],
        'story-review': [
            ["相手が再現できる指摘は？", "提案版の浜辺で最後の絵に煙が出る", "なんとなく違う", "版、場面、観察した動きを伝えよう。"],
            ["セリフの差分だけで承認していい？", "上演して絵との組み合わせも見る", "文章が合えば十分", "変えていない絵と新しい言葉が食い違う場合があるよ。"]
        ],
        'story-conflict': [
            ["セリフの競合で二つの案を残すには？", "それぞれの意図を聞いて一文にまとめる", "長い方を採用する", "両方の目的を説明できるかが判断の手掛かりだよ。"],
            ["競合解消を記録する前に確かめるのは？", "競合印の残りと台本の構文", "ファイルの更新日時だけ", "印を消す作業で記号を消しすぎると台本が読めなくなるよ。"]
        ],
        'story-checks': [
            ["検査が素材不足で止まった。最初に見るのは？", "失敗した検査のログとパス", "成功した別の版の画面", "不足したファイルの名前と場所を探そう。"],
            ["修正を記録した後に確かめる結果は？", "修正した版での再検査", "修正前の成功結果", "結果に付いた版の番号も照合しよう。"]
        ],
        'story-publish': [
            ["一般公開の許可を確認できない。どうする？", "許可された班内だけで試す", "先に一般公開してから聞く", "誰に届けてよいかを確認してから配布しよう。"],
            ["改訂で不具合が出た。元の版に復帰した後は？", "配布先から取り直して上演する", "手元で直したら終了", "見ている人にも修正版が届くか確かめ、再発防止策を残そう。"]
        ],
    };
    const $=id=>document.getElementById(id);
    const units=window.gitUnits;
    const {get,set}=window.gitLearning;
    const {results,score,review}=gitStudy;
    const quizFor=u=>[questions[u.unit],...followups[u.unit]];
    const mistakes=()=>units.flatMap(u=>results(get(u.n)).flatMap((v,i)=>v==='retry'?[{u,i}]:[]));
    function firstQuestion(r) {
        const answers=results(r);
        return answers.includes('retry') ? answers.indexOf('retry') : Math.max(0,answers.indexOf(''));
    }
    const order=new Map();
    let questionIndex;
    const requested=()=>Number(location.hash.match(/^#lesson-(\d+)(?:-q[123])?$/)?.[1]);
    let current = units.find(u=>u.n===requested()) || units.find(u=>review(get(u.n))) ||
        units.find(u=>results(get(u.n)).includes('')) || units[0];
    const parts={'local.html':'前編','github.html':'後編','applied.html':'応用編'};
    function list() {
        const f=$('filter').value, part=$('part').value;
        return units.filter(u=>{
            if(part!=='all'&&u.file!==part+'.html')return false;
            const r=get(u.n);
            return {all:true,retry:review(r),todo:results(r).includes(''),sim:!r.sim,task:!r.task}[f];
        });
    }
    function rows() {
        gitStudy.paint($('advice'),quizFor);
        const records=units.map(u=>get(u.n));
        const counts=[['閲覧',records.filter(r=>r.view).length,units.length],
            ['模擬練習',records.filter(r=>r.sim).length,units.length],
            ['実操作の記録',records.filter(r=>r.task).length,units.length],
            ['全3問に正解',records.filter(r=>score(r)===3).length,units.length]];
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
                [r.sim?'✓ 模擬':'模擬未完',r.sim],
                [r.task==='files'?'✓ ファイル確認':r.task?'✓ 自己申告':'実操作未記録',r.task],
                ['正解 '+score(r)+'/3'+(results(r).includes('retry')?'・再挑戦':''),score(r)===3]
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
        const count=mistakes().length;
        $('mistakes').disabled=!count;
        $('mistakes').textContent='誤答を解き直す（'+count+'問）';
        $('storage').className=gitLearning.temporary()?'warn':'';
        $('storage').textContent=gitLearning.temporary()?'保存領域を使えないため、記録はこの画面限りです。':'このブラウザーに自動保存します。全25単元の模擬練習と実操作を別々に記録します。';
    }
    function detail(index=firstQuestion(get(current.n)),retry=false) {
        const u=current,r=get(u.n);
        $('num').textContent=parts[u.file]+'　／　第'+u.n+'単元';
        $('lesson-title').textContent=u.title;
        $('links').replaceChildren();
        for(const [label,url] of [['図解',u.file+'#unit-'+u.unit],['会話と解説','talk-lessons/'+u.file+'#chapter-'+String(u.n).padStart(2,'0')],['実ファイルを確認',u.fileCheck],['模擬練習を開く',u.exercise]]){
            if(!url)continue;
            const a=document.createElement('a');
            a.href=url;
            a.textContent=label;
            $('links').append(a);
        }
        for(const field of ['view','task','flag']) $(field).checked=Boolean(r[field]);
        $('evidence').textContent=(r.sim?'模擬練習は完了。':'模擬練習は未完了。')+
            (r.task==='files'?'実操作はファイルから結果を確認済み。':r.task?'実操作は自己申告で記録済み。':'教材を読んだだけでは実操作は記録されません。手元で試したら自分でも記録できます。');
        questionIndex=index;
        const bank=quizFor(u);
        const [q,right,wrong,why]=bank[index];
        const answers=results(r);
        $('score').textContent=score(r)+' / 3 正解';
        $('items').replaceChildren();
        answers.forEach((value,i)=>{
            const tab=document.createElement('button');
            tab.textContent='問'+(i+1)+' '+(value==='pass'?'✓':value==='retry'?'再挑戦':'未回答');
            tab.setAttribute('aria-label','問'+(i+1)+(value==='pass'?' 正解':value==='retry'?' 再挑戦':' 未回答'));
            if(i===index)tab.setAttribute('aria-current','step');
            tab.onclick=()=>openQuestion(i,value==='retry');
            $('items').append(tab);
        });
        $('question').textContent=q;
        $('answers').replaceChildren();
        $('feedback').textContent='';
        const result=retry?'':answers[index];
        $('again').hidden=!result;
        const target=[1,2].map(d=>(index+d)%3).find(i=>!answers[i]);
        $('advance').hidden=target===undefined;
        $('advance').textContent='次の未回答へ';
        $('advance').onclick=()=>openQuestion(target);
        $('review-item').hidden=!mistakes().some(item=>item.u!==u || item.i!==index);
        $('review-item').textContent='次の誤答へ';
        // Keep the options stable while the learner is working on this page.
        const choices=order.get(q) ?? (Math.random()<0.5?[right,wrong]:[wrong,right]);
        order.set(q,choices);
        for(const answer of choices){
            const b=document.createElement('button');
            b.textContent=answer;
            b.disabled=Boolean(result);
            b.classList.toggle('correct',Boolean(result)&&answer===right);
            b.onclick=()=>{
                const fresh=results(get(u.n));
                fresh[index]=answer===right?'pass':'retry';
                set(u.n,{quiz:fresh[0],followup:fresh.slice(1)});
                rows();
                detail(index);
                $('feedback').focus();
            };
            $('answers').append(b);
        }
        if(result){
            const correct=result==='pass';
            $('feedback').className=correct?'correct':'wrong';
            $('feedback').textContent=(correct?'✓ 正解。':'復習に追加しました。正解は「'+right+'」。')+why+
                (score(r)===3?'　この単元は全問正解！':'');
        }
        $('action-status').textContent='';
    }
    function openQuestion(index,retry=false){
        detail(index,retry);
        $('question').focus();
    }
    function retryMistake(next){
        const pending=mistakes();
        if(!pending.length)return;
        const target=(next && pending.find(({u,i})=>u.n>current.n||(u===current&&i>questionIndex))) || pending[0];
        $('part').value='all';
        $('filter').value='retry';
        choose(target.u);
        openQuestion(target.i,true);
    }
    $('mistakes').onclick=()=>retryMistake(false);
    $('review-item').onclick=()=>retryMistake(true);
    function choose(unit) {
        current=unit;
        history.replaceState(null,'','#lesson-'+unit.n);
        rows();
        detail(firstQuestion(get(unit.n)),results(get(unit.n)).includes('retry'));
        const selected=$('rows').querySelector('[aria-current]');
        if(selected)$('rows').scrollTop=selected.offsetTop-$('rows').offsetTop;
        $('lesson-title').focus({preventScroll:true});
        document.querySelector('.focus').scrollIntoView({block:'nearest'});
    }
    function update() {rows();detail();}
    for(const name of ['view','task','flag']) $(name).onchange=()=>{
        const checked=$(name).checked;
        set(current.n,{[name]:name==='task'?(checked?'manual':''):checked});
        rows();detail(questionIndex);
    };
    $('again').onclick=()=>openQuestion(questionIndex,true);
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
        const data=[['単元','題名','閲覧','模擬練習','実操作','確認問題','復習','問1','問2','問3']];
        for(const u of units){
            const r=get(u.n);
            data.push([String(u.n),u.title,r.view?'閲覧':'未閲覧',r.sim?'完了':'未完了',
                r.task==='files'?'ファイル確認':r.task?'自己申告':'未記録',score(r)===3?'全問正解':score(r)+'/3 正解',review(r)?'復習':'',
                ...results(r).map(v=>v==='pass'?'正解':v==='retry'?'再挑戦':'未回答')]);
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
    function followLink(){
        const unit=units.find(u=>u.n===requested());
        if (!unit) return;
        const q=location.hash.match(/-q([123])$/);
        $('part').value=$('filter').value='all';
        choose(unit);
        if (q) openQuestion(Number(q[1])-1,true);
    }
    window.addEventListener('hashchange',followLink);
    update();
    if(requested()) followLink();
})();
