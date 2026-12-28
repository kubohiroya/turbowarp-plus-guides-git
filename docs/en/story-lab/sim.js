// SPDX-License-Identifier: MPL-2.0
(() => {
    const $ = id => document.getElementById(id);
    const units = {
        home: {n:17, title:'Copying a repository', steps:['Choose the group','Copy','Compare','Perform'],
            prompt:'Projects can share a name. Where did you look to make sure it was your group\'s?'},
        issues: {n:20, title:'Making issues and sharing out work', steps:['Discuss','Who','Order','Check'],
            prompt:'Write which work to finish first, and why you chose the person who checks.'},
        conflict: {n:23, title:'Resolve the conflict', steps:['Compare branches','Conflict','Resolve','Check again'],
            prompt:'What did the two of them want to keep? Write why you chose the line you agreed on.'},
        checks: {n:24, title:'Automatic checks', steps:['Change','Read the log','Fix','Perform'],
            prompt:'What was the first error? Also write what a person checks after the automatic check.'},
        release: {n:25, title:'Publishing and going back', steps:['Decide','Choose a version','Check what\'s shared','Go back'],
            prompt:'Which version do you show, and to whom? Write why, and what you want to fix next.'}
    };
    const states = {};
    let mode, state, audio;
    const asset = name => '../story-lab/' + storyFixture.media[name].file;
    const button = (id,label,primary=false) => `<button id="${id}"${primary?' class="primary"':''}>${label}</button>`;
    const action = (id,handler) => { $(id).onclick = handler; };
    const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    function stage(place,line,open=false) {
        return `<div class="stage"><img class="bg" src="${asset(place)}" alt="${place==='Beach1'?'Beach':'Dragon Palace'}">
            <img class="person" src="${asset(open?'Urashima-open-3':'Urashima-box-1')}" alt="${open?'Urashima, who has opened the box':'Urashima, holding the tamatebako'}">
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
        gitCoach.explain($('feedback'),units[mode].n);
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
        $('face').alt = level===1||level===4?'Moko':'Pura';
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
        const next = gitUnits[units[mode].n];
        panel(`Practice finished: ${title}`,summary,view,`<h3>Looking back</h3><p>Add your own thoughts to the record below, and save it.</p><p><a href="progress.html#lesson-${units[mode].n}">Take the quiz for Unit ${units[mode].n}</a></p>
            ${next?`<a class="primary" href="${next.exercise}">Go on to Unit ${next.n} →</a>`:'<a href="practice-guide.html#applied">To the Advanced checklist</a>'}`,4);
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
        if (reset || !states[mode]) states[mode] = {step:0,log:[],memo:states[mode]?.memo || ''};
        state = states[mode];
        $('memo').value = state.memo;
        $('prompt').textContent = unit.prompt;
        gitLearning.enter(unit.n);
        render();
        window.scrollTo(0,0);
    }
    action('reset',()=>navigate(true));
    action('save',()=>{
        const unit = units[mode];
        const lines = [`Git Course, Unit ${unit.n}: ${unit.title} (mock practice)`,
            'Sending to GitHub, publishing and the group\'s practice aren\'t included.', $('task').textContent,
            ...state.log,unit.prompt,$('memo').value];
        const link = document.createElement('a');
        link.download = 'git-practice-'+unit.n+'.txt';
        link.href = URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),1500);
    });
    const aLine = 'Please don\'t open the tamatebako.';
    const bLine = 'Please don\'t forget your promise to me.';
    const agreed = 'You promised. Please don\'t open the tamatebako.';
    function graph(phase) {
        return `<svg class="branch" viewBox="0 0 380 124" role="img" aria-label="A and B branch from the same starting version. ${['Neither is merged yet','A is merged. B is in conflict','Both ideas are merged into one'][phase]}">
        <g fill="none" stroke-width="4" stroke-linecap="round">
        <path d="M24 60 H350" stroke="#92a2c4"/>
        <path d="M24 60 C60 60 60 24 95 24 H176 ${phase?'Q204 24 226 60':''}" stroke="#8b6ff1"/>
        <path d="M24 60 C60 60 60 96 95 96 H176 ${phase?'C245 96 250 60 304 60':''}" stroke="#1aab99" ${phase===1?'stroke-dasharray="5 8"':''}/></g>
        <circle cx="24" cy="60" r="8" fill="#788db7"/><circle cx="176" cy="24" r="8" fill="#8b6ff1"/><circle cx="176" cy="96" r="8" fill="#1aab99"/>
        ${phase?'<circle cx="226" cy="60" r="8" fill="#8b6ff1"/>':''}
        ${phase===1?'<path stroke="#ea7732" stroke-width="6" d="M297 53l14 14m0-14l-14 14"/><text x="285" y="94">Conflict</text>':''}
        ${phase===2?'<circle cx="304" cy="60" r="9" fill="#1aab99"/><text x="284" y="94">Merge</text>':''}
        <text x="5" y="85">Start</text><text x="91" y="14">promise-a</text><text x="91" y="118">promise-b</text><text x="315" y="45">main</text></svg>`;
    }
    const proposals = `<div class="sheet"><b>A: Pura's idea</b>"${aLine}"</div><div class="sheet alt"><b>B: Moko's idea</b>"${bLine}"</div>`;
    function conflict() {
        const s = state;
        if (s.step===0) {
            panel('What if two people rewrite the same line?','The original line is "Please don\'t open this box." What mattered most to Pura, and what to Moko?',
                graph(0)+proposals,`<h3>Compare what the Princess says</h3>
                <p>On two branches from the same starting version, both edited Princess.say in the first scene.</p>
                <div class="stack">${button('merge-a','① Merge A into main',true)}${button('merge-b','② Merge B into main, too')}</div>`);
            action('merge-a',()=>{
                s.merged = true;
                record(`Merged Pura's idea A into main. The Princess says "${aLine}"`);
                render();
                $('merge-b').focus();
            });
            if (s.merged) {
                $('merge-a').textContent = '✓ A is merged into main';
                $('merge-a').disabled = true;
                $('viewer').innerHTML = stage('Dragon Castle',aLine)+proposals;
                $('merge-b').className = 'primary';
            }
            action('merge-b',()=>s.merged?advance(1,'Merging B causes a conflict on the same line. The automatic merge stopped.'):hint('This time, put Pura\'s idea into main first. There\'s no clash over the same line yet.'));
        } else if (s.step===1) {
            panel('Which change do you keep?','A conflict is a sign for the two of you to decide. Above the markers is main as it is now, and below is Moko\'s idea, which you want to merge.',
                graph(1)+`<pre> &lt; An example taken from the script &gt;
<strong>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</strong>
${aLine}
<strong>=======</strong>
${bLine}
<strong>&gt;&gt;&gt;&gt;&gt;&gt;&gt; promise-b</strong></pre>`,
                `<h3>Decide together what to keep</h3><div class="stack">
                ${button('one','Combine the line of A with the integrity value of B')}
                ${button('both','Keep both the name of the box and the promise',true)}
                ${button('abort','We can\'t agree, so cancel the merge')}</div>
                <details><summary>To cancel it in real Git</summary>Record your work before you start a merge. If you're in the middle of a merge in external Git, check the state with your teacher. <code>git merge --abort</code> takes you back to before it started. A, which is already merged, stays.</details>`);
            action('one',()=>hint('The script and the value that checks whether it has changed won\'t match. Use one copy that works.'));
            action('abort',()=>{s.merged=true;advance(0,'Canceled merging B. main stays at A. The branch of B is kept, too.');});
            action('both',()=>advance(2,'What we agreed on: say both not to open the tamatebako and the promise.'));
        } else if (s.step===2) {
            panel('Put both ideas into one line','Starting from Pura\'s idea, rewrite what the Princess says. This practice looks for "promise", "tamatebako" and "open".',
                proposals+`<p class="fine">For real, you don't edit JSON with conflict markers directly. With your teacher, choose one side that works in external Git, and save the script again in Plus Editor. Check that the other changes are still there, too.</p>`,
                `<label>First scene: what the Princess says<input type="text" id="line" maxlength="48" autocomplete="off"></label>
                <div class="row">${button('sample','Put in a sample we could agree on')}${button('resolve','Check and merge',true)}</div>
                <p class="fine">Checks for conflict markers and the practice words. For a real script, you also need to check the syntax.</p>`);
            $('line').value = s.line??aLine;
            $('line').oninput = ()=>{s.line=$('line').value;};
            action('sample',()=>{s.line=agreed;$('line').value=agreed;$('line').focus();});
            action('resolve',()=>{
                const line=$('line').value.trim();
                if (/[<=>]{7}/.test(line)) return hint('There\'s still a conflict marker. Leave only the line, without markers.');
                if (!['promise','tamatebako','open'].every(word=>line.includes(word))) return hint('Does it say all three: the name of the box, not opening it, and the promise? You can look at the sample, too.');
                s.line=line;
                s.synced=[false,false];
                advance(3,`No conflict markers. Set the line to "${line}" and recorded the merged version.`);
            });
        } else if (s.step===3) {
            const copies = ['Pura','Moko'].map((name,i)=>`<div class="sheet ${i?'alt':''}"><b>${name}'s copy: ${s.synced[i]?'✓ merged version':'not updated'}</b>${escape(s.synced[i]?s.line:[aLine,bLine][i])}</div>`).join('');
            panel('Are both copies the same now?','When main changes, the two working copies don\'t change by themselves. Update both, and watch to the ending.',
                graph(2)+copies,`<div class="stack">${button('pura','Update Pura\'s copy')+button('moko','Update Moko\'s copy')+button('compare','Perform both copies',true)}</div>`);
            ['pura','moko'].forEach((id,i)=>{
                $(id).disabled=s.synced[i];
                action(id,()=>{s.synced[i]=true;record(`${i?'Moko':'Pura'} got the merged version.`);render();});
            });
            action('compare',()=>{
                if (!s.synced.every(Boolean)) return hint('One copy isn\'t updated yet. Update the one that hasn\'t received the merge.');
                $('viewer').innerHTML = stage('Dragon Castle',s.line);
                $('controls').innerHTML = `<p>What the Princess says is the same on both screens.</p>${button('ending','Compare the two endings',true)}`;
                $('feedback').textContent='';
                action('ending',()=>advance(4,'The Princess\'s line matches in both. In both, the box is opened at the end.'));
            });
        } else finish('The two versions match','What stays in main is the line the two of you came up with. The last scene, which you didn\'t change, matches, too.',
            `${stage('Beach1','Oh no! I opened it!',true)}<b>The same ending for Pura and Moko</b>`);
    }

    const gong = storyFixture.media.Gong.file;
    function checks() {
        const s = state;
        const path = 'assets/'+gong;
        const pr = `<small>Practice PR #2 / Check project</small><p class="fine">main stays at C0, which passed</p>`;
        const runs = () => `<div class="sheet">${s.runs.map((x,i)=>`<p class="${x.ok?'ok':'bad'}">${x.ok?'✓ Passed':'× Failed'} Check ${i+1} / ${x.revision}</p>`).join('')}</div>`;
        function run(file) {
            const revision='C'+(s.runs.length+1);
            const ok=file===gong;
            s.runs.push({revision,ok});
            s.log.push(`Practice PR #2, ${revision}: Check project / npm run check: ${ok?'Passed. The original Gong is back.':`Failed. ${file?'Another sound was added, but ':''}${path} is missing.`}`);
            advance(ok?3:1);
        }
        if (s.step===0) {
            panel('What if one sound file is missing?','The Dragon Castle scene uses Gong. Write down the file name in the version that passed, and take it out only on a practice branch.',
                pr+stage('Dragon Castle','First scene: welcome')+`<div class="sheet"><b>Where Gong is kept</b><code>${path}</code></div>`,
                `<h3>Checks so far</h3><p class="ok">✓ C0: all assets are there</p>
                <div class="stack">${button('copy-path','Record the file name and the version')+button('remove','Take out Gong and check it in the practice PR',true)}</div>
                <p class="fine">This practice uses the list of assets on the screen. No real files are deleted.</p>`);
            $('copy-path').disabled=!!s.copied;
            if (s.copied) $('copy-path').textContent='✓ Recorded where it is in C0';
            action('copy-path',()=>{s.copied=true;record(`C0: recorded Gong of welcome, ${path}`);render();});
            action('remove',()=>{
                if(!s.copied) return hint('First record the file name and the version that passed, so that you can put it back.');
                s.runs=[];
                run(null);
            });
        } else if (s.step===1) {
            const log = `<pre>✓ Read the script
× npm run check
<strong>Error: ENOENT: no such file or directory, open '${path}'</strong>
− Stopped making the SB3
Process completed with exit code 1</pre>`;
            panel('Find the cause from the first error','Checks is the list of check results. Open the step that failed, and look at the place the error points to.',
                pr+runs()+(s.open?log:button('open-log','Checks: open the log of the failure')),
                `<h3>What happened, and where?</h3><div class="stack">
                ${button('offline','The check hasn\'t started')+button('missing','Gong of welcome can\'t be found')+button('last','The last line, exit code 1, is the cause')}</div>
                ${button('merge','Put the failed version into main')}`);
            if(!s.open)action('open-log',()=>{s.open=true;render();});
            action('offline',()=>hint('There\'s a record of a failure, so the check did start. If there\'s no record of a run at all, check the permissions and what makes it run with your teacher.'));
            action('last',()=>hint('The last line only says that it failed. Look at the file name in the first Error.'));
            action('merge',()=>hint('The merge was stopped. The check failed, so nothing is made to release, and main stays at C0.'));
            action('missing',()=>{
                if(!s.open)return hint('Before you fix it by guessing, open the log of the failure in Checks.');
                advance(2,'The first error is ENOENT. The file of Gong for welcome can\'t be found.');
            });
        } else if (s.step===2) {
            panel('Add the fix to the same PR','Just adding another sound doesn\'t give the script the file it\'s looking for. Compare it with your record of C0.',
                pr+runs()+`<pre>− ${path}</pre><p>ENOENT means that there's no file or folder at the place given.</p>`,
                `<h3>What do you put back?</h3>
                <label>Choose from C0, which passed<select id="restore"><option value="">Please choose</option>
                <option value="wave">Ocean Wave (the sound of waves)</option><option value="gong">Gong (the sound of Dragon Castle)</option></select></label>
                <div class="stack">${button('retry','Run it again without changes')+button('repair','Record the fix and check again',true)}</div>`);
            action('retry',()=>hint('Checking the same version won\'t change ENOENT. Put the file back, and try with a new commit.'));
            action('repair',()=>{
                if (!$('restore').value) return hint('Choose the sound to put back from C0.');
                s.open=false;
                run($('restore').value==='gong'?gong:storyFixture.media['Ocean Wave'].file);
            });
        } else if (s.step===3) {
            panel('Is a green check enough?','Even with all the assets there, you can\'t tell when the lines appear until you perform it. Check the order of the sound and what the Princess says.',
                pr+stage('Dragon Castle','Waiting to perform')+`<progress id="time" max="1" value="0" aria-label="How far the sound has played"></progress>
                <div class="row">${button('listen','Perform with sound',true)+button('silent','See the order without sound')}</div>`,
                runs()+`<h3>When did the Princess's line appear?</h3><div class="stack">
                ${button('during','During the sound')+button('after','After the sound ended')}</div>
                <p class="fine">When you play the sound, watch the volume of your device. Ask the people listening whether it's easy to hear, too.</p>`);
            const caption = document.querySelector('.balloon');
            let witnessed=false, silentStep=false;
            function ended() {
                silentStep=false;
                $('silent').textContent='See the order without sound';
                caption.textContent='Please don\'t open this box.';
                $('time').value=1;
                witnessed=true;
                $('feedback').textContent='Gong ended, and the Princess\'s line appeared.';
            }
            action('listen',()=>{
                if(audio) audio.pause();
                witnessed=false;
                silentStep=false;
                $('silent').textContent='See the order without sound';
                $('time').value=0;
                caption.textContent='♪ Gonnng…';
                $('feedback').textContent='';
                const clip=audio=new Audio(asset('Gong'));
                clip.ontimeupdate=()=>{if(audio===clip && clip.duration) $('time').value=clip.currentTime/clip.duration;};
                clip.onended=()=>{if(audio===clip)ended();};
                clip.play().catch(()=>{if(audio===clip)hint('If the sound can\'t be played, use "See the order without sound".');});
            });
            action('silent',()=>{
                if(audio) {audio.pause();audio=null;}
                witnessed=false;
                if(silentStep) return ended();
                silentStep=true;
                caption.textContent='♪ While Gong plays (about 4.76 seconds)';
                $('time').value=.5;
                $('feedback').textContent='';
                $('silent').textContent='Go to the end of the sound';
            });
            action('during',()=>hint('While Gong is playing, only the sound is shown. What words appear when it ends?'));
            action('after',()=>{
                if (!witnessed) return hint('First watch the performance to the end. You can check the order without sound, too.');
                advance(4,`In the performance, checked that the Princess's line comes after Gong (${audio?'with sound':'order shown without sound'}).`);
            });
        } else finish('The check passed in the same PR','You followed the log, put the asset back, and checked it in a performance, too. Passing a check and merging into main are separate steps.',pr+runs());
    }

    const versions = {
        A:{id:'a12f401',tag:'festival-1',line:'I\'ll take it home just as it is.',open:false},
        B:{id:'b73ca02',tag:'revision-2',line:'I\'ll take it home just as it is.',open:true},
        R:{id:'c82db03',tag:'repair-3',line:'I\'ll take it home just as it is.',open:false}
    };
    function release() {
        const s=state;
        const audience=s.private?'the files inside the group':'the practice public page';
        function card(key) {
            const v=versions[key];
            return `<div class="sheet"><b>${key}: ${v.tag}</b>Commit <code>${v.id}</code></div>`;
        }
        const preview = (key,played) => `<span class="tag">${audience}</span>${card(key)}
            ${stage('Beach1',played?versions[key].line:'Waiting to perform',played&&versions[key].open)}`;
        if (s.step===0) {
            panel('How far do you show the festival\'s project?','Check the boxes for what your group has made sure of. Even without permission to publish, you can keep a version inside the group.',
                `<h3>The group's check notes</h3><div class="sheet"><b>The project and its earlier history</b>No names, contact details or secret keys are in it.</div>
                <div class="sheet alt"><b>Credits for pictures and sounds</b>We checked the authors, sources and terms of use, and kept the credits required.</div>
                <p id="permission">The administrator hasn't allowed publishing to everyone yet.</p>`,
                `<h3>Choose what you've checked</h3>
                <label><input id="privacy" type="checkbox">There's no personal or secret information in the project or its history</label>
                <label><input id="rights" type="checkbox">We checked the terms and credits of the assets</label>
                <div class="stack">${button('internal','Don\'t publish; check it inside the group')+button('ask','Ask the administrator who may see it')+button('public','Go on to get ready to publish',true)}</div>`);
            const showApproval=()=>{
                $('permission').textContent='The administrator allowed publishing festival version A to everyone. You need to match the version you release.';
                $('ask').disabled=true;
                $('ask').textContent='✓ Publishing the festival version is allowed';
            };
            if (s.allowed) showApproval();
            for(const id of ['privacy','rights']){
                $(id).checked=!!s[id];
                $(id).onchange=()=>{s[id]=$(id).checked;};
            }
            action('ask',()=>{s.allowed=true;showApproval();record('The practice administrator allowed publishing festival version A to everyone.');hint('The festival version is allowed now. Next, decide who gets to see it.');});
            function decide(privateOnly) {
                if(!s.privacy||!s.rights)return hint('Even if you show it only inside the group, check both the history and the assets.');
                if(!privateOnly&&!s.allowed)return hint('You need the administrator\'s permission to publish to everyone. Ask, or check it inside the group.');
                s.private=privateOnly;
                advance(1,`Checked the project, history and assets. ${s.private?'Not published; kept inside the group.':'With permission, chose practice publishing of the festival version.'}`);
            }
            action('internal',()=>decide(true));
            action('public',()=>decide(false));
        } else if (s.step===1) {
            panel('Fix the version for the festival','A tag marks one particular version. Choose the tag that points to the same commit as main, which passed the check.',
                `<span class="tag">${audience}</span><h3>main / check passed</h3>${card('A')}
                <div class="sheet alt"><b>Draft: draft</b>Commit <code>d483110</code> (waiting for the check)</div>`,
                `<label>Version to release<select id="version"><option value="">Choose a tag and commit</option>
                <option value="draft">draft / d483110</option><option value="A">festival-1 / a12f401</option></select></label>
                ${button('deliver',s.private?'Get the files ready inside the group':'Publish the festival version (practice)',true)}
                <p class="fine">The IDs in this practice are made up and shortened. When you really publish with the template, the administrator matches the full commit ID of main that was allowed.</p>`);
            action('deliver',()=>{
                if($('version').value!=='A') return hint('The draft is waiting for its check. Choose the same version as a12f401 on main.');
                s.confirmed=[];
                advance(2,`A: festival-1 / a12f401 is ready in ${audience}.`);
            });
        } else if (s.step===2) {
            const labels=['Play','Get a copy','Edit'];
            const tasks=['Checked the closed box and the last words.','The ID of the copy is a12f401. It matches the festival version.','Changed a line in the copy. The released version is as it was.'];
            panel('Check it as the person who receives it','Play the festival version, get a copy and edit it. Does the original project stay as it was?',
                preview('A',s.confirmed.includes(0))+`<p id="copy" class="fine">${s.confirmed.includes(1)?'Your copy: a12f401':'You don\'t have a copy yet'}</p>`,
                `<div class="row">${labels.map((name,i)=>button('test-'+i,(s.confirmed.includes(i)?'✓ ':'')+name)).join('')}</div>
                <div id="edit"></div><p id="observation" role="status"></p>
                ${button('revise',s.private?'Try the updated version B inside the group':'Publish updated version B, allowed and checked (practice)',true)}`);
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
                    if(!s.confirmed.includes(1))return hint('First get a copy, so that the released version stays as it is.');
                    $('edit').innerHTML=`<label>The last line in the copy<input type="text" id="copy-line" value="I'll take it home just as it is." maxlength="40"></label>${button('apply','Put it in the copy')}`;
                    $('copy-line').focus();
                    action('apply',()=>{
                        const line=$('copy-line').value.trim();
                        if(!line||line===versions.A.line)return hint('Only in your copy, say the last words in a different way.');
                        s.copy=line;
                        confirm(2);
                    });
                });
            });
            if (s.copy) $('copy').textContent=`Edited copy: "${s.copy}"`;
            action('revise',()=>{
                if(s.confirmed.length!==3)return hint('First try all three with the festival version: play, get a copy and edit.');
                advance(3,`Another version, updated version B (revision-2 / b73ca02), was checked and put in ${audience}.`);
            });
        } else if (s.step===3) {
            const reverted=s.reverted;
            const checked=s.checked;
            panel('In the updated version, the box is open!','B passed the check, but the picture and the words don\'t match. Keep the festival\'s tag, and make a new record that cancels the change.',
                preview('B',true)+`<p>B is still the one being released. You can find the festival's record from <code>festival-1</code>.</p>`,
                `<h3>History of main: ${reverted?'A → B → R':'A → B'}</h3>${reverted?card('R'):card('A')}
                <div class="stack">${!reverted?button('retag','Move the festival\'s tag to B')+button('revert','Make a record R that cancels the change in B',true):
                    (checked?'<strong class="ok">✓ R passed the check, and we performed it</strong>':button('recheck','Check R again and perform it',true))+
                    button('send-back',s.private?'Put the released version in the group back to R':'Publish R with the administrator\'s new permission (practice)',checked)}</div>
                <div id="replay"></div>
                <details><summary>If secret information got out</summary>Talk to the administrator right away, and ask to stop the release and to have the secret canceled and a new one made. Releasing an earlier version again doesn't remove the earlier records.</details>`);
            if(!reverted){
                action('retag',()=>hint('If you move the tag, the festival version gets harder to find. It doesn\'t fix the picture in the released B, either.'));
                action('revert',()=>{s.reverted=true;record('Canceled the change in B and recorded R, with the same content as A. The history of A and B is kept.');render();});
            } else {
                if(checked)$('replay').innerHTML=`<b>Performing R</b>${stage('Beach1',versions.R.line)}`;
                else action('recheck',()=>{s.checked=true;record('Checked R again, and saw the closed box and the line in the performance.');render();});
                action('send-back',()=>{
                    if(!s.checked)return hint('Just recording R leaves B as the released version. Check and perform R first.');
                    advance(4,`R: repair-3 / c82db03 is now in ${audience}. The festival's tag still points to A.`);
                });
            }
        } else if(s.step===4) {
            panel('Which one is the festival version?','The version released now is R. If your teacher says "I\'d like the project from the festival", what do you hand over?',
                preview('R',true),`<div class="stack">${button('latest','Just tell them where it\'s released now')+button('festival','Choose the files of festival-1 / a12f401')}</div>
                <div id="issue"></div>`,3);
            action('latest',()=>hint('They look the same, but the ID of R is different. Follow the festival\'s tag.'));
            action('festival',()=>{
                $('feedback').textContent='';
                $('issue').innerHTML=`<label>Leave the next improvement in a practice issue<input type="text" id="idea" maxlength="90" placeholder="Example: check the picture of the box in the performance, too"></label>${button('log-issue','Record the idea and finish',true)}`;
                $('idea').focus();
                action('log-issue',()=>{
                    const idea=$('idea').value.trim();
                    if (!idea) return hint('What do you want to check, so that it doesn\'t happen again?');
                    advance(5,`Found festival version A. Next improvement (practice issue): ${idea}`);
                });
            });
        } else finish('You went back, and kept the history',s.private?'You checked releasing and going back inside the group. This time you decided not to publish to everyone.':'The version released now is R. The history of A and B is still there, and you found the festival version.',preview('R',true));
    }
    const exercises = {conflict,checks,release,
        ...teamExercises({$,action,button,escape,stage,panel,advance,record,hint,finish,render})};
    window.addEventListener('hashchange',()=>navigate());
    navigate();
})();
