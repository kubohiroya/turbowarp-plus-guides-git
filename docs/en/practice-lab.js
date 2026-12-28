// SPDX-License-Identifier: MPL-2.0
(() => {
    const $ = id => document.getElementById(id);
    const media = name => '../story-lab/' + storyFixture.media[name].file;
    const lessons = {
        start: [1,'Prepare your first project with Git',['Copy','Save to','Open','History'],start],
        proposal: [13,'Propose a change',['Send','Branches','Explain','Propose'],proposal],
        integrate: [14,'Take in the latest proposal',['Checks','Approval','Merge','Update'],integrate],
        safety: [15,'Check before you publish',['Remote','History','Assets','Decide'],safety],
        tour: [16,'Compare The Promise of the Tamatebako',['Project','Starting version','Sample','Compare'],tour],
        lines: [18,'Change one of Otohime\'s lines and get it back',['Edit','Perform','Record','Restore'],lines],
        ending: [21,'Make another ending',['Branch','Remake','Record','Compare'],ending]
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
        gitCoach.explain($('feedback'),unit.n);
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
        $('face').alt=step===4?'Moko':'Pura';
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
        panel('Practice finished: '+title,why,scene,
            `<h3>Recorded your mock practice for Unit ${unit.n}</h3>
            <p>What you do for real is recorded separately.</p>${stack(
                `<a class="primary" href="../progress.html#lesson-${unit.n}">Take the quiz (in Japanese)</a>`,
                unit.fileCheck?`<a href="${unit.fileCheck}">Check the line and the restored history in real files (in Japanese)</a>`:'',
                `<a href="${next.exercise}">Next practice: ${next.n}. ${next.title}</a>`
            )}`);
    }
    const project = copy => `<div class="mini">
        <div class="bar">File: ${copy?'Star Collecting, for practice':'Star Collecting'}</div>
        <div class="night" aria-label="5 stars">★ ★ ★ ★ ★</div>
        <div class="info">${copy?'Practice copy / Git enabled':'Original project / SB3 file'}</div></div>`;
    function start() {
        if(step===0){
            panel('Keep the original Star Collecting','You want to keep this project and make a history somewhere else. Which one do you choose in the "File" menu of Plus Editor?',
                project(false),'<h3>File</h3>'+stack(button('save','Save Project'),button('copy','Save a Copy of the Project…')));
            on('save',()=>hint('If you only save, the current project is updated. Make a separate copy for practice.'));
            on('copy',()=>go(1));
        } else if(step===1){
            panel('Where can you save so that you get a history?','This time, practice inside this browser. Read each place to save right to the end.',
                project(false),`<div class="window"><h3>Save a Copy of the Project</h3>
                <div>Name <strong>Star Collecting, for practice</strong>
                <fieldset><legend>Save to</legend>${['SB3 file','Project folder in this browser','Project folder in this browser (Git enabled)',
                    'Project folder on this device','Project folder on this device (Git enabled)'].map((label,i)=>
                    `<label><input type="radio" name="folder" value="${i}">${label}</label>`).join('')}</fieldset>
                ${button('store','Choose where to save',true)}</div></div>`);
            $('store').disabled=true;
            for(const input of document.querySelectorAll('[name=folder]'))input.onchange=()=>{
                $('store').disabled=false;
                $('store').textContent=['Save SB3 File…','Save in This Browser…','Save in This Browser…','Save on This Device…','Save on This Device…'][input.value];
            };
            on('store',()=>{
                const dest=document.querySelector('[name=folder]:checked').value;
                if(dest==='4')return hint('You can use Git on your device, too. Here, try the one in this browser.');
                if(dest!=='2')return hint('This time we want to get the history ready as we save. Look for the one that says "Git enabled".');
                go(2);
            });
        } else if(step===2){
            if(state.original){
                panel('The original project is open now','The copy is already saved. In this practice you can go back to that choice. This time, go on working in the copy.',
                    project(false),sheet('Saved copy','Star Collecting, for practice / Git enabled',true)+button('retry','Choose again which project to work on',true));
                on('retry',()=>{state.original=false;render();});
                return;
            }
            panel('Which one do you go on editing?','There are two projects. Leave the original as it is, and open the one where you can make a history.',
                project(false)+sheet('The project you saved','Star Collecting, for practice / Git enabled',true),
                `<div class="window"><h3>Project copy saved</h3><div><strong>Which project would you like to continue editing?</strong> ${stack(button('original','Keep editing the original'),button('open','Open the saved copy',true))}</div></div>`);
            on('original',()=>{state.original=true;render();});
            on('open',()=>go(3));
        } else if(step===3){
            const history=sheet('Git history / main','There are no commits yet.');
            panel('Look at the history of the copy','Open "Git history" in "Local Git". You\'ve only saved. Has the first record been made?',
                project(true)+(state.history?history:''),
                state.history?stack(button('one','I saved, so there\'s 1'),button('zero','It\'s ready, but there are still 0')):
                    '<h3>Local Git</h3>'+button('history','Git history',true));
            if(!state.history)on('history',()=>{state.history=true;render();});
            else {
                on('one',()=>hint('Saving a copy and committing are different steps. Look at the history.'));
                on('zero',()=>go(4));
            }
        } else finish('Git is ready!','The original project and the copy are separate. Next, let\'s compare saving and committing.',project(true)+sheet('Git history','main / 0 commits'));
    }

    const goalStars = () => sheet('Group discussion #3','The stars don\'t reach the goal. Keep the gap and add one more.');
    const patchStars = '<div class="diff"><del>− ★ ★ ★ ★ ★ 5 stars</del><ins>+ ★ ★ ★ ★ ★ ★ 6 stars</ins>Gap 60 (no change)</div>';
    function proposal(){
        if(step===0){
            panel('Show your change to your friends','A pull request (PR) is a place where you put a proposal together and talk about it. You\'ve made commit B on your own branch, stars. How can your friends see it, too?',
                goalStars()+sheet('Your device: stars','B Added one star',true)+sheet('The group\'s remote: main','A 5 stars'),
                stack(button('local','Save again on your device'),button('push','Send stars to the group\'s remote')));
            on('local',()=>hint('Just saving doesn\'t get it to your friends. Send your working branch.'));
            on('push',()=>go(1));
        } else if(step===1){
            panel('Which one takes in the changes?','The group\'s main line is main, and the trial is stars. Propose the trial to the main line. The arrow points to the side that receives it.',
                sheet('The group\'s remote','main A ★★★★★<br>stars B ★★★★★★',true)+'<h3 id="direction"></h3>',
                `<label>Branch that sends changes (head)<select id="head"><option>main</option><option>stars</option></select></label>
                <label>Branch that receives them (base)<select id="base"><option>stars</option><option>main</option></select></label>${button('compare','Check the diff',true)}`);
            const direction=()=>$('direction').textContent=$('head').value+' → '+$('base').value;
            $('head').onchange=$('base').onchange=direction;
            direction();
            on('compare',()=>{
                if($('head').value===$('base').value)return hint('Those are the same branch. Choose a different one.');
                if($('head').value!=='stars')return hint('That\'s the wrong way round. Put the main line, which receives the changes, on the right.');
                go(2);
            });
        } else if(step===2){
            panel('Put together the PR\'s description','Choose the number of the discussion, what you really changed, and steps your friends can try.',goalStars()+patchStars,
                `<label>Title<select id="subject"><option>Fixed it</option><option>#3 Use 6 stars so they reach the goal</option></select></label>
                <label>What changed<select id="change"><option>Made the gap wider</option><option>Changed only the count, from 5 to 6</option></select></label>
                <label>How to check<select id="how"><option>Please have a look</option><option>Press G and check that the 6th star reaches the goal</option></select></label>${button('draft','Preview the proposal',true)}`);
            on('draft',()=>{
                if(!$('subject').selectedIndex)return hint('Which discussion does it answer? Put in the number and the purpose.');
                if(!$('change').selectedIndex)return hint('The gap is still 60. Read the diff again.');
                if(!$('how').selectedIndex)return hint('Choose steps that tell even someone new which key to press and what should happen.');
                state.draft=['subject','change','how'].map(id=>$(id).value).join('\n');
                go(3);
            });
        } else if(step===3){
            panel('Make the proposal and talk about it','In this group, someone else looks at it before it\'s taken in.',sheet('stars B → main A','Proposed change',true)+'<pre id="draft-text"></pre>',
                stack(button('skip','Take it into main straight away'),button('create-pr','Create the PR and ask for a review')));
            $('draft-text').textContent=state.draft;
            on('skip',()=>hint('Proposing and merging are separate steps. Call a reviewer first.'));
            on('create-pr',()=>go(4));
        } else finish('You sent a proposal','When you\'ve only created the PR, the main line still has 5. Next, look at what the reviewer says and at the checks.',sheet('Mock PR #4, waiting for review','stars B → main A<br>Group discussion #3',true)+patchStars);
    }
    function integrate(){
        const status=(version,test,review)=>sheet('Mock PR #4: stars → main','Proposed version: '+version+'<br>Automatic checks: '+test+'<br>Review: '+review,true)+patchStars;
        if(step===0){
            panel('Read the checks before you take it in','The group\'s rule is "the checks pass on the latest version, and someone else approves it". A proposal to add a star has arrived.',
                status('B','Failed: the goal still needs 5 stars','B approved'),
                stack(button('force','It\'s approved, so merge it'),button('fix','Ask the author to fix the goal check')));
            on('force',()=>hint('The checks have failed. The number of stars doesn\'t match the goal check.'));
            on('fix',()=>go(1));
        } else if(step===1){
            panel('A fix has arrived','The author fixed the goal check and sent a new version, C. Which version was approved?',
                status('C','Passed on C','B approved')+sheet('Added diff','Goal check: 5 stars → 6 stars'),
                stack(button('old','Go ahead with the earlier approval'),button('review','Play C and ask for another review')));
            on('old',()=>hint('There\'s a change after B, which was approved. Have the latest C checked, too.'));
            on('review',()=>go(2));
        } else if(step===2){
            panel('Take in the latest version','The reviewer pressed G, collected 6 stars and reached the goal, too. Bring it into the group\'s main line.',
                status('C','Passed on C','C approved')+sheet('Main line: main A','5 stars, and the goal check is 5'),
                stack(button('close-pr','Close the PR without merging'),button('merge','Merge the checked C into main')));
            on('close-pr',()=>hint('If you only close it, the change doesn\'t get into the main line.'));
            on('merge',()=>go(3));
        } else if(step===3){
            panel('Has it reached your device, too?','The group\'s main now has the merged version M. You\'re on main with no unsaved changes.',
                sheet('Remote: main M','★★★★★★ goal at 6 stars',true)+sheet('Your device: main '+(state.updated?'M':'A'),state.updated?'★★★★★★ goal at 6 stars':'★★★★★ goal at 5 stars'),
                stack(button('pull','Update main on your device'),button('test','Try it with the G key')));
            on('pull',()=>{state.updated=true;render();});
            on('test',()=>state.updated?go(4):hint('You reached the goal at 5 stars. Your device is still at A. Take in the changes from the remote.'));
        } else finish('Your device now matches the main line','You checked the tests and the approval on the same version, and updated main on your device after the merge.',sheet('The remote and your device are both at M','★★★★★★ Goal at 6 stars!',true));
    }

    function safety() {
        if(step===0){
            panel('Who can see it with these settings?','Your teacher said, "Only check this inside your own group." Choose the made-up practice remote and the author information you\'re allowed to share.',
                sheet('What your teacher said','The group\'s repository: team-sea/stars<br>May be shared with the group only. Not approved for the public.')+
                sheet('Author information you may share','Pura practice@example.invalid',true),
                `<label>Remote and permissions<select id="repo"><option value="">Choose one</option><option value="other">Original: original/stars (read only)</option><option value="team">Group: team-sea/stars (can edit)</option></select></label>
                <label>Who can see it<select id="access"><option value="">Choose one</option><option value="public">Public to everyone</option><option value="team">Only group members who are allowed</option></select></label>
                <label>Author name and email in commits<select id="author"><option value="">Choose one</option><option value="real">Personal name and contact details</option><option value="dummy">Pura practice@example.invalid</option></select></label>${button('check','Check the settings',true)}`);
            on('check',()=>{
                if($('repo').value!=='team')return hint('You can\'t send to the original, which is read only. Check the owner and your write permission.');
                if($('access').value!=='team')return hint('You\'re allowed to show it to the group only. Avoid settings that show it to everyone.');
                if($('author').value!=='dummy')return hint('Commits keep the author\'s information. Choose the name and email for this practice.');
                go(1);
            });
        } else if(step===1){
            panel('Is it safe once it\'s gone from the list?','Both are practice dummies. Add both names to .gitignore, then look for files that Git already tracks.',
                sheet('tracked-dummy.txt','Recorded in the earlier version A')+sheet('untracked-dummy.txt','Not recorded yet',true)+
                (state.ignored?'<pre>.gitignore\ntracked-dummy.txt\nuntracked-dummy.txt</pre>':''),
                !state.ignored?button('ignore','Add both to .gitignore',true):
                !state.past?stack('<p>The untracked file is gone from the list. Which file is still tracked?</p>',button('none','Neither is tracked'),button('tracked','tracked-dummy.txt')):
                '<pre>Version A: tracked-dummy.txt\nDUMMY_NOT_A_SECRET</pre>'+stack(button('erase','If I delete it from the latest version, the old versions are safe, too'),button('stop','If it were real, I\'d stop sending and talk to the administrator')));
            if(!state.ignored)on('ignore',()=>{state.ignored=true;render();});
            else if(!state.past){
                on('none',()=>hint('.gitignore doesn\'t work on files that are already tracked. Which one is in version A?'));
                on('tracked',()=>{state.past=true;render();});
            } else {
                on('erase',()=>hint('You can still read it in the old version A. If it\'s a real key, talk to the administrator and have it revoked and reissued.'));
                on('stop',()=>go(2));
            }
        } else if(step===2){
            panel('Check the conditions for the assets','You borrowed the backdrop on the condition that you show the author\'s name. Compare the practice description with what you\'re giving out, and choose what\'s missing.',
                sheet('README / Backdrop "Sea of Stars"','Author: Moko<br>When you share it, write the name of the work and the author.')+
                sheet('NOTICE / What it says now','Backdrop "Sea of Stars"',true),
                stack(button('size','Add the size of the picture'),button('credit','Add the author, Moko')));
            on('size',()=>hint('You promised to include the author\'s name. Read the README once more.'));
            on('credit',()=>go(3));
        } else if(step===3){
            panel('Decide whether to publish','You\'ve added the author\'s name, and checked that what\'s in the history is a dummy. What do you need before you share it outside the group?',
                sheet('Checked','✓ Author information for practice<br>✓ Checked the dummy in the history<br>✓ Backdrop "Sea of Stars", author: Moko',true)+sheet('Who you\'re allowed to share with','Group members only'),
                stack(button('publish','The checks are done, so publish it'),button('hold','There\'s no permission to show it outside the group, so don\'t publish')));
            on('publish',()=>hint('Permission to publish is separate from passing the checks. Keep to the limits your teacher set.'));
            on('hold',()=>go(4));
        } else finish('You decided not to publish','You checked both what\'s in the saved versions and who you may show them to.',sheet('Record of the decision','Publishing outside the group is on hold, because there\'s no permission to publish.',true));
    }

    const before='Please don\'t open this box.', after='Please don\'t open this tamatebako.';
    const reply='I won\'t. I promise.';
    const opening='But I wonder what\'s inside.', promise='I want to know what\'s inside, but I promised.';
    const regret='Oh no! I opened it!', keep='I\'ll take it home just as it is.';
    function scene(frame,version={}) {
        const castle=frame<2;
        const open=frame===3 && !version.closed;
        const speech=[version.intro||before,reply,version.thought||opening,version.last||regret][frame];
        const where=castle?'Dragon Palace':'Beach';
        const actor=frame===0?'Otohime':'Urashima';
        return `<span class="tag">${where} / ${castle?'welcome':'ending'}</span>
        <div class="stage">
        <img class="bg" src="${media(castle?'Dragon Castle':'Beach1')}" alt="${where}">
        ${castle?`<img class="princess" src="${media('Princess')}" alt="Otohime">`:''}
        <img class="person" src="${media(open?'Urashima-open-3':'Urashima-box-1')}" alt="${open?'Opens the box and smoke comes out':'Holds the closed box'}">
        <span class="balloon"><b>${actor}</b> ${speech}</span></div>`;
    }
    const example={thought:promise,last:keep,closed:true};
    function show(label,version,done,details=''){
        const i=state.frame||0;
        panel(label,'Go through the lines and watch where the backdrop, the speaker and the box change.',
            scene(i,version),`<h3>Performance ${i+1} / 4</h3>${details}
            <div class="frames">${['Request','Reply','Wondering','Ending'].map((name,j)=>`<span${j===i?' class="now"':''}>${name}</span>`).join('')}</div>
            ${stack(button('forward',i===3?'I\'ve seen the ending':'Next line',true),i?button('previous','Previous line'):'')}`);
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
            panel('Which project do you remake?','You learn how to do things in Pura and Moko\'s course, and remake a kamishibai for practice. Choose the project to perform first.',
                scene(0),stack(button('course','Pura and Moko\'s Git Course, for the course'),button('story','The Promise of the Tamatebako, starting version')));
            on('course',()=>hint('That\'s the course where you learn how to do things. Open the practice project with Otohime and Urashima.'));
            on('story',()=>go(1));
        } else if(step===1 && !state.watched){
            show('Hear the promise in the starting version',{},()=>{state.watched=true;render();});
        } else if(step===1){
            panel('Record the first scene','What you just saw is the starting version. Remember the first line, and what Urashima did later.',
                scene(3),stack(button('beach','On the beach, Urashima asked, "Don\'t open it"'),button('castle','At the Dragon Palace, Otohime asked, "Don\'t open it"'),button('replay','Perform the starting version again')));
            on('beach',()=>hint('The beach is the last scene. Look at the first scene again.'));
            on('castle',()=>go(2));
            on('replay',()=>{state.watched=false;render();});
        } else if(step===2){
            show('Look for the difference in the finished sample',example,()=>go(3),'<p>In the starting version, the box was opened on the beach. What happens this time?</p>');
        } else if(step===3){
            panel('What do you change to get the sample?','Compare the last line and picture of the starting version and the finished sample. Both started with the scene of the promise.',
                compare('Starting version','Finished sample'),stack(button('words','Change only the line on the beach'),button('both','Change the line on the beach and the box costume'),button('again','Perform the sample again')));
            on('words',()=>hint('If you change only the words, the box is opened even though the line says it\'s taken home.'));
            on('both',()=>go(4));
            on('again',()=>go(2));
        } else finish('You can tell the two endings apart','The promise at the Dragon Palace is the same. To keep the box closed on the beach, the line and the costume have to match.',compare('Starting version','Finished sample'));
    }

    const changed={intro:after};
    const tracks=(source,copy)=>sheet('Original project / lines',source)+sheet('Another working copy / lines',copy,true);
    function lines(){
        if(step===0){
            panel('Change only Otohime\'s line','You\'re on the practice branch lines. Make the line the same as the sample, so that even people hearing it for the first time know the name of the box.',
                scene(0)+sheet('Sample of the change',after,true),
                `<small>Stage / Embedded script / welcome</small>
                <label>Otohime's line<input type="text" id="line" maxlength="45" autocomplete="off" value="${before}"></label>
                <p>Urashima: ${reply}</p>${stack(button('fill','Type in the sample'),button('save-line','Save and perform',true))}`);
            on('fill',()=>{ $('line').value=after; $('line').focus(); });
            on('save-line',()=>{
                if($('line').value.trim()!==after)return hint('Compare with the sample: the name tamatebako, and the punctuation, too. You can also use "Type in the sample".');
                go(1);
            });
        } else if(step===1){
            show('Perform the changed project',changed,()=>go(2),'<p>Are Urashima\'s reply and the smoke at the end still the same?</p>');
        } else if(step===2 && !state.staged){
            panel('But I only changed one line?','When you save, the length of the script and a value that checks its content change by themselves. Which differences do you keep in the project\'s record?',
                `<h3>project.source.json</h3><div class="diff"><del>− ${before}</del><ins>+ ${after}</ins></div><p>Urashima: ${reply} (no change)</p>`,
                `<fieldset><legend>What to put in the record</legend>
                <label><input id="source" type="checkbox">Otohime's line</label>
                <label><input id="meta" type="checkbox">Bytes and integrity data of the script</label>
                <label><input id="layout" type="checkbox">Screen settings on this device</label>
                </fieldset>${button('stage-line','Check what to record',true)}`);
            on('stage-line',()=>{
                if($('layout').checked)return hint('Screen settings belong to each device. Don\'t put them in the project.');
                if(!$('source').checked || !$('meta').checked)return hint('The line and the data that\'s updated by itself are in the same project file. Choose both.');
                state.staged=true; render();
            });
        } else if(step===2){
            panel('Why did you change it?','Choose a record that tells you the reason when you read it later. After recording, you make another working copy.',
                sheet('lines / Changes from A',after)+sheet('File to record','project.source.json',true),
                stack(button('vague','Commit "Fixed it"'),button('commit','Commit "Tell the name of the box to people hearing it for the first time"')));
            on('vague',()=>hint('Make sure someone who reads it later can tell why you changed it.'));
            on('commit',()=>go(3));
        } else if(step===3 && !state.restored){
            panel('Put back the original line in the copy only','You made a copy from B, where you recorded the change. Protect the original project, and add a record to the copy that goes back to the content of A.',
                tracks('A → B "This tamatebako…"','A → B "This tamatebako…"'),
                stack(button('restore-source','Restore the original project to A'),button('view','Open A in the copy and look'),button('restore','Choose A in the copy\'s history, then "Restore This Version…"',true)));
            on('restore-source',()=>hint('Leave the original B as it is. The one you work on now is the other copy.'));
            on('view',()=>hint('Just looking doesn\'t add to the copy\'s history. Add a record that puts the content back.'));
            on('restore',()=>{state.restored=true;render();});
        } else if(step===3){
            panel('Is the record of B still there?','Restoring added a new record, R. Open both the original and the copy, and check what Otohime says in each.',
                tracks('A → B','A → B → R')+(state.version ?
                    '<h3>'+(state.version==='source'?'Original project: B':'Restored copy: R')+'</h3>'+scene(0,state.version==='source'?changed:{}) :
                    '<p>Choose "See the original project, B" or "See the restored version R of the copy".</p>'),
                stack(button('source-b','See the original project, B'),button('copy-r','See the restored version R of the copy'),button('verify','Checked: "tamatebako" in the original, "box" in the copy',true)));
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
                if(!state.source || !state.copy)return hint('Choose B and R one at a time, and see how the speech bubbles differ.');
                go(4);
            });
        } else finish('You protected the original and restored a copy','The content of R in the copy is the same as A. The change in B and its reason are still in both histories.',tracks('A → B "This tamatebako…"','A → B → R "this box…"'));
    }

    function ending(){
        const branches=`<div class="branches"><span>main A</span> <span>ending-keep ${step===3?'B':'A'}</span></div>`;
        const goal=sheet('The group\'s Issue #1 / Beach','He remembers the promise and takes the box home without opening it. No smoke.',true);
        if(step===0){
            panel('Keep the main line and try something','On main, at the starting version A, the box is opened. How do you try another ending and keep the current version?',
                scene(3)+goal, sheet('Current branch: main','A / '+storyFixture.start.slice(0,7))+
                stack(button('direct','Rewrite the ending on main'),button('fork','Make ending-keep from A and switch to it')));
            on('direct',()=>hint('To leave the main line as it is, make a trial branch before you edit.'));
            on('fork',()=>go(1));
        } else if(step===1 && !state.playing){
            panel('Match the lines and the costume','You\'re working on ending-keep. When you choose an option, the last picture changes. Decide the two lines on the beach and the costume, then perform it all the way through.',
                branches+'<div id="preview"></div>'+goal,
                `<label>① The line where he wonders on the beach<select id="thought"><option>${opening}</option><option>${promise}</option></select></label>
                <label>② The last costume<select id="skin"><option>Opens the box: Urashima-open-3</option><option>Holds the box: Urashima-box-1</option></select></label>
                <label>③ The last line<select id="last"><option>${regret}</option><option>${keep}</option></select></label>
                ${button('play','Save the trial and perform',true)}`);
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
            show('Check how the trial plays',state.edit,()=>{
                const edit=state.edit;
                state.playing=false;
                if(edit.thought!==promise)state.reason='Choose the line where he remembers the promise on the beach.';
                else if(!edit.closed)state.reason='The box was open and smoke came out. Use the costume where he holds the closed box.';
                else if(edit.last!==keep)state.reason='The box is closed now. Choose a last line that shows he\'s taking it home.';
                else return go(2);
                render();
            },goal);
        } else if(step===2){
            panel('Where do you record the trial?','You\'ve checked that the performance meets the conditions in Issue #1. Record where you worked and which discussion it answers.',
                branches+scene(3,state.edit),goal+stack(button('switch','Switch to main without recording'),button('record','Record "#1 Keep the promise and take it home" on ending-keep',true)));
            on('switch',()=>hint('The trial isn\'t committed yet. Record your changes before you switch.'));
            on('record',()=>go(3));
        } else if(step===3 && state.showing){
            const original=state.showing==='main';
            show(original?'Performance of the main line, main':'Performance of the trial, ending-keep',original?{}:state.edit,()=>{
                state[state.showing]=true;
                state.showing=null;
                render();
            });
        } else if(step===3){
            panel('Switch branches and compare','The maker switches branches, then performs. Check both B on the trial and A on the main line.',
                branches+'<h3>Current branch: '+(state.current==='main'?'main':'ending-keep')+'</h3>'+scene(3,state.current==='main'?{}:state.edit),
                stack(button('play-branch','Perform ending-keep'+(state.trial?' ✓':'')),
                    button('play-main','Perform main'+(state.main?' ✓':'')),
                    button('finish','In the main line, smoke comes out. In the trial, the box is closed',true)));
            for(const [id,name] of [['play-main','main'],['play-branch','trial']]){
                on(id,()=>{state.current=state.showing=name;render();});
            }
            on('finish',()=>{
                if(!state.main||!state.trial)return hint('Perform each of the two branches to the end.');
                go(4);
            });
        } else finish('Now you have two endings','The maker can switch between the main line and the trial. To let the audience choose along the way, the script needs choices and where they lead.',compare('main A','ending-keep B'));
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
        document.title=title+' | Pura and Moko\'s Git Course';
        $('credits').hidden=n<16;
        $('real').hidden=!unit.fileCheck;
        render(false);
        window.scrollTo(0,0);
    }
    $('princess').href=storyFixture.media.Princess.source;
    on('reset',enter);
    window.addEventListener('hashchange',enter);
    enter();
})();
