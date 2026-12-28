// SPDX-License-Identifier: MPL-2.0
// The simulated team uses fictional owners and IDs only.
function teamExercises({$, action, button, escape, stage, panel, advance, record, hint, finish, render}) {
    const repo = 'team-sea/tamatebako';
    const intro = 'Please don\'t open this box.';
    const end = 'Oh no! I opened it!';
    function select(id,label,items) {
        return `<label>${label}<select id="${id}"><option value="">Please choose</option>${items.map(([key,text])=>`<option value="${key}">${text}</option>`).join('')}</select></label>`;
    }
    function bind(s,ids) {
        for (const id of ids) {
            const field=$(id);
            field.value=s[id] || '';
            field.oninput=()=>{s[id]=field.value;};
        }
    }
    const folder = `<div class="sheet"><b>Your group's repository / private</b><code>${repo}</code></div>`;
    function home(s) {
        if(s.step===0) {
            panel('Where do you make your group\'s project?','Pura and Moko\'s group is team-sea. Your teacher said, "Practice only inside the group." Leave the original as it is, and make a new place.',
                stage('Dragon Castle',intro)+`<div class="sheet"><b>Copied from / read only</b>original/tamatebako</div>
                <p class="fine">The names and IDs are made up. When you make it from a template, a new history just for your group begins.</p>`,
                `<h3>Use this template: make a new one</h3>
                ${select('owner','Owner',[['original','original (the original author)'],['team-sea','team-sea (your group)'],['team-sky','team-sky (another group)']])}
                ${select('scope','Who can see it',[['public','Public: anyone can see it'],['private','Private: only people you allow']])}
                ${select('members','Who edits',[['all','Everyone, including other groups'],['pair','Pura and Moko']])}
                ${button('create','Make the group\'s repository',true)}`);
            bind(s,['owner','scope','members']);
            action('create',()=>{
                if(s.owner!=='team-sea')return hint('The project\'s name is the same, but the owner is different. Choose team-sea, as your teacher said.');
                if(s.scope!=='private')return hint('You don\'t have permission to show it to other people. Make it so that only the group can use it.');
                if(s.members!=='pair')return hint('Only Pura and Moko edit it.');
                advance(1,`Made ${repo} from the template, as private. Pura and Moko can edit it.`);
            });
        } else if(s.step===1) {
            panel('Check where you copy from with "Code"','Pura gets the first working copy. Changes will be sent to this repository, too. Read both the owner and the project\'s name.',
                `${folder}<h3>The group's starting version</h3><code>main 4e4648f</code><p>The script is in project.source.json, and the pictures and sounds are in assets.</p>`,
                `<h3>Where do you get it from?</h3><div class="stack">
                ${button('original','Clone original/tamatebako')}
                ${button('zip','Get just the files with the group\'s Download ZIP')}
                ${button('clone','Clone team-sea/tamatebako with its history')}</div>`);
            action('original',()=>hint('That\'s the original author\'s repository. Don\'t send anything there. Get it again from your group\'s Code.'));
            action('zip',()=>hint('Here, Download ZIP gives you just the files. Clone the group\'s repository with its history, so that the two of you can compare the history.'));
            action('clone',()=>advance(2,`Pura got main of ${repo} with its history. It also sends to the group's repository.`));
        } else if(s.step===2) {
            panel('Is it the same version as Moko\'s?','A commit ID marks a recorded version. Get it in another place for Moko. Besides the ID, check that the script and assets are there, too.',
                `${folder}<div class="sheet alt"><b>Pura's copy: 4e4648f</b>✓ project.source.json<br>✓ assets/</div>`,
                `${select('revision','The group\'s copy that Moko gets',[['old','Another branch: 83df105'],['broken','Interrupted: 4e4648f (no assets)'],['valid','main 4e4648f (script and assets)']])}
                ${button('compare','Compare the two copies',true)}`);
            bind(s,['revision']);
            action('compare',()=>{
                if(s.revision==='broken')return hint('The ID is the same, but the pictures and sounds are missing. Get it again with assets.');
                if(s.revision!=='valid')return hint('Pura\'s starting version is 4e4648f. Choose the same version from the group\'s main.');
                s.played=[0,0];
                advance(3,'Both starting versions are 4e4648f. The script and assets are there.');
            });
        } else if(s.step===3) {
            const [p,m]=s.played;
            const screen=(name,i,id)=>`<b>${name}: 4e4648f</b>${stage(i===2?'Beach1':'Dragon Castle',[`${name}: waiting to perform`,intro,end][i],i===2)}
                ${i===2?'<strong class="ok">✓ Checked to the ending</strong>':button(id,name+(i?': see the ending':': perform this copy'))}`;
            panel('Compare the first line and the ending','In Unit 16, the Princess asked Urashima not to open the box, but Urashima did. Imagine you\'ve opened the group\'s project in Plus Editor, and perform the two copies.',
                screen('Pura',p,'pura'),screen('Moko',m,'moko')+`<div class="row">${button('confirm','It\'s the same as in Unit 16',true)}</div>`);
            ['pura','moko'].forEach((id,i)=>{
                if(s.played[i]!==2)action(id,()=>{s.played[i]++;render();});
            });
            action('confirm',()=>{
                if(!s.played.every(v=>v===2))return hint('Watch both of them, from the first line to the ending on the beach.');
                advance(4,'In both copies, the Princess\'s line and the ending where the box is opened match.');
            });
        } else finish('The group\'s starting versions match','The owner you send to and the commit ID are different marks. Check both before you edit next time, too.',folder+stage('Beach1',end,true));
    }

    const cards=[
        ['Script','We want Urashima to remember the promise on the beach','Change the last two lines','Urashima says "I\'ll take it home just as it is."'],
        ['Art','We want the words and the box to match','Change the last costume','The box stays closed, with no smoke'],
        ['Directing','We want to know whether the promise comes across to the end','Perform it from the start','Check the promise at Dragon Castle and the two conditions above']
    ];
    const people=[['Pura','Pura'],['Moko','Moko'],['Teacher','Teacher']];
    const goal=`<div class="sheet"><b>The ending now</b>Urashima opens the box, and smoke comes out.</div><div class="sheet alt"><b>The goal the group decided on</b>Urashima keeps the promise and takes the box home without opening it.</div>`;
    function dependency(s,i) {
        if(i===2)return 'Check after the changes of both #1 and #2 are in';
        return i===s.order[0]?'Start from the group\'s starting version':`Start after the change of #${s.order[0]+1} is in`;
    }
    function summary(s) {
        return `<h3>${escape(s.title)}</h3>${s.order.map(i=>`<div class="sheet"><b>#${i+1} ${cards[i][0]}: ${s['person'+i]}</b>${cards[i][2]}<p class="fine">${cards[i][3]}</p><p>${dependency(s,i)}</p></div>`).join('')}`;
    }
    function issues(s) {
        if(s.step===0) {
            panel('You want to change the ending. What do you talk over?','An issue is a work note that everyone can read, about a problem or why you want to change something. Write how you want to change the beach scene.',
                stage('Beach1',end,true)+goal,
                `<label>Title<input type="text" id="title" maxlength="60" placeholder="Example: an ending where Urashima keeps the promise"></label>
                <label>Why you want to change it<input type="text" id="reason" maxlength="90" placeholder="Example: the promise to the Princess matters"></label>
                ${select('criteria','A condition for finishing that anyone can check',[['vague','It gets better'],['test','Urashima says it goes home, and there\'s no smoke from the box']])}
                ${button('submit','Record it and split it into work',true)}`);
            bind(s,['title','reason','criteria']);
            action('submit',()=>{
                if(!s.title?.trim()||!s.reason?.trim())return hint('Write what you change and why, in your own words. You don\'t need anyone\'s name.');
                if(s.criteria!=='test')return hint('"It gets better" is hard to judge. Choose a condition you can check with the words and the picture.');
                advance(1,`Issue: ${s.title} / Why the beach ending changes: ${s.reason}`);
            });
        } else if(s.step===1) {
            panel('Share out the three issues','Script and Art edit the same script. This time each person takes one role, and Directing checks both changes in a performance.',
                `<h3>${escape(s.title)}</h3>${cards.map(([name,reason,task,test],i)=>`<div class="sheet"><b>#${i+1} ${name}: ${task}</b>${reason}.<p class="fine">Finished when: ${test}</p></div>`).join('')}`,
                cards.map(([name],i)=>select('person'+i,`#${i+1} ${name}: who does it`,people)).join('')+button('assign','Decide who does what',true));
            bind(s,['person0','person1','person2']);
            action('assign',()=>{
                const chosen=cards.map((_,i)=>s['person'+i]);
                if(!chosen.every(Boolean))return hint('One issue still has nobody.');
                if(new Set(chosen).size!==3)return hint('One person has two roles. Take one each, all three of you.');
                cards.forEach(([name,reason,task,test],i)=>record(`#${i+1} ${name} (${chosen[i]}): beach / ${task}. Why: ${reason}. Finished when: ${test}.`));
                advance(2);
            });
        } else if(s.step===2) {
            panel('Is it OK to edit the same script at the same time?','Script and Art both save ending. Get the earlier change in before you start the next work.',
                goal+`<div class="sheet"><b>The same file: project.source.json</b>Script: the last Urashima.say<br>Art: the last Urashima.show</div>`,
                `${select('sequence','Order of the work',[['parallel','Script and Art edit at the same time → Directing'],['early','Directing → Art → Script'],['text','Script → Art → Directing'],['art','Art → Script → Directing']])}
                ${select('reviewer','Who checks both changes',people)}
                ${button('schedule','Record the order and who checks',true)}`);
            bind(s,['sequence','reviewer']);
            action('schedule',()=>{
                if(s.sequence==='parallel')return hint('If two people save the same file at the same time, one change may be overwritten. Decide an order.');
                if(!['text','art'].includes(s.sequence))return hint('You perform it from start to end once both the words and the costume are in.');
                if(s.reviewer!==s.person2)return hint('Ask someone other than the two who changed the script. Who has the directing role?');
                s.order=s.sequence==='text'?[0,1,2]:[1,0,2];
                for (const i of s.order) record(`#${i+1} ${dependency(s,i)}`);
                s.cursor=0;
                advance(3,`Get the earlier change before the next one: ${s.order.map(i=>'#'+(i+1)).join(' → ')} / Checked by ${s.reviewer}`);
            });
        } else if(s.step===3) {
            const text=s.cursor>0 && (s.cursor===2||s.order[0]===0);
            const open=s.cursor===0 || (s.cursor===1&&s.order[0]===0);
            panel('Work in that order, then perform it','Take over the earlier person\'s change. When both the words and the picture are in, the person checking performs it.',
                stage('Beach1',text?'I\'ll take it home just as it is.':end,open)+`<p>Order: ${s.order.map(i=>'#'+(i+1)).join(' → ')}</p>`,
                `<h3>The group's work list</h3><div class="stack">${cards.map(([name,,task],i)=>button('do'+i,'#'+(i+1)+' '+s['person'+i]+' / '+task)).join('')}</div>`);
            cards.forEach((_,i)=>{
                $('do'+i).disabled=s.order.indexOf(i)<s.cursor;
                if($('do'+i).disabled)$('do'+i).textContent='✓ '+$('do'+i).textContent;
                action('do'+i,()=>{
                    if(s.order[s.cursor]!==i)return hint(`You need the result of #${s.order[s.cursor]+1} first. Check the order of the work.`);
                    if(i===2){
                        $('viewer').innerHTML=stage('Dragon Castle',intro);
                        $('controls').innerHTML=button('show-end','Go to the ending on the beach',true);
                        $('feedback').textContent='';
                        action('show-end',()=>{
                            $('viewer').innerHTML=stage('Beach1','I\'ll take it home just as it is.');
                            $('controls').innerHTML=goal+button('accept','Check the two conditions and finish',true);
                            action('accept',()=>advance(4,`#3 ${s.reviewer} checked the promise at the start, the line about taking it home, and the box without smoke.`));
                        });
                    } else {
                        record(`#${i+1} is in. ${s.cursor?'The earlier change is kept, too.':'Handed over to the next person.'}`);
                        s.cursor++;
                        render();
                    }
                });
            });
        } else finish('The three issues are finished','You decided the order for the two people editing the same script, and who checks at the end. Now talk it over for real in your group.',summary(s));
    }
    return {home,issues};
}
