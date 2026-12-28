// SPDX-License-Identifier: MPL-2.0
// 外部Gitの操作の図の定義。実行して写すのは scripts/render-terminal-figures.mjs。
/** t は練習作品の言葉の訳（日本語ならそのまま）。ZIPもその言語のものを使う。 */
export function terminalsFor(t=text=>text,locale){
const zip=`docs/${locale?locale+'/':''}examples/practice-repositories.zip`;
// 呼び出しの引数の名前。日本語版のZIPと、後から作った英語版のZIPで違う。
const [count,gap]=locale?['"count"','"gap"']:['星を並べる-0','git-fixture-argument-星を並べる-1'];
const any=(...texts)=>new RegExp(texts.join('|'));
const graph='git log --graph --all --oneline',share=[['','git -C shared.git symbolic-ref HEAD refs/heads/main']];
const edit=(cwd,from,to)=>[cwd,`node -e "const f='project.source.json',fs=require('fs'),s=fs.readFileSync(f,'utf8'),k='${gap.replaceAll('"','\\"')}',i=s.indexOf(k),j=s.indexOf('${from}',i);fs.writeFileSync(f,s.slice(0,j)+'${to}'+s.slice(j+'${from}'.length))"`];
const pushed=[...share,edit('pura','\\"60\\"','\\"50\\"'),['pura','git commit -qam "'+t('C: 星6個・間隔50')+'"']];
const terminals={
 'git-merge':{'practice-0':{caption:'マージの前：main は B、experiment は一つ先の D',alt:'コマンド git log の出力。D: 間隔50、B: 星6個・間隔60、A: 星5個・間隔60 が一列に並び、main は B、experiment は D にある。',mark:any(t('D: 間隔50'),t('B: 星6個・間隔60')),
   commands:[['09-fast-forward',graph+' --decorate']],text:['experiment',t('D: 間隔50'),'main',t('B: 星6個・間隔60')]},
  'practice-1':{caption:'早送りの後：main と experiment が同じ D を指す',alt:'git merge --ff-only experiment の出力に Fast-forward と出ている。続く履歴では、D の行に main と experiment の両方の名前がある。',mark:/Fast-forward|main.*experiment|experiment.*main/,
   commands:[['09-fast-forward','git merge --ff-only experiment'],['09-fast-forward',graph+' --decorate']],text:['Fast-forward','main, experiment',t('D: 間隔50')]},
  'practice-2':{caption:'統合の後：いちばん上の統合コミットから、二本の線が出ている',alt:'git merge experiment の後の履歴。いちばん上に統合コミットがあり、そこから D: 間隔50 と E: 背景案の説明 の二本に分かれ、B で合流する。',mark:/Merge branch|\|\\/,
   commands:[['09-merge','git merge experiment'],['09-merge',graph]],text:["Merge branch 'experiment'",t('D: 間隔50'),t('E: 背景案の説明'),t('B: 星6個・間隔60')]},
  'practice-3':{caption:'統合した結果：間隔50の作品と、説明ファイルの両方がある',alt:'git show --stat で、二つの親から来た変更を確かめている。作品のファイル project.source.json と background-note.txt が並んでいる。',mark:/background-note|project\.source/,
   setup:[['09-merge','git merge -q experiment']],commands:[['09-merge','git diff --stat HEAD~2 HEAD'],['09-merge','git ls-files project.source.json background-note.txt']],text:['background-note.txt','project.source.json']}},
 'git-conflict':{'practice-0':{caption:'同じ数を両方で変えたので止まる：競合中のファイルは both modified',alt:'git merge experiment の出力に CONFLICT と出ている。git status では project.source.json が both modified になっている。',mark:/CONFLICT|both modified/,
   commands:[['10-conflict','git merge experiment'],['10-conflict','git status']],text:['CONFLICT','both modified:   project.source.json']},
  'practice-1':{caption:'共通の B は6個。main は7個、experiment は8個に変えていた',alt:'三つの版の project.source.json にある個数を取り出した結果。B は 6、main は 7、experiment は 8。',mark:/"[678]"/,
   commands:[['main~1',t('共通の B の個数')],['main',t('main の個数')],['experiment',t('experiment の個数')]].map(([v,name])=>['10-conflict',`git show ${v}:project.source.json | grep -A6 '${count}' | grep -o '"[0-9]"'`,name]),text:['"6"','"7"','"8"']},
  'practice-2':{caption:'7個を選んだ後：競合の印（<<<<<<<）は残っていない',alt:'git restore で main の内容を採用した後、競合の印を探した結果が 0 件になっている。',mark:/^0$/,
   setup:[['10-conflict','git merge -q experiment']],commands:[['10-conflict','git restore --source=HEAD -- project.source.json'],['10-conflict',"grep -c '<<<<<<<' project.source.json"]],text:['\n0']},
  'practice-4':{caption:'記録した後：統合コミットから二本の線が出て、作業中の変更はない',alt:'履歴のいちばん上に「7個に合意して統合」があり、E: 星7個 と D: 星8個 の二つにつながっている。git status は変更なし。',mark:any(t('7個に合意して統合'),'nothing to commit'),
   setup:[['10-conflict','git merge -q experiment; git restore --source=HEAD -- project.source.json; git add project.source.json; git commit -qm "'+t('7個に合意して統合')+'"']],commands:[['10-conflict',graph],['10-conflict','git status']],text:[t('7個に合意して統合'),t('E: 星7個'),t('D: 星8個'),'nothing to commit']}},
 'git-clone':{'practice-0':{caption:'新しいコピー practice-clone ができた',alt:'git clone shared.git practice-clone の出力と、フォルダの一覧。practice-clone が増えている。',mark:/practice-clone/,setup:share,
   commands:[['','git clone shared.git practice-clone'],['','ls -d moko practice-clone pura shared.git']],text:['Cloning into','practice-clone']},
  'practice-1':{caption:'取得した履歴は B まで。共有先の名前は origin',alt:'git log には B と A があり、git remote -v には origin と shared.git が出ている。',mark:any(t('B: 星6個・間隔60'),'origin'),setup:[...share,['','git clone -q shared.git practice-clone']],
   commands:[['practice-clone','git log --oneline'],['practice-clone','git remote -v']],text:[t('B: 星6個・間隔60'),'origin','shared.git']}},
 'git-remote':{'practice-0':{caption:'pura で送った結果：shared.git の main が B から C へ進む',alt:'git push origin main の出力。main から main へ、B から C に進んだと出ている。',mark:/main -> main/,setup:pushed,
   commands:[['pura','git push origin main'],['pura','git log --oneline --decorate']],text:['main -> main',t('C: 星6個・間隔50')]},
  'practice-1':{caption:'moko で fetch した後：進んだのは origin/main だけ。main はまだ B',alt:'履歴の C の行に origin/main、B の行に HEAD と main がある。',mark:/origin\/main|HEAD/,setup:[...pushed,['pura','git push -q origin main'],['moko','git fetch -q origin']],
   commands:[['moko',graph+' --decorate']],text:['origin/main',t('C: 星6個・間隔50'),'HEAD -> main']},
  'practice-2':{caption:'取り込んだ後：moko の main も C になる',alt:'git pull --ff-only の出力に Fast-forward と出ている。履歴では C の行に HEAD、main、origin/main が並ぶ。',mark:/Fast-forward|HEAD/,setup:[...pushed,['pura','git push -q origin main'],['moko','git fetch -q origin']],
   commands:[['moko','git pull --ff-only origin main'],['moko','git log --oneline --decorate']],text:['Fast-forward',t('C: 星6個・間隔50')]},
  'practice-4':{caption:'両方が進んだときは止まる：共有先を上書きせずに相談する',alt:'moko で git pull --ff-only を実行した結果。Not possible to fast-forward, aborting. と出て止まっている。',mark:/fatal|Not possible/,setup:[...pushed,['pura','git push -q origin main'],['moko','echo memo > note.txt; git add note.txt; git commit -qm "'+t('説明を追加')+'"; git fetch -q origin']],
   commands:[['moko','git pull --ff-only origin main']],text:['Not possible to fast-forward']}},
 'git-publish-safely':{'practice-1':{caption:'.gitignore が効くのは、まだ記録していないファイルだけ',alt:'.gitignore に二つの名前を書いた後の結果。git status に untracked-dummy.txt は出ない。git ls-files には tracked-dummy.txt がまだ残っている。',mark:/tracked-dummy\.txt$/,
   setup:[['15-safety','printf "untracked-dummy.txt\\ntracked-dummy.txt\\n" >> .gitignore']],commands:[['15-safety','git status --short'],['15-safety','git ls-files | grep dummy']],text:[' M .gitignore','tracked-dummy.txt']},
  'practice-2':{caption:'一度記録した内容は、.gitignore に書いた後も履歴から読める',alt:'git show HEAD:tracked-dummy.txt の出力に、ダミーの文字がそのまま出ている。',mark:/./,
   setup:[['15-safety','printf "tracked-dummy.txt\\n" >> .gitignore']],commands:[['15-safety','git show HEAD:tracked-dummy.txt']],text:['\n']}},
};
return {zip,terminals};
}
