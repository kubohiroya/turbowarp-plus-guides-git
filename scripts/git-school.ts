// SPDX-License-Identifier: MPL-2.0
type Route = {file: string; title: string; items: {id: string; title: string; unit: string}[]};
const parts = [
    {label: '前編', title: 'Gitで履歴を残す', goal: '作品の変更を記録し、違いを比べて、前の状態に戻してみましょう。', note: 'GitHubアカウント不要'},
    {label: '後編', title: 'GitHubで協力する', goal: '仲間に変更を送り、レビューを通して一つの作品にまとめましょう。', note: '一人で練習可・共同実習にはアカウントが必要'},
    {label: '応用編', title: '紙芝居を共同制作する', goal: '班でセリフや絵を分担し、別の結末を作って上演しましょう。', note: '一人で予習してから、班で実習'}
];
const illustrations = [
    `<g transform="rotate(-10 120 60)"><rect x="66" y="21" width="85" height="85" rx="9" fill="#96baff"/></g>
    <rect x="81" y="14" width="90" height="93" rx="10" fill="white"/>
    <path d="M101 36h50M101 48h31" stroke="#b8d2fc" stroke-width="6"/>
    <path d="M52 82h131M99 82c25 0 11-20 35-20h47" stroke="#326ae6" stroke-width="5" fill="none"/>
    <g stroke="#326ae6" stroke-width="4" fill="white"><circle cx="52" cy="82" r="8"/><circle cx="99" cy="82" r="8"/><circle cx="145" cy="82" r="8"/><circle cx="183" cy="62" r="8" fill="#ffdc73"/></g>`,
    `<path d="M90 54a15 15 0 0 1 1-30 26 26 0 0 1 49 2 15 15 0 1 1 6 28Z" fill="white" stroke="#8871db" stroke-width="3"/>
    <path d="M98 65H62v15m27-24 10 9-10 9m50-9h38v15m-10-8 10 10 10-10" fill="none" stroke="#7959c6" stroke-width="4"/>
    <g fill="#7760c7"><rect x="32" y="54" width="57" height="45" rx="6"/><rect x="151" y="54" width="57" height="45" rx="6"/></g>
    <path d="M39 61h43v30H39zM158 61h43v30h-43z" fill="white"/>
    <path d="M26 102h69m50 0h69" stroke="#473385" stroke-width="6"/>
    <path d="m51 76 7 7 12-14m99 7 7 7 12-14" fill="none" stroke="#22ad96" stroke-width="5"/>`,
    `<rect x="45" y="12" width="150" height="94" rx="9" fill="#233961"/>
    <path d="M56 23h128v72H56z" fill="#6ecadb"/><circle cx="144" cy="48" r="16" fill="#ffdf76"/>
    <path d="M56 76Q80 50 121 73T184 61V95H56" fill="#358aa8"/>
    <path d="M122 35v39m-27 1h51l-9 10h-32z" fill="#ffc173" stroke="#243966" stroke-width="3"/>
    <path d="m117 39-22 29h22zm10 8v21h13z" fill="white"/>
    <path d="M40 11h161v10h-5v77h-27q1-19 8-31-21-21-19-46H82q1 25-19 46 7 11 8 31H45V21h-5z" fill="#f37a64"/>
    <path d="M46 65h17m115 0h17" stroke="#ffdd7c" stroke-width="6"/>
    <path d="M37 104h166" stroke="#273d65" stroke-width="8"/>`
];
const illustration = (i: number) => `<svg viewBox="0 0 240 120" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="120" cy="107" rx="91" ry="7" fill="currentColor" opacity=".11"/>
    <path d="M29 29h12m-6-6v12m166 2h10m-5-5v10" stroke="currentColor" stroke-width="3"/>
    ${illustrations[i]}</svg>`;

export function school(routes: Route[], talk: boolean, scripts: string, version: string) {
    const base = talk ? '../' : '';
    const assets = talk ? 'assets/' : 'talk-lessons/assets/';
    const range = (i: number) => {
        const start = routes.slice(0, i).reduce((n,r) => n+r.items.length, 1);
        const num = (n: number) => String(n).padStart(2, '0');
        return routes[i].items.length ? '第' + num(start) + '〜' + num(start + routes[i].items.length - 1) + '単元' : '準備中';
    };
    return (current: number, content: string) => {
        const home = current < 0;
        const name = 'プラとモコのGit教室';
        const title = home ? (talk ? '会話と解説' : name) : parts[current].title;
        const lead = home ? (talk ? 'プラとモコの会話で、実習の手順を確かめましょう。' :
            'Scratchの作品づくりを通して、変更の記録から仲間との共同制作まで学びましょう。') : parts[current].goal;
        const headings = routes.map((route,i) => {
            const {label,title,goal,note} = parts[i];
            return home ? `<a class="choice part-${i}" data-catalog href="${route.file}">
                <div class="picture">${illustration(i)}</div>
                <div class="choice-text"><div class="label"><b>${label}</b> ${range(i)}</div>
                <h2>${title}</h2><p>${goal}</p><small>${note}</small>
                <strong>${talk ? '会話の目次を開く' : '図解目次を開く'} <span aria-hidden="true">→</span></strong></div></a>` :
                `<a class="part-${i}" data-catalog href="${route.file}"${current===i?' aria-current="page"':''}>${label}<small>${range(i)}</small></a>`;
        }).join('');
        const nav = `<nav class="${home?'choices':'parts'}" aria-label="前編・後編・応用編の選択">${headings}</nav>`;
        return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${home ? '' : parts[current].label + '　' + title + ' ｜ '}${talk ? '会話と解説 ｜ ' : ''}${name}</title>
<link rel="stylesheet" href="${base}git-school.css"><script defer src="${base}learning.js"></script>${talk && !home ? '<link rel="stylesheet" href="assets/git-diagram.css"><script defer src="../practice-coach.js"></script><script defer src="../conversation.js"></script>' : ''}</head>
<body class="school ${home ? 'portal':'part-'+current}"><main>
<header class="school-head">
<div class="hero">
<img src="${assets}pura-explain.svg" width="328" height="300" alt="プラ">
<div>${home && !talk ? '' : `<div class="eyebrow"><a data-catalog href="${base}index.html">${name}</a>${home ? '' : '　/　' + parts[current].label + (talk ? 'の会話と解説' : '')}</div>`}
<h1>${title}</h1><p>${lead}</p>${home ? '<a class="sim-jump" href="#sim-heading">一人で練習するには？ ↓</a>' : ''}</div>
<img src="${assets}moko-${home?'celebrate':'think'}.svg" width="328" height="300" alt="モコ">
</div>
${nav}
${home ? `<section class="sim-intro" aria-labelledby="sim-heading">
<div><h2 id="sim-heading">一人で試せる Git シミュレーター</h2>
<p>初めての保存から仲間との共同制作まで、全25単元をブラウザーで練習できます。GitHub のアカウントも、練習相手もいりません。</p>
<p>共有先も仲間の手元も画面の中で再現します。本物の作品や Git の履歴は変わりません。作品を残したり、仲間に届けたりするときは実際の Git を使いましょう。</p></div>
<div><a href="${base}practice-lab.html#start">第1単元から練習する →</a>
<a href="${base}workshop.html#predict">操作結果を予想</a>
<a href="${base}workshop.html#free">履歴の自由操作</a>
<a href="${base}workshop.html#misplaced">トラブル解決</a>
<a href="${base}workshop.html#branch">総合演習に挑戦</a>
<a href="${base}remote.html#predict">リモートGitの結果を予想</a>
<a href="${base}remote.html#sync">リモートGitの自由操作</a>
<a href="${base}remote.html#pair">一人二役で共同制作</a>
<a href="${base}practice-guide.html#simulator">使い方と実習との違い</a></div></section>` :
`<p class="sim-note">一人で試すなら、各単元の「シミュレーター」へ。<a href="${base}practice-guide.html#simulator">練習と実習の違い</a></p>`}
<nav class="tools" aria-label="学習の手引き"><a href="${base}practice-guide.html#prerequisites">受講前の確認</a><a href="${base}glossary.html">用語索引</a><a href="${base}learning-path.html">発展学習</a><a href="${base}progress.html" data-learning>学習の進み具合</a>${home ? `<a href="${base}report.html">学習成果レポート</a><a href="${base}transfer.html">学習記録の移行</a><a href="${base}classroom.html">教員用集計</a>` : ''}</nav>
</header>
${content}
<footer>Hiroya Kubo · Kamishibai App ${version}</footer></main>${scripts}</body></html>\n`;
    };
}
