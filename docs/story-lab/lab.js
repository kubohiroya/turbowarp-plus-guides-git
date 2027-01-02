// SPDX-License-Identifier: MPL-2.0
(() => {
    const legacy = new URLSearchParams(location.search).get('unit');
    if (location.hash==='#review' && ['13','14'].includes(legacy)) {
        location.replace('practice-lab.html#'+(legacy==='13'?'proposal':'integrate'));
        return;
    }
    const el = id => document.getElementById(id);
    const asset = name => 'story-lab/' + storyFixture.media[name].file;
    for (const img of document.querySelectorAll('[data-image]')) img.src = asset(img.dataset.image);
    const stage = el('stage'), sound = el('sound'), audio = el('sample'), ending = el('final-sound');
    ending.src = asset('Ocean Wave');
    audio.onplay = () => ending.pause();
    ending.onplay = () => audio.pause();
    const mediaSteps = new Set();
    function mediaDone(step) {
        mediaSteps.add(step);
        if(mediaSteps.size===4)gitLearning.simulated(19);
    }
    function compare() {
        const beach = stage.value === 'Beach1', wave = sound.value === 'Ocean Wave';
        if(beach) mediaDone(wave?'both':'background');
        el('backdrop').src = asset(stage.value);
        el('backdrop').alt = beach ? '浜辺から始まる' : '竜宮城から始まる';
        if (audio.getAttribute('src') !== asset(sound.value)) audio.src = asset(sound.value);
        el('comparison').textContent = ['開始版','背景だけ変更','音だけ変更','背景と音を変更'][Number(beach)+2*Number(wave)];
        el('hint').textContent = (beach ? '両方とも浜辺ですね。' : '竜宮城から浜辺に移りますね。') +
            (wave ? 'どちらも波の音。音だけで場面の変化に気づけるでしょうか？' : 'ゴーンと鳴る音と波の音を聞き比べてみましょう。');
    }
    stage.onchange = sound.onchange = compare;
    el('original').onclick = () => {
        audio.pause();
        ending.pause();
        stage.selectedIndex = sound.selectedIndex = 0;
        compare();
    };
    compare();
    for (const name of ['Dragon Castle','Beach1','Gong','Ocean Wave']) {
        const item = storyFixture.media[name];
        const a = document.createElement('a');
        a.href = item.source;
        a.textContent = name;
        const row = document.createElement('div');
        row.append(a,`　${item.license} ／ ${item.changes}`);
        el('credits').append(row);
    }
    el('credits').prepend(storyFixture.author);
    function choices(id, question, answers, select) {
        const title = document.createElement('h3');
        title.textContent = question;
        const list = document.createElement('div');
        list.className = 'options';
        answers.forEach((answer,i) => {
            const btn = document.createElement('button');
            btn.textContent = answer;
            btn.onclick = () => select(i);
            list.append(btn);
        });
        el(id).replaceChildren(title,list);
    }
    function quiz(id, prompt, answers, tips, correct) {
        const status = document.createElement('p');
        status.setAttribute('role','status');
        choices(id,prompt,answers,i => {
            if(i===correct)mediaDone(id);
            status.textContent = (i === correct ? '✓ ' : '') + tips[i];
            if(i!==correct)gitCoach.explain(status,19);
        });
        el(id).append(status);
    }
    quiz('missing','素材一覧には Beach1 があるのに、別コピーの assets に画像がありませんよ。',
        ['台本の Beach1 を Beach に書き直す','開始版から同じ画像を戻し、別コピーで上演する'],
        ['名前を変えても画像は戻りませんよ。逆に画像があって絵が出ないときは、台本と一覧の名前を照らし合わせましょう。',
         '元の画像を戻せば、同じ名前で呼び出せますね。台本だけを渡しても上演できませんよ。'],1);
    quiz('rights','変更した作品を配る前に確認することは？',
        ['絵と音の出典・利用条件を確認し、変更の記録と必要な表示を添える','自分のパソコンで再生できれば十分'],
        ['この4点は MPL-2.0。乙姫の絵には別の条件がありますよ。作品の CREDITS.json と LICENSE も一緒に確認しましょう。',
         '再生できることと、配布の条件を守ることは別ですよ。上の出典を開いてみましょう。'],0);

    const prompts = {
        media: 'どの絵と音を残す？　音とセリフの重なり、出典と配布条件の確認結果を書きましょう。',
        lines: 'なぜAを選びましたか？　Bとの違いと、上演したときの乙姫の言葉と浦島の返事を書きましょう。',
        review: '相談 #1 の目的は？　差分、再生手順、提案版と修正版の上演で気づいたことを書きましょう。'
    };
    const memos = {};
    let mode, root, request = 0;
    el('save-note').onclick = () => {
        const report = ['玉手箱の約束　ひとり用練習',prompts[mode],el('memo').value];
        if (mode === 'review') {
            report.push('模擬レビュー（共同実習は未判定）', ...Array.from(el('progress').children, li => li.textContent));
        } else {
            if (mode === 'media') report.push(`比較画面　${stage.value} ／ ${sound.value}`);
            report.push(`作品の確認　${el('result').textContent || '未確認'}`);
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([report.join('\n')],{type:'text/plain;charset=utf-8'}));
        a.download = 'tamatebako-'+mode+'.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href),1000);
    };
    async function inspect(directory, file) {
        const token = ++request;
        root = directory;
        el('again').hidden = !root;
        el('result').textContent = '練習作品を確認しています…';
        let verified=false;
        const message = await practiceCheck(mode,directory,file,()=>{verified=true;});
        if (request===token && verified) gitLearning.files(mode==='lines'?18:19);
        if (request === token) el('result').textContent = message;
    }
    el('again').onclick = () => inspect(root);
    el('json').onchange = event => {
        if (event.target.files.length) inspect(null,event.target.files[0]);
        event.target.value = '';
    };
    const fallback = () => {
        el('drop').querySelector('details').open = true;
        el('result').textContent = 'フォルダーを開けません。保存した project.source.json で台本だけ確認できます。';
    };
    el('pick').onclick = async () => {
        try {
            const handle = await window.showDirectoryPicker({mode:'read'});
            await inspect(handle);
        } catch (error) {
            if (error.name !== 'AbortError') fallback();
        }
    };
    const drop = el('drop');
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = async e => {
        e.preventDefault();
        drop.classList.remove('over');
        try {
            const handle = await e.dataTransfer.items[0].getAsFileSystemHandle();
            if (handle?.kind === 'directory') await inspect(handle);
            else fallback();
        } catch { fallback(); }
    };

    const play = el('play'), actor = el('actor'), speech = el('speech');
    let step, replay, frame;
    function feedback(message,review=false) {
        const face = document.createElement('img');
        face.alt = 'プラ';
        face.src = 'talk-lessons/assets/pura-explain.svg';
        el('feedback').replaceChildren(face, message);
        if(review)gitCoach.explain(el('feedback'),22);
    }
    function review(n) {
        step = n;
        const fixed = step >= 2;
        for (const [i, li] of Array.from(el('progress').children).entries()) {
            li.classList.toggle('done',i < step);
            li.textContent = (i < step ? '✓ ' : (i+1)+'　') + ['指摘','修正','再確認'][i];
            if (i === step) li.setAttribute('aria-current','step');
            else li.removeAttribute('aria-current');
        }
        el('version').textContent = fixed ? '修正版 2　／　提案版からの変更' : '提案版 1　／　元の結末からの変更';
        el('diff').innerHTML = fixed ?
            'Urashima.show<del>− skin: Urashima-open-3</del><ins>＋ skin: Urashima-box-1</ins>Urashima.say<br>　このまま持って帰ろう。' :
            'Urashima.say<del>− でも、中には何があるんだろう。</del><ins>＋ 中が気になるけど、約束したんだ。</ins>Urashima.show<br>　skin: Urashima-open-3<br>Urashima.say<del>− しまった！　開けちゃった！</del><ins>＋ このまま持って帰ろう。</ins>';
        if (step === 0 || step === 2) {
            frame = 0;
            replay = false;
            actor.hidden = true;
            speech.textContent = fixed ? '修正版の上演待ち' : '提案版の上演待ち';
            play.textContent = fixed ? '修正版を再生' : '提案版を再生';
        }
        if (step === 0) {
            feedback('再生したら「次へ」で最後まで見ましょう。絵とセリフは合っているでしょうか？');
            choices('review-task','レビュアーとして、どの指摘を送る？',
                ['セリフが目的に合っているので承認する','最後の絵で箱が開いている。持ち帰るセリフに合わせ、閉じた箱にしてほしい','なんとなく変だから直してほしい'],i => {
                    if (!replay) return feedback('差分だけで決めず、提案版を最後まで再生してみましょう。',true);
                    if (i !== 1) return feedback(i === 0 ? '言葉は合っていますね。箱のふたと煙を見てみましょう。' : 'どの場面で何が起きたか、どうなってほしいかを伝えましょう。',true);
                    choices('review-task','提案者が同じ現象を確かめられるように、指摘に添える情報を選びましょう。',[
                        '提案版1の浜辺で「持って帰ろう」の絵を確認。差分ではセリフだけ変わり、姿は開けるまま',
                        '修正版のことは作者に任せる'
                    ],j=>{
                        if(j!==0)return feedback('どの版のどの場面か、差分と上演の両方を伝えましょう。',true);
                        review(1);
                    });
                });
        } else if (step === 1) {
            feedback('届いた指摘　「最後の絵では箱が開いています。持ち帰るなら閉じたままにしてください」');
            choices('review-task','今度は作者ですよ。修正を選んで記録しましょう。',
                ['セリフを「絶対に開けないよ」に変更','背景を竜宮城に変更','最後の姿を Urashima-box-1 に変更'],i => {
                    if (i !== 2) return feedback('箱を開けた姿が残りますよ。最後の Urashima.show で指定する絵を見直しましょう。',true);
                    review(2);
                });
        } else if (step === 2) {
            feedback('作者が修正版を記録しましたよ。新しい差分と上演の両方を確認しましょう。');
            choices('review-task','レビュアーに戻りましょう。指摘は解決した？',
                ['箱が閉じたまま、持ち帰ると言った。指摘を解決する','まだ煙が出ているので再修正を頼む'],i => {
                    if (!replay) return feedback('前に見たのは提案版。修正版も最後まで再生してから判断しましょう。',true);
                    if (i !== 0) return feedback('修正版の最後の姿をもう一度見ましょう。箱のふたはどうなっているでしょうか？',true);
                    review(3);
                });
        } else {
            gitLearning.simulated(22);
            el('review-task').textContent = '✓ レビュー完了　絵とセリフの食い違いを伝え、作者が絵を変更。修正版の上演で約束を守る結末を確認しました。';
            feedback('差分では変更した場所、上演では見え方を確認できましたね。実際の共同作業でも、直ったことを確かめてから返事をしましょう。');
        }
    }
    play.onclick = () => {
        frame = frame === 1 ? 2 : 1;
        const open = frame === 2 && step < 2;
        actor.hidden = false;
        actor.src = asset(open ? 'Urashima-open-3' : 'Urashima-box-1');
        actor.alt = open ? '浦島が箱を開け、煙が出ている' : '浦島が閉じた箱を持っている';
        speech.textContent = frame === 1 ? '中が気になるけど、約束したんだ。' : 'このまま持って帰ろう。';
        play.textContent = frame === 1 ? '次へ　結末を見る' : 'もう一度再生';
        replay = frame === 2;
    };
    el('reset').onclick = () => {
        if (mode === 'review') review(0);
        if (mode === 'media') {
            mediaSteps.clear();
            el('original').click();
            audio.currentTime = ending.currentTime = 0;
            for (const id of ['missing','rights']) el(id).querySelector('[role=status]').textContent = '';
        }
        el('json').value = '';
        navigate();
    };
    review(0);
    function navigate() {
        if (mode) memos[mode] = el('memo').value;
        const hash = location.hash.slice(1);
        mode = ['lines','review'].includes(hash) ? hash : 'media';
        gitLearning.enter(mode==='lines'?18:mode==='media'?19:22);
        el('memo').value = memos[mode] || '';
        el('question').textContent = prompts[mode];
        for (const id of ['lines','media','review']) el(id).hidden = mode !== id;
        audio.pause();
        ending.pause();
        ++request;
        root = null;
        el('again').hidden = true;
        el('result').textContent = '';
        el('line-practice').hidden = mode === 'lines';
        el('files').hidden = mode === 'review';
        el('line-help').hidden = mode !== 'lines';
        el('line-steps').hidden = mode !== 'lines';
        el('media-steps').hidden = mode !== 'media';
        window.scrollTo(0,0);
    }
    window.addEventListener('hashchange',navigate);
    navigate();
})();
