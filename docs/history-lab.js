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
    const titles = ['枝分かれ','統合','競合','複製','同期'];
    const num = n => String(n).padStart(2,'0');
    const step = (view,result,title,prompt,choices=[],pick=[]) => ({view,result,title,prompt,choices,pick});
    const local = (main,experiment,head='main',extra={}) => ({main,experiment,head,...extra});
    const copies = (rows,focus,flow) => ({rows,focus,flow});
    const split = local('E','D');
    const joined = local('M','D');
    const startMerge = ['merge','試作を本編に取り込む','git merge experiment'];
    const abort = ['abort','統合を中止して元に戻す','git merge --abort',0];
    const shared = '共有先', pura = 'プラ', moko = 'モコ';
    const clone = (made=false,checked=false) => copies([
        [shared,'shared.git','AB'],[pura,'pura','AB'],[moko,'moko','AB'],
        ['新しい手元','practice-clone',made?'AB':'']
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
            step(local('B'),'本編 main は B。星は6個、間隔は60。保存していない変更はありません。',
                '試作をどこから始める？','丸は作品を記録した版だよ。A は星が5個、B は6個。今の6個を出発点にしたい。グラフで元にする丸を選ぼう。',[],['B']),
            step(local('B'),'B を確認しました。丸を見ただけでは作業先は変わりません。',
                '本編を残して試したい','HEAD は今の作業先を示すよ。間隔を試すための新しい枝を作って、そこへ移ろう。',[
                    ['edit-main','main で間隔を変える','','そのまま記録すると本編が進むよ。先に試作の枝を作ろう。'],
                    ['branch','試作の枝を作って切り替える','git switch -c experiment']]),
            step(local('B','B','experiment'),'二つの枝が同じ B を指しています。枝を作っただけではコミットは増えません。',
                '試作だけを変えよう','HEAD は experiment に移ったね。星を6個のまま少し近づけたい。間隔を変えて、並びを確かめよう。',[
                    ['wide','間隔を70にする','','間隔を広げると星が離れるよ。60より小さくしてみよう。'],
                    ['narrow','間隔を50にして保存する']]),
            step(local('B','B','experiment',{work:[6,50]}),'保存した変更はまだ作業中。main と experiment はどちらも B のままです。',
                'この並びを記録しよう','星の間隔が60から50になったね。試作の枝の履歴に変更を残すには？',[
                    ['commit','変更を選んでコミットする','git add → git commit'],
                    ['switch-early','先に main に戻る','','未記録の変更が一緒に移ったり、切り替えが止まったりするよ。先に試作を記録しよう。']]),
            step(local('B','D','experiment'),'D が増え、experiment だけが進みました。D の親は B です。',
                '本編も変わったかな？','試作は D。本編に戻して、間隔がどうなるか確かめよう。',[
                    ['main','本編に切り替える','git switch main']]),
            step(local('B','D'),'本編は B のまま。切り替えると星の間隔は60に戻ります。D は試作の枝に残っています。',
                '本編には説明を加えよう','本編では星を動かさず、背景の説明だけを「夕方の空」にして記録しよう。',[
                    ['note','説明ファイルだけを変更して記録','background-note.txt → git commit']]),
            step(split,'本編の E と試作の D は、共通の親 B から枝分かれしました。',
                '試作が残っているか見よう','本編の E には説明があるね。試作に切り替えて、星の間隔と説明を比べよう。',[
                    ['switch','試作に切り替える','git switch experiment']]),
            step(local('E','D','experiment'),'HEAD は experiment、星は6個・間隔50。main は E のままです。',
                '二つの未来ができた！','E と D の丸を交互に選んでみてね。中身を見比べても HEAD は動かないよ。枝を切り替える操作と区別できたかな？')
        ],
        merge:[
            step(local('B','D'),'練習①　main は B。experiment だけが D に進んでいます。',
                '受け取る側はどっち？','今回は試作の間隔50を本編に取り込むよ。HEAD は main。どちらの枝を進めよう？',[
                    ['reverse','experiment に main を取り込む','','試作の中には B がもう含まれているよ。進めたいのは本編だね。'],
                    ['ff','main を D へ早送りする','git merge --ff-only experiment']]),
            step(local('D','D'),'B から D へ線をたどれたので main の位置だけが進みました。新しいコミットはありません。',
                '今度は本編も進んでいたら？','両方の枝が D を指しているね。次は別の練習コピーを開こう。こちらは本編にも新しい説明があるよ。',[
                    ['split','枝分かれした練習コピーを開く','09-merge']]),
            step(split,'練習②　本編は E、試作は D。両方とも B から進みました。',
                '同じ早送りができるかな？','E の変更を残したまま D に進めるか、早送り限定の操作で試そう。',[
                    ['try-ff','早送りできるか試す','git merge --ff-only experiment']]),
            step(split,'早送りできずに停止。E から D へ進む線がありません。どちらの枝もそのままです。',
                '間隔と説明を両方残そう','本編は説明、試作は間隔。別々のファイルを直したので、今回は Git が二つを合わせられるよ。',[
                    startMerge,['replace','本編を D で置き換える','','それでは E の説明を本編に残せないよ。両方の変更を取り込もう。']]),
            step(joined,'統合コミット M ができました。星は6個・間隔50で、本編の説明も残りました。',
                'M の親を二つ探そう','M から左へ線をたどって、直接つながっている二つの丸を選ぼう。順番はどちらでもいいよ。',[],['D','E']),
            step(joined,'M の親は E と D。main は M に進み、experiment は D のままです。',
                '早送りとの違いが見えた！','早送りは枝の目印だけが動いたね。こちらでは二つの変更が合わさった M が一つ増えたよ。')
        ],
        conflict:[
            step(split,'別の練習コピーです。元の B は6個、本編の E は7個、試作の D は8個。間隔はどれも60です。',
                '同じ数字を変えたら？','二人が同じ場所の星の個数を変えたよ。本編に試作を取り込むと、Git はどちらを選ぶかな？',[startMerge]),
            step({...split,conflict:true},'project.source.json の個数が競合しました。まだ統合コミットはありません。',
                '7個と8個、どちらを残す？','元は6個。本編は7個で遊びやすく、試作は8個で難しくしたよ。今回は二人で相談し、7個に決めたよ。',[
                    ['eight','試作の8個を採用する','','8個は試作の案だね。今回は遊びやすさを優先して7個に合意したよ。'],
                    ['resolve','本編の7個にそろえ、競合印を消す'],abort]),
            step({...split,work:[7,60]},'作業中のファイルを7個にそろえました。まだ解決済みとして登録していません。',
                '解決したことを伝えよう','競合印が消えて、ほかの行も意図どおりか確認したよ。Git に解決したファイルを知らせよう。',[
                    ['early','すぐにコミットする','','未解決のままでは統合を記録できないよ。先にファイルを登録しよう。'],
                    ['add','解決済みとして登録する','git add project.source.json'],abort]),
            step({...split,work:[7,60]},'未解決のファイルはゼロ。統合の記録を残せる状態です。',
                '合意した結果を記録しよう','本編の星の数は同じでも、両方の枝を統合した記録が必要だよ。',[
                    ['commit','統合コミットを作る','git commit'],abort]),
            step(joined,'M の親は E と D。競合は残っていません。',
                '最後に作品を確かめよう','M の星を画面で数えてみよう。合意した結果はどれかな？',[
                    ['eight','8個・間隔60','','8個は試作の D。M の並びに戻って数え直そう。'],
                    ['seven','7個・間隔60']]),
            step(joined,'7個・間隔60の統合版を確認しました。','競合を解決できた！','どちらの変更にも理由があるね。実際の作品でも、合意した内容が反映されたか、動かして確かめよう。')
        ],
        clone:[
            step(clone(),'shared.git は受け渡し用の共有先。プラとモコの手元に別々のコピーがあります。',
                '自分の作業場所を作ろう','新しい手元に、ファイルとこれまでの履歴、共有先の情報もそろえたい。どちらを使う？',[
                    ['zip','作品ファイルだけをダウンロード','','ファイルだけでは A と B の履歴や送信先が付いてこないよ。'],
                    ['clone','共有先から履歴ごと複製する','git clone shared.git practice-clone']]),
            step(clone(true),'新しい手元にも A と B が届きました。複製しても、新しいコミットは増えません。',
                '複製元を確認しよう','新しいコピーで origin という名前に登録された相手を見てみよう。',[
                    ['origin','取得先と送信先を調べる','git remote -v']]),
            step(clone(true,true),'取得先・送信先とも origin は shared.git。書き込むには別途許可が必要です。',
                '一つだけ編集したら？','三つの手元がどれも B だね。新しい手元だけで星を7個にして保存してみよう。',[
                    ['shared','共有先を直接編集する','','shared.git は受け渡し専用だよ。新しい作業コピーを使おう。'],
                    ['edit','practice-clone を7個にして保存']]),
            step({...clone(true,true),work:[7,60]},'新しい手元の作業中のファイルだけが7個。記録された B は6個のままです。',
                'モコの手元を見てみよう','モコの作業コピーの最新の版を、グラフの丸から選ぼう。',[],['2B']),
            step({...clone(true,true),focus:'2B',work:[7,60],workAt:'3B'},'モコが開いた B は6個です。新しい手元だけに未記録の7個があります。',
                '別のコピーに届いたかな？','プラと共有先の B も調べよう。新しい手元の編集はどうなった？',[
                    ['all','全員が7個になった','','それぞれの B を見てね。自動的に同期されることはないよ。'],
                    ['alone','保存した手元だけ7個になった']]),
            step({...clone(true,true),work:[7,60]},'作業中のファイルと記録された版は別々です。','コピーを区別できた！','編集しただけではほかの人に届かないよ。次は記録して、共有先を通して届けよう。')
        ],
        remote:[
            step(before,'新しい練習コピーで始めます。どの行も星6個・間隔60の B です。',
                '送る相手を確かめよう','プラからモコへ変更を届けたい。まずプラの手元で、origin がどこを指すか確認しよう。',[
                    ['origin','プラの送信先を確認する','git remote -v']]),
            step(before,'origin は練習用の shared.git です。モコの origin/main は、モコが最後に確認した共有先の位置です。',
                '間隔を50にして保存しよう','まずプラだけが編集するよ。どの丸が動くか予想してみよう。',[
                    ['save','プラの間隔を50にして保存']]),
            step({...before,work:[6,50]},'保存だけではどの履歴にも変化がありません。プラの手元だけに未記録の変更があります。',
                '送る版を作ろう','push で送れるのはコミットした変更だよ。どうする？',[
                    ['early','今すぐ送信する','git push origin main','まだ送るコミットがないよ。間隔50を記録してから送ろう。'],
                    ['commit','プラの変更をコミットする','git add → git commit']]),
            step(sync('ABC','AB','AB','AB','0C'),'プラだけが C。共有先より一つ先に進んでいます。',
                '共有先に届けよう','共有先はまだ B。プラの C を送る操作はどっち？',[
                    ['push','プラが送信する','git push origin main'],
                    ['fetch-early','モコが取得する','git fetch origin','共有先にまだ C がないよ。先にプラが送ろう。']]),
            step(sent,'共有先の main が C に進みました。モコの二つの目印はまだ B です。',
                '新しい版を調べよう','モコは自分の作品をまだ変えずに、共有先の情報だけを更新したい。',[
                    ['pull-early','取得して取り込む','git pull --ff-only origin main','pull は取り込みも行うよ。まず情報だけを取得して比べよう。'],
                    ['fetch','モコが情報を取得する','git fetch origin']]),
            step(fetched,'モコの origin/main は C。モコの main はまだ B です。',
                'モコが今開いている版は？','取得した情報と、実際の手元の作品を比べよう。モコの作業中の枝の先端をグラフで選んでね。',[],['3B']),
            step({...fetched,focus:'3B',flow:null},'モコの作業中の版は間隔60。共有先の C に向かって早送りできます。',
                '変更を取り込もう','モコには未保存・未記録の変更がないよ。取得と早送りを行って作品を開き直そう。',[
                    ['pull','モコが取得して取り込む','git pull --ff-only origin main']]),
            step(sync('ABC','ABC','ABC','ABC','3C','2C 3C'),'全員が C。モコの作品も星6個・間隔50になりました。',
                'もし二人が別々に進んだら？','C からプラは P、モコは Q を別々に記録。プラだけが送信した場合を試そう。',[
                    ['diverge','別々に進め、モコが情報を取得する']]),
            step(diverged,'C から P と Q に分岐。モコは共有先の P を知っていますが、手元は Q です。',
                '今度も早送りできる？','Q は P の親ではなく、別の枝の先だね。早送りだけを許す設定で試してみよう。',[
                    ['stop','早送りだけで取り込んでみる','git pull --ff-only origin main']]),
            step(diverged,'早送りできずに停止。共有先の P と手元の Q はどちらも残りました。',
                '両方の変更を守ろう','ここからはどうする？',[
                    ['force','共有先を強制的に上書きする','','P の変更が失われるかもしれないよ。上書きせずに、二人の違いを確認しよう。'],
                    ['consult','差分を比べ、統合方法を相談する']]),
            step(diverged,'共有先と作業中の版を保護しました。まだ P と Q は統合していません。',
                '三つの操作を区別できた！','push は送信、fetch は共有先の情報の取得、pull は取得と取り込み。分岐したら立ち止まって相談しよう。')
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
        A:[5,60,'はじめの版'], B:[6,60,'星を一つ追加'], C:[6,50,'間隔を変更'],
        D:[6,50,'試作で間隔を変更'], E:[6,60,'背景の説明を追加'], M:[6,50,'間隔と説明を統合'],
        P:[6,50,'プラの追加記録'], Q:[6,50,'モコの追加記録']
    };
    const counts = {D:[8,60,'試作は8個'],E:[7,60,'本編は7個'],M:[7,60,'合意した7個']};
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
        const [count,gap,note]=work ? [...view.work,'まだコミットしていません'] : values(version);
        const lane=view.rows?.[Number(id[0])];
        const owner=lane ? lane[0]+(key==='remote' && lane[0]===moko?' '+lane[1]:'')+'　' : '';
        $('source').textContent=owner+(work?'作業中の変更':'版 '+version);
        $('values').textContent=`星 ${count}個　間隔 ${gap}`;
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
                if(!ids)labels.push(['empty',62,y,'まだコピーなし']);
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
        if (!v.experiment)labels.push(['empty',51,193,'試作の枝はまだありません']);
        if (v.conflict) {
            labels.push(['empty alert',84,137,'競合中']);
            for(const from of ['E','D'])edges.push({from,alert:true});
        }
        for(const {id,x,y} of Object.values(nodes)){
            const value=values(id);
            const label=conflict || ['A','B'].includes(id) ? value[0]+'個' : {D:'間隔50',E:'説明',M:'両方'}[id];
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
            btn.setAttribute('aria-label',`${prefix}版 ${name}、星${count}個、間隔${gap}${found.has(id)?'、確認済み':''}`);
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
            const work=at(node('button','work','未記録'),...pos);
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
            $('feedback').textContent=key==='merge'?'M から左へ線を一つだけたどろう。M 自身や、二つ以上前の版は選ばないよ。':
                key==='branch'?'A は5個の版。6個を記録した B から始めよう。':
                key==='clone'?'モコの行のいちばん右の丸を選ぼう。':
                'モコの origin/main は取得した情報だよ。作業中の版は一番下の main の行で見てね。';
            return;
        }
        found.add(id);
        if(found.size===pick.length)move(index+1,Array.from(found,x=>x.slice(-1)).join(' と ')+' を確認');
        else {
            const btn=graph.querySelector(`[data-id="${id}"]`);
            btn.classList.add('found');
            btn.setAttribute('aria-label',btn.title+'、確認済み');
            $('feedback').textContent=id+' を確認。もう一つの親はどれかな？';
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
        $('graph-title').textContent=view.rows?'手元と共有先':'コミットの履歴';
        $('step').textContent='第'+unit+'単元　／　'+(done?'練習完了':`ステップ ${index+1} / ${frames.length-1}`);
        const progress=node('progress','');
        progress.max=frames.length-1;
        progress.value=index;
        progress.setAttribute('aria-label','完了したステップ');
        $('step').append(progress);
        $('task').textContent=title;
        $('prompt').textContent=prompt;
        $('face').src='talk-lessons/assets/'+(done?'moko-celebrate':'pura-explain')+'.svg';
        $('face').alt=done?'モコ':'プラ';
        $('feedback').textContent='';
        $('command').textContent=command;
        $('result').textContent=result;
        $('actions').replaceChildren();
        if(pick.length) {
            const instruction=node('button','direct','グラフに移動 ↑');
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
                    return;
                }
                move(target??index+1,cmd||label);
            };
            $('actions').append(button);
        }
        if(done) {
            const quiz=node('a','','第'+unit+'単元の確認問題を解く');
            quiz.href='progress.html#lesson-'+unit;
            const next=node('a','',unit===12?'第13単元の図解へ →':'次の練習へ　'+titles[unit-7]+' →');
            next.href=unit===12?'github.html#unit-pr-review':'#'+chapters[unit-7];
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
        command='練習コピーを開く';
        gitLearning.enter(unit);
        const file=unit<=10?'local.html':'github.html';
        $('story').href='talk-lessons/'+file+'#chapter-'+num(unit);
        $('story').textContent='第'+unit+'単元の会話と解説';
        $('diagram').href=file+'#unit-'+key;
        $('diagram').textContent='第'+unit+'単元の図解';
        $('help').textContent=unit<11?'main は本編、experiment は試作。枝の名前は先端の版につきます。HEAD はいま作業している枝を指します。':
            '各行の一番右がその履歴の先端です。同じ文字は同じ版。点線は受け渡しを示します。origin/main は、手元で把握している共有先の main の位置です。';
        for(const link of $('units').children) {
            if(link.hash==='#'+key)link.setAttribute('aria-current','page');
            else link.removeAttribute('aria-current');
        }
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
