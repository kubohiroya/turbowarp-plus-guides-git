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
        value.textContent = `${count}個・間隔${gap}`;
        line.append(title, svg, value);
        $('board').append(line);
    }
}

function explain(message, good = false) {
    const face = new Image();
    face.src = 'talk-lessons/assets/' + (good ? 'moko-celebrate' : 'pura-explain') + '.svg';
    face.alt = good ? 'できた！' : 'プラのヒント';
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
    $('progress').textContent = `第2〜7単元の模擬練習　${count} / ${stages.length} 完了`;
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
    link.textContent = `第${n+1}単元へ進む →`;
    const quiz = document.createElement('a');
    quiz.href = 'progress.html#lesson-'+n;
    quiz.textContent = '確認問題を解く';
    $('actions').append(quiz,link);
    if (n===7) {
        const practice = document.createElement('a');
        practice.href = '#practice';
        practice.textContent = '実際の作品で試す ↓';
        $('actions').append(practice);
    }
}

function save(focus) {
    show(['編集中', B], ['元のファイル', A], ['履歴 A', A]);
    const actions = [
        ['保存', '元のファイルが6個に変わりますよ。5個のまま残すには、別の保存先が必要ですね。'],
        ['コピーを保存', () => {
            show(['元のファイル', A], ['コピー先', B], ['元の履歴 A', A]);
            ask('コピー保存のあと、元の作品を続けて編集したい。どちらを開いておく？', [
                ['コピー先', 'コピー先を選ぶと、次の保存先もコピー先になりますよ。今は元の作品に続きを書きましょう。'],
                ['コピー元', () => {
                    ask('コピー元で6個のまま「保存」しましたよ。元のGitの履歴は？', [
                        ['6個の版が増える', '保存で変わったのはファイルですよ。履歴を増やす操作はコミットですね。'],
                        ['5個の版のまま', () => done('保存先と履歴を区別できましたね。', '別名でコピーを保存しても、元のファイルへ保存しても、コミットするまでは履歴の最後はAですよ。')],
                        ['5個の版が消える', 'ファイルに上書き保存しても、すでにコミットした版は残りますよ。']
                    ]);
                    show(['元のファイル', B], ['コピー先', B], ['元の履歴 A', A]);
                }]
            ]);
        }],
        ['コミット', '記録できるのは保存した変更ですよ。編集中の6個はまだファイルに入っていないし、別のファイルも作られませんよ。']
    ];
    ask('星を5個から6個にしましたよ。元のファイルを5個のままにして、別名で6個を残すには？', actions, focus);
}

function codePanel(text) {
    const code=document.createElement('pre');
    code.textContent=text;
    $('board').append(code);
}

function diff(focus) {
    show(['記録 A',A],['保存した作品',C]);
    ask('依頼は「間隔を保って星を1個増やす」。保存したコードを調べましょう。',[
        ['タイトルを比べる','同じタイトルでもコードは変わりますよ。'],
        ['Aとの差分を開く',()=>{
            codePanel('− 星の数を 5 にする\n＋ 星の数を 6 にする\n− 間隔を 60 にする\n＋ 間隔を 50 にする');
            ask('− は前の行、＋ は今の行。予定にない変更は？',[
                ['5 → 6','星を増やすのは依頼どおりですよ。'],
                ['60 → 50',()=>{
                    ask('間隔の変更だけを取り消したらどう並ぶ？',[
                        ['5個・間隔60','個数の変更は残しましょう。'],
                        ['6個・間隔60',()=>{
                            show(['記録 A',A],['直した作品',B]);
                            codePanel('− 星の数を 5 にする\n＋ 星の数を 6 にする\n　 間隔を 60 にする');
                            done('差分を個数だけに絞れましたね。','星の右端が伸びましたね。間隔は60のまま、個数だけが変わりましたよ。まだコミットはしていませんよ。');
                        }]
                    ]);
                }]
            ]);
        }]
    ],focus);
}

function historyLab(focus) {
    const entries=[['A','星を並べる',A],['B','ゴールに届くよう1個増やす',B],['C','間隔を縮める',C]];
    const visited=new Set();
    function inspect(i){
        const [id,title,values]=entries[i];
        visited.add(id);
        show(['閲覧中 '+id,values],['現在 C',C]);
        codePanel(`${id}　${title}\n星の数を ${values[0]} にする\n間隔を ${values[1]} にする`);
        const links=entries.map(([key,reason],j)=>[(visited.has(key)?'✓ ':'')+key+'　'+reason,()=>inspect(j)]);
        ask('昨日のBと今日のCを順に開いて、どの命令が変わったか報告しましょう。',[
            ...links, ['星の数が変わった','AからBで変わったのが個数。BとCの個数も読みましょう。'],
            ['間隔が60から50になった',()=>{
                if(!visited.has('B')||!visited.has('C'))return explain('BとCのコードを両方開いて確かめましょう。');
                show(['昨日 B',B],['今日 C',C]);
                done('変わった命令を特定できましたね。','BもCも星は6個。昔のコードを読んでも、今の作品はCのままですよ。');
            }]
        ],visited.size>1||focus);
    }
    inspect(0);
}

function run(focus) {
    show(['作業中 C',C]);
    ask('保存済みの練習コピーで、昨日のBを試してから戻しましょう。最初は見るだけですよ。',[
        ['この版に戻す…','先に別プレイヤーで確かめましょう。まだ今の作品は変えませんよ。'],
        ['Bを別プレイヤーで開く',()=>{
            show(['プレイヤー B（停止中）',[0,60]],['作業中 C',C]);
            ask('別プレイヤーを開きましたよ。Gキーの動きを試しましょう。',[
                ['Gキーで実行',()=>{
                    show(['プレイヤー B',B],['作業中 C',C]);
                    $('board').firstChild.classList.add('running');
                    ask('プレイヤーの方が右まで届くね。閉じた直後の作品は？',[
                        ['Bに切り替わる','見ただけでは作業中のCは変わりませんよ。'],
                        ['Cのまま閉じる',()=>{
                            show(['作業中 C',C],['戻したい版 B',B]);
                            ask('今度は間隔を60に戻しましょう。作業中の変更はなく、復元先は練習コピーですよ。',[
                                ['Bをもう一度開く','開くだけでは間隔は変わりませんよ。'],
                                ['Bを選んで「この版に戻す…」',()=>{
                                    show(['復元前 C',C],['復元後 R',B]);
                                    done('実行と復元を使い分けましたね。','別プレイヤーで試す間は手元はCのまま。復元した今はBと同じ間隔60で、新しい記録Rが増えましたよ。');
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
    show(['保存した作品', B], ['履歴 A', A]);
    const mark = button => {
        button.disabled = true;
        button.textContent = '✓ ' + button.textContent;
    };
    const compare = () => {
        ask('星を並べるコードを比べましょう。変わったのはどこ？', [
            ['間隔だけ', '間隔はどちらも60。左端をそろえて星の数を比べましょう。'],
            ['個数だけ', () => { compared = true; ready(); }],
            ['両方', '右端の星は増えたけれど、隣り合う星の間隔は変わったでしょうか？']
        ]);
    };
    const run = () => {
        show(['Gキーの実行結果', B], ['履歴 A', A]);
        ask('実行結果を読みましょう。星はどう並びましたか？', [
            ['5個・間隔60', 'それは前の版Aですよ。上の実行結果を数えましょう。'],
            ['6個・間隔50', '個数は合っていますよ。星と星の間隔も見直してみましょう。'],
            ['6個・間隔60', () => { tested = true; ready(); }]
        ]);
    };
    function ready(move = true) {
        show(['保存した作品', B], ['履歴 A', A]);
        ask('保存した変更を確認して、星を増やした理由が伝わる記録を作りましょう。', [
            ['差分を見る', compare], ['Gキーで試す', run],
            ['コミットする', () => {
                if (!compared || !tested) {
                    explain('この練習では、' + (!compared && !tested ? '差分と実行結果を好きな順に確認しましょう。' :
                        !tested ? '差分は確認済み。Gキーでも試しましょう。' : '実行結果は確認済み。保存した差分も見ましょう。'));
                    return;
                }
                codePanel('保存済みの変更\n① 星の数　5 → 6\n② 背景の色　昼 → 夜（別の試作）');
                ask('背景の試作も保存してありましたよ。星の変更だけをまとめるには、記録に何を含める？',[
                    ['①と②を一緒に記録する','背景の試作は別の理由ですよ。今回の記録から外しましょう。'],
                    ['① 星の数だけを選ぶ', message]
                ]);
            }]
        ], move);
        if (compared) mark($('actions').children[0]);
        if (tested) mark($('actions').children[1]);
        if (compared || tested) explain(compared && tested ? '個数の差分と実行結果が一致しましたよ。記録に進みましょう。' :
            compared ? '個数だけが変わりましたね。次は動かしてみましょう。' : '予定どおり6個ですね。次は差分を確認しましょう。', true);
    }
    function message(){
        show(['記録する変更',B],['履歴 A',A]);
        codePanel('選択中　星の数　5 → 6\n次回に残す　背景の色');
        ask('ゴールに届くように星を増やしましたよ。後から読んで理由が分かる記録は？', [
            ['間隔を広げてゴールまで並べた', '間隔は60のままですね。差分に合う言葉を選びましょう。'],
            ['ゴールまで届くよう星を5個から6個に増やした', () => {
                show(['履歴 A', A], ['新しい履歴 B', B]);
                done('Aを残してBを記録できましたね。', '差分の確認と実行はどちらが先でも大丈夫。今回は個数と理由だけを記録し、背景は次の変更に残せましたね。');
            }],
            ['修正した', 'どこを直したかも、なぜ直したかも分かりませんね。あとで履歴から探せる言葉にしましょう。']
        ]);
    }
    ready(focus);
}

function restore(focus) {
    show(['A', A], ['B', B], ['C（現在）', C]);
    ask('今のCを残して、星が6個・間隔60だった版を試したい。最初にどうする？', [
        ['今の作品を直接書き換える', '編集中の作業が失われないように、元の作品を残してから試しましょう。'],
        ['未保存の作業を保護し、フォルダを複製する', () => {
            ask('元の作品は保管しましたよ。復元を試す場所を確認しましょう。', [
                ['元のフォルダで復元','元の作品をそのまま残せる作業場所を選びましょう。'],
                ['複製したフォルダで試す', choosePreview]
            ]);
        }]
    ], focus);
}

function choosePreview() {
    ask('コピーの履歴から、星が6個・間隔60だった版を開きましょう。', [
        ['Aを開く', '間隔は60だけど、星は5個ですね。個数も見ましょう。'],
        ['Bを開く', preview],
        ['Cを開く', 'それは現在の版。星は6個だけど間隔は50ですね。']
    ]);
}

function preview() {
    show(['別プレイヤー B', B], ['コピーの現在 C', C]);
    ask('Bを開いて試したら、コピーの現在の版は？', [
        ['Bに変わった', '「この版を開く」は見るだけ。プレイヤーを閉じるとCのままですよ。'],
        ['Cのまま', chooseRestore]
    ]);
}

function chooseRestore() {
    show(['A', A], ['B', B], ['C（コピーの現在）', C]);
    ask('未記録の変更はありませんよ。コピーで「この版に戻す…」を選ぶのはどの版？', [
        ['Cを選ぶ', 'Cの間隔は50。戻したい内容を持つ版を選びましょう。'],
        ['Bを選ぶ', confirmRestore]
    ]);
}

function confirmRestore() {
    ask('復元の確認画面ですよ。個数と間隔はどう変わるはず？', [
        ['6個から5個に戻る', 'BもCも6個。Aの変更と取り違えていないでしょうか？'],
        ['6個のまま、間隔が50から60になる', restoredHistory],
        ['キャンセルして選び直す', chooseRestore]
    ]);
}

function restoredHistory() {
    show(['元の作品 C', C], ['コピーの復元前 C', C], ['コピーの復元版 R', B]);
    ask('復元を確定しましたよ。コピーの履歴はどうなった？', [
        ['A → B', 'Cは消えませんよ。Bと同じ内容をもう一度記録するんです。'],
        ['A → B → C → R', () => done('元の作品を保護して復元できましたね。',
            'コピーにはCの後に新しいRが増えましたね。元の作品はCのまま。実際の作品でも確かめましょう。')]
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
    const {blocks} = project.targets.find(t => !t.isStage && t.name === '講座：星集め');
    const hats = Object.values(blocks).filter(b =>
        b.opcode === 'event_whenkeypressed' && b.fields.KEY_OPTION[0] === 'g');
    if (hats.length !== 1) throw Error();
    const guard = blocks[hats[0].next];
    const call = blocks[guard.inputs.SUBSTACK[1]];
    if (guard.opcode !== 'control_if' || call.opcode !== 'procedures_call' ||
        call.mutation.proccode !== '星を並べる %s %s') throw Error();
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
        $('result').textContent = '元の作品と復元したコピーの両方を選んでください。';
        return;
    }
    try {
        const [[count, gap], [now, spacing]] = await Promise.all(files.map(readProject));
        if (request !== comparison) return;
        if(count===6 && gap===50 && now===6 && spacing===60)gitLearning.files(7);
        const report = `元は${count}個・間隔${gap}、コピーは${now}個・間隔${spacing}。`;
        $('result').textContent = report + (count !== 6 || gap !== 50 ?
            '元のファイルには、変更していない07-recoveryのCを選びましょう。' :
            now !== 6 ? '個数も変わっています。Bを選んだか確かめましょう。' :
            spacing === 50 ? '差がありません。同じファイルを選んでいないか、コピーに復元できたかを確認しましょう。' :
            spacing !== 60 ? '間隔がBと違います。復元対象を確認しましょう。' :
            '個数を保ち、間隔だけがBの60に戻っています。数値の確認は完了です。');
    } catch {
        if (request === comparison) $('result').textContent =
            '数値を読み取れません。07-recovery とそのコピーの project.source.json を選び直してください。';
    }
}
for (const id of ['original', 'restored']) $(id).addEventListener('change', compareFiles);
