// SPDX-License-Identifier: MPL-2.0
// The simulated team uses fictional owners and IDs only.
function teamExercises({$, action, button, escape, stage, panel, advance, record, hint, finish, render}) {
    const repo = 'team-sea/tamatebako';
    const intro = 'この箱は開けないでくださいね。';
    const end = 'しまった！　開けちゃった！';
    function select(id,label,items) {
        return `<label>${label}<select id="${id}"><option value="">選んでください</option>${items.map(([key,text])=>`<option value="${key}">${text}</option>`).join('')}</select></label>`;
    }
    function bind(s,ids) {
        for (const id of ids) {
            const field=$(id);
            field.value=s[id] || '';
            field.oninput=()=>{s[id]=field.value;};
        }
    }
    const folder = `<div class="sheet"><b>班のリポジトリ　／　非公開</b><code>${repo}</code></div>`;
    function home(s) {
        if(s.step===0) {
            panel('班の作品をどこに作る？','プラとモコの班は team-sea。先生から「班の中だけで練習してね」と言われましたよ。原作を残したまま、新しい入れ物を作りましょう。',
                stage('Dragon Castle',intro)+`<div class="sheet"><b>複製元　／　読み取り専用</b>original/tamatebako</div>
                <p class="fine">名前とIDは架空ですよ。テンプレートから作ると、班専用の新しい履歴が始まりますよ。</p>`,
                `<h3>Use this template　新規作成</h3>
                ${select('owner','所有者',[['original','original（原作者）'],['team-sea','team-sea（自分の班）'],['team-sky','team-sky（別の班）']])}
                ${select('scope','公開範囲',[['public','Public　だれでも見られる'],['private','Private　許可した人だけ']])}
                ${select('members','編集する人',[['all','他の班も含めた全員'],['pair','プラとモコ']])}
                ${button('create','班のリポジトリを作る',true)}`);
            bind(s,['owner','scope','members']);
            action('create',()=>{
                if(s.owner!=='team-sea')return hint('作品名が同じでも所有者が違いますよ。先生が指定した team-sea を選びましょう。');
                if(s.scope!=='private')return hint('ほかの人に公開する許可はありませんよ。班だけで使える範囲にしましょう。');
                if(s.members!=='pair')return hint('編集するのはプラとモコの二人だけですよ。');
                advance(1,`テンプレートから ${repo} を非公開で作成。編集者はプラとモコ。`);
            });
        } else if(s.step===1) {
            panel('「Code」で複製元を確かめよう','プラが最初の作業コピーを取りますよ。次に変更を送る先もこのリポジトリになりますよ。所有者と作品名を両方読みましょう。',
                `${folder}<h3>班の開始版</h3><code>main　4e4648f</code><p>作品の台本は project.source.json、絵や音は assets の中ですよ。</p>`,
                `<h3>どこから取得する？</h3><div class="stack">
                ${button('original','original/tamatebako を複製')}
                ${button('zip','班の Download ZIP でファイルだけを取得')}
                ${button('clone','team-sea/tamatebako を履歴ごと複製')}</div>`);
            action('original',()=>hint('原作者のリポジトリですよ。この宛先には送信しないで、班の Code から取り直しましょう。'));
            action('zip',()=>hint('ここでの Download ZIP はファイルだけ。二人で履歴を照合するために、班のリポジトリを履歴ごと複製しましょう。'));
            action('clone',()=>advance(2,`プラが ${repo} の main を履歴ごと取得。送信先も班のリポジトリ。`));
        } else if(s.step===2) {
            panel('モコの手元と同じ版でしょうか？','コミットIDは記録した版の目印ですよ。モコは別の場所に取得しましょう。IDに加えて台本と素材がそろっているかも確かめてくださいね。',
                `${folder}<div class="sheet alt"><b>プラのコピー　4e4648f</b>✓ project.source.json<br>✓ assets/</div>`,
                `${select('revision','モコが取得する班のコピー',[['old','別の枝　83df105'],['broken','取得が中断　4e4648f（assets なし）'],['valid','main　4e4648f（台本・素材あり）']])}
                ${button('compare','二つのコピーを照合する',true)}`);
            bind(s,['revision']);
            action('compare',()=>{
                if(s.revision==='broken')return hint('IDが同じでも絵と音が足りませんね。assets を含めて取り直しましょう。');
                if(s.revision!=='valid')return hint('プラの開始版は 4e4648f。班の main から同じ版を選びましょう。');
                s.played=[0,0];
                advance(3,'両方の開始版は 4e4648f。台本と assets を確認。');
            });
        } else if(s.step===3) {
            const [p,m]=s.played;
            const screen=(name,i,id)=>`<b>${name}　4e4648f</b>${stage(i===2?'Beach1':'Dragon Castle',[`${name}の上演待ち`,intro,end][i],i===2)}
                ${i===2?'<strong class="ok">✓ 結末まで確認</strong>':button(id,name+(i?'の結末を見る':'の版を上演'))}`;
            panel('最初の一言と結末を比べよう','第16単元では、乙姫が箱を開けないよう頼んだのに、浦島は開けてしまいましたよ。Plus Editor で班の作品を開いたつもりで、二人のコピーを上演してみましょう。',
                screen('プラ',p,'pura'),screen('モコ',m,'moko')+`<div class="row">${button('confirm','第16単元と同じだと確認',true)}</div>`);
            ['pura','moko'].forEach((id,i)=>{
                if(s.played[i]!==2)action(id,()=>{s.played[i]++;render();});
            });
            action('confirm',()=>{
                if(!s.played.every(v=>v===2))return hint('二人とも、最初の一言から浜辺の結末まで見て確かめましょう。');
                advance(4,'二人のコピーで乙姫の一言と箱を開ける結末が一致。');
            });
        } else finish('班の開始版がそろいましたよ','所有者・送信先とコミットIDは別の目印。次に編集する前にも両方を確認しましょう。',folder+stage('Beach1',end,true));
    }

    const cards=[
        ['脚本','浜辺で約束を思い出すようにしたい','最後の二言を変える','「このまま持って帰ろう。」と言う'],
        ['美術','言葉と箱の状態をそろえたい','最後の衣装を変える','箱が閉じたままで煙が出ない'],
        ['演出','約束が結末まで伝わるか知りたい','冒頭から通して上演する','竜宮城での約束と上の二つの条件を確かめる']
    ];
    const people=[['プラ','プラ'],['モコ','モコ'],['先生','先生']];
    const goal=`<div class="sheet"><b>今の結末</b>浦島が箱を開け、煙が出る。</div><div class="sheet alt"><b>班で決めた目標</b>浦島が約束を守り、箱を開けずに持ち帰る。</div>`;
    function dependency(s,i) {
        if(i===2)return '#1 と #2 の変更を両方取り込んでから確認';
        return i===s.order[0]?'班の開始版から着手':`#${s.order[0]+1} の変更を取り込んでから着手`;
    }
    function summary(s) {
        return `<h3>${escape(s.title)}</h3>${s.order.map(i=>`<div class="sheet"><b>#${i+1}　${cards[i][0]}　／　${s['person'+i]}</b>${cards[i][2]}<p class="fine">${cards[i][3]}</p><p>${dependency(s,i)}</p></div>`).join('')}`;
    }
    function issues(s) {
        if(s.step===0) {
            panel('結末を変えたい。何を相談する？','Issue は、困っていることや直したい理由をみんなで読める作業メモですよ。浜辺の場面をどう変えたいか書いてみましょう。',
                stage('Beach1',end,true)+goal,
                `<label>相談のタイトル<input type="text" id="title" maxlength="60" placeholder="例　浦島が約束を守る結末にする"></label>
                <label>変更したい理由<input type="text" id="reason" maxlength="90" placeholder="例　乙姫との約束を大切にしたい"></label>
                ${select('criteria','だれでも確認できる完了条件',[['vague','もっとよくなる'],['test','持ち帰ると言い、箱から煙が出ない']])}
                ${button('submit','相談を記録して作業に分ける',true)}`);
            bind(s,['title','reason','criteria']);
            action('submit',()=>{
                if(!s.title?.trim()||!s.reason?.trim())return hint('何を変えるかと、なぜ変えるかを自分の言葉で書きましょう。個人名は不要ですよ。');
                if(s.criteria!=='test')return hint('「もっとよくなる」だけでは判定が難しいですね。セリフと絵で確かめられる条件を選びましょう。');
                advance(1,`相談　${s.title} ／ 浜辺の結末を変更する理由　${s.reason}`);
            });
        } else if(s.step===1) {
            panel('三つのIssueを分担しよう','脚本と美術は同じ台本を編集しますよ。今回は一人一役にして、演出担当が二人の変更を上演で確かめますよ。',
                `<h3>${escape(s.title)}</h3>${cards.map(([name,reason,task,test],i)=>`<div class="sheet"><b>#${i+1}　${name}　／　${task}</b>${reason}。<p class="fine">完了条件　${test}</p></div>`).join('')}`,
                cards.map(([name],i)=>select('person'+i,`#${i+1}　${name}の担当`,people)).join('')+button('assign','担当を決める',true));
            bind(s,['person0','person1','person2']);
            action('assign',()=>{
                const chosen=cards.map((_,i)=>s['person'+i]);
                if(!chosen.every(Boolean))return hint('まだ担当のいないIssueがありますよ。');
                if(new Set(chosen).size!==3)return hint('同じ人が二役になっていますね。三人で一つずつ引き受けましょう。');
                cards.forEach(([name,reason,task,test],i)=>record(`#${i+1} ${name}（${chosen[i]}）　浜辺 ／ ${task}。理由　${reason}。完了条件　${test}。`));
                advance(2);
            });
        } else if(s.step===2) {
            panel('同じ台本を同時に直してもいい？','脚本と美術では、どちらも ending を保存しますよ。先の変更を取り込んでから次の作業を始めましょう。',
                goal+`<div class="sheet"><b>同じファイル　project.source.json</b>脚本　最後の Urashima.say<br>美術　最後の Urashima.show</div>`,
                `${select('sequence','作業順',[['parallel','脚本と美術で同時に編集 → 演出'],['early','演出 → 美術 → 脚本'],['text','脚本 → 美術 → 演出'],['art','美術 → 脚本 → 演出']])}
                ${select('reviewer','両方の変更を確認する人',people)}
                ${button('schedule','作業順と確認担当を記録',true)}`);
            bind(s,['sequence','reviewer']);
            action('schedule',()=>{
                if(s.sequence==='parallel')return hint('二人が同じファイルを同時に保存すると、片方の変更を上書きするかもしれませんよ。順番を決めましょう。');
                if(!['text','art'].includes(s.sequence))return hint('通して上演するのは、セリフと衣装が両方そろってからですよ。');
                if(s.reviewer!==s.person2)return hint('台本を変えた二人とは別の人に頼みましょう。演出担当は誰だったでしょうか？');
                s.order=s.sequence==='text'?[0,1,2]:[1,0,2];
                for (const i of s.order) record(`#${i+1}　${dependency(s,i)}`);
                s.cursor=0;
                advance(3,`先の変更を取得してから次へ　${s.order.map(i=>'#'+(i+1)).join(' → ')} ／ 確認役　${s.reviewer}`);
            });
        } else if(s.step===3) {
            const text=s.cursor>0 && (s.cursor===2||s.order[0]===0);
            const open=s.cursor===0 || (s.cursor===1&&s.order[0]===0);
            panel('分担どおりに進めて上演しよう','先の人の変更を引き継いで、言葉と絵が両方そろったら、確認役が上演しましょう。',
                stage('Beach1',text?'このまま持って帰ろう。':end,open)+`<p>作業順　${s.order.map(i=>'#'+(i+1)).join(' → ')}</p>`,
                `<h3>班の作業一覧</h3><div class="stack">${cards.map(([name,,task],i)=>button('do'+i,'#'+(i+1)+' '+s['person'+i]+' ／ '+task)).join('')}</div>`);
            cards.forEach((_,i)=>{
                $('do'+i).disabled=s.order.indexOf(i)<s.cursor;
                if($('do'+i).disabled)$('do'+i).textContent='✓ '+$('do'+i).textContent;
                action('do'+i,()=>{
                    if(s.order[s.cursor]!==i)return hint(`先に #${s.order[s.cursor]+1} の結果が必要ですよ。作業順を確認しましょう。`);
                    if(i===2){
                        $('viewer').innerHTML=stage('Dragon Castle',intro);
                        $('controls').innerHTML=button('show-end','浜辺の結末へ',true);
                        $('feedback').textContent='';
                        action('show-end',()=>{
                            $('viewer').innerHTML=stage('Beach1','このまま持って帰ろう。');
                            $('controls').innerHTML=goal+button('accept','二つの条件を確認して完了',true);
                            action('accept',()=>advance(4,`#3 ${s.reviewer} が冒頭の約束、持ち帰るセリフ、煙の出ない箱を確認。`));
                        });
                    } else {
                        record(`#${i+1} を反映。${s.cursor?'先の変更も維持。':'次の担当に引き渡し。'}`);
                        s.cursor++;
                        render();
                    }
                });
            });
        } else finish('三つのIssueが完了','同じ台本を直す二人の順番と、最後の確認役を決められましたね。次は班で実際に相談してみましょう。',summary(s));
    }
    return {home,issues};
}
