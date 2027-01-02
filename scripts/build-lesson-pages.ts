// SPDX-License-Identifier: MPL-2.0
import {visuals, walkthrough} from './conversation-visuals.ts';
import {school} from './git-school.ts';
import {appliedPlan, checkRoutes} from './git-routes.ts';
import {addGuideNavigation} from './guide-navigation.mjs';
import {readFile, writeFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {simulatorIntro} from './simulator-intro.ts';
import {gitIndex, exercise, practiceLink, indexAssets, indexSources, unitDiagrams} from './git-index.ts';
import {createHash} from 'node:crypto';
import {analyse, checkGuideAnchors, glossaryPage, lineAnchor, linkTerms, readGlossary, targetScript, targetStyle, writeScriptPages} from '@kubohiroya/turbowarp-plus-guides-template/src/glossary.mjs';
import template from '@kubohiroya/turbowarp-plus-guides-template/package.json' with {type: 'json'};
type Analysis = ReturnType<typeof analyse>;
type Glossary = Awaited<ReturnType<typeof readGlossary>>;
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// Colors are variables so the same pages follow the reader's light or dark setting.
const theme = ':root{color-scheme:light dark;--page:#f3f5fa;--ink:#263044;--card:#fff;--line:#d8dce7;--link:#584087;--soft:#eee8ff;--muted:#6b7389;--quote:#f7f5fc;--hit:#fff3c4}@media (prefers-color-scheme:dark){:root{--page:#172037;--ink:#edf2ff;--card:#222e47;--line:#435371;--link:#cabaff;--soft:#3e386b;--muted:#a3adc6;--quote:#2a3552;--hit:#5b4b12}}';
const style = theme + 'body{font:16px/1.8 system-ui,sans-serif;background:var(--page);color:var(--ink);margin:0}main{max-width:1760px;margin:auto;padding:24px}article{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;margin:18px 0}h1{font-size:26px}h2{font-size:20px}a{color:var(--link)}a:focus-visible{outline:3px solid currentColor}img{max-width:100%;height:auto}nav,a[data-project]{display:block;margin:12px 0}a[data-project]{padding:8px 12px;background:var(--soft);border-radius:6px}details{margin-top:12px}li{margin:6px 0}';
const notesHtml = (note: any, prefix: string) => note ? `<figure><img src="${prefix}${escape(note.figure.src)}" width="${note.figure.width}" height="${note.figure.height}" loading="lazy" alt="${escape(note.figure.alt)}"><figcaption>${escape(note.figure.caption)}</figcaption></figure><p>${escape(note.text)}</p><ul>${note.points.map((point: string) => `<li>${escape(point)}</li>`).join('')}</ul>${note.try ? `<p><strong>試すこと</strong>　${escape(note.try)}</p>` : ''}` : '';
// A stable content revision belongs to the nested project URL, not the editor URL.
export const projectRevision = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex').slice(0,16);
const editorHref = (project: string) => 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;autoplay=1&amp;screen=editor&amp;project_url=' + encodeURIComponent(project);
const localLinks = `<script>const editor=new URL(location.href).searchParams.get('editor');if(editor&&['127.0.0.1','localhost'].includes(location.hostname)){const base=new URL(editor,location.href);if(base.protocol==='http:'&&['127.0.0.1','localhost'].includes(base.hostname)){for(const a of document.querySelectorAll('[data-project],[data-lesson]')){const u=new URL(base);u.searchParams.set('lang','ja');if(a.dataset.project){u.searchParams.set('autoplay','1');u.searchParams.set('screen','editor');}u.searchParams.set(a.dataset.project?'project_url':'twPlusLesson',new URL(a.dataset.project||a.dataset.lesson,location.href).href);a.href=u.href;}for(const a of document.querySelectorAll('[data-catalog]')){const u=new URL(a.href);u.searchParams.set('editor',base.href);a.href=u.href;}for(const a of document.querySelectorAll('[data-course]')){const u=new URL('../specialists/'+a.dataset.course+'/talk-lessons/',location.href);u.searchParams.set('editor',base.href);a.href=u.href;}}}</script>`;
const page = (title: string, body: string) => `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title><style>${style}${targetStyle}</style><main>${body}</main>${localLinks}${targetScript}</html>\n`;
const transcript = (n: number, lesson: any, terms: {glossary: Glossary; analysis: Analysis}, images: Map<string, string>, starter: string) => {
    const {entry, manifest} = lesson;
    const unit = entry.id;
    const inScope = terms.glossary.scope.units.includes(unit);
    return manifest.sections.map((section: any, i: number) => {
        const seen = new Set<string>();
        const lines = section.steps.map((step: any) => {
            const id = inScope ? ` id="${escape(lineAnchor(unit, step.id))}"` : '';
            const text = inScope ? linkTerms(step.text, unit, step.id, sceneOrderOf(terms.analysis, unit, section.id, i),
                seen, terms.glossary, terms.analysis, '../glossary.html') : escape(step.text).replaceAll('\n', '<br>');
            const links = step.links?.map((link: any) => `<a href="${escape(link.url)}">${escape(link.label)}</a>`).join(' · ');
            const figure = images.get(unit + '/' + step.id) ?? '';
            return `<li${id}><strong>${step.actor === 'pura' ? 'プラ' : 'モコ'}</strong>：${text}${figure}${links ? '<p>' + links + '</p>' : ''}</li>`;
        });
        const simulation = section.id === 'feature' ? simulatorIntro(entry.unit) +
            `<p class="sim-action"><a href="../${exercise(n)!.url}" target="_blank" rel="noopener noreferrer">練習 ↗　この単元のシミュレーターを開く</a><small>別のタブで課題を達成すると、ここにプラとモコの続きが届きます。</small></p>` : '';
        const sequence = section.id === 'feature' ? walkthrough(entry.unit) : '';
        const movie = entry.unit === 'repository' && section.id === 'practice' ? `
            <figure id="first-save" class="first-save">
                <figcaption>操作のお手本　星集めをコピーして「Git 履歴」を開く（約19秒・音声なし）</figcaption>
                <video controls playsinline preload="none" width="1280" height="800" poster="assets/figures--results--repository-practice-1.svg"
                    aria-label="Git を有効にしたコピーで練習を始める手順" src="../examples/first-save.mp4"></video>
                <a href="../${starter}" download>星集めの練習SB3をダウンロード</a>
            </figure>` : '';
        return `<h3>${escape(section.title)}</h3>${movie}<ol>${lines.join('')}</ol>${simulation}${sequence}`;
    }).join('');
};
/** 会話の場面の通し番号（共通テンプレートの places と同じ数え方）。 */
const sceneOrderOf = (analysis: Analysis, unit: string, _scene: string, index: number) => (analysis.sceneBase.get(unit) ?? 0) + index + 1;

export async function buildLessonPages(root: string, course: any, lessons: any[]) {
    const output = path.join(root, 'docs/talk-lessons');
    const publicRoot = 'https://kubohiroya.github.io/turbowarp-plus-guides-' + course.id;
    const projectFiles = [...lessons.map(({entry}) => entry.id), course.legacyName, 'git-rally']
        .map(id => 'work/' + id + '-4.0.sb3');
    projectFiles.push('examples/star-start.sb3');
    const revisions = new Map(await Promise.all(projectFiles.map(async name =>
        [name, projectRevision(await readFile(path.join(root, 'docs', name)))] as const)));
    const versioned = (file: string) => {
        const revision = revisions.get(file);
        if (!revision) throw new Error('No revision for ' + file);
        return file + '?v=' + revision;
    };
    const project = (id: string) => versioned('work/' + id + '-4.0.sb3');
    const launch = (id: string) => editorHref(publicRoot + '/' + project(id));
    const index = lessons.map(({entry, manifest}: any) => ({...entry, title: manifest.title, summary: manifest.summary,
        project: '../' + project(entry.id), script: '../work/' + entry.id + '.k4.yml'}));
    await writeFile(path.join(output, 'index.json'), JSON.stringify({version: 1, course: course.id, title: course.title, lessons: index}, null, 2) + '\n');
    for (const [i, {entry, manifest}] of lessons.entries()) {
        const lesson = {...manifest, simulator: '../' + exercise(i + 1)!.url, diagrams: unitDiagrams(entry.unit)};
        await writeFile(path.join(output, entry.file), JSON.stringify(lesson, null, 2) + '\n');
    }
    const instructions = '<p>作品を開くと、練習用スプライトのコードと実行画面が並び、プラとモコの会話が始まります。ステージをクリックして次のセリフへ進みます。ステージにポインターを置いて Space キーを押すと、一時停止と再生を切り替えられます。会話の指示に沿って、練習用スプライトのコードで操作を試してください。プラとモコはPlus Editorの新レイアウトで案内します。旧レイアウトで開いたときは「切り替えて続ける」を選びます。初回から、左右の矢印キーで説明を、上下の矢印キーで場面を行き来できます。コードの編集中は、ステージをクリックして会話を進めてください。会話の「練習 ↗」から、この単元のシミュレーターを別タブで開けます。元のタブで会話を続けましょう。模擬練習では実際の操作待ちは解除されません。</p>';
    const native = (item: any) => `<a data-project="${escape(item.project)}" href="${launch(item.id)}">${escape(item.title)}を開いて始める</a>`;
    const diagramLinks = index.map(item => ({
        id: item.id, project: project(item.id), href: launch(item.id)
    }));
    const glossary = await readGlossary(root);
    checkRoutes(index, glossary.scope.units);
    const analysis = analyse(glossary, lessons);
    if (analysis.problems.length) console.warn('用語索引の検査：\n  ' + analysis.problems.join('\n  '));
    const guide = await checkGuideAnchors(glossary, path.join(root, '../turbowarp-plus-guides-editor'));
    if (guide.problems.length) throw new Error(guide.problems.join('\n'));
    const terms = {glossary, analysis};
    const unitHref = (unit: string) => launch(unit).replaceAll('&amp;', '&');
    const chapterOf = (unit: string) => index.findIndex((item: any) => item.id === unit) + 1;
    const applied = index.filter(item => item.part === 4);
    const pending = appliedPlan.slice(applied.length);
    const status = pending.length ? (applied.length ? '（一部準備中）' : '（準備中）') : '';
    const preview = pending.length ? `<section data-planned><h2>これから公開する単元</h2><ol start="${16 + applied.length}">${pending.map(([,title]) => '<li>' + escape(title) + '（準備中）</li>').join('')}</ol></section>` : '';
    const appliedGuide = '<p><strong>実習前の確認</strong>　一人で学ぶときはシミュレーターで上演や役割分担を試せます。班の作品は先生から受け取ってください。認証を伴う共同操作と公開は実機確認中です。</p>' +
        '<p>後編を終えた人、または同じ操作ができる人向けです。講座の会話は講座用SB3で読みます。セリフや絵を変えるときは、班で複製した練習用の作品フォルダを開いてください。</p>' +
        '<p><a href="practice-guide.html#applied">応用編の準備・実習の記録</a> · <a href="https://kubohiroya.github.io/turbowarp-plus-guides-kamishibai-authoring/talk-lessons/">紙芝居の作り方を学ぶ</a></p>';
    const routes = [
        {file: 'local.html', title: 'Git講座 前編：GitHubなしで学ぶGit', summary: '第1〜10単元。自分の作品を記録・比較・復元し、ローカルで分岐・統合する。GitHubのアカウントは不要です。第9・10単元の実操作では外部Gitが必要です。', items: index.filter(item => item.part < 3), extra: '<p>Scratchの基本操作と対応するPlus Editorを用意してください。<a href="practice-guide.html#prerequisites">受講前の確認</a> · <a href="practice-guide.html">練習環境・練習SB3・ZIP</a></p>'},
        {file: 'github.html', title: 'Git講座 後編：GitHubで共同制作を学ぶ', summary: '第11〜15単元。GitHubアカウント作成済みで、許可された練習リポジトリを使えることが実践受講の条件です。', items: index.filter(item => item.part === 3), extra: '<p>前編を修了するか同等のGit知識を持ち、本人のGitHubアカウント、利用条件を満たす年齢、認証できる環境、許可された練習リポジトリと必要な権限を準備してください。アカウントなしでは第12単元の送信、第13単元のPR・レビュー、第14単元のマージ、第15単元の実公開を実施できません。模擬演習のみの場合は実技未実施です。</p><p><a href="practice-guide.html#github-prerequisites">後編の受講条件・実習手順（必読）</a> · <a href="local.html">前編へ</a></p>'},
        {file: 'applied.html', title: 'Git講座 応用編：GitHubで紙芝居を共同制作しよう' + status,
            summary: '第16〜25単元。My-Urashima の練習作品「玉手箱の約束」の結末を班で考え、セリフや絵を変えて上演し、公開してよいか話し合います。実習には本人のGitHubアカウントと許可された練習先が必要です。',
            items: applied, extra: appliedGuide}
    ];
    const files = new Map(routes.flatMap(route => route.items.map(item => [item.id, route.file] as const)));
    const conversation = (unit: string) => {
        const file = files.get(unit);
        if (!file) throw new Error('Missing conversation for ' + unit);
        return file;
    };
    await writeScriptPages(root, lessons, glossary, unitHref, style, conversation);
    await writeFile(path.join(root, 'docs/glossary.html'), glossaryPage(glossary, analysis, unitHref, chapterOf, style, [], conversation));
    const exercises = JSON.parse(await readFile(path.join(root, 'story/applied-practice.json'), 'utf8'));
    const practicePanel = (i: number) => {
        const activity = exercises[i - 15];
        const n = i + 1;
        const adjacent = (step: number, label: string) => index[i + step]?.part === 4 ?
            `<a href="applied.html#chapter-${n + step}">${label}（第${n + step}単元）</a>` : '';
        return `<section id="work-${n}"><h3>第${n}単元の実習</h3><p><a href="../practice-guide.html#applied">班の作品を準備する・途中から始める</a></p>
            <ol>${activity.steps.map((step: string) => '<li>' + escape(step) + '</li>').join('')}</ol>
            <details><summary>うまくいかないとき</summary><p>${escape(activity.recovery)}</p></details>
            <p><strong>確認問題</strong>　${escape(activity.question)}</p>
            <details><summary>解答例を読む</summary><p>${escape(activity.answer)}</p></details>
            <nav aria-label="第${n}単元の移動">${[adjacent(-1,'前へ'), adjacent(1,'次へ')].filter(Boolean).join(' · ')}</nav></section>`;
    };
    const {images} = await visuals(root, lessons);
    const solo = (n: number) => {
        const anchor = ['issue', 'pr', 'review'][n - 20];
        return anchor ? '<p><a href="../solo-review.html#' + anchor + '">一人で練習する（アカウント不要）</a></p>' : '';
    };
    const practiceLinks = (n: number, part: number) => {
        if (n === 1) return '<p><a href="#first-save">コピー保存を動画で見る</a> · <a href="../practice-guide.html#prerequisites">星集めの練習を準備する</a></p>';
        if (n === 13 || n === 14) return '<p><a href="../practice-guide.html#mock-pr">模擬PRとレビューの練習を開く</a></p>';
        return part === 4 ? solo(n) : '<p><a href="../practice-guide.html">練習用の履歴を準備する</a>（<a href="../examples/practice-repositories.zip" download>練習フォルダZIP</a>）。実操作ができない場合はシミュレーターや図解を使い、実技は未実施として記録してください。</p>';
    };
    const cards = index.map((item: any, i: number) => `<article id="chapter-${String(i + 1).padStart(2, '0')}"><h2>${i + 1}　${escape(item.title)}</h2><p>${escape(item.summary)}</p>${native(item)}<details class="alt-use"><summary>この教材を別の形で利用する</summary><ul><li><a href="${escape(item.script)}">DSL台本</a></li><li><a href="${escape(item.project)}" download>作品を保存</a></li><li><a data-lesson="${escape(item.file)}" href="https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;twPlusLesson=${encodeURIComponent(publicRoot + '/talk-lessons/' + item.file)}">今の作品で会話ガイドを開く</a></li></ul></details><dl><dt>所要時間の目安</dt><dd>${item.minutes}分</dd><dt>開始条件</dt><dd>${escape(item.start)}</dd><dt>終了条件</dt><dd>${escape(item.end)}</dd></dl>${practiceLink(i + 1, '../')}${practiceLinks(i + 1, item.part)}<details class="transcript" open><summary>会話と操作手順を読む</summary>${transcript(i + 1, lessons[i], terms, images, versioned('examples/star-start.sb3'))}</details>${item.part === 4 ? practicePanel(i) : ''}<nav class="chapter-links"><a href="../progress.html#lesson-${i+1}">理解度を確認</a><a href="#units">単元一覧に戻る</a><a data-catalog href="../${conversation(item.id)}#unit-${escape(item.unit)}">この単元の図解を見る</a></nav></article>`);
    // Terms may be defined again in another scene. Preserve the first definition anchor,
    // but don't duplicate the ID when a conversation is repeated on a route page.
    const uniqueDefinitions = (html: string) => {
        const ids = new Set<string>();
        return html.replace(/<dfn data-glossary id="([^"]+)">/g, (tag, id) => {
            if (ids.has(id)) return '<dfn data-glossary>';
            ids.add(id);
            return tag;
        });
    };
    const rally = '<section><h2>図解　星を6個に増やした変更を、GitHubを通して届ける</h2>' +
        '<p>講座と同じ星集めゲームを例にした図解です。「3/5」の3は集めた星の数、5はコードで決めた最大数です。最大数を6にして「3/6」にすると、どの変更がGitHubを通って仲間に届くのかを、プラとモコが説明します。</p>' +
        '<a data-project="../' + project('git-rally') + '" href="' + launch('git-rally') +
        '">図解を再生</a><details class="alt-use"><summary>この教材を別の形で利用する</summary><ul>' +
        '<li><a href="../' + project('git-rally') + '" download>作品を保存</a></li><li><a href="../work/git-rally-dsl4.zip" download>編集用の台本と素材</a></li></ul></details></section>';
    const version = JSON.parse(await readFile(path.join(root, 'app-release.json'), 'utf8')).version;
    const progressUnits = routes.flatMap(route => route.items.map(item => {
        const n = chapterOf(item.id);
        const practice = exercise(n);
        if (!practice) throw new Error('Missing practice for unit ' + n);
        return {n, title: item.title.replace(/^Git：/, ''), file: route.file, unit: item.unit,
            exercise: practice.url, fileCheck: practice.fileCheck};
    })).sort((a,b) => a.n - b.n);
    await writeFile(path.join(root, 'docs/progress-units.js'), '// Generated from the lesson index.\nwindow.gitUnits = ' +
        JSON.stringify(progressUnits, null, 2) + ';\n');
    // Both handouts use the same exercise routes as the course and progress tracker.
    const practiceGoals = [
        ['練習用コピーを開き、履歴を調べる','保存先と編集中の作品を指し、履歴が空の理由を言える'],
        ['コピー保存と上書きを比べる','保存先が変わってもコミット数が増えないと予測する'],
        ['星の個数と間隔の差分を読む','＋と−から予定外の間隔変更を見つける'],
        ['変更の理由を添えて記録する','背景の試作を外し、個数の変更とゴールとの関係を述べる'],
        ['過去のコードを読み比べる','BとCで異なる命令を指し、現在の版を答える'],
        ['別プレイヤーで試してから復元する','閉じた直後と復元後で間隔がどう違うか示す'],
        ['元の作品を守ってコピーで復旧する','復元先を確認し、元のCとコピーのRを区別する'],
        ['試作の枝を作りHEADを追う','本編が動かない理由をグラフ上で説明する'],
        ['早送りと二つの親を比べる','どの枝で統合し、何が親になるか示す'],
        ['競合を中止し、合意した数で解決する','中止したときに残る版と解決後の数を示す'],
        ['履歴ごと複製する','片方だけに保存した変更がどこから見えるか説明する'],
        ['送信・取得・取り込みを試す','取得後と取り込み後で動いた先端を指す'],
        ['星を増やすPRを組み立てる','枝の向き、相談番号、変更理由、再現手順を確認する'],
        ['検査と承認を照合し本編を更新する','失敗や古い承認で止まり、最新の版を手元で試す'],
        ['公開前の履歴と利用条件を点検する','履歴の情報と班内限定の許可を指して公開を見送る'],
        ['開始版と完成見本を上演する','約束の場面と結末の言葉・絵の違いを示す'],
        ['班のリポジトリを複製する','所有者と開始版を確認し、両方で素材を確認する'],
        ['乙姫の一言を記録して戻す','自動更新された値と画面設定を区別し、元のBとコピーのRを比べる'],
        ['背景と効果音を一つずつ替える','背景だけの変更と音を加えた効果を説明する'],
        ['相談をIssueにして分担する','二人が同じ場面に触れる順序と確認役を決める'],
        ['枝を使って別の結末を作る','二つの枝で衣装とセリフが合うか上演で確認する'],
        ['レビューで指摘し、修正版を再確認する','版と場面を示して矛盾を伝え、修正版の煙と箱を確かめる'],
        ['二つのセリフの競合を解消する','両者の意図が残る文を作り、それぞれのコピーを更新する'],
        ['検査ログを読み、素材を直して再検査する','失敗の原因と修正版の結果を示し、演出も確かめる'],
        ['配布範囲を選び、以前の版に復帰する','許可と版の目印を照合し、取得後に上演する']
    ];
    for (const teacher of [false,true]) {
        const file = path.join(root,'docs',teacher?'teacher-guide.html':'practice-guide.html');
        let source = await readFile(file,'utf8');
        if (!teacher) {
            const example = 'examples/star-start.sb3';
            const starter = versioned(example);
            const launchUrl = 'project_url=' + encodeURIComponent(publicRoot + '/' + starter);
            source = source.replace(/project_url=[^"\s]*star-start\.sb3(?:%3Fv%3D[a-f0-9]+)?/, launchUrl)
                .replace(/href="examples\/star-start\.sb3(?:\?v=[a-f0-9]+)?"/, `href="${starter}"`);
            if (!source.includes(launchUrl)) throw new Error('Missing starter launch');
        }
        const marker = /<!-- practice-map -->[\s\S]*?<!-- end-practice-map -->/;
        if (!marker.test(source)) throw new Error('Missing practice map in '+file);
        const groups = ['前編','後編','応用編'].map((name,i)=>{
            const cards = progressUnits.filter(u=>u.file===['local.html','github.html','applied.html'][i]).map(u=>{
                const [task,evidence] = practiceGoals[u.n-1]!;
                return `<li><a href="${u.exercise}">${u.n}　${task}</a>${teacher?'<p>'+evidence+'。</p>':'　<a href="progress.html#lesson-'+u.n+'">確認問題</a>'}</li>`;
            });
            return `<details><summary>${name}　${cards.length}単元</summary><ul>${cards.join('\n')}</ul></details>`;
        });
        await writeFile(file,source.replace(marker,'<!-- practice-map -->\n'+groups.join('\n')+'\n<!-- end-practice-map -->'));
    }
    const catalog = school(routes, false, localLinks, version);
    const talk = school(routes, true, localLinks + targetScript, version);
    for (const [i, route] of routes.entries()) {
        const key = route.file.replace('.html', '');
        const id = i === 0 ? 'git-index' : 'git-index-' + key;
        const diagrams = !route.items.length ? '' : await gitIndex(root, diagramLinks, {
            id, title: '動く図解目次', units: new Set(route.items.map(item => item.unit)), conversation: route.file
        });
        const prepare = (prefix: string) => `<details class="start">
            <summary>${i ? '実習の準備とGitHubの利用条件' : '準備と練習用の作品'}</summary><p>${escape(route.summary)}</p>${route.extra}</details>`
            .replaceAll('href="practice-guide.html', 'href="' + prefix + 'practice-guide.html');
        const list = route.items.map(item => {
            const n = String(chapterOf(item.id)).padStart(2,'0');
            return `<a href="#chapter-${n}"><b>${n}</b> ${escape(item.title.replace(/^Git：/,''))}</a>`;
        }).join('');
        const routeCards = uniqueDefinitions(route.items.map(item => cards[chapterOf(item.id) - 1]).join('\n'));
        const upcoming = i === 2 ? preview : '';
        await writeFile(path.join(root, 'docs', route.file), catalog(i, prepare('') + diagrams + upcoming));
        await writeFile(path.join(output, route.file), talk(i, prepare('../') +
            `<nav id="units" class="lesson-list" aria-label="単元を選ぶ">${list}</nav>` +
            '<details><summary>会話の進め方</summary>' + instructions + '</details>' +
            routeCards + upcoming + (i === 1 ? rally : '')));
    }
    await writeFile(path.join(output, 'index.html'), talk(-1, ''));
    const workLinks = index.map(item => `<li>${native({...item, project: path.posix.basename(project(item.id))})}</li>`).join('');
    await writeFile(path.join(root, 'docs/work', course.legacyName + '-index.html'), page(course.title,
        `<h1>${escape(course.title)}</h1>${instructions}<a data-catalog href="../talk-lessons/">単元ごとの会話と解説</a><ol>${workLinks}</ol><a data-project="${path.posix.basename(project(course.legacyName))}" href="${launch(course.legacyName)}">全単元を続けて開く</a>`));
    if (course.id === 'intro') {
        const courses = JSON.parse(await readFile(path.join(root, 'story/specialist-courses.json'), 'utf8'));
        await writeFile(path.join(output, 'specialists.html'), page('プラとモコの専門講座', '<h1>専門11講座・66単元</h1><p>すべての単元を編集可能な紙芝居DSLで用意しています。</p><a data-catalog href="index.html">入門56単元へ</a>' + courses.map((c: any) => `<article><h2>${escape(c.title)}</h2><p>${escape(c.summary)}</p><a data-course="${escape(c.id)}" href="https://kubohiroya.github.io/turbowarp-plus-guides-${c.id}/talk-lessons/">6単元の台本を選ぶ</a></article>`).join('')));
    } else {
        const all = project(course.legacyName);
        const extras = `<div class="extras">
            <details><summary>全単元を続けて学ぶ</summary>${instructions}
            <a data-project="${all}" href="${launch(course.legacyName)}">全単元をエディターで開く</a></details>
            <details><summary>星集めゲームで見るGitHubの流れ</summary>${rally.replaceAll('../work/', 'work/')}</details>
            <details><summary>参考資料</summary><ul><li><a href="https://git-scm.com/book/ja/v2">Pro Git 日本語版</a></li>
            <li><a href="https://kubohiroya.github.io/turbowarp-plus-editor/features/git/">TurboWarp Plus Editorの作品フォルダとGit</a></li></ul></details></div>`;
        await writeFile(path.join(root, 'docs/index.html'), catalog(-1, extras));
    }
}

export async function recordTalkBuild(root: string, course: any, lessons: any[]) {
    await addGuideNavigation(root, course.id);
    const output = path.join(root, 'docs/talk-lessons');
    const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
    const sources = [...(await visuals(root, lessons, false)).sources, 'scripts/record-first-save.mjs', 'scripts/conversation-visuals.ts', 'scripts/git-school.ts', 'scripts/git-routes.ts', 'story/applied-practice.json', 'scripts/guide-navigation.mjs', ...indexSources.map(file => 'scripts/' + file), ...indexAssets.map(file => 'story/' + file), 'story/course.json', 'story/glossary.yml', ...(course.id === 'intro' ? [] : ['story/unit-notes.json']), ...lessons.flatMap(({entry}: any) => ['story/' + entry.source, 'story/' + entry.presentation]),
        ...['build-talk-lessons.ts', 'build-talk-assets.ts', 'cast-art.ts', 'build-lesson-pages.ts', 'lesson-dsl.ts'].map(s => 'scripts/' + s),
        ...['pura-explain.svg', 'moko-think.svg', 'moko-celebrate.svg'].map(s => 'story/assets/' + s),
        ...(course.id === 'intro' ? ['story/specialist-courses.json', 'exercises/talk/functions-practice.sprite3', 'exercises/talk/keyword-search.sprite3'] :
            ['scripts/simulator-intro.ts', 'scripts/render-simulator-gifs.ts', 'scripts/talk-sprite-builder.ts', 'scripts/talk-star-practice.ts', 'exercises/talk/practice.ts', ...course.extraSources])];
    const glossary = await readGlossary(root);
    const files = ['../classroom.html', '../classroom.js', '../classroom.css', '../learning-file.js', '../questions.js',
        '../practice-coach.js', '../remote.html', '../remote.css', '../remote-model.js', '../remote-practice.js', '../remote-motion.js', '../remote.js',
        '../transfer.html', '../transfer.css', '../transfer.js',
        '../workshop.html', '../workshop.css', '../workshop-model.js', '../workshop-practice.js', '../workshop.js',
        '../report.html', '../report.css', '../report.js', '../study.js', '../practice-guide.html', '../practice-lab.html', '../practice-lab.js', '../practice-lab.css',
        '../story-lab/311db3d89b8655e93fab1cee54f44702.png', '../history-lab.html', '../history-lab.js', '../history-lab.css',
        '../progress.html', '../progress.css', '../progress-units.js', '../progress.js', '../learning.js', '../simulator-nav.js', '../simulator-nav.css',
        '../git-sim.html', '../story-lab/team.js', '../story-lab/sim.js', '../story-lab/sim.css',
        '../story-lab.html', '../story-lab/lab.css', '../story-lab/lab.js', '../story-lab/check.js', '../story-lab/fixture.js', '../examples/tamatebako.zip',
        '../star-lab.html', '../star-lab.css', '../star-lab.js', '../examples/first-save.mp4', '../conversation.js', '../git-school.css', 'index.json', 'index.html', '../glossary.html', ...glossary.scope.units.map(unit => 'scripts/' + unit + '.html'), ...(course.id === 'intro' ? ['specialists.html'] : ['../index.html', '../local.html', '../github.html', '../applied.html', 'applied.html', 'local.html', 'github.html', 'practice-checks.json']),
        ...lessons.map(({entry}: any) => entry.file), ...(await readdir(path.join(output, 'assets'))).map(file => 'assets/' + file)];
    await writeFile(path.join(output, 'build-manifest.json'), JSON.stringify({version: 1, issue: 'kubohiroya/turbowarp-plus-guides-editor#5',
        course: course.id, lessons: lessons.length, template: template.version,
        sources: Object.fromEntries(await Promise.all(sources.map(async file => [file, sha(await readFile(path.join(root, file)))]))),
        files: Object.fromEntries(await Promise.all(files.map(async file => [file, sha(await readFile(path.join(output, file)))])))}, null, 2) + '\n');
}
