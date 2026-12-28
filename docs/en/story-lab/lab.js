// SPDX-License-Identifier: MPL-2.0
(() => {
    const legacy = new URLSearchParams(location.search).get('unit');
    if (location.hash==='#review' && ['13','14'].includes(legacy)) {
        location.replace('practice-lab.html#'+(legacy==='13'?'proposal':'integrate'));
        return;
    }
    const el = id => document.getElementById(id);
    const asset = name => '../story-lab/' + storyFixture.media[name].file;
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
        el('backdrop').alt = beach ? 'It starts on the beach' : 'It starts at Dragon Castle';
        if (audio.getAttribute('src') !== asset(sound.value)) audio.src = asset(sound.value);
        el('comparison').textContent = ['Starting version','Only the backdrop changed','Only the sound changed','Backdrop and sound changed'][Number(beach)+2*Number(wave)];
        el('hint').textContent = (beach ? 'Both scenes are on the beach. ' : 'It moves from Dragon Castle to the beach. ') +
            (wave ? 'Both have the sound of waves. Can you tell from the sound alone that the scene changes?' : 'Compare the booming gong with the sound of the waves.');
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
        row.append(a,` ${item.license} / ${item.changes}`);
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
    quiz('missing','Beach1 is in the list of assets, but the image isn\'t in assets in the other copy.',
        ['Change Beach1 in the script to Beach','Put back the same image from the starting version, and perform it in another copy'],
        ['Changing the name doesn\'t bring the image back. When the image is there but doesn\'t show, compare the names in the script and in the list.',
         'Once the original image is back, it can be called by the same name. Handing over just the script isn\'t enough to perform it.'],1);
    quiz('rights','What do you check before you share a project you\'ve changed?',
        ['Check the sources and terms of use of the pictures and sounds, and add a record of the changes and the credits required','It\'s enough if it plays on my own computer'],
        ['These 4 are under MPL-2.0. The picture of the Princess has different terms. Check CREDITS.json and LICENSE in the project, too.',
         'Being able to play it and keeping to the terms for sharing it are different things. Open the sources above.'],0);

    const prompts = {
        media: 'Which pictures and sounds do you keep? Write how the sound and the lines overlap, and what you found out about the sources and terms.',
        lines: 'Why did you choose A? Write how it differs from B, and what the Princess says and Urashima answers in the performance.',
        review: 'What is issue #1 for? Write what you noticed in the diff, the steps to play it, and the performances of the proposed and the fixed versions.'
    };
    const memos = {};
    let mode, root, request = 0;
    el('save-note').onclick = () => {
        const report = ['The Promise of the Tamatebako: practice for one person',prompts[mode],el('memo').value];
        if (mode === 'review') {
            report.push('Practice review (working together isn\'t checked)', ...Array.from(el('progress').children, li => li.textContent));
        } else {
            if (mode === 'media') report.push(`Comparison: ${stage.value} / ${sound.value}`);
            report.push(`Project check: ${el('result').textContent || 'not checked'}`);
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
        el('result').textContent = 'Checking the practice project…';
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
        el('result').textContent = 'The folder can\'t be opened. You can check just the script with the project.source.json you saved.';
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
        face.alt = 'Pura';
        face.src = 'talk-lessons/assets/pura-explain.svg';
        el('feedback').replaceChildren(face, message);
        if(review)gitCoach.explain(el('feedback'),22);
    }
    function review(n) {
        step = n;
        const fixed = step >= 2;
        for (const [i, li] of Array.from(el('progress').children).entries()) {
            li.classList.toggle('done',i < step);
            li.textContent = (i < step ? '✓ ' : (i+1)+' ') + ['Comment','Fix','Check again'][i];
            if (i === step) li.setAttribute('aria-current','step');
            else li.removeAttribute('aria-current');
        }
        el('version').textContent = fixed ? 'Fixed version 2 / changes from the proposed version' : 'Proposed version 1 / changes from the original ending';
        el('diff').innerHTML = fixed ?
            'Urashima.show<del>− skin: Urashima-open-3</del><ins>+ skin: Urashima-box-1</ins>Urashima.say<br> I\'ll take it home just as it is.' :
            'Urashima.say<del>− But what could be inside?</del><ins>+ I want to look inside but I promised.</ins>Urashima.show<br> skin: Urashima-open-3<br>Urashima.say<del>− Oh no! I opened it!</del><ins>+ I\'ll take it home just as it is.</ins>';
        if (step === 0 || step === 2) {
            frame = 0;
            replay = false;
            actor.hidden = true;
            speech.textContent = fixed ? 'Fixed version: waiting to play' : 'Proposed version: waiting to play';
            play.textContent = fixed ? 'Play the fixed version' : 'Play the proposed version';
        }
        if (step === 0) {
            feedback('Once it plays, use "Next" to watch it to the end. Do the picture and the words match?');
            choices('review-task','You\'re the reviewer. Which comment do you send?',
                ['The lines fit the purpose, so I approve it','The box is open in the last picture. Please use the closed box, to match the line about taking it home','It feels a bit odd, so please fix it'],i => {
                    if (!replay) return feedback('Don\'t decide from the diff alone. Play the proposed version to the end.',true);
                    if (i !== 1) return feedback(i === 0 ? 'The words are right. Now look at the lid of the box and the smoke.' : 'Say in which scene, what happened, and what you\'d like it to be.',true);
                    choices('review-task','Choose what to add to your comment, so that the author can check the same thing.',[
                        'I looked at the "take it home" picture on the beach in proposed version 1. In the diff, only the lines changed, and the pose is still the open one',
                        'I leave the fixed version to the author'
                    ],j=>{
                        if(j!==0)return feedback('Say which version and which scene, and tell both the diff and the performance.',true);
                        review(1);
                    });
                });
        } else if (step === 1) {
            feedback('The comment you received: "In the last picture, the box is open. If Urashima takes it home, please keep it closed."');
            choices('review-task','Now you\'re the author. Choose a fix and record it.',
                ['Change the line to "I\'ll never open it"','Change the backdrop to Dragon Castle','Change the last pose to Urashima-box-1'],i => {
                    if (i !== 2) return feedback('The pose with the open box is still there. Look again at the picture named in the last Urashima.show.',true);
                    review(2);
                });
        } else if (step === 2) {
            feedback('The author recorded a fixed version. Check both the new diff and the performance.');
            choices('review-task','You\'re the reviewer again. Is the comment resolved?',
                ['The box stayed closed, and Urashima said it goes home. Resolve the comment','There\'s still smoke, so ask for another fix'],i => {
                    if (!replay) return feedback('What you saw before was the proposed version. Play the fixed version to the end, too, before you decide.',true);
                    if (i !== 0) return feedback('Look at the last pose in the fixed version once more. What about the lid of the box?',true);
                    review(3);
                });
        } else {
            gitLearning.simulated(22);
            el('review-task').textContent = '✓ Review finished: you said that the picture and the words didn\'t match, and the author changed the picture. You checked in the performance of the fixed version that the promise is kept at the end.';
            feedback('You checked the changed places in the diff, and how it looks in the performance. When you really work together, too, make sure it\'s fixed before you answer.');
        }
    }
    play.onclick = () => {
        frame = frame === 1 ? 2 : 1;
        const open = frame === 2 && step < 2;
        actor.hidden = false;
        actor.src = asset(open ? 'Urashima-open-3' : 'Urashima-box-1');
        actor.alt = open ? 'Urashima has opened the box, and smoke is coming out' : 'Urashima is holding the closed box';
        speech.textContent = frame === 1 ? 'I want to know what\'s inside, but I promised.' : 'I\'ll take it home just as it is.';
        play.textContent = frame === 1 ? 'Next: see the ending' : 'Play again';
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
