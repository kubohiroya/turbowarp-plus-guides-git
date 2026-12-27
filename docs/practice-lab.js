// SPDX-License-Identifier: MPL-2.0
(() => {
    const $ = id => document.getElementById(id);
    const media = name => 'story-lab/' + storyFixture.media[name].file;
    const lessons = {
        start: [1,'Gitで最初の作品を準備しよう',['コピー','保存先','開く','履歴'],start],
        proposal: [13,'変更を提案しよう',['送信','枝','説明','提案'],proposal],
        integrate: [14,'最新の提案を取り込もう',['検査','承認','統合','更新'],integrate],
        safety: [15,'公開前に点検しよう',['共有先','履歴','素材','判断'],safety],
        tour: [16,'玉手箱の約束を見比べよう',['作品','開始版','見本','比較'],tour],
        lines: [18,'乙姫の一言を変えて戻そう',['編集','上演','記録','復元'],lines],
        ending: [21,'もう一つの結末を作ろう',['枝分け','改作','記録','比較'],ending]
    };
    let key, unit, step, state;
    const button = (id,label,primary=false) =>
        `<button type="button" id="${id}"${primary?' class="primary"':''}>${label}</button>`;
    const sheet = (label,value,alt=false) =>
        `<div class="sheet${alt?' alt':''}"><b>${label}</b>${value}</div>`;
    const stack = (...items) => '<div class="stack">'+items.join('')+'</div>';
    const on = (id,fn) => { $(id).onclick=fn; };
    function hint(message) {
        $('feedback').textContent=message;
        $('feedback').scrollIntoView({block:'nearest'});
    }
    function panel(title,description,scene,actions) {
        $('task').textContent=title;
        $('instruction').textContent=description;
        $('viewer').innerHTML=scene;
        $('controls').innerHTML=actions;
    }
    function render(focus=true) {
        $('feedback').textContent='';
        $('steps').replaceChildren(...lessons[key][2].map((text,i)=>{
            const item=document.createElement('li');
            item.textContent=(i<step?'✓ ':'')+text;
            if(i===step)item.setAttribute('aria-current','step');
            if(i<step)item.className='past';
            return item;
        }));
        $('face').src='talk-lessons/assets/'+(step===4?'moko-celebrate':'pura-explain')+'.svg';
        $('face').alt=step===4?'モコ':'プラ';
        lessons[key][3]();
        if(focus){
            $('task').focus({preventScroll:true});
            const area=$('steps').parentElement;
            if(area.getBoundingClientRect().top<0 || area.getBoundingClientRect().bottom>innerHeight)
                area.scrollIntoView({block:'start'});
        }
    }
    function go(n) { step=n; render(); }
    function finish(title,why,scene) {
        gitLearning.simulated(unit.n);
        const next=gitUnits[unit.n];
        panel('練習完了　'+title,why,scene,
            `<h3>第${unit.n}単元の模擬練習を記録しました</h3>
            <p>実操作の記録は別です。</p>${stack(
                `<a class="primary" href="progress.html#lesson-${unit.n}">確認問題を解く</a>`,
                unit.fileCheck?`<a href="${unit.fileCheck}">実ファイルでセリフと復元履歴を確かめる</a>`:'',
                `<a href="${next.exercise}">次の練習へ　${next.n}　${next.title}</a>`
            )}`);
    }
    const project = copy => `<div class="mini">
        <div class="bar">ファイル　　${copy?'星集め・練習用':'星集め'}</div>
        <div class="night" aria-label="星が5個">★ ★ ★ ★ ★</div>
        <div class="info">${copy?'練習用コピー　／　Git 有効':'元の作品　／　SB3 ファイル'}</div></div>`;
    function start() {
        if(step===0){
            panel('元の星集めを残そう','この作品を残して、別の場所で履歴を作りたい。Plus Editor の「ファイル」メニューでどれを選ぶ？',
                project(false),'<h3>ファイル</h3>'+stack(button('save','プロジェクトを保存'),button('copy','プロジェクトのコピーを保存…')));
            on('save',()=>hint('保存だけでは今の作品が更新されるよ。別の練習用コピーを作ろう。'));
            on('copy',()=>go(1));
        } else if(step===1){
            panel('履歴を作れる保存先は？','今回はこのブラウザーの中で練習しよう。保存先の名前の最後まで読んでね。',
                project(false),`<div class="window"><h3>プロジェクトのコピーを保存</h3>
                <div>名前　<strong>星集め・練習用</strong>
                <fieldset><legend>保存先</legend>${['SB3 ファイル','ブラウザー内のプロジェクトフォルダ','ブラウザー内のプロジェクトフォルダ（Git 有効化）',
                    'デバイス内のプロジェクトフォルダ','デバイス内のプロジェクトフォルダ（Git 有効化）'].map((label,i)=>
                    `<label><input type="radio" name="folder" value="${i}">${label}</label>`).join('')}</fieldset>
                ${button('store','保存先を選んでください',true)}</div></div>`);
            $('store').disabled=true;
            for(const input of document.querySelectorAll('[name=folder]'))input.onchange=()=>{
                $('store').disabled=false;
                $('store').textContent=['SB3 ファイルを保存…','ブラウザー内に保存…','ブラウザー内に保存…','デバイス内に保存…','デバイス内に保存…'][input.value];
            };
            on('store',()=>{
                const dest=document.querySelector('[name=folder]:checked').value;
                if(dest==='4')return hint('デバイスでも Git は使えるよ。ここでは「ブラウザー内」の方を試そう。');
                if(dest!=='2')return hint('今回は保存と一緒に履歴の準備をしたいね。「Git 有効化」の付いた項目を探そう。');
                go(2);
            });
        } else if(step===2){
            if(state.original){
                panel('今開いているのは元の作品','コピーはもう保存されているよ。練習ではさっきの選択に戻れるよ。今度はコピーで作業を続けよう。',
                    project(false),sheet('保存したコピー','星集め・練習用　／　Git 有効',true)+button('retry','作業する作品を選び直す',true));
                on('retry',()=>{state.original=false;render();});
                return;
            }
            panel('どちらで編集を続けよう？','二つの作品があるよ。元の作品は残したまま、履歴を作れる方を開こう。',
                project(false)+sheet('保存できた作品','星集め・練習用　／　Git 有効',true),
                `<div class="window"><h3>コピーを保存しました</h3><div><strong>どちらのプロジェクトで作業を続けますか？</strong>
                ${stack(button('original','元のプロジェクトで続ける'),button('open','保存したコピーを開く',true))}</div></div>`);
            on('original',()=>{state.original=true;render();});
            on('open',()=>go(3));
        } else if(step===3){
            const history=sheet('Git 履歴　／　main','まだコミットはありません。');
            panel('コピーの履歴を見てみよう','「ローカル Git」で「Git 履歴」を開こう。保存しただけで、最初の記録はできたかな？',
                project(true)+(state.history?history:''),
                state.history?stack(button('one','保存したので1件ある'),button('zero','準備ができて、まだ0件')):
                    '<h3>ローカル Git</h3>'+button('history','Git 履歴',true));
            if(!state.history)on('history',()=>{state.history=true;render();});
            else {
                on('one',()=>hint('コピーの保存とコミットは別の操作だよ。履歴の欄を見てみよう。'));
                on('zero',()=>go(4));
            }
        } else finish('Git の準備ができた！','元の作品とコピーは別々だよ。次は保存とコミットの違いを比べよう。',project(true)+sheet('Git 履歴','main　／　0件'));
    }

    const goalStars = () => sheet('班の相談 #3','星がゴールに届かない。間隔を保って1個増やそう。');
    const patchStars = '<div class="diff"><del>− ★ ★ ★ ★ ★　5個</del><ins>＋ ★ ★ ★ ★ ★ ★　6個</ins>間隔　60（変更なし）</div>';
    function proposal(){
        if(step===0){
            panel('仲間に変更を見せよう','提案をまとめて相談する場所がプルリクエスト（PR）だよ。手元の枝 stars でコミット B を作った。仲間にも見えるようにするには？',
                goalStars()+sheet('手元　stars','B　星を1個増やした',true)+sheet('班の共有先　main','A　星は5個'),
                stack(button('local','手元でもう一度保存する'),button('push','班の共有先に stars を送信する')));
            on('local',()=>hint('保存だけでは仲間に届かないよ。作業用の枝を送ろう。'));
            on('push',()=>go(1));
        } else if(step===1){
            panel('どちらへ取り込む？','班の本編は main、試作は stars。本編に試作を提案しよう。矢印の先が受け取る側だよ。',
                sheet('班の共有先','main　A　★★★★★<br>stars　B　★★★★★★',true)+'<h3 id="direction"></h3>',
                `<label>変更を送る枝（head）<select id="head"><option>main</option><option>stars</option></select></label>
                <label>受け取る枝（base）<select id="base"><option>stars</option><option>main</option></select></label>${button('compare','差分を確認',true)}`);
            const direction=()=>$('direction').textContent=$('head').value+' → '+$('base').value;
            $('head').onchange=$('base').onchange=direction;
            direction();
            on('compare',()=>{
                if($('head').value===$('base').value)return hint('同じ枝同士だよ。別の枝を選ぼう。');
                if($('head').value!=='stars')return hint('向きが逆だよ。受け取る本編を右側にしよう。');
                go(2);
            });
        } else if(step===2){
            panel('PRの説明を組み立てよう','相談の番号と、実際に変えた内容、仲間が試せる手順を選んでね。',goalStars()+patchStars,
                `<label>題名<select id="subject"><option>修正しました</option><option>#3 ゴールまで届くよう星を6個に</option></select></label>
                <label>変更点<select id="change"><option>間隔を広げた</option><option>個数だけを5から6に変えた</option></select></label>
                <label>確認手順<select id="how"><option>見てください</option><option>Gキーで6個目がゴールに届くか確認</option></select></label>${button('draft','提案をプレビュー',true)}`);
            on('draft',()=>{
                if(!$('subject').selectedIndex)return hint('どの相談に応えたのかな？ 番号と目的を入れよう。');
                if(!$('change').selectedIndex)return hint('間隔は60のまま。差分を読み直そう。');
                if(!$('how').selectedIndex)return hint('初めて見る人にもキーと期待する動きが伝わる手順を選ぼう。');
                state.draft=['subject','change','how'].map(id=>$(id).value).join('\n');
                go(3);
            });
        } else if(step===3){
            panel('提案を作って相談しよう','この班では、取り込む前に別の人に見てもらうよ。',sheet('stars　B → main　A','変更の提案',true)+'<pre id="draft-text"></pre>',
                stack(button('skip','すぐに main に取り込む'),button('create-pr','PRを作成してレビューを依頼する')));
            $('draft-text').textContent=state.draft;
            on('skip',()=>hint('提案と統合は別の操作。先に確認役を呼ぼう。'));
            on('create-pr',()=>go(4));
        } else finish('提案を送れたね','PRを作った段階では本編は5個のまま。次は確認役の返事と検査を見よう。',sheet('模擬PR #4　確認待ち','stars　B → main　A<br>班の相談 #3',true)+patchStars);
    }
    function integrate(){
        const status=(version,test,review)=>sheet('模擬PR #4　stars → main','提案の版　'+version+'<br>自動検査　'+test+'<br>レビュー　'+review,true)+patchStars;
        if(step===0){
            panel('取り込む前に検査を読もう','班のルールは「最新の版で検査に成功し、別の人の承認を得る」。星を増やす提案が届いたよ。',
                status('B','失敗　ゴール判定が5個のまま','B を承認済み'),
                stack(button('force','承認済みなので統合する'),button('fix','作者にゴール判定の修正を依頼')));
            on('force',()=>hint('検査が失敗しているよ。星の数とゴール判定が合っていないね。'));
            on('fix',()=>go(1));
        } else if(step===1){
            panel('修正が届いたよ','作者がゴール判定を直して、新しい版 C を送ったよ。承認されたのはどの版かな？',
                status('C','C で成功','B を承認済み')+sheet('追加の差分','ゴール判定　5個 → 6個'),
                stack(button('old','前の承認で進める'),button('review','C を再生して再レビューを依頼')));
            on('old',()=>hint('承認されたBの後に変更があるよ。最新のCも確認してもらおう。'));
            on('review',()=>go(2));
        } else if(step===2){
            panel('最新の版を取り込もう','確認役もGキーで6個集めてゴールできたよ。班の本編に反映しよう。',
                status('C','C で成功','C を承認済み')+sheet('本編 main　A','星もゴール判定も5個'),
                stack(button('close-pr','取り込まずにPRを閉じる'),button('merge','確認した C を main に統合する')));
            on('close-pr',()=>hint('閉じるだけでは本編に変更が入らないよ。'));
            on('merge',()=>go(3));
        } else if(step===3){
            panel('手元にも届いたかな？','班の main に統合版 M ができたよ。手元は main で未保存の変更はないよ。',
                sheet('共有先　main　M','★★★★★★　6個でゴール',true)+sheet('手元　main　'+(state.updated?'M':'A'),state.updated?'★★★★★★　6個でゴール':'★★★★★　5個でゴール'),
                stack(button('pull','手元の main を更新する'),button('test','Gキーで試す')));
            on('pull',()=>{state.updated=true;render();});
            on('test',()=>state.updated?go(4):hint('5個でゴールしたね。手元はまだAだよ。共有先から取り込もう。'));
        } else finish('手元も本編とそろったね','検査と承認を同じ版で確認し、統合後に手元の main も更新したよ。',sheet('共有先も手元も M','★★★★★★　6個でゴール！',true));
    }

    function safety() {
        if(step===0){
            panel('誰に見える設定かな？','先生から「自分の班の中だけで点検してね」と言われたよ。架空の練習先と、共有を許可された作者情報を選ぼう。',
                sheet('先生の指定','班の保管場所　team-sea/stars<br>班だけに共有可。一般公開は未承認。')+
                sheet('共有してよい作者情報','プラ　practice@example.invalid',true),
                `<label>送信先と権限<select id="repo"><option value="">選ぼう</option><option value="other">原作　original/stars（閲覧のみ）</option><option value="team">班　team-sea/stars（編集可）</option></select></label>
                <label>公開範囲<select id="access"><option value="">選ぼう</option><option value="public">全員に公開</option><option value="team">許可した班員のみ</option></select></label>
                <label>コミットの作者名とメール<select id="author"><option value="">選ぼう</option><option value="real">個人用の名前と連絡先</option><option value="dummy">プラ　practice@example.invalid</option></select></label>${button('check','設定を点検する',true)}`);
            on('check',()=>{
                if($('repo').value!=='team')return hint('閲覧だけの原作には送れないよ。所有者と書き込み権限を確認しよう。');
                if($('access').value!=='team')return hint('班だけに見せる許可だね。全員に見える設定は避けよう。');
                if($('author').value!=='dummy')return hint('コミットには作者情報が残るよ。今回の練習用の名前とメールを選ぼう。');
                go(1);
            });
        } else if(step===1){
            panel('一覧から消えたら安全？','二つとも練習用のダミーだよ。.gitignore に両方の名前を追加して、Git がすでに追跡しているファイルを調べよう。',
                sheet('tracked-dummy.txt','以前の版 A に記録済み')+sheet('untracked-dummy.txt','まだ記録していない',true)+
                (state.ignored?'<pre>.gitignore\ntracked-dummy.txt\nuntracked-dummy.txt</pre>':''),
                !state.ignored?button('ignore','両方を .gitignore に追加',true):
                !state.past?stack('<p>未追跡のファイルは候補から消えたよ。どのファイルが今も追跡されている？</p>',button('none','どちらも追跡されていない'),button('tracked','tracked-dummy.txt')):
                '<pre>版 A　tracked-dummy.txt\nDUMMY_NOT_A_SECRET</pre>'+stack(button('erase','最新版から消せば過去の版も安全'),button('stop','本物なら送信を止め、管理者に相談する')));
            if(!state.ignored)on('ignore',()=>{state.ignored=true;render();});
            else if(!state.past){
                on('none',()=>hint('.gitignore はすでに追跡したファイルには効かないよ。版 A に入れたのはどちら？'));
                on('tracked',()=>{state.past=true;render();});
            } else {
                on('erase',()=>hint('過去の版 A から読めるよ。本物の鍵なら管理者に相談して失効・再発行などの対応をしよう。'));
                on('stop',()=>go(2));
            }
        } else if(step===2){
            panel('素材の条件を調べよう','今回は作者名を表示する条件で背景を借りたよ。練習用の説明と配布物を見比べて、足りないものを選ぼう。',
                sheet('README　／　背景「星の海」','作者　モコ<br>配布するときは作品名と作者名を書くこと。')+
                sheet('NOTICE　／　現在の表示','背景「星の海」',true),
                stack(button('size','画像の大きさを追記'),button('credit','作者「モコ」を追記')));
            on('size',()=>hint('作者名を載せる約束だよ。README をもう一度読もう。'));
            on('credit',()=>go(3));
        } else if(step===3){
            panel('一般公開の判断をしよう','作者名を加え、記録もダミーだと確認したよ。班の外に届ける前に何が必要かな？',
                sheet('点検済み','✓ 練習用の作者情報<br>✓ 履歴のダミーを確認<br>✓ 背景「星の海」作者　モコ',true)+sheet('許可された範囲','班員のみ'),
                stack(button('publish','点検が済んだので一般公開'),button('hold','班外に見せる許可がないので見送る')));
            on('publish',()=>hint('点検に合格しても一般公開の許可は別だよ。先生が決めた範囲を守ろう。'));
            on('hold',()=>go(4));
        } else finish('公開を見送れたね','保存した版の中身と、見せてよい範囲の両方を確かめられたね。',sheet('判断の記録','班外への公開は保留。理由は一般公開の許可がないため。',true));
    }

    const before='この箱は開けないでくださいね。', after='この玉手箱は、開けないでね。';
    const reply='はい、約束します。';
    const opening='でも、中には何があるんだろう。', promise='中が気になるけど、約束したんだ。';
    const regret='しまった！　開けちゃった！', keep='このまま持って帰ろう。';
    function scene(frame,version={}) {
        const castle=frame<2;
        const open=frame===3 && !version.closed;
        const speech=[version.intro||before,reply,version.thought||opening,version.last||regret][frame];
        const where=castle?'竜宮城':'浜辺';
        const actor=frame===0?'乙姫':'浦島';
        return `<span class="tag">${where}　／　${castle?'welcome':'ending'}</span>
        <div class="stage">
        <img class="bg" src="${media(castle?'Dragon Castle':'Beach1')}" alt="${where}">
        ${castle?`<img class="princess" src="${media('Princess')}" alt="乙姫">`:''}
        <img class="person" src="${media(open?'Urashima-open-3':'Urashima-box-1')}" alt="${open?'箱を開けて煙が出る':'閉じた箱を手に持つ'}">
        <span class="balloon"><b>${actor}</b>　${speech}</span></div>`;
    }
    const example={thought:promise,last:keep,closed:true};
    function show(label,version,done,details=''){
        const i=state.frame||0;
        panel(label,'セリフを進めながら、背景・話している人・箱の様子がどこで変わるか見てね。',
            scene(i,version),`<h3>上演　${i+1} / 4</h3>${details}
            <div class="frames">${['頼み','返事','迷い','結末'].map((name,j)=>`<span${j===i?' class="now"':''}>${name}</span>`).join('')}</div>
            ${stack(button('forward',i===3?'結末を確認した':'次のセリフへ',true),i?button('previous','一つ前のセリフへ'):'')}`);
        on('forward',()=>{
            if(i===3){state.frame=0;done();}
            else {state.frame=i+1;render();}
        });
        if(i)on('previous',()=>{state.frame=i-1;render();});
    }
    function compare(first,second) {
        return `<div class="twins"><div><b>${first}</b>${scene(3)}</div><div><b>${second}</b>${scene(3,example)}</div></div>`;
    }
    function tour(){
        if(step===0){
            panel('どちらが改作する作品？','プラとモコの講座で操作を習い、練習用の紙芝居を作り替えるよ。最初に上演する作品を選ぼう。',
                scene(0),stack(button('course','プラとモコのGit教室　講座用'),button('story','玉手箱の約束　開始版')));
            on('course',()=>hint('それは操作を学ぶ講座だよ。乙姫と浦島が登場する練習作品を開こう。'));
            on('story',()=>go(1));
        } else if(step===1 && !state.watched){
            show('開始版で約束を聞こう',{},()=>{state.watched=true;render();});
        } else if(step===1){
            panel('最初の場面を記録しよう','今見たのは開始版だよ。最初の一言と、その後の浦島の行動を思い出してね。',
                scene(3),stack(button('beach','浜辺で浦島が「開けないで」と頼んだ'),button('castle','竜宮城で乙姫が「開けないで」と頼んだ'),button('replay','開始版をもう一度上演')));
            on('beach',()=>hint('浜辺は最後の場面だね。最初の場面を見直してみよう。'));
            on('castle',()=>go(2));
            on('replay',()=>{state.watched=false;render();});
        } else if(step===2){
            show('完成見本で違いを探そう',example,()=>go(3),'<p>開始版では浜辺で箱を開けたね。今度はどうなるかな？</p>');
        } else if(step===3){
            panel('どこを変えると見本になる？','開始版と完成見本の最後の一言と絵を比べてみよう。どちらも約束の場面から始まったね。',
                compare('開始版','完成見本'),stack(button('words','浜辺のセリフだけを変える'),button('both','浜辺のセリフと箱の衣装を変える'),button('again','見本をもう一度上演')));
            on('words',()=>hint('言葉だけ変えると、持って帰ると言いながら箱を開けてしまうよ。'));
            on('both',()=>go(4));
            on('again',()=>go(2));
        } else finish('二つの結末を見分けたね','竜宮城での約束は同じ。浜辺で箱を持ったままにするには、セリフと衣装を合わせるんだね。',compare('開始版','完成見本'));
    }

    const changed={intro:after};
    const tracks=(source,copy)=>sheet('元の作品　／　lines',source)+sheet('別の作業コピー　／　lines',copy,true);
    function lines(){
        if(step===0){
            panel('乙姫の一言だけを変えよう','今は練習用の枝 lines。初めて聞く人にも箱の名前が伝わるように、見本と同じセリフにしてね。',
                scene(0)+sheet('変更の見本',after,true),
                `<small>ステージ　／　組込台本　／　welcome</small>
                <label>乙姫のセリフ<input type="text" id="line" maxlength="45" autocomplete="off" value="${before}"></label>
                <p>浦島　${reply}</p>${stack(button('fill','見本を入力する'),button('save-line','保存して上演する',true))}`);
            on('fill',()=>{ $('line').value=after; $('line').focus(); });
            on('save-line',()=>{
                if($('line').value.trim()!==after)return hint('玉手箱という名前と、読点や句点の位置も見本と比べてね。「見本を入力する」も使えるよ。');
                go(1);
            });
        } else if(step===1){
            show('変更した作品を上演しよう',changed,()=>go(2),'<p>浦島の返事と、最後に煙が出るところは元のままかな？</p>');
        } else if(step===2 && !state.staged){
            panel('一言しか変えていないのに？','保存すると台本の長さと、内容を確かめる値も自動で変わるよ。どの差分を作品の記録に残そう？',
                `<h3>project.source.json</h3><div class="diff"><del>− ${before}</del><ins>＋ ${after}</ins></div><p>浦島　${reply}（変更なし）</p>`,
                `<fieldset><legend>記録に含めるもの</legend>
                <label><input id="source" type="checkbox">乙姫のセリフ</label>
                <label><input id="meta" type="checkbox">台本のバイト数と整合性情報</label>
                <label><input id="layout" type="checkbox">この端末の画面設定</label>
                </fieldset>${button('stage-line','記録する内容を確認',true)}`);
            on('stage-line',()=>{
                if($('layout').checked)return hint('画面設定は端末ごとの情報。作品に含めないよ。');
                if(!$('source').checked || !$('meta').checked)return hint('セリフと自動更新された情報は同じ作品ファイルに入るよ。両方を選ぼう。');
                state.staged=true; render();
            });
        } else if(step===2){
            panel('どうして変更したのかな？','後から読んで理由が分かる記録を選ぼう。記録した後で別の作業コピーを作るよ。',
                sheet('lines　／　A からの変更',after)+sheet('記録するファイル','project.source.json',true),
                stack(button('vague','コミット　「直した」'),button('commit','コミット　「箱の名前を初めて聞く人にも伝える」')));
            on('vague',()=>hint('何のために変えたかを、後から読んで分かるようにしよう。'));
            on('commit',()=>go(3));
        } else if(step===3 && !state.restored){
            panel('コピーでだけ元の一言に戻そう','変更を記録した B からコピーを作ったよ。元の作品を保護し、コピーに A の内容を戻した記録を残そう。',
                tracks('A → B　「この玉手箱は…」','A → B　「この玉手箱は…」'),
                stack(button('restore-source','元の作品を A に戻す'),button('view','コピーで A を開いて見る'),button('restore','コピーの履歴で A を選び「この版に戻す…」',true)));
            on('restore-source',()=>hint('元の B はそのまま残そう。今触るのは別のコピーだよ。'));
            on('view',()=>hint('見るだけではコピーの履歴は増えないよ。内容を戻した記録を追加しよう。'));
            on('restore',()=>{state.restored=true;render();});
        } else if(step===3){
            panel('B の記録は残ったかな？','復元で新しい記録 R が増えたよ。元の作品とコピーで乙姫が何と言うか、両方を開いて確かめよう。',
                tracks('A → B','A → B → R')+(state.version ?
                    '<h3>'+(state.version==='source'?'元の作品　B':'復元したコピー　R')+'</h3>'+scene(0,state.version==='source'?changed:{}) :
                    '<p>「元の作品 B を見る」か「コピーの復元版 R を見る」を選ぼう。</p>'),
                stack(button('source-b','元の作品 B を見る'),button('copy-r','コピーの復元版 R を見る'),button('verify','元は「玉手箱」、コピーは「箱」と確認',true)));
            const inspect=which=>{
                state.version=which;
                state[which]=true;
                render();
            };
            on('source-b',()=>inspect('source'));
            on('copy-r',()=>inspect('copy'));
            for(const [id,which] of [['source-b','source'],['copy-r','copy']]){
                if(state[which])$(id).textContent+=' ✓';
                $(id).setAttribute('aria-pressed',String(state.version===which));
            }
            on('verify',()=>{
                if(!state.source || !state.copy)return hint('B と R を一つずつ選んで、吹き出しの違いを見てね。');
                go(4);
            });
        } else finish('元の作品を守って復元できたね','コピーの R の内容は A と同じ。B の変更と理由は両方の履歴に残っているよ。',tracks('A → B　「この玉手箱は…」','A → B → R　「この箱は…」'));
    }

    function ending(){
        const branches=`<div class="branches"><span>main　A</span><span>ending-keep　${step===3?'B':'A'}</span></div>`;
        const goal=sheet('班の Issue #1　／　浜辺','約束を思い出し、箱を開けずに持ち帰る。煙は出さない。',true);
        if(step===0){
            panel('本編を残して試作しよう','開始版 A の main では箱を開けるよ。今の版を残し、別の結末を試すには？',
                scene(3)+goal, sheet('現在の枝　main','A　／　'+storyFixture.start.slice(0,7))+
                stack(button('direct','main で結末を書き換える'),button('fork','A から ending-keep を作って切り替える')));
            on('direct',()=>hint('本編をそのまま残すため、編集の前に試作用の枝を作ろう。'));
            on('fork',()=>go(1));
        } else if(step===1 && !state.playing){
            panel('セリフと衣装を合わせよう','作業先は ending-keep。候補を選ぶと最後の絵が変わるよ。浜辺の二言と衣装を決めて、通して上演しよう。',
                branches+'<div id="preview"></div>'+goal,
                `<label>① 浜辺で迷う一言<select id="thought"><option>${opening}</option><option>${promise}</option></select></label>
                <label>② 最後の衣装<select id="skin"><option>箱を開ける　Urashima-open-3</option><option>箱を持つ　Urashima-box-1</option></select></label>
                <label>③ 最後の一言<select id="last"><option>${regret}</option><option>${keep}</option></select></label>
                ${button('play','試作を保存して上演',true)}`);
            const update=()=>{
                state.edit={thought:$('thought').value,closed:$('skin').selectedIndex===1,last:$('last').value};
                $('preview').innerHTML=scene(3,state.edit);
                $('feedback').textContent='';
            };
            if(state.edit){
                $('thought').value=state.edit.thought;
                $('skin').selectedIndex=Number(state.edit.closed);
                $('last').value=state.edit.last;
            }
            for(const id of ['thought','skin','last'])$(id).onchange=update;
            update();
            on('play',()=>{state.playing=true;render();});
            if(state.reason)hint(state.reason);
            state.reason='';
        } else if(step===1){
            show('試作の演出を確かめよう',state.edit,()=>{
                const edit=state.edit;
                state.playing=false;
                if(edit.thought!==promise)state.reason='浜辺で約束を思い出す一言を選ぼう。';
                else if(!edit.closed)state.reason='箱を開けて煙が出ていたよ。閉じた箱を持つ衣装にしよう。';
                else if(edit.last!==keep)state.reason='箱は閉じたね。持ち帰ることが伝わる最後の一言を選ぼう。';
                else return go(2);
                render();
            },goal);
        } else if(step===2){
            panel('試作をどこに記録する？','Issue #1 の条件に合う上演を確認できたね。作業先と、どの相談に応えたかを記録に残そう。',
                branches+scene(3,state.edit),goal+stack(button('switch','記録せず main に切り替える'),button('record','ending-keep に「#1 約束を守って持ち帰る」と記録する',true)));
            on('switch',()=>hint('まだ試作がコミットされていないよ。切り替える前に変更を記録しよう。'));
            on('record',()=>go(3));
        } else if(step===3 && state.showing){
            const original=state.showing==='main';
            show(original?'本編 main の上演':'試作 ending-keep の上演',original?{}:state.edit,()=>{
                state[state.showing]=true;
                state.showing=null;
                render();
            });
        } else if(step===3){
            panel('枝を切り替えて見比べよう','作り手が枝を切り替えてから上演するよ。試作の B と本編の A を両方確かめよう。',
                branches+'<h3>現在の枝　'+(state.current==='main'?'main':'ending-keep')+'</h3>'+scene(3,state.current==='main'?{}:state.edit),
                stack(button('play-branch','ending-keep を上演'+(state.trial?' ✓':'')),
                    button('play-main','main を上演'+(state.main?' ✓':'')),
                    button('finish','本編は煙が出て、試作は箱が閉じている',true)));
            for(const [id,name] of [['play-main','main'],['play-branch','trial']]){
                on(id,()=>{state.current=state.showing=name;render();});
            }
            on('finish',()=>{
                if(!state.main||!state.trial)return hint('二つの枝で、それぞれ最後まで上演してね。');
                go(4);
            });
        } else finish('二つの結末が残ったね','本編と試作を制作者が切り替えられたね。観客が途中で選べるようにするには、台本に選択肢と行き先が必要だよ。',compare('main　A','ending-keep　B'));
    }

    function enter(){
        const hash=location.hash.slice(1);
        key=Object.hasOwn(lessons,hash)?hash:'start';
        const [n,title]=lessons[key];
        unit=gitUnits.find(u=>u.n===n);
        state={};
        step=0;
        gitLearning.enter(n);
        $('title').textContent=title;
        document.title=title+'｜プラとモコのGit教室';
        $('all').value=unit.exercise;
        $('diagram').href=unit.file+'#unit-'+unit.unit;
        $('diagram').textContent='第'+n+'単元の図解';
        $('lesson').href='talk-lessons/'+unit.file+'#chapter-'+String(n).padStart(2,'0');
        $('lesson').textContent='第'+n+'単元の会話と解説';
        $('credits').hidden=n<16;
        $('real').hidden=!unit.fileCheck;
        render(false);
        window.scrollTo(0,0);
    }
    $('princess').href=storyFixture.media.Princess.source;
    for(const u of gitUnits)$('all').add(new Option(u.n+'　'+u.title,u.exercise));
    $('all').onchange=()=>{location.href=$('all').value;};
    on('reset',enter);
    window.addEventListener('hashchange',enter);
    enter();
})();
