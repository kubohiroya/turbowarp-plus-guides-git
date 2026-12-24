// SPDX-License-Identifier: MPL-2.0
import {appliedPlan, checkRoutes} from './git-routes.ts';
import {addGuideNavigation} from './guide-navigation.mjs';
import {readFile, writeFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {gitIndex, indexAssets, indexSources, unitDiagrams} from './git-index.ts';
import {createHash} from 'node:crypto';
import {analyse, checkGuideAnchors, glossaryPage, lineAnchor, linkTerms, readGlossary, targetScript, targetStyle, writeScriptPages, type Analysis, type Glossary} from './glossary.ts';
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// Colors are variables so the same pages follow the reader's light or dark setting.
const theme = ':root{color-scheme:light dark;--page:#f3f5fa;--ink:#263044;--card:#fff;--line:#d8dce7;--link:#584087;--soft:#eee8ff;--muted:#6b7389;--quote:#f7f5fc;--hit:#fff3c4}@media (prefers-color-scheme:dark){:root{--page:#172037;--ink:#edf2ff;--card:#222e47;--line:#435371;--link:#cabaff;--soft:#3e386b;--muted:#a3adc6;--quote:#2a3552;--hit:#5b4b12}}';
const style = theme + 'body{font:16px/1.8 system-ui,sans-serif;background:var(--page);color:var(--ink);margin:0}main{max-width:960px;margin:auto;padding:24px}article{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;margin:18px 0}h1{font-size:26px}h2{font-size:20px}a{color:var(--link)}a:focus-visible{outline:3px solid currentColor}img{max-width:100%;height:auto}nav,a[data-project]{display:block;margin:12px 0}a[data-project]{padding:8px 12px;background:var(--soft);border-radius:6px}details{margin-top:12px}li{margin:6px 0}';
const notesHtml = (note: any, prefix: string) => note ? `<figure><img src="${prefix}${escape(note.figure.src)}" width="${note.figure.width}" height="${note.figure.height}" loading="lazy" alt="${escape(note.figure.alt)}"><figcaption>${escape(note.figure.caption)}</figcaption></figure><p>${escape(note.text)}</p><ul>${note.points.map((point: string) => `<li>${escape(point)}</li>`).join('')}</ul>${note.try ? `<p><strong>試すこと</strong>　${escape(note.try)}</p>` : ''}` : '';
const editorHref = (project: string) => 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;autoplay=1&amp;screen=editor&amp;project_url=' + encodeURIComponent(project);
const localLinks = `<script>const editor=new URL(location.href).searchParams.get('editor');if(editor&&['127.0.0.1','localhost'].includes(location.hostname)){const base=new URL(editor,location.href);if(base.protocol==='http:'&&['127.0.0.1','localhost'].includes(base.hostname)){for(const a of document.querySelectorAll('[data-project],[data-lesson]')){const u=new URL(base);u.searchParams.set('lang','ja');if(a.dataset.project){u.searchParams.set('autoplay','1');u.searchParams.set('screen','editor');}u.searchParams.set(a.dataset.project?'project_url':'twPlusLesson',new URL(a.dataset.project||a.dataset.lesson,location.href).href);a.href=u.href;}for(const a of document.querySelectorAll('[data-catalog]'))a.href=a.href+(a.href.includes('?')?'&':'?')+'editor='+encodeURIComponent(base.href);for(const a of document.querySelectorAll('[data-course]')){const u=new URL('../specialists/'+a.dataset.course+'/talk-lessons/',location.href);u.searchParams.set('editor',base.href);a.href=u.href;}}}</script>`;
const page = (title: string, body: string) => `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title><style>${style}${targetStyle}</style><main>${body}</main>${localLinks}${targetScript}</html>\n`;
const transcript = (sections: any[], withLinks = true, unit = '', terms?: {glossary: Glossary; analysis: Analysis}) => {
    const inScope = terms?.glossary.scope.units.includes(unit);
    // 場面ごとに、最初に出てきた用語を索引へリンクする（途中の場面から読む人のため）。
    return sections.map((s, i, _all, seen = new Set<string>()) => `<h3>${escape(s.title)}</h3><ol>${s.steps.map((step: any) => `<li${inScope ? ` id="${escape(lineAnchor(unit, step.id))}"` : ''}><strong>${step.actor === 'pura' ? 'プラ' : 'モコ'}</strong>：${inScope ? linkTerms(step.text, unit, step.id, sceneOrderOf(terms!.analysis, unit, s.id, i), seen, terms!.glossary, terms!.analysis, '../glossary.html') : escape(step.text).replaceAll('\n', '<br>')}${withLinks && step.links?.length ? '<p>' + step.links.map((link: any) => `<a href="${escape(link.url)}">${escape(link.label)}</a>`).join(' · ') + '</p>' : ''}</li>`).join('')}</ol>`).join('');
};
/** 会話の場面の通し番号（glossary.ts の places と同じ数え方）。 */
const sceneOrderOf = (analysis: Analysis, unit: string, _scene: string, index: number) => (analysis.sceneBase.get(unit) ?? 0) + index + 1;

export async function buildLessonPages(root: string, course: any, lessons: any[]) {
    const output = path.join(root, 'docs/talk-lessons');
    const publicRoot = 'https://kubohiroya.github.io/turbowarp-plus-guides-' + course.id;
    const index = lessons.map(({entry, manifest}: any) => ({...entry, title: manifest.title, summary: manifest.summary,
        project: '../work/' + entry.id + '-4.0.sb3', script: '../work/' + entry.id + '.k4.yml'}));
    await writeFile(path.join(output, 'index.json'), JSON.stringify({version: 1, course: course.id, title: course.title, lessons: index}, null, 2) + '\n');
    for (const {entry, manifest} of lessons) {
        const lesson = {...manifest, diagrams: unitDiagrams(entry.unit)};
        await writeFile(path.join(output, entry.file), JSON.stringify(lesson, null, 2) + '\n');
    }
    const instructions = '<p>作品を開くと、練習用スプライトのコードと実行画面が並び、プラとモコの会話が始まります。ステージをクリックして次のセリフへ進みます。ステージにポインターを置いて Space キーを押すと、一時停止と再生を切り替えられます。会話の指示に沿って、練習用スプライトのコードで操作を試してください。プラとモコはPlus Editorの新レイアウトで案内します。旧レイアウトで開いたときは「切り替えて続ける」を選びます。初回から、左右の矢印キーで説明を、上下の矢印キーで場面を行き来できます。コードの編集中は、ステージをクリックして会話を進めてください。説明を飛ばしても、練習の操作は完了になりません。</p>';
    const native = (item: any) => `<a data-project="${escape(item.project)}" href="${editorHref(publicRoot + '/work/' + item.id + '-4.0.sb3')}">${escape(item.title)}を開いて始める</a>`;
    const diagramLinks = index.map(item => ({
        id: item.id, project: item.project, href: editorHref(publicRoot + '/work/' + item.id + '-4.0.sb3')
    }));
    const glossary = await readGlossary(root);
    checkRoutes(index, glossary.scope.units);
    const analysis = analyse(glossary, lessons);
    if (analysis.problems.length) console.warn('用語索引の検査：\n  ' + analysis.problems.join('\n  '));
    const guide = await checkGuideAnchors(glossary, path.join(root, '../turbowarp-plus-guides-editor'));
    if (guide.problems.length) throw new Error(guide.problems.join('\n'));
    const terms = {glossary, analysis};
    const unitHref = (unit: string) => editorHref(publicRoot + '/work/' + unit + '-4.0.sb3').replaceAll('&amp;', '&');
    const chapterOf = (unit: string) => index.findIndex((item: any) => item.id === unit) + 1;
    await writeScriptPages(root, lessons, glossary, unitHref, style);
    await writeFile(path.join(root, 'docs/glossary.html'), glossaryPage(glossary, analysis, unitHref, chapterOf, style));
    const applied = index.filter(item => item.part === 4);
    const pending = appliedPlan.slice(applied.length);
    const status = pending.length ? (applied.length ? '（一部準備中）' : '（準備中）') : '';
    const preview = pending.length ? `<section data-planned><h2>これから公開する単元</h2><ol start="${16 + applied.length}">${pending.map(([,title]) => '<li>' + escape(title) + '（準備中）</li>').join('')}</ol></section>` : '';
    const appliedGuide = '<p><strong>実習前の確認</strong>　会話と図解は自分で読めます。班の作品は先生から受け取ってください。認証を伴う共同操作と公開は実機確認中です。</p>' +
        '<p>後編を終えた人、または同じ操作ができる人向けです。講座の会話は講座用SB3で読みます。セリフや絵を変えるときは、班で複製した練習用の作品フォルダを開いてください。</p>' +
        '<p><a href="practice-guide.html#applied">応用編の準備・実習の記録</a> · <a href="https://kubohiroya.github.io/turbowarp-plus-guides-kamishibai-authoring/talk-lessons/">紙芝居の作り方を学ぶ</a></p>';
    const routes = [
        {file: 'local.html', title: 'Git講座 前編：GitHubなしで学ぶGit', summary: '第1〜10単元。自分の作品を記録・比較・復元し、ローカルで分岐・統合する。GitHubのアカウントは不要です。第9・10単元の実操作では外部Gitが必要です。', items: index.filter(item => item.part < 3), extra: '<p>Scratchの基本操作と対応するPlus Editorを用意してください。<a href="practice-guide.html#prerequisites">受講前の確認</a> · <a href="practice-guide.html">練習環境・練習SB3・ZIP</a></p>'},
        {file: 'github.html', title: 'Git講座 後編：GitHubで共同制作を学ぶ', summary: '第11〜15単元。GitHubアカウント作成済みで、許可された練習リポジトリを使えることが実践受講の条件です。', items: index.filter(item => item.part === 3), extra: '<p>前編を修了するか同等のGit知識を持ち、本人のGitHubアカウント、利用条件を満たす年齢、認証できる環境、許可された練習リポジトリと必要な権限を準備してください。アカウントなしでは第12単元の送信、第13単元のPR・レビュー、第14単元のマージ、第15単元の実公開を実施できません。模擬演習のみの場合は実技未実施です。</p><p><a href="practice-guide.html#github-prerequisites">後編の受講条件・実習手順（必読）</a> · <a href="local.html">前編へ</a></p>'},
        {file: 'applied.html', title: 'Git講座 応用編：GitHubで紙芝居を共同制作しよう' + status,
            summary: '第16〜25単元。My-Urashimaの結末を班で考え、セリフや絵を変えて上演し、公開してよいか話し合います。実習には本人のGitHubアカウントと許可された練習先が必要です。',
            items: applied, extra: appliedGuide}
    ];
    for (const route of routes) {
        const list = route.items.map(item => {
            const n = String(chapterOf(item.id)).padStart(2, '0');
            return `<article id="unit-${escape(item.unit)}"><h2>${n}　${escape(item.title)}</h2><p>${escape(item.summary)}</p><p><a data-project="work/${escape(item.id)}-4.0.sb3" href="${editorHref(publicRoot + '/work/' + item.id + '-4.0.sb3')}">エディターで開く</a> · <a href="talk-lessons/${route.file}#chapter-${n}">会話・実習手順</a></p></article>`;
        }).join('');
        await writeFile(path.join(root, 'docs', route.file), page(route.title, `<nav aria-label="講座のナビゲーション"><a data-catalog href="index.html">講座トップ</a> · <a href="local.html">前編</a> · <a href="github.html">後編</a> · <a href="applied.html">応用編${status}</a> · <a href="learning-path.html">他教材との比較・発展学習</a></nav><header><h1>${escape(route.title)}</h1><p>${escape(route.summary)}</p></header>${route.extra}${list}${route.items === applied ? preview : ''}`));
    }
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
    const cards = index.map((item: any, i: number) => `<article id="chapter-${String(i + 1).padStart(2, '0')}"><h2>${i + 1}　${escape(item.title)}</h2><p>${escape(item.summary)}</p>${native(item)}<details class="alt-use"><summary>この教材を別の形で利用する</summary><ul><li><a href="${escape(item.script)}">DSL台本</a></li><li><a href="${escape(item.project)}" download>作品を保存</a></li><li><a data-lesson="${escape(item.file)}" href="https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;twPlusLesson=${encodeURIComponent(publicRoot + '/talk-lessons/' + item.file)}">今の作品で会話ガイドを開く</a></li></ul></details><dl><dt>所要時間の目安</dt><dd>${item.minutes}分</dd><dt>開始条件</dt><dd>${escape(item.start)}</dd><dt>終了条件</dt><dd>${escape(item.end)}</dd></dl>${item.part === 4 ? practicePanel(i) : '<p><a href="../practice-guide.html">練習用の履歴を準備する</a>（<a href="../examples/practice-repositories.zip" download>練習フォルダZIP</a>）。実操作ができない場合は図解で予測し、実技は未実施として記録してください。</p>'}<details><summary>会話と操作手順を読む</summary>${transcript(lessons[i].manifest.sections, true, item.id, terms)}</details><a href="#${item.part < 3 ? 'git-index' : item.part === 3 ? 'git-index-github' : 'git-index-applied'}">図解目次に戻る</a></article>`);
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
        '<a data-project="../work/git-rally-4.0.sb3" href="' + editorHref(publicRoot + '/work/git-rally-4.0.sb3') +
        '">図解を再生</a><details class="alt-use"><summary>この教材を別の形で利用する</summary><ul>' +
        '<li><a href="../work/git-rally-4.0.sb3" download>作品を保存</a></li><li><a href="../work/git-rally-dsl4.zip" download>編集用の台本と素材</a></li></ul></details></section>';
    const nav = course.id === 'intro' ? '<nav><a data-catalog href="specialists.html">専門11講座・66単元</a> · <a href="../features/">機能ガイド</a></nav>' : '<nav><a href="../index.html">講座の目次</a> · <a href="../glossary.html">用語索引</a></nav>';
    const routeNav = '<nav aria-label="会話教材の選択"><a data-catalog href="local.html">前編：GitHub不要（01〜10）</a> · <a data-catalog href="github.html">後編：GitHub実践（11〜15）</a> · <a data-catalog href="applied.html">応用編：紙芝居（16〜25）' + status + '</a> · <a href="../practice-guide.html#prerequisites">受講前の確認</a> · <a href="../learning-path.html">他教材との比較・発展学習</a></nav>';
    const routeSections = [];
    for (const [i, route] of routes.entries()) {
        const key = route.file.replace('.html', '');
        const id = i === 0 ? 'git-index' : 'git-index-' + key;
        const diagrams = !route.items.length ? '' : await gitIndex(root, diagramLinks, {id, title: i === 0 ? '前編の動く図解目次（01〜10）' : i === 1 ? '後編の動く図解目次（11〜15）' : '応用編の動く図解目次', units: new Set(route.items.map(item => item.unit))});
        const routeCards = uniqueDefinitions(route.items.map(item => cards[chapterOf(item.id) - 1]).join('\n')) + (i === 2 ? preview : '');
        const extra = route.extra.replaceAll('href="practice-guide.html', 'href="../practice-guide.html');
        const section = `<section id="route-${key}" aria-label="${escape(route.title)}"><h2>${escape(route.title)}</h2><p>${escape(route.summary)}</p>${extra}${diagrams}${i === 1 ? rally : ''}${routeCards}</section>`;
        routeSections.push({route, diagrams, section});
        await writeFile(path.join(output, route.file), page(route.title, `<header><h1>${escape(route.title)}</h1><p>${escape(route.summary)}</p></header>${routeNav}${extra}${diagrams}${i === 2 ? '' : instructions}${i === 1 ? rally : ''}${routeCards}`));
    }
    // Keep the old #chapter-NN and glossary links functional, with the routes visibly separated.
    await writeFile(path.join(output, 'index.html'), page(course.title, `<header><h1>${escape(course.title)}</h1><p>前編（GitHub不要）・後編（GitHub実践）・応用編（紙芝居）${status}から選べます。</p></header>${routeNav}${instructions}${nav}${routeSections.map(s => s.section).join('')}`));
    const contents = routeSections.map(({route, diagrams}) => `<section aria-label="${escape(route.title)}"><h2><a href="${route.file}">${escape(route.title)}</a></h2><p>${escape(route.summary)}</p>${diagrams.replaceAll('href="#chapter-', 'href="talk-lessons/' + route.file + '#chapter-')}</section>`).join('');
    const workLinks = index.map(item => `<li>${native({...item, project: item.id + '-4.0.sb3'})}</li>`).join('');
    await writeFile(path.join(root, 'docs/work', course.legacyName + '-index.html'), page(course.title,
        `<h1>${escape(course.title)}</h1>${instructions}<a data-catalog href="../talk-lessons/">単元ごとの会話と解説</a><ol>${workLinks}</ol><a data-project="${course.legacyName}-4.0.sb3" href="${editorHref(publicRoot + '/work/' + course.legacyName + '-4.0.sb3')}">全単元を続けて開く</a>`));
    if (course.id === 'intro') {
        const courses = JSON.parse(await readFile(path.join(root, 'story/specialist-courses.json'), 'utf8'));
        await writeFile(path.join(output, 'specialists.html'), page('プラとモコの専門講座', '<h1>専門11講座・66単元</h1><p>すべての単元を編集可能な紙芝居DSLで用意しています。</p><a data-catalog href="index.html">入門56単元へ</a>' + courses.map((c: any) => `<article><h2>${escape(c.title)}</h2><p>${escape(c.summary)}</p><a data-course="${escape(c.id)}" href="https://kubohiroya.github.io/turbowarp-plus-guides-${c.id}/talk-lessons/">6単元の台本を選ぶ</a></article>`).join('')));
    } else {
        const file = path.join(root, 'docs/index.html');
        let doc = (await readFile(file, 'utf8')).replace(/<!-- talk-(?:toc|index):start -->[\s\S]*?<!-- talk-(?:toc|index):end -->\s*/g, '');
        const homeIndex = contents.replaceAll('data-project="../work/', 'data-tutorial-project="work/')
            .replaceAll('href="assets/', 'href="talk-lessons/assets/')
            .replaceAll('src="assets/', 'src="talk-lessons/assets/')
            .replaceAll('url("assets/', 'url("talk-lessons/assets/');
        doc = doc.replace(/<nav aria-label="前編・後編(?:・応用編)?の選択" class="route-cards">([\s\S]*?)(?:<a href="applied.html"[^>]*>[\s\S]*?<\/a>)?<\/nav>/,
            (_, links) => `<nav aria-label="前編・後編・応用編の選択" class="route-cards">${links}<a href="applied.html" class="route-card applied"><strong>応用編：紙芝居を共同制作する</strong><br>16〜25単元${status}</a></nav>`);
        doc = doc.replace('</header>', () => '</header><!-- talk-index:start -->' + homeIndex + '<!-- talk-index:end -->\n');
        // The top page is the course's table of contents: one entry per unit, each linking its work and its
        // conversation. The explanations live with the conversations, and the old #<unit> and #talk-<unit>
        // anchors land on the unit's entry.
        const open = (file: string, label: string) => `<a data-tutorial-project="work/${file}" href="${editorHref(publicRoot + '/work/' + file)}">${label}</a>`;
        const entries = index.map((item: any, i: number) => {
            const chapter = 'talk-lessons/' + (item.part < 3 ? 'local.html' : item.part === 3 ? 'github.html' : 'applied.html') + '#chapter-' + String(i + 1).padStart(2, '0');
            return `<li id="${item.unit}"><span id="talk-${item.unit}"></span><h3><a href="${chapter}">${escape(item.title)}</a></h3><p>${escape(item.summary)}</p>` +
                `<p>${open(item.id + '-4.0.sb3', 'エディターで開く')} · <a href="${chapter}">会話と解説</a></p></li>`;
        });
        const toc = `<!-- talk-toc:start --><section id="contents" aria-labelledby="contents-heading"><h2 id="contents-heading">目次</h2>` +
            '<p>作品はエディターで開くと自動で始まります。ステージをクリックすると次のセリフへ進み、ステージにポインターを置いて Space キーを押すと一時停止と再生を切り替えます。</p>' +
            `<h3>前編（GitHub不要）</h3><ol class="toc">${entries.slice(0, 10).join('')}</ol><h3>後編（GitHub実践）</h3><ol class="toc" start="11">${entries.slice(10, 15).join('')}</ol><h3><a href="applied.html">応用編（紙芝居）${status}</a></h3>${applied.length ? '<ol class="toc" start="16">' + entries.slice(15).join('') + '</ol>' : ''}<p>公開中の単元を続けて見る：${open(course.legacyName + '-4.0.sb3', 'エディターで開く')}</p></section>` +
            '<section id="appendix"><h2>付録</h2>' + rally.replace('<section><h2>', '<h3>').replace('</h2>', '</h3>').replace('</section>', '').replaceAll('../work/', 'work/') +
            '<p><a href="practice-guide.html">練習環境・短縮コース・確認票</a> · <a href="learning-path.html">他教材との比較・発展学習</a> · <a href="glossary.html">用語索引</a></p></section><!-- talk-toc:end -->\n';
        doc = doc.replace('<section id="references">', () => toc + '<section id="references">');
        await writeFile(file, doc);
    }
}

export async function recordTalkBuild(root: string, course: any, lessons: any[]) {
    await addGuideNavigation(root, course.id);
    const output = path.join(root, 'docs/talk-lessons');
    const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
    const sources = ['scripts/git-routes.ts', 'story/applied-practice.json', 'scripts/guide-navigation.mjs', ...indexSources.map(file => 'scripts/' + file), ...indexAssets.map(file => 'story/' + file), 'story/course.json', 'story/glossary.yml', 'scripts/glossary.ts', ...(course.id === 'intro' ? [] : ['story/unit-notes.json']), ...lessons.flatMap(({entry}: any) => ['story/' + entry.source, 'story/' + entry.presentation]),
        ...['build-talk-lessons.ts', 'build-talk-assets.ts', 'cast-art.ts', 'build-lesson-pages.ts', 'lesson-dsl.ts'].map(s => 'scripts/' + s),
        ...['pura-explain.svg', 'moko-think.svg', 'moko-celebrate.svg'].map(s => 'story/assets/' + s),
        ...(course.id === 'intro' ? ['story/specialist-courses.json', 'exercises/talk/functions-practice.sprite3', 'exercises/talk/keyword-search.sprite3'] :
            ['scripts/talk-sprite-builder.ts', 'scripts/talk-star-practice.ts', 'exercises/talk/practice.ts', ...course.extraSources])];
    const glossary = await readGlossary(root);
    const files = ['index.json', 'index.html', '../glossary.html', ...glossary.scope.units.map(unit => 'scripts/' + unit + '.html'), ...(course.id === 'intro' ? ['specialists.html'] : ['../index.html', '../local.html', '../github.html', '../applied.html', 'applied.html', 'local.html', 'github.html', 'practice-checks.json']),
        ...lessons.map(({entry}: any) => entry.file), ...(await readdir(path.join(output, 'assets'))).map(file => 'assets/' + file)];
    await writeFile(path.join(output, 'build-manifest.json'), JSON.stringify({version: 1, issue: 'kubohiroya/turbowarp-plus-guides-editor#5',
        course: course.id, lessons: lessons.length,
        sources: Object.fromEntries(await Promise.all(sources.map(async file => [file, sha(await readFile(path.join(root, file)))]))),
        files: Object.fromEntries(await Promise.all(files.map(async file => [file, sha(await readFile(path.join(output, file)))])))}, null, 2) + '\n');
}
