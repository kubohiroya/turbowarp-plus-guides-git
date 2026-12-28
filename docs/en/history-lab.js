// SPDX-License-Identifier: MPL-2.0
(() => {
    const $ = id => document.getElementById(id);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    $('still').checked = motion.matches;
    motion.addEventListener('change', () => {
        $('still').checked = motion.matches;
        $('replay').disabled = motion.matches;
        stopMotion();
    });
    const chapters = ['branch','merge','conflict','clone','remote'];
    const step = (view,result,title,prompt,choices=[],pick=[]) => ({view,result,title,prompt,choices,pick});
    const local = (main,experiment,head='main',extra={}) => ({main,experiment,head,...extra});
    const copies = (rows,focus,flow) => ({rows,focus,flow});
    const split = local('E','D');
    const joined = local('M','D');
    const startMerge = ['merge','Merge the trial into the main line','git merge experiment'];
    const abort = ['abort','Stop the merge and go back','git merge --abort',0];
    const shared = 'Remote', pura = 'Pura', moko = 'Moko';
    const clone = (made=false,checked=false) => copies([
        [shared,'shared.git','AB'],[pura,'pura','AB'],[moko,'moko','AB'],
        ['New copy','practice-clone',made?'AB':'']
    ],made?'3B':'0B',made&&!checked?'0B 3B':null);
    const sync = (p,s,t,m,focus,flow) => copies([
        [pura,'main',p],[shared,'main',s],[moko,'origin/main',t],[moko,'main',m]
    ],focus,flow);
    const before = sync('AB','AB','AB','AB','0B');
    const sent = sync('ABC','ABC','AB','AB','1C','0C 1C');
    const fetched = sync('ABC','ABC','ABC','AB','2C','1C 2C');
    const diverged = sync('ABCP','ABCP','ABCP','ABCQ','3Q');
    const lessons = {
        branch:[
            step(local('B'),'The main line, main, is at B. 6 stars, gap 60. There are no unsaved changes.',
                'Where do you start the trial?','A circle is a recorded version of the project. A has 5 stars, and B has 6. You want to start from the 6 you have now. In the graph, choose the circle to start from.',[],['B']),
            step(local('B'),'You checked B. Just looking at a circle doesn\'t change where you\'re working.',
                'Try something and keep the main line','HEAD shows where you\'re working now. Make a new branch to try the gap on, and move to it.',[
                    ['edit-main','Change the gap on main','','If you record it there, the main line moves ahead. Make a trial branch first.'],
                    ['branch','Make a trial branch and switch to it','git switch -c experiment']]),
            step(local('B','B','experiment'),'Two branches point to the same B. Just making a branch doesn\'t add a commit.',
                'Change only the trial','HEAD has moved to experiment. You want to keep 6 stars and bring them a little closer. Change the gap and check how they line up.',[
                    ['wide','Set the gap to 70','','A wider gap moves the stars apart. Make it smaller than 60.'],
                    ['narrow','Set the gap to 50 and save']]),
            step(local('B','B','experiment',{work:[6,50]}),'The saved change is still in progress. main and experiment are both still at B.',
                'Record this layout','The gap between the stars went from 60 to 50. How do you keep the change in the history of the trial branch?',[
                    ['commit','Choose the change and commit','git add → git commit'],
                    ['switch-early','Go back to main first','','The unrecorded change might come along, or the switch might stop. Record the trial first.']]),
            step(local('B','D','experiment'),'D is added, and only experiment moved ahead. The parent of D is B.',
                'Did the main line change, too?','The trial is at D. Go back to the main line and see what happens to the gap.',[
                    ['main','Switch to the main line','git switch main']]),
            step(local('B','D'),'The main line is still at B. When you switch, the gap goes back to 60. D stays on the trial branch.',
                'Add notes to the main line','On the main line, don\'t move the stars. Record only the notes on the backdrop, "Evening sky".',[
                    ['note','Change only the notes file and record','background-note.txt → git commit']]),
            step(split,'E on the main line and D on the trial split from B, the parent they share.',
                'See if the trial is still there','E on the main line has notes. Switch to the trial and compare the gap and the notes.',[
                    ['switch','Switch to the trial','git switch experiment']]),
            step(local('E','D','experiment'),'HEAD is on experiment. 6 stars, gap 50. main is still at E.',
                'Now there are two futures!','Choose the circles E and D in turn. HEAD doesn\'t move when you compare what\'s in them. Can you tell that from switching branches?')
        ],
        merge:[
            step(local('B','D'),'Practice 1: main is at B. Only experiment has moved on to D.',
                'Which side receives?','This time you bring the trial\'s gap of 50 into the main line. HEAD is on main. Which branch do you move ahead?',[
                    ['reverse','Merge main into experiment','','The trial already has B in it. The one you want to move ahead is the main line.'],
                    ['ff','Fast-forward main to D','git merge --ff-only experiment']]),
            step(local('D','D'),'There was a line from B to D, so only main\'s position moved ahead. There\'s no new commit.',
                'What if the main line has moved, too?','Both branches point to D. Next, open another practice copy. In this one, the main line has new notes, too.',[
                    ['split','Open the practice copy with split branches','09-merge']]),
            step(split,'Practice 2: the main line is at E, and the trial is at D. Both moved on from B.',
                'Can you fast-forward the same way?','Try a fast-forward only merge to see if you can move to D and keep the changes in E.',[
                    ['try-ff','Try whether it can fast-forward','git merge --ff-only experiment']]),
            step(split,'It stops, because it can\'t fast-forward. There\'s no line from E to D. Both branches stay as they are.',
                'Keep both the gap and the notes','The main line has notes, and the trial has the gap. Different files were changed, so Git can combine the two this time.',[
                    startMerge,['replace','Replace the main line with D','','Then the notes from E don\'t stay in the main line. Take in both changes.']]),
            step(joined,'Now there\'s a merge commit M. 6 stars, gap 50, and the notes from the main line are there, too.',
                'Look for the two parents of M','Follow the lines to the left from M, and choose the two circles directly connected to it, in any order.',[],['D','E']),
            step(joined,'The parents of M are E and D. main moved to M, and experiment is still at D.',
                'You can see how it differs from a fast-forward!','In a fast-forward, only the branch marker moved. Here there\'s one more circle, M, which brings the two changes together.')
        ],
        conflict:[
            step(split,'This is another practice copy. The original B has 6 stars, E on the main line has 7, and D on the trial has 8. The gap is 60 in all of them.',
                'What if you change the same number?','Two people changed the number of stars in the same place. When you merge the trial into the main line, which one does Git choose?',[startMerge]),
            step({...split,conflict:true},'The counts in project.source.json are in conflict. There\'s no merge commit yet.',
                'Which one do you keep, 7 or 8?','It was 6. The main line made it 7 so it\'s easy to play, and the trial made it 8 so it\'s harder. This time the two of them talked and decided on 7.',[
                    ['eight','Take the 8 from the trial','','8 is the trial\'s idea. This time they agreed on 7, so that it\'s easier to play.'],
                    ['resolve','Make it 7 like the main line, and clear the conflict markers'],abort]),
            step({...split,work:[7,60]},'The working file now has 7. It hasn\'t been marked as resolved yet.',
                'Tell Git it\'s resolved','The conflict markers are gone, and you\'ve checked that the other lines are as you want. Tell Git which file is resolved.',[
                    ['early','Commit straight away','','You can\'t record the merge while it\'s unresolved. Mark the file first.'],
                    ['add','Mark it as resolved','git add project.source.json'],abort]),
            step({...split,work:[7,60]},'There are no unresolved files. Now you can record the merge.',
                'Record what you agreed on','The main line\'s number of stars is the same, but you need a record that the two branches were merged.',[
                    ['commit','Make the merge commit','git commit'],abort]),
            step(joined,'The parents of M are E and D. There are no conflicts left.',
                'Check the project at the end','Count the stars of M on the screen. Which one is the result they agreed on?',[
                    ['eight','8 stars, gap 60','','8 is D, the trial. Go back to how M lines up, and count again.'],
                    ['seven','7 stars, gap 60']]),
            step(joined,'You checked the merged version: 7 stars, gap 60.','You resolved the conflict!','Both changes had a reason. In a real project, too, run it to check that what you agreed on is in it.')
        ],
        clone:[
            step(clone(),'shared.git is the remote used to pass changes on. Pura and Moko each have their own copy.',
                'Make your own place to work','In a new copy, you want the files, the history so far, and the information about the remote. Which one do you use?',[
                    ['zip','Download only the project file','','With only the file, you don\'t get the history of A and B, or where to send changes.'],
                    ['clone','Clone from the remote with its history','git clone shared.git practice-clone']]),
            step(clone(true),'A and B have arrived in the new copy, too. Cloning doesn\'t add a new commit.',
                'Check where you cloned from','In the new copy, look at what\'s registered under the name origin.',[
                    ['origin','Check where it fetches from and sends to','git remote -v']]),
            step(clone(true,true),'origin is shared.git for both fetching and sending. You need separate permission to write.',
                'What if you edit only one?','All three copies are at B. Change only the new copy to 7 stars, and save it.',[
                    ['shared','Edit the remote directly','','shared.git is only for passing changes on. Use your new working copy.'],
                    ['edit','Set practice-clone to 7 stars and save']]),
            step({...clone(true,true),work:[7,60]},'Only the working file in the new copy has 7. The recorded B still has 6.',
                'Look at Moko\'s copy','In the graph, choose the circle of the latest version in Moko\'s working copy.',[],['2B']),
            step({...clone(true,true),focus:'2B',work:[7,60],workAt:'3B'},'B, which Moko opened, has 6. Only the new copy has the unrecorded 7.',
                'Did it get to the other copies?','Look at B in Pura\'s copy and on the remote, too. What happened to the edit in the new copy?',[
                    ['all','Everyone now has 7','','Look at each B. They don\'t sync by themselves.'],
                    ['alone','Only the copy where it was saved has 7']]),
            step({...clone(true,true),work:[7,60]},'The working file and the recorded version are separate.','You can tell the copies apart!','Editing alone doesn\'t get it to anyone else. Next, record it and send it through the remote.')
        ],
        remote:[
            step(before,'Start with new practice copies. Every row is at B, with 6 stars and a gap of 60.',
                'Check who you send to','You want to get a change from Pura to Moko. First, in Pura\'s copy, check where origin points.',[
                    ['origin','Check where Pura sends to','git remote -v']]),
            step(before,'origin is shared.git, for practice. Moko\'s origin/main is where the remote was when Moko last checked.',
                'Set the gap to 50 and save','First, only Pura edits. Predict which circle will move.',[
                    ['save','Set Pura\'s gap to 50 and save']]),
            step({...before,work:[6,50]},'Saving alone doesn\'t change any of the histories. Only Pura\'s copy has an unrecorded change.',
                'Make a version to send','A push sends changes you\'ve committed. What do you do?',[
                    ['early','Send it right now','git push origin main','There\'s no commit to send yet. Record the gap of 50, then send it.'],
                    ['commit','Commit Pura\'s change','git add → git commit']]),
            step(sync('ABC','AB','AB','AB','0C'),'Only Pura has C. That\'s one ahead of the remote.',
                'Get it to the remote','The remote is still at B. Which one sends Pura\'s C?',[
                    ['push','Pura pushes','git push origin main'],
                    ['fetch-early','Moko fetches','git fetch origin','C isn\'t on the remote yet. Pura sends it first.']]),
            step(sent,'main on the remote moved to C. Moko\'s two markers are still at B.',
                'Look at the new version','Moko wants to update only the information about the remote, without changing the project yet.',[
                    ['pull-early','Fetch and merge','git pull --ff-only origin main','A pull merges, too. First, fetch only the information and compare.'],
                    ['fetch','Moko fetches the information','git fetch origin']]),
            step(fetched,'Moko\'s origin/main is at C. Moko\'s main is still at B.',
                'Which version does Moko have open now?','Compare the fetched information with the project Moko really has. In the graph, choose the tip of the branch Moko is working on.',[],['3B']),
            step({...fetched,focus:'3B',flow:null},'The version Moko is working on has a gap of 60. It can fast-forward to C on the remote.',
                'Take in the change','Moko has no unsaved or unrecorded changes. Fetch, fast-forward and open the project again.',[
                    ['pull','Moko pulls','git pull --ff-only origin main']]),
            step(sync('ABC','ABC','ABC','ABC','3C','2C 3C'),'Everyone is at C. Moko\'s project now has 6 stars and a gap of 50, too.',
                'What if the two go separate ways?','From C, Pura records P and Moko records Q separately. Try the case where only Pura has sent.',[
                    ['diverge','Move on separately, and Moko fetches the information']]),
            step(diverged,'P and Q split from C. Moko knows about P on the remote, but is at Q.',
                'Can it fast-forward this time, too?','Q isn\'t a parent of P. It\'s the tip of another branch. Try with a setting that only allows fast-forwards.',[
                    ['stop','Try taking it in with a fast-forward only','git pull --ff-only origin main']]),
            step(diverged,'It stops, because it can\'t fast-forward. Both P on the remote and Q in Moko\'s copy are still there.',
                'Protect both changes','What do you do from here?',[
                    ['force','Force the remote to be overwritten','','You might lose the change in P. Don\'t overwrite it. Check how the two differ.'],
                    ['consult','Compare the diffs, and talk about how to merge']]),
            step(diverged,'You protected the remote and the version you\'re working on. P and Q aren\'t merged yet.',
                'You can tell the three steps apart!','A push sends, a fetch gets information from the remote, and a pull fetches and merges. When they split, stop and talk it over.')
        ]
    };

    let key, unit, frames, index, previous, command;
    const history = [], found = new Set();
    const graph=$('graph');
    const node = (tag,cls,text) => {
        const el=document.createElement(tag);
        el.className=cls;
        if(text)el.textContent=text;
        return el;
    };
    const versions = {
        A:[5,60,'First version'], B:[6,60,'Added one star'], C:[6,50,'Changed the gap'],
        D:[6,50,'Changed the gap in the trial'], E:[6,60,'Added notes on the backdrop'], M:[6,50,'Merged the gap and the notes'],
        P:[6,50,'Pura\'s extra record'], Q:[6,50,'Moko\'s extra record']
    };
    const counts = {D:[8,60,'The trial has 8'],E:[7,60,'The main line has 7'],M:[7,60,'The 7 they agreed on']};
    const values = id => (key==='conflict' && counts[id]) || versions[id];
    const tip = v => v.focus || v[v.head];
    const frame = () => frames[index];
    function animate(el,frames,duration=460,delay=0) {
        if(!el || $('still').checked || !el.animate)return;
        el.animate(frames,{duration,delay,easing:'ease-in-out',fill:'backwards'});
    }
    function stopMotion() {
        for(const a of document.querySelector('.panel').getAnimations({subtree:true}))a.cancel();
    }
    function preview(id,work,play) {
        const view=frame().view;
        const version=id.slice(-1);
        const [count,gap,note]=work ? [...view.work,'Not committed yet'] : values(version);
        const lane=view.rows?.[Number(id[0])];
        const owner=lane ? lane[0]+(key==='remote' && lane[0]===moko?' '+lane[1]:'')+' ' : '';
        $('source').textContent=owner+(work?'Change in progress':'Version '+version);
        $('values').textContent=`${count} stars, gap ${gap}`;
        $('note').textContent=note;
        $('sky').setAttribute('aria-label', $('values').textContent);
        $('stars').replaceChildren();
        for(let i=0;i<count;i++){
            const star=document.createElementNS('http://www.w3.org/2000/svg','use');
            star.setAttribute('href','#star');
            star.setAttribute('x',30+i*gap);
            star.setAttribute('y',55);
            $('stars').append(star);
            if(play)animate(star,[{opacity:0,transform:'translateY(-12px)'},{opacity:1,transform:'translateY(0)'}],240,55*i);
        }
        const selected=work ? 'work' : id;
        for(const button of graph.querySelectorAll('button')){
            button.setAttribute('aria-pressed',String(button.dataset.id===selected));
        }
    }
    function layout(v,paint=false) {
        const nodes={}, edges=[],labels=[], refs={};
        const add=(id,x,y,alt=false,parent)=> {
            nodes[id]={id,x,y,alt};
            if(parent)edges.push({from:parent,to:id,alt});
        };
        if (v.rows) {
            const height=288;
            v.rows.forEach(([name,branch,ids],i)=>{
                const y=i*72+36;
                if(paint){
                    const lane=node('div','lane'+(v.focus[0]===String(i)?' hot':''),name);
                    lane.style.top=y+'px';
                    lane.append(node('small','',branch));
                    graph.append(lane);
                    if(i){
                        const rule=node('div','rule');
                        rule.style.top=i*72+'px';
                        graph.append(rule);
                    }
                }
                if(!ids)labels.push(['empty',62,y,'No copy yet']);
                for(let j=0;j<ids.length;j++)add(i+ids[j],36+j*17,y,i===2&&key==='remote',j?i+ids[j-1]:null);
            });
            return {nodes,edges,labels,refs,height};
        }
        const conflict=key==='conflict', start=!v.experiment || v.experiment==='B';
        // In the fast-forward example there is only one line of ancestry.
        const linear=key==='merge' && ['B','D'].includes(v.main);
        const y=linear?122:86, lower=175, b=start?51:linear?41:34;
        add('A',start?16:11,y);
        add('B',b,y,false,'A');
        if(v.experiment==='D')add('D',linear?74:60,linear?y:lower,true,'B');
        if(['E','M'].includes(v.main))add('E',60,y,false,'B');
        if(v.main==='M'){
            add('M',81,y,false,'E');
            edges.push({from:'D',to:'M',alt:true});
        }
        refs.main=v.main;
        if(v.experiment)refs.experiment=v.experiment;
        if (!v.experiment)labels.push(['empty',51,193,'No trial branch yet']);
        if (v.conflict) {
            labels.push(['empty alert',84,137,'In conflict']);
            for(const from of ['E','D'])edges.push({from,alert:true});
        }
        for(const {id,x,y} of Object.values(nodes)){
            const value=values(id);
            const label=conflict || ['A','B'].includes(id) ? `${value[0]} stars` : {D:'gap 50',E:'Explain',M:'Both'}[id];
            if(id===refs.experiment && id==='B')continue;
            if(id==='D'){
                if(!linear)labels.push(['caption',40,y,label]);
            }else labels.push(['caption',x,y+38,label]);
        }
        return {nodes,edges,refs,labels,height:260};
    }
    function at(el,x,y) {
        el.style.left=x+'%';
        el.style.top=y+'px';
        graph.append(el);
        return el;
    }
    function trace(svg,from,to,alt,fresh,flow=false,alert=false) {
        const path=document.createElementNS(svg.namespaceURI,'path');
        const mid=flow && to.y-from.y>72 ? 875 : (from.x+to.x)*5;
        const curve=scale=>`M${from.x*10*scale} ${from.y} C${mid*scale} ${from.y} ${mid*scale} ${to.y} ${to.x*10*scale} ${to.y}`;
        path.setAttribute('d',curve(1));
        path.setAttribute('class','edge'+(alt?' alt':'')+(flow?' flow':'')+(alert?' pending':''));
        path.setAttribute('vector-effect','non-scaling-stroke');
        svg.append(path);
        if(flow){
            const packet=at(node('span','packet'),to.x,to.y);
            packet.setAttribute('aria-hidden','true');
            if(fresh){
                const scale=graph.clientWidth/1000;
                packet.style.left=packet.style.top='0';
                packet.style.margin='0';
                packet.style.offsetPath='path("'+curve(scale)+'")';
                animate(packet,[{offsetDistance:'0%',opacity:1},{offsetDistance:'100%',opacity:1}],850);
            }
        } else if(alert) {
            if(fresh)animate(path,[{opacity:0,strokeDashoffset:42},{opacity:1,strokeDashoffset:0}],700);
        } else if(fresh) {
            const len=Math.hypot(graph.clientWidth*(from.x-to.x)/100,from.y-to.y)*1.4;
            animate(path,[{strokeDasharray:String(len),strokeDashoffset:len},{strokeDasharray:String(len),strokeDashoffset:0}],540);
        }
    }
    function draw(old,play=true) {
        stopMotion();
        const v=frame().view;
        const before=old && layout(old);
        graph.replaceChildren();
        const {nodes,edges,labels,refs,height}=layout(v,true);
        graph.style.height=(height+2)+'px';
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 1000 '+height);
        svg.setAttribute('preserveAspectRatio','none');
        svg.setAttribute('aria-hidden','true');
        graph.append(svg);
        for(const {from,to,alt,alert} of edges) {
            const end=alert?{x:84,y:137}:nodes[to];
            trace(svg,nodes[from],end,alt,play&&!before?.nodes[to],false,alert);
        }
        if(v.flow){
            const [from,to]=v.flow.split(' ');
            trace(svg,nodes[from],nodes[to],true,play,true);
        }
        for(const [cls,x,y,text] of labels)at(node('div',cls,text),x,y);
        for(const {id,x,y,alt} of Object.values(nodes)){
            const name=id.slice(-1);
            const row=v.rows?.[Number(id[0])];
            const prefix=row?row[0]+' '+row[1]+' ':'';
            const [count,gap]=values(name);
            const btn=at(node('button',alt?'alt':'',name),x,y);
            btn.dataset.id=id;
            btn.setAttribute('aria-label',`${prefix}Version ${name}, ${count} stars, gap ${gap}${found.has(id)?', checked':''}`);
            btn.title=btn.getAttribute('aria-label');
            btn.onclick=()=>inspect(id);
            if(found.has(id))btn.classList.add('found');
            const oldNode=before?.nodes[id];
            if(play && oldNode && (oldNode.x!==x || oldNode.y!==y))
                animate(btn,[{left:oldNode.x+'%',top:oldNode.y+'px'},{left:x+'%',top:y+'px'}],320);
            if(play&&!oldNode)animate(btn,[{scale:.4,opacity:.15},{scale:1.12,opacity:1},{scale:1,opacity:1}],430,v.flow?530:260);
        }
        for(const [name,id] of Object.entries(refs)){
            const {x,y}=nodes[id];
            const alt=name==='experiment';
            const active=v.head===name;
            const tag=at(node('span',alt?'ref alt':'ref',(active?'HEAD → ':'')+name),x,y+(alt?50:-50));
            tag.dataset.branch=name;
            if(play) {
                const prev=before?.nodes[before.refs[name]];
                if(prev && (prev.id!==id || prev.x!==x || prev.y!==y)){
                    animate(tag,[{left:prev.x+'%',top:(prev.y+(alt?50:-50))+'px'},{left:x+'%',top:tag.style.top}],630);
                }else if(!prev || (active&&old?.head!==name)){
                    animate(tag,[{opacity:0,scale:.65},{opacity:1,scale:1}],480);
                }
            }
        }
        if(v.work){
            const owner=v.workAt||tip(v);
            const pos=v.rows?[79,nodes[owner].y]:[83,174];
            const work=at(node('button','work','Not recorded'),...pos);
            work.dataset.id='work';
            work.onclick=()=>preview(owner,true,true);
        }
        preview(tip(v),!!v.work && !v.workAt,play);
    }

    function inspect(id) {
        preview(id,false,true);
        const {pick}=frame();
        $('feedback').textContent='';
        if(!pick.length)return;
        if(!pick.includes(id)){
            $('feedback').textContent=key==='merge'?'From M, follow only one line to the left. Don\'t choose M itself, or a version two or more steps back.':
                key==='branch'?'A is the version with 5 stars. Start from B, which records 6.':
                key==='clone'?'Choose the rightmost circle in Moko\'s row.':
                'Moko\'s origin/main is the fetched information. See the version Moko is working on in the bottom row, main.';
                gitCoach.explain($('feedback'),unit);
            return;
        }
        found.add(id);
        if(found.size===pick.length)move(index+1,Array.from(found,x=>x.slice(-1)).join(' and ')+' checked');
        else {
            const btn=graph.querySelector(`[data-id="${id}"]`);
            btn.classList.add('found');
            btn.setAttribute('aria-label',btn.title+', checked');
            $('feedback').textContent=`You checked ${id}. Which one is the other parent?`;
        }
    }
    function move(next,label) {
        history.push({index,command});
        previous=frame().view;
        command=label;
        index=next;
        if(index===frames.length-1)gitLearning.simulated(unit);
        render(true);
    }
    function render(focus=false) {
        const {view,title,prompt,choices,pick,result}=frame();
        const done=index===frames.length-1;
        found.clear();
        $('back').disabled=!history.length;
        $('replay').disabled=$('still').checked;
        $('graph-title').textContent=view.rows?'Local copies and the remote':'Commit history';
        $('step').textContent=`Unit ${unit} / `+(done?'Practice finished':`Step ${index+1} / ${frames.length-1}`);
        const progress=node('progress','');
        progress.max=frames.length-1;
        progress.value=index;
        progress.setAttribute('aria-label','Finished steps');
        $('step').append(progress);
        $('task').textContent=title;
        $('prompt').textContent=prompt;
        $('face').src='talk-lessons/assets/'+(done?'moko-celebrate':'pura-explain')+'.svg';
        $('face').alt=done?'Moko':'Pura';
        $('feedback').textContent='';
        $('command').textContent=command;
        $('result').textContent=result;
        $('actions').replaceChildren();
        if(pick.length) {
            const instruction=node('button','direct','To the graph ↑');
            instruction.onclick=()=>{
                graph.querySelector('button').focus({preventScroll:true});
                graph.scrollIntoView({block:'start'});
            };
            $('actions').append(instruction);
        }
        for(const [id,label,cmd,target] of choices) {
            const button=node('button','',label);
            button.id='act-'+id;
            if(cmd)button.append(node('small','',cmd));
            button.onclick=()=>{
                if(typeof target==='string'){
                    $('feedback').textContent=target;
                gitCoach.explain($('feedback'),unit);
                    return;
                }
                move(target??index+1,cmd||label);
            };
            $('actions').append(button);
        }
        if(done) {
            const quiz=node('a','',`Take the quiz for Unit ${unit} (in Japanese)`);
            quiz.href='../progress.html#lesson-'+unit;
            const next=node('a','',`Go on to Unit ${unit+1} →`);
            next.href=gitUnits[unit].exercise;
            $('actions').append(quiz,next);
        }
        draw(previous);
        if(focus) {
            const first=pick.length?graph.querySelector('button'):$('task');
            first.focus({preventScroll:true});
            const compact=matchMedia('(max-width:860px)').matches;
            const target=compact?graph:document.querySelector('.workspace');
            if(target.getBoundingClientRect().top<0 || target.getBoundingClientRect().top>(compact?90:180))
                target.scrollIntoView({block:'start'});
        }
    }
    function start(focus=false) {
        key=chapters.includes(location.hash.slice(1))?location.hash.slice(1):'branch';
        unit=8+chapters.indexOf(key);
        frames=lessons[key];
        index=0;
        previous=null;
        history.length=0;
        command='Open the practice copy';
        gitLearning.enter(unit);
        $('help').textContent=unit<11?'main is the main line, and experiment is the trial. A branch name is attached to the version at its tip. HEAD shows the branch you\'re working on now.':
            'The rightmost circle in each row is the tip of that history. The same letter is the same version. Dotted lines show changes being passed on. origin/main is where this copy last saw main on the remote.';
        render(focus);
    }
    $('back').onclick=()=>{
        if(!history.length)return;
        previous=frame().view;
        ({index,command}=history.pop());
        render(true);
    };
    $('reset').onclick=()=>start(true);
    $('replay').onclick=()=>draw(previous);
    $('still').onchange=()=>{stopMotion();$('replay').disabled=$('still').checked;};
    window.addEventListener('hashchange',()=>start(true));
    start();
})();
