// SPDX-License-Identifier: MPL-2.0
'use strict';
const $ = id => document.getElementById(id);
const stages = ['save', 'diff', 'commit', 'history', 'run', 'restore'];
const oldUnit = new URLSearchParams(location.search).get('unit');
const oldRoutes = {'3#commit':'diff', '5#restore':'history', '6#restore':'run'};
if (Object.hasOwn(oldRoutes,oldUnit+location.hash)) {
    history.replaceState(null,'',location.pathname+'#'+oldRoutes[oldUnit+location.hash]);
}
const A = [5, 60], B = [6, 60], C = [6, 50];
let stage;

function show(...rows) {
    $('board').replaceChildren();
    for (const [name, [count, gap]] of rows) {
        const line = document.createElement('div');
        line.className = 'strip';
        const title = document.createElement('b');
        title.textContent = name;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 350 48');
        svg.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < count; i++) {
            const star = document.createElementNS(svg.namespaceURI, 'path');
            star.setAttribute('transform', 'translate(' + (25 + gap * i) + ' 24)');
            star.setAttribute('d', 'M0 -20 6 -7 20 -6 10 4 13 18 0 11 -13 18 -10 4 -20 -6 -6 -7Z');
            star.setAttribute('fill', '#ffce44');
            star.setAttribute('stroke', '#945208');
            svg.append(star);
        }
        const value = document.createElement('span');
        value.textContent = `${count} stars, gap ${gap}`;
        line.append(title, svg, value);
        $('board').append(line);
    }
}

function explain(message, good = false) {
    const face = new Image();
    face.src = 'talk-lessons/assets/' + (good ? 'moko-celebrate' : 'pura-explain') + '.svg';
    face.alt = good ? 'You did it!' : 'Pura\'s hint';
    $('feedback').classList.toggle('good', good);
    $('feedback').replaceChildren(face, document.createTextNode(message));
    if(!good)gitCoach.explain($('feedback'),practiceUnit(stage));
    $('feedback').scrollIntoView({block: 'nearest'});
}

function ask(question, choices, focus = true) {
    $('question').textContent = question;
    $('feedback').replaceChildren();
    $('actions').replaceChildren();
    for (const [label, action] of choices) {
        const button = document.createElement('button');
        button.textContent = label;
        button.onclick = () => typeof action === 'function' ? action(button) : explain(action);
        $('actions').append(button);
    }
    if (focus) $('question').focus();
}

function progress() {
    const count = stages.filter(key => gitLearning.get(practiceUnit(key)).sim).length;
    $('progress').textContent = `Mock practice for Units 2–7: ${count} of ${stages.length} finished`;
}

function done(summary, reason) {
    gitLearning.simulated(practiceUnit(stage));
    progress();
    ask(summary, []);
    explain(reason, true);
    const link = document.createElement('a');
    link.className = 'next';
    const n = practiceUnit(stage);
    link.href = gitUnits[n].exercise;
    link.textContent = `Go on to Unit ${n+1} →`;
    const quiz = document.createElement('a');
    quiz.href = '../progress.html#lesson-'+n;
    quiz.textContent = 'Take the quiz (in Japanese)';
    $('actions').append(quiz,link);
    if (n===7) {
        const practice = document.createElement('a');
        practice.href = '#practice';
        practice.textContent = 'Try it in a real project ↓';
        $('actions').append(practice);
    }
}

function save(focus) {
    show(['Editing', B], ['Original file', A], ['History A', A]);
    const actions = [
        ['Save', 'The original file changes to 6 stars. To keep it at 5, you need another place to save.'],
        ['Save a copy', () => {
            show(['Original file', A], ['Copy', B], ['Original history A', A]);
            ask('After saving a copy, you want to go on editing the original. Which one do you keep open?', [
                ['Copy', 'If you choose the copy, your next save goes to the copy, too. For now, go on in the original project.'],
                ['Original', () => {
                    ask('You used "Save" in the original with 6 stars. What about the original\'s Git history?', [
                        ['It gains a version with 6 stars', 'Saving changed the file. The step that adds to the history is committing.'],
                        ['It still has the version with 5 stars', () => done('You can tell where you save from the history.', 'Whether you save a copy under another name or save to the original file, A stays the last entry in the history until you commit.')],
                        ['The version with 5 stars disappears', 'Even if you save over the file, the versions you\'ve committed stay.']
                    ]);
                    show(['Original file', B], ['Copy', B], ['Original history A', A]);
                }]
            ]);
        }],
        ['Commit', 'You can only record changes you\'ve saved. The 6 stars you\'re editing aren\'t in the file yet, and this doesn\'t make another file, either.']
    ];
    ask('You changed 5 stars to 6. How do you keep the original file at 5 and keep the 6 under another name?', actions, focus);
}

function codePanel(text) {
    const code=document.createElement('pre');
    code.textContent=text;
    $('board').append(code);
}

function diff(focus) {
    show(['Record A',A],['Saved project',C]);
    ask('You were asked to keep the gap and add one star. Check the saved code.',[
        ['Compare the titles','The code can change even when the title is the same.'],
        ['Open the diff from A',()=>{
            codePanel('− set the number of stars to 5\n+ set the number of stars to 6\n− set the gap to 60\n+ set the gap to 50');
            ask('− is the line before, + is the line now. Which change wasn\'t planned?',[
                ['5 → 6','Adding a star is what you were asked to do.'],
                ['60 → 50',()=>{
                    ask('How will they line up if you take back only the change to the gap?',[
                        ['5 stars, gap 60','Keep the change to the count.'],
                        ['6 stars, gap 60',()=>{
                            show(['Record A',A],['Fixed project',B]);
                            codePanel('− set the number of stars to 5\n+ set the number of stars to 6\n  set the gap to 60');
                            done('Now the diff is only the count.','The stars reach further to the right. The gap is still 60, and only the count changed. You haven\'t committed yet.');
                        }]
                    ]);
                }]
            ]);
        }]
    ],focus);
}

function historyLab(focus) {
    const entries=[['A','Line up stars',A],['B','Add one to reach the goal',B],['C','Make the gap smaller',C]];
    const visited=new Set();
    function inspect(i){
        const [id,title,values]=entries[i];
        visited.add(id);
        show(['Looking at '+id,values],['Now at C',C]);
        codePanel(`${id}: ${title}\nset the number of stars to ${values[0]}\nset the gap to ${values[1]}`);
        const links=entries.map(([key,reason],j)=>[(visited.has(key)?'✓ ':'')+key+' '+reason,()=>inspect(j)]);
        ask('Open yesterday\'s B and today\'s C in turn, and report which command changed.',[
            ...links, ['The number of stars changed','The count is what changed from A to B. Read the counts in B and C, too.'],
            ['The gap went from 60 to 50',()=>{
                if(!visited.has('B')||!visited.has('C'))return explain('Open the code of both B and C to check.');
                show(['Yesterday: B',B],['Today: C',C]);
                done('You found the command that changed.','B and C both have 6 stars. Reading old code leaves your current project at C.');
            }]
        ],visited.size>1||focus);
    }
    inspect(0);
}

function run(focus) {
    show(['Working on C',C]);
    ask('In the saved practice copy, try yesterday\'s B, then go back to it. At first, only look.',[
        ['Restore This Version…','Check in a separate player first. Don\'t change the current project yet.'],
        ['Open B in a separate player',()=>{
            show(['Player B (stopped)',[0,60]],['Working on C',C]);
            ask('A separate player is open. Try the G key.',[
                ['Run with the G key',()=>{
                    show(['Player B',B],['Working on C',C]);
                    $('board').firstChild.classList.add('running');
                    ask('The player reaches further to the right. What about your project just after you close it?',[
                        ['It switches to B','Just looking doesn\'t change C, which you\'re working on.'],
                        ['It closes, still at C',()=>{
                            show(['Working on C',C],['Version to go back to: B',B]);
                            ask('Now put the gap back to 60. There are no changes in progress, and you restore in the practice copy.',[
                                ['Open B once more','Just opening it doesn\'t change the gap.'],
                                ['Choose B, then "Restore This Version…"',()=>{
                                    show(['C before restoring',C],['R after restoring',B]);
                                    done('You used running and restoring for the right things.','While you tried it in the separate player, your project stayed at C. Now that you\'ve restored, the gap is 60, the same as B, and there\'s a new record, R.');
                                }]
                            ]);
                        }]
                    ]);
                }]
            ]);
        }]
    ],focus);
}

function commit(focus) {
    let compared = false, tested = false;
    show(['Saved project', B], ['History A', A]);
    const mark = button => {
        button.disabled = true;
        button.textContent = '✓ ' + button.textContent;
    };
    const compare = () => {
        ask('Compare the code that lines up the stars. What changed?', [
            ['Only the gap', 'The gap is 60 in both. Line up the left ends and compare the number of stars.'],
            ['Only the count', () => { compared = true; ready(); }],
            ['Both', 'There\'s a new star on the right, but did the gap between neighboring stars change?']
        ]);
    };
    const run = () => {
        show(['Result of running with the G key', B], ['History A', A]);
        ask('Read the result. How did the stars line up?', [
            ['5 stars, gap 60', 'That\'s the earlier version, A. Count the stars in the result above.'],
            ['6 stars, gap 50', 'The count is right. Look at the gap between the stars again, too.'],
            ['6 stars, gap 60', () => { tested = true; ready(); }]
        ]);
    };
    function ready(move = true) {
        show(['Saved project', B], ['History A', A]);
        ask('Check the saved changes, and make a record that tells why you added a star.', [
            ['See the diff', compare], ['Try it with the G key', run],
            ['Commit', () => {
                if (!compared || !tested) {
                    explain('In this practice, ' + (!compared && !tested ? 'check the diff and the result in any order you like.' :
                        !tested ? 'you\'ve checked the diff. Try the G key, too.' : 'you\'ve checked the result. Look at the saved diff, too.'));
                    return;
                }
                codePanel('Saved changes\n① Number of stars 5 → 6\n② Color of the backdrop: day → night (another trial)');
                ask('The backdrop trial was saved, too. To keep only the star change together, what do you put in the record?',[
                    ['Record ① and ② together','The backdrop trial has a different reason. Leave it out of this record.'],
                    ['Choose only ①, the number of stars', message]
                ]);
            }]
        ], move);
        if (compared) mark($('actions').children[0]);
        if (tested) mark($('actions').children[1]);
        if (compared || tested) explain(compared && tested ? 'The diff of the count matches the result. Go on to the record.' :
            compared ? 'Only the count changed. Next, run it.' : 'There are 6, as planned. Next, check the diff.', true);
    }
    function message(){
        show(['Changes to record',B],['History A',A]);
        codePanel('Chosen: number of stars 5 → 6\nLeft for next time: color of the backdrop');
        ask('You added a star to reach the goal. Which record tells you the reason when you read it later?', [
            ['Made the gap wider so they reach the goal', 'The gap is still 60. Choose words that match the diff.'],
            ['Changed 5 stars to 6 so they reach the goal', () => {
                show(['History A', A], ['New history B', B]);
                done('You kept A and recorded B.', 'You can check the diff first or run it first. This time you recorded only the count and its reason, and left the backdrop for the next change.');
            }],
            ['Fixed it', 'That doesn\'t tell what you fixed, or why. Use words you can search for in the history later.']
        ]);
    }
    ready(focus);
}

function restore(focus) {
    show(['A', A], ['B', B], ['C (current)', C]);
    ask('You want to keep the current C and try the version with 6 stars and a gap of 60. What do you do first?', [
        ['Rewrite the current project directly', 'Keep the original project before you try, so that you don\'t lose the work you\'re editing.'],
        ['Protect unsaved work and copy the folder', () => {
            ask('The original project is kept safe. Check where you try the restore.', [
                ['Restore in the original folder','Choose a place to work where the original project stays as it is.'],
                ['Try it in the copied folder', choosePreview]
            ]);
        }]
    ], focus);
}

function choosePreview() {
    ask('From the copy\'s history, open the version that had 6 stars and a gap of 60.', [
        ['Open A', 'The gap is 60, but there are 5 stars. Look at the count, too.'],
        ['Open B', preview],
        ['Open C', 'That\'s the current version. It has 6 stars, but the gap is 50.']
    ]);
}

function preview() {
    show(['Separate player: B', B], ['The copy is now at C', C]);
    ask('You opened B and tried it. What\'s the current version of the copy?', [
        ['It changed to B', '"Open This Version" is only for looking. When you close the player, it\'s still C.'],
        ['It\'s still C', chooseRestore]
    ]);
}

function chooseRestore() {
    show(['A', A], ['B', B], ['C (the copy now)', C]);
    ask('There are no unrecorded changes. In the copy, for which version do you choose "Restore This Version…"?', [
        ['Choose C', 'The gap in C is 50. Choose the version with the content you want back.'],
        ['Choose B', confirmRestore]
    ]);
}

function confirmRestore() {
    ask('This is the window that confirms the restore. How should the count and the gap change?', [
        ['From 6 stars back to 5', 'B and C both have 6. Are you mixing it up with the change in A?'],
        ['Still 6 stars, and the gap goes from 50 to 60', restoredHistory],
        ['Cancel and choose again', chooseRestore]
    ]);
}

function restoredHistory() {
    show(['Original project: C', C], ['The copy before restoring: C', C], ['Restored version of the copy: R', B]);
    ask('You confirmed the restore. What happened to the copy\'s history?', [
        ['A → B', 'C doesn\'t disappear. The same content as B is recorded once more.'],
        ['A → B → C → R', () => done('You protected the original and restored.',
            'The copy has a new R after C. The original is still at C. Check it in a real project, too.')]
    ]);
}

function practiceUnit(key) {
    return stages.indexOf(key)+2;
}
function start(focus) {
    stage = location.hash==='#practice' ? 'restore' : stages.find(key => location.hash === '#' + key) || 'save';
    gitLearning.enter(practiceUnit(stage));
    progress();
    ({save, diff, commit, run, restore, history:historyLab})[stage](focus);
}
window.addEventListener('hashchange', () => {
    if (location.hash === '#practice') {
        if(stage!=='restore')start(false);
        else gitLearning.enter(7);
    }
    else {
        start(true);
        $('star-lesson').scrollIntoView({block: 'nearest'});
    }
});
$('reset').onclick = () => {start(true);};
start(false);

// Read only literal arguments of the G-key stack in the supplied practice project.
async function readProject(file) {
    if (file.name !== 'project.source.json' || file.size > 1024 * 1024) throw Error();
    const project = JSON.parse(await file.text());
    const {blocks} = project.targets.find(t => !t.isStage && t.name === 'Lesson: Star Collecting');
    const hats = Object.values(blocks).filter(b =>
        b.opcode === 'event_whenkeypressed' && b.fields.KEY_OPTION[0] === 'g');
    if (hats.length !== 1) throw Error();
    const guard = blocks[hats[0].next];
    const call = blocks[guard.inputs.SUBSTACK[1]];
    if (guard.opcode !== 'control_if' || call.opcode !== 'procedures_call' ||
        call.mutation.proccode !== 'line up stars %s %s') throw Error();
    const ids = JSON.parse(call.mutation.argumentids);
    if (ids.length !== 2) throw Error();
    return ids.map(id => {
        const [type, value] = call.inputs[id];
        if (type !== 1 || value[0] !== 4 || !/^\d{1,3}$/.test(value[1])) throw Error();
        return Number(value[1]);
    });
}

let comparison = 0;
async function compareFiles() {
    const request = ++comparison;
    const files = [$('original').files[0], $('restored').files[0]];
    if (files.includes(undefined)) {
        $('result').textContent = 'Choose both the original project and the restored copy.';
        return;
    }
    try {
        const [[count, gap], [now, spacing]] = await Promise.all(files.map(readProject));
        if (request !== comparison) return;
        if(count===6 && gap===50 && now===6 && spacing===60)gitLearning.files(7);
        const report = `Original: ${count} stars, gap ${gap}. Copy: ${now} stars, gap ${spacing}. `;
        $('result').textContent = report + (count !== 6 || gap !== 50 ?
            'For the original file, choose the unchanged C of 07-recovery.' :
            now !== 6 ? 'The count has changed, too. Check whether you chose B.' :
            spacing === 50 ? 'There\'s no difference. Check that you didn\'t choose the same file twice, and that the copy was restored.' :
            spacing !== 60 ? 'The gap differs from B. Check what you restored.' :
            'The count is the same, and only the gap is back to 60, as in B. You\'ve finished checking the numbers.');
    } catch {
        if (request === comparison) $('result').textContent =
            'Can\'t read the numbers. Choose project.source.json from 07-recovery and from its copy again.';
    }
}
for (const id of ['original', 'restored']) $(id).addEventListener('change', compareFiles);
