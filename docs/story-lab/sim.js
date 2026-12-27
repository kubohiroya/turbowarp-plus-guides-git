// SPDX-License-Identifier: MPL-2.0
(() => {
    const $ = id => document.getElementById(id);
    const units = {
        home: {n:17, title:'リポジトリ複製', steps:['班を選ぶ','複製','照合','上演'],
            prompt:'同じ作品名でも、どこを見て班の作品だと確かめた？'},
        issues: {n:20, title:'Issue作成・分担', steps:['相談','担当','順番','確認'],
            prompt:'先に終わらせる仕事と、確認役を決めた理由を書こう。'},
        conflict: {n:23, title:'競合解消', steps:['枝を比べる','競合','解消','再確認'],
            prompt:'二人が残したいことは何だった？　合意した文を選んだ理由を書こう。'},
        checks: {n:24, title:'自動検査', steps:['変更','ログを読む','修正','上演'],
            prompt:'最初のエラーは何だった？　検査の後で、人が確かめることも書こう。'},
        release: {n:25, title:'公開・復帰', steps:['公開判断','版の選択','配布を確認','復帰'],
            prompt:'どの版を誰に見せる？　その理由と次に直したいことを書こう。'}
    };
    const states = {};
    let mode, state, audio;
    const asset = name => 'story-lab/' + storyFixture.media[name].file;
    const button = (id,label,primary=false) => `<button id="${id}"${primary?' class="primary"':''}>${label}</button>`;
    const action = (id,handler) => { $(id).onclick = handler; };
    const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    function stage(place,line,open=false) {
        return `<div class="stage"><img class="bg" src="${asset(place)}" alt="${place==='Beach1'?'浜辺':'竜宮城'}">
            <img class="person" src="${asset(open?'Urashima-open-3':'Urashima-box-1')}" alt="${open?'箱を開けた浦島':'玉手箱を持つ浦島'}">
            <span class="balloon" aria-live="polite">${escape(line)}</span></div>`;
    }
    function drawLog() {
        $('events').replaceChildren();
        for (const line of state.log) {
            const li = document.createElement('li');
            li.textContent = line;
            $('events').append(li);
        }
    }
    function record(message) {
        state.log.push(message);
        drawLog();
    }
    function hint(message) {
        $('feedback').textContent = message;
        $('feedback').scrollIntoView({block:'nearest'});
    }
    function advance(step,message) {
        if (message) record(message);
        state.step = step;
        render(true);
    }
    function panel(title,help,view,controls,level=state.step) {
        $('task').textContent = title;
        $('instruction').textContent = help;
        $('face').src = 'talk-lessons/assets/' + (level===4?'moko-celebrate':level===1?'moko-think':'pura-explain')+'.svg';
        $('face').alt = level===1||level===4?'モコ':'プラ';
        $('steps').innerHTML = units[mode].steps.map((label,i) =>
            `<li ${i===level?'aria-current="step"':i<level?'class="past"':''}>${i<level?'✓ ':''}${label}</li>`).join('');
        $('viewer').innerHTML = view;
        $('controls').innerHTML = controls;
    }
    function finish(title,summary,view) {
        if (!state.completed) {
            gitLearning.simulated(units[mode].n);
            state.completed=true;
        }
        const next = {home:'issues',issues:'conflict',conflict:'checks',checks:'release'}[mode];
        panel('練習完了　'+title,summary,view,`<h3>ふりかえり</h3><p>下の記録に自分の考えを書き足して、保存しておこう。</p><p><a href="progress.html#lesson-${units[mode].n}">第${units[mode].n}単元の確認問題を解く</a></p>
            ${next?`<a class="primary" href="#${next}">第${units[next].n}単元へ進む →</a>`:'<a href="practice-guide.html#applied">応用編の確認票へ</a>'}`,4);
    }
    function render(focus=false) {
        if (audio) { audio.pause(); audio = null; }
        $('feedback').textContent = '';
        exercises[mode](state);
        drawLog();
        if (focus) {
            $('task').focus({preventScroll:true});
            $('steps').scrollIntoView({block:'start'});
        }
    }
    function navigate(reset=false) {
        if (mode) states[mode].memo = $('memo').value;
        const hash = location.hash.slice(1);
        mode = Object.hasOwn(units,hash) ? hash : 'conflict';
        const unit = units[mode];
        if (reset || !states[mode]) states[mode] = {step:0,log:[],memo:''};
        state = states[mode];
        $('memo').value = state.memo;
        $('prompt').textContent = unit.prompt;
        gitLearning.enter(unit.n);
        $('lesson').href = 'talk-lessons/applied.html#chapter-'+unit.n;
        $('lesson').textContent = '第'+unit.n+'単元の会話と解説';
        $('return').href = 'applied.html#unit-story-'+(mode==='release'?'publish':mode);
        for (const link of document.querySelectorAll('.sim nav a')) {
            if (link.id===mode) link.setAttribute('aria-current','page');
            else link.removeAttribute('aria-current');
        }
        render();
        window.scrollTo(0,0);
    }
    action('reset',()=>navigate(true));
    action('save',()=>{
        const unit = units[mode];
        const lines = ['Git教室　第'+unit.n+'単元　'+unit.title+'（模擬練習）',
            'GitHubへの送信・公開や班の実技は含みません。', $('task').textContent,
            ...state.log,unit.prompt,$('memo').value];
        const link = document.createElement('a');
        link.download = 'git-practice-'+unit.n+'.txt';
        link.href = URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),1500);
    });
    const aLine = '玉手箱は開けないで';
    const bLine = '私との約束を忘れないで';
    const agreed = '約束だよ。玉手箱は開けないでね。';
    function graph(phase) {
        return `<svg class="branch" viewBox="0 0 380 124" role="img" aria-label="同じ開始版からAとBに分岐。${['両方とも未統合','Aを統合。Bは競合中','両方の案を一つに統合'][phase]}">
        <g fill="none" stroke-width="4" stroke-linecap="round">
        <path d="M24 60 H350" stroke="#92a2c4"/>
        <path d="M24 60 C60 60 60 24 95 24 H176 ${phase?'Q204 24 226 60':''}" stroke="#8b6ff1"/>
        <path d="M24 60 C60 60 60 96 95 96 H176 ${phase?'C245 96 250 60 304 60':''}" stroke="#1aab99" ${phase===1?'stroke-dasharray="5 8"':''}/></g>
        <circle cx="24" cy="60" r="8" fill="#788db7"/><circle cx="176" cy="24" r="8" fill="#8b6ff1"/><circle cx="176" cy="96" r="8" fill="#1aab99"/>
        ${phase?'<circle cx="226" cy="60" r="8" fill="#8b6ff1"/>':''}
        ${phase===1?'<path stroke="#ea7732" stroke-width="6" d="M297 53l14 14m0-14l-14 14"/><text x="285" y="94">競合</text>':''}
        ${phase===2?'<circle cx="304" cy="60" r="9" fill="#1aab99"/><text x="284" y="94">統合</text>':''}
        <text x="5" y="85">開始</text><text x="91" y="14">promise-a</text><text x="91" y="118">promise-b</text><text x="315" y="45">main</text></svg>`;
    }
    const proposals = `<div class="sheet"><b>A　プラの案</b>「${aLine}」</div><div class="sheet alt"><b>B　モコの案</b>「${bLine}」</div>`;
    function conflict() {
        const s = state;
        if (s.step===0) {
            panel('二人が同じセリフを書き替えたら？','もとの一言は「この箱は開けないでくださいね。」。プラとモコは、それぞれ何を大切にしたのかな？',
                graph(0)+proposals,`<h3>乙姫の一言を比べよう</h3>
                <p>同じ開始版から分かれた二つの枝で、どちらも最初の場面の Princess.say を編集したよ。</p>
                <div class="stack">${button('merge-a','① Aを本編に取り込む',true)}${button('merge-b','② Bも本編に取り込む')}</div>`);
            action('merge-a',()=>{
                s.merged = true;
                record('プラの案Aを本編に統合。乙姫が「'+aLine+'」と伝える。');
                render();
                $('merge-b').focus();
            });
            if (s.merged) {
                $('merge-a').textContent = '✓ Aを本編に取り込み済み';
                $('merge-a').disabled = true;
                $('viewer').innerHTML = stage('Dragon Castle',aLine)+proposals;
                $('merge-b').className = 'primary';
            }
            action('merge-b',()=>s.merged?advance(1,'Bを取り込むと同じ行で競合。自動統合は停止。'):hint('今回はプラの案を先に本編に入れよう。まだ同じ行の取り合いは起きていないよ。'));
        } else if (s.step===1) {
            panel('どちらの変更を残す？','競合は二人で決める合図だよ。印の上側が今の本編、下側が取り込みたいモコの案だね。',
                graph(1)+`<pre> &lt; 台本を抜き出した例 &gt;
<strong>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</strong>
${aLine}
<strong>=======</strong>
${bLine}
<strong>&gt;&gt;&gt;&gt;&gt;&gt;&gt; promise-b</strong></pre>`,
                `<h3>二人で残す内容を決めよう</h3><div class="stack">
                ${button('one','AのセリフとBの整合性情報を組み合わせる')}
                ${button('both','箱の名前と約束の両方を残す',true)}
                ${button('abort','合意できないので統合を中止')}</div>
                <details><summary>実際のGitで中止するとき</summary>作業を記録してから統合を始めよう。外部Gitでマージ中なら、先生と状態を確認して <code>git merge --abort</code> で開始前に戻せるよ。すでに統合したAは残るよ。</details>`);
            action('one',()=>hint('台本と、それが変わっていないか確かめるための情報が食い違うよ。正常な一方のコピーを使おう。'));
            action('abort',()=>{s.merged=true;advance(0,'Bの統合を中止。本編はAのまま。Bの枝も保持。');});
            action('both',()=>advance(2,'合意した方針は、玉手箱を開けないことと、約束の両方を伝えること。'));
        } else if (s.step===2) {
            panel('両方の意図を一言にまとめよう','プラの案を土台に、乙姫のセリフを書き直そう。この練習では「約束」「玉手箱」「開けない」を手がかりに確かめるよ。',
                proposals+`<p class="fine">実際は競合印のあるJSONを直接編集せず、先生と外部Gitで正常な一方を選び、Plus Editorで台本を保存し直すよ。他の変更も残ったか確認しよう。</p>`,
                `<label>最初の場面　乙姫のセリフ<input type="text" id="line" maxlength="48" autocomplete="off"></label>
                <div class="row">${button('sample','合意例を入れる')}${button('resolve','確認して統合する',true)}</div>
                <p class="fine">競合印と練習用の語句を確認します。実際の台本の構文検査は別途必要です。</p>`);
            $('line').value = s.line??aLine;
            $('line').oninput = ()=>{s.line=$('line').value;};
            action('sample',()=>{s.line=agreed;$('line').value=agreed;$('line').focus();});
            action('resolve',()=>{
                const line=$('line').value.trim();
                if (/[<=>]{7}/.test(line)) return hint('競合印が残っているよ。印を含まないセリフだけにしよう。');
                if (!['約束','玉手箱','開けない'].every(word=>line.includes(word))) return hint('箱の名前、開けないこと、約束の三つが伝わるかな？　合意例も参考にしよう。');
                s.line=line;
                s.synced=[false,false];
                advance(3,'競合印なし。セリフを「'+line+'」にそろえ、統合版を記録。');
            });
        } else if (s.step===3) {
            const copies = ['プラ','モコ'].map((name,i)=>`<div class="sheet ${i?'alt':''}"><b>${name}の手元　${s.synced[i]?'✓ 統合版':'更新前'}</b>${escape(s.synced[i]?s.line:[aLine,bLine][i])}</div>`).join('');
            panel('二人の手元も同じになったかな？','本編が変わっても二人の作業コピーは自動では変わらないよ。両方を更新して、結末まで見よう。',
                graph(2)+copies,`<div class="stack">${button('pura','プラの手元を更新')+button('moko','モコの手元を更新')+button('compare','二人の版を上演する',true)}</div>`);
            ['pura','moko'].forEach((id,i)=>{
                $(id).disabled=s.synced[i];
                action(id,()=>{s.synced[i]=true;record((i?'モコ':'プラ')+'が統合版を取得。');render();});
            });
            action('compare',()=>{
                if (!s.synced.every(Boolean)) return hint('更新前のコピーがあるよ。まだ取り込んでいない人の手元を更新しよう。');
                $('viewer').innerHTML = stage('Dragon Castle',s.line);
                $('controls').innerHTML = `<p>二人の画面で乙姫の言葉がそろったね。</p>${button('ending','二人の結末を比べる',true)}`;
                $('feedback').textContent='';
                action('ending',()=>advance(4,'両方で乙姫の一言が一致。最後はどちらも箱を開ける結末。'));
            });
        } else finish('二人の版が一致したよ','本編に残ったのは二人で考えた一言。変えていない最後の場面もそろったね。',
            stage('Beach1','しまった！　開けちゃった！',true)+'<b>プラ・モコ共通の結末</b>');
    }

    const gong = storyFixture.media.Gong.file;
    function checks() {
        const s = state;
        const path = 'assets/'+gong;
        const pr = `<small>練習 PR #2　／　Check project</small><p class="fine">本編は成功済みの C0 を維持</p>`;
        const runs = () => `<div class="sheet">${s.runs.map((x,i)=>`<p class="${x.ok?'ok':'bad'}">${x.ok?'✓ 成功':'× 失敗'}　検査 ${i+1}　／　${x.revision}</p>`).join('')}</div>`;
        function run(file) {
            const revision='C'+(s.runs.length+1);
            const ok=file===gong;
            s.runs.push({revision,ok});
            s.log.push('練習 PR #2・'+revision+'　Check project / npm run check　'+(ok?'成功。元のGongを復元。':'失敗。'+(file?'別の音を追加しても':'')+path+' がない。'));
            advance(ok?3:1);
        }
        if (s.step===0) {
            panel('音のファイルが一つ足りないと？','竜宮城の場面では Gong を使うよ。成功した版のファイル名を控えて、練習用の枝だけで外してみよう。',
                pr+stage('Dragon Castle','最初の場面　welcome')+`<div class="sheet"><b>Gong の保存場所</b><code>${path}</code></div>`,
                `<h3>これまでの検査</h3><p class="ok">✓ C0　すべての素材あり</p>
                <div class="stack">${button('copy-path','ファイル名と版を記録')+button('remove','Gong を外して練習PRで検査',true)}</div>
                <p class="fine">この練習では画面上の素材一覧を使います。実際のファイルは消えません。</p>`);
            $('copy-path').disabled=!!s.copied;
            if (s.copied) $('copy-path').textContent='✓ C0 の場所を記録済み';
            action('copy-path',()=>{s.copied=true;record('C0　welcome の Gong を記録　'+path);render();});
            action('remove',()=>{
                if(!s.copied) return hint('元に戻せるように、ファイル名と成功した版を先に記録しよう。');
                s.runs=[];
                run(null);
            });
        } else if (s.step===1) {
            const log = `<pre>✓ 台本を読む
× npm run check
<strong>Error: ENOENT: no such file or directory, open '${path}'</strong>
− SB3 の生成を中止
Process completed with exit code 1</pre>`;
            panel('最初のエラーから原因を探そう','Checks は検査結果の一覧。失敗した処理を開いて、エラーが指す場所を調べよう。',
                pr+runs()+(s.open?log:button('open-log','Checks　失敗ログを開く')),
                `<h3>どこで何が起きた？</h3><div class="stack">
                ${button('offline','検査が開始されていない')+button('missing','welcome の Gong が見つからない')+button('last','最後の exit code 1 が原因')}</div>
                ${button('merge','失敗した版を本編に入れる')}`);
            if(!s.open)action('open-log',()=>{s.open=true;render();});
            action('offline',()=>hint('失敗の記録があるので検査は開始されているよ。実行記録自体がなければ、先生と権限や実行条件を確かめよう。'));
            action('last',()=>hint('最後の行は失敗したという結果。最初の Error にあるファイル名を見よう。'));
            action('merge',()=>hint('統合を止めたよ。検査に失敗したので配布物は作らず、本編はC0を維持するよ。'));
            action('missing',()=>{
                if(!s.open)return hint('推測で直す前に、Checks で失敗ログを開こう。');
                advance(2,'最初のエラーは ENOENT。welcome の Gong のファイルが見つからない。');
            });
        } else if (s.step===2) {
            panel('同じPRに修正を追加しよう','別の音を足すだけでは、台本が探しているファイルは見つからないよ。C0 の記録と照らし合わせよう。',
                pr+runs()+`<pre>− ${path}</pre><p>ENOENT は、指定された場所にファイルやフォルダーがないという意味だよ。</p>`,
                `<h3>何を戻す？</h3>
                <label>成功版 C0 から選択<select id="restore"><option value="">選んでください</option>
                <option value="wave">Ocean Wave（波の音）</option><option value="gong">Gong（竜宮城の音）</option></select></label>
                <div class="stack">${button('retry','変更せずに再実行')+button('repair','修正を記録して再検査',true)}</div>`);
            action('retry',()=>hint('同じ版を検査しても ENOENT は変わらないよ。ファイルを戻した新しいコミットで試そう。'));
            action('repair',()=>{
                if (!$('restore').value) return hint('C0から戻す音を選ぼう。');
                s.open=false;
                run($('restore').value==='gong'?gong:storyFixture.media['Ocean Wave'].file);
            });
        } else if (s.step===3) {
            panel('緑のチェックだけで安心かな？','素材がそろっても、どんな間でセリフが出るかは上演しないと分からないよ。音と乙姫の言葉の順番を確かめよう。',
                pr+stage('Dragon Castle','上演待ち')+`<progress id="time" max="1" value="0" aria-label="効果音の進み具合"></progress>
                <div class="row">${button('listen','音を出して上演',true)+button('silent','音なしで順番を見る')}</div>`,
                runs()+`<h3>乙姫のセリフはいつ出た？</h3><div class="stack">
                ${button('during','音の途中')+button('after','音が終わった後')}</div>
                <p class="fine">音を出すときは端末の音量に気をつけよう。聞きやすい大きさかどうかは、聞く人にも確かめてね。</p>`);
            const caption = document.querySelector('.balloon');
            let witnessed=false, silentStep=false;
            function ended() {
                silentStep=false;
                $('silent').textContent='音なしで順番を見る';
                caption.textContent='この箱は開けないでくださいね。';
                $('time').value=1;
                witnessed=true;
                $('feedback').textContent='Gong が終わり、乙姫のセリフが出たよ。';
            }
            action('listen',()=>{
                if(audio) audio.pause();
                witnessed=false;
                silentStep=false;
                $('silent').textContent='音なしで順番を見る';
                $('time').value=0;
                caption.textContent='♪ ゴーン…';
                $('feedback').textContent='';
                const clip=audio=new Audio(asset('Gong'));
                clip.ontimeupdate=()=>{if(audio===clip && clip.duration) $('time').value=clip.currentTime/clip.duration;};
                clip.onended=()=>{if(audio===clip)ended();};
                clip.play().catch(()=>{if(audio===clip)hint('音が再生できないときは「音なしで順番を見る」を使おう。');});
            });
            action('silent',()=>{
                if(audio) {audio.pause();audio=null;}
                witnessed=false;
                if(silentStep) return ended();
                silentStep=true;
                caption.textContent='♪ Gong が鳴っている間（約4.76秒）';
                $('time').value=.5;
                $('feedback').textContent='';
                $('silent').textContent='音の終わりへ進む';
            });
            action('during',()=>hint('Gong が鳴っている間は効果音の表示だよ。終わったときにどんな言葉が出るかな？'));
            action('after',()=>{
                if (!witnessed) return hint('まず上演を最後まで見よう。音なしでも順番を確かめられるよ。');
                advance(4,'上演で Gong の後に乙姫のセリフを確認（'+(audio?'音あり':'音なしの順番表示')+'）。');
            });
        } else finish('同じPRで検査が成功','ログをたどって素材を戻し、上演でも確かめられたね。検査の成功と本編への統合は別の操作だよ。',pr+runs());
    }

    const versions = {
        A:{id:'a12f401',tag:'festival-1',line:'このまま持って帰ろう。',open:false},
        B:{id:'b73ca02',tag:'revision-2',line:'このまま持って帰ろう。',open:true},
        R:{id:'c82db03',tag:'repair-3',line:'このまま持って帰ろう。',open:false}
    };
    function release() {
        const s=state;
        const audience=s.private?'班内の成果物':'模擬公開ページ';
        function card(key) {
            const v=versions[key];
            return `<div class="sheet"><b>${key}　${v.tag}</b>コミット <code>${v.id}</code></div>`;
        }
        const preview = (key,played) => `<span class="tag">${audience}</span>${card(key)}
            ${stage('Beach1',played?versions[key].line:'上演待ち',played&&versions[key].open)}`;
        if (s.step===0) {
            panel('文化祭の作品をどこまで見せる？','班で確かめた事実にチェックを入れよう。公開の許可がないときも、班内で作品の版を残せるよ。',
                `<h3>班の点検メモ</h3><div class="sheet"><b>作品と過去の履歴</b>氏名や連絡先、秘密のキーは入っていない。</div>
                <div class="sheet alt"><b>絵と音のクレジット</b>作者・出典・利用条件を確認し、必要な表示を残した。</div>
                <p id="permission">管理者はまだ一般公開を許可していない。</p>`,
                `<h3>確認した項目を選ぼう</h3>
                <label><input id="privacy" type="checkbox">作品と履歴に個人情報・秘密情報がない</label>
                <label><input id="rights" type="checkbox">素材の条件とクレジットを確認した</label>
                <div class="stack">${button('internal','公開を見送り、班内で確認する')+button('ask','管理者に公開範囲を相談する')+button('public','一般公開の準備へ進む',true)}</div>`);
            const showApproval=()=>{
                $('permission').textContent='管理者が文化祭版Aの一般公開を許可。配布する版の照合が必要だよ。';
                $('ask').disabled=true;
                $('ask').textContent='✓ 文化祭版の一般公開を許可済み';
            };
            if (s.allowed) showApproval();
            for(const id of ['privacy','rights']){
                $(id).checked=!!s[id];
                $(id).onchange=()=>{s[id]=$(id).checked;};
            }
            action('ask',()=>{s.allowed=true;showApproval();record('模擬の管理者が文化祭版Aの一般公開を許可。');hint('文化祭版について許可が出たよ。次は配布範囲を決めよう。');});
            function decide(privateOnly) {
                if(!s.privacy||!s.rights)return hint('班内で見せる場合も、履歴と素材の両方を確かめよう。');
                if(!privateOnly&&!s.allowed)return hint('一般公開には管理者の許可が必要だよ。相談するか、班内で確認しよう。');
                s.private=privateOnly;
                advance(1,'作品・履歴・素材を点検。'+(s.private?'一般公開を見送り、班内に限定。':'許可を得て文化祭版の模擬公開を選択。'));
            }
            action('internal',()=>decide(true));
            action('public',()=>decide(false));
        } else if (s.step===1) {
            panel('文化祭で使う版を確定しよう','タグは特定の版につける目印。検査に通った本編と同じコミットを指すタグを選ぼう。',
                `<span class="tag">${audience}</span><h3>本編 main　／　検査成功</h3>${card('A')}
                <div class="sheet alt"><b>下書き　draft</b>コミット <code>d483110</code>（検査待ち）</div>`,
                `<label>配布する版<select id="version"><option value="">タグとコミットを選ぶ</option>
                <option value="draft">draft ／ d483110</option><option value="A">festival-1 ／ a12f401</option></select></label>
                ${button('deliver',s.private?'班内の成果物を用意':'文化祭版を模擬公開',true)}
                <p class="fine">この練習のIDは架空の短縮表示だよ。実際のテンプレートで公開するときは、管理者が許可した main の完全なコミットIDで照合するよ。</p>`);
            action('deliver',()=>{
                if($('version').value!=='A') return hint('下書きは検査待ちだよ。main の a12f401 と同じ版を選ぼう。');
                s.confirmed=[];
                advance(2,'A　festival-1 ／ a12f401 を'+audience+'に用意。');
            });
        } else if (s.step===2) {
            const labels=['再生','取得','編集'];
            const tasks=['閉じた箱と最後の言葉を確認。','取得したコピーのIDは a12f401。文化祭版と一致。','取得したコピーでセリフを変更。配布した版はそのまま。'];
            panel('受け取る人の側から確かめよう','文化祭版を再生し、コピーを取得して編集してみよう。元の作品はそのままかな？',
                preview('A',s.confirmed.includes(0))+`<p id="copy" class="fine">${s.confirmed.includes(1)?'手元のコピー　a12f401':'手元にコピーはありません'}</p>`,
                `<div class="row">${labels.map((name,i)=>button('test-'+i,(s.confirmed.includes(i)?'✓ ':'')+name)).join('')}</div>
                <div id="edit"></div><p id="observation" role="status"></p>
                ${button('revise',s.private?'班内で改訂版Bを試す':'許可・検査済みの改訂版Bを模擬公開',true)}`);
            function confirm(i) {
                s.confirmed.push(i);
                record(tasks[i]);
                render();
                $('observation').textContent=tasks[i];
            }
            labels.forEach((name,i)=>{
                $('test-'+i).disabled=s.confirmed.includes(i);
                action('test-'+i,()=>{
                    if(i<2) return confirm(i);
                    if(!s.confirmed.includes(1))return hint('配布した版をそのまま残すため、先に手元へコピーを取得しよう。');
                    $('edit').innerHTML=`<label>コピーの最後のセリフ<input type="text" id="copy-line" value="このまま持って帰ろう。" maxlength="40"></label>${button('apply','コピーに反映')}`;
                    $('copy-line').focus();
                    action('apply',()=>{
                        const line=$('copy-line').value.trim();
                        if(!line||line===versions.A.line)return hint('手元のコピーだけ、最後の言葉を別の言い方にしてみよう。');
                        s.copy=line;
                        confirm(2);
                    });
                });
            });
            if (s.copy) $('copy').textContent='編集したコピー　「'+s.copy+'」';
            action('revise',()=>{
                if(s.confirmed.length!==3)return hint('先に文化祭版の再生・取得・編集をすべて試そう。');
                advance(3,'別の改訂版B　revision-2 ／ b73ca02 を検査後に'+audience+'へ反映。');
            });
        } else if (s.step===3) {
            const reverted=s.reverted;
            const checked=s.checked;
            panel('改訂版で、箱が開いてしまった！','Bは検査に通ったのに絵とセリフが合わないね。文化祭のタグを残したまま、変更を打ち消す新しい記録を作ろう。',
                preview('B',true)+`<p>今も配布中なのは B だよ。文化祭の記録は <code>festival-1</code> からたどれるよ。</p>`,
                `<h3>本編の履歴　${reverted?'A → B → R':'A → B'}</h3>${reverted?card('R'):card('A')}
                <div class="stack">${!reverted?button('retag','文化祭のタグをBに付け替える')+button('revert','Bの変更を打ち消す記録 R を作る',true):
                    (checked?'<strong class="ok">✓ R の検査成功・上演確認済み</strong>':button('recheck','R を再検査して上演する',true))+
                    button('send-back',s.private?'班内の配布版を R に戻す':'管理者の再承認を得て R を模擬公開',checked)}</div>
                <div id="replay"></div>
                <details><summary>秘密情報が出てしまった場合</summary>すぐに管理者に相談し、配信停止や秘密情報の失効・再発行を依頼しよう。前の版を配り直しても過去の記録は残るよ。</details>`);
            if(!reverted){
                action('retag',()=>hint('タグを動かすと、文化祭の版が探しにくくなるよ。配布したBの絵も直らないよ。'));
                action('revert',()=>{s.reverted=true;record('Bの変更を打ち消し、Aと同じ内容のRを記録。A・Bの履歴を保持。');render();});
            } else {
                if(checked)$('replay').innerHTML='<b>R の上演</b>'+stage('Beach1',versions.R.line);
                else action('recheck',()=>{s.checked=true;record('Rを再検査し、閉じた箱とセリフを上演で確認。');render();});
                action('send-back',()=>{
                    if(!s.checked)return hint('Rを記録しただけでは配布版はBのまま。Rの検査と上演を先に行おう。');
                    advance(4,'R　repair-3 ／ c82db03 を'+audience+'に反映。文化祭のタグはAのまま。');
                });
            }
        } else if(s.step===4) {
            panel('文化祭の版はどっち？','今配っている版はR。先生が「文化祭のときの作品がほしい」と言ったら、何を渡す？',
                preview('R',true),`<div class="stack">${button('latest','今の配布先だけを伝える')+button('festival','festival-1 ／ a12f401 の成果物を選ぶ')}</div>
                <div id="issue"></div>`,3);
            action('latest',()=>hint('見た目は同じでもRのIDは別だよ。文化祭のタグをたどろう。'));
            action('festival',()=>{
                $('feedback').textContent='';
                $('issue').innerHTML=`<label>次の改善を模擬Issueに残そう<input type="text" id="idea" maxlength="90" placeholder="例　箱の絵も上演で点検する"></label>${button('log-issue','改善案を記録して完了',true)}`;
                $('idea').focus();
                action('log-issue',()=>{
                    const idea=$('idea').value.trim();
                    if (!idea) return hint('再発を防ぐために、どこを確かめたいかな？');
                    advance(5,'文化祭の版Aを特定。次の改善（模擬Issue）　'+idea);
                });
            });
        } else finish('履歴を残して復帰できたよ',s.private?'班内だけで配布と復帰を確かめたね。今回は一般公開を見送ったよ。':'いまの配布版はR。AとBの履歴も残して、文化祭の版を探せたね。',preview('R',true));
    }
    const exercises = {conflict,checks,release,
        ...teamExercises({$,action,button,escape,stage,panel,advance,record,hint,finish,render})};
    window.addEventListener('hashchange',()=>navigate());
    navigate();
})();
