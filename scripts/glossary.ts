// SPDX-License-Identifier: MPL-2.0
// 用語索引：正本 story/glossary.yml の用語を講座の会話から探し、
// (1) 順に読んだとき説明より前に使われていないかを検査し、
// (2) 会話ページの用語に索引へのリンクを付け、
// (3) 索引ページと、セリフのアクションへ飛べる台本ページを生成する。
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

export const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** 説明のセリフより前でも、同じ場面の直前この行数以内なら「導入中」（「〜って何？」の問いかけなど）とみなす。 */
const leadIn = 2;

/** 講座のセリフ（単元ID と stableId）。 */
export type LineRef = {unit: string; line: string};
export type Term = {id: string; term: string; reading: string; match: string[]; definition: string;
    /** 講座でこの用語を説明しているセリフ。複数可。読む順で最初のものが初めての説明。 */
    explained: (LineRef & {note?: string})[];
    /** 本文が一致しても、この用語の意味ではないセリフ。 */
    except?: (LineRef & {reason: string})[];
    guide?: {page: string; anchor: string; label: string}[]};
export type Glossary = {scope: {units: string[]}; guideBase: string; terms: Term[]};
export type Hit = {term: Term; start: number; end: number};
/** 講座のセリフ1つ。order は講座全体の通し番号、step は場面の中の番号（会話ページの番号と同じ）。 */
export type Place = {unit: string; unitIndex: number; title: string; scene: string; sceneTitle: string; line: string; text: string; order: number; sceneOrder: number; step: number};

export const glossarySource = 'story/glossary.yml';

/** 正本のYAMLを読み、項目の形を確かめてから返す。書き間違いはここで止める。 */
export async function readGlossary(root: string): Promise<Glossary> {
    const data = YAML.parse(await readFile(path.join(root, glossarySource), 'utf8'), {uniqueKeys: true});
    const fail = (where: string, message: string): never => { throw new Error(`${glossarySource}: ${where}: ${message}`); };
    const keys = (value: any, where: string, required: string[], optional: string[] = []) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) fail(where, 'マッピングが必要です');
        for (const key of required) if (!(key in value)) fail(where, `${key} がありません`);
        for (const key of Object.keys(value)) if (![...required, ...optional].includes(key)) fail(where, `知らない項目 ${key} があります`);
    };
    const text = (value: any, where: string, allowEmpty = false) => {
        if (typeof value !== 'string' || (!allowEmpty && !value.trim())) fail(where, '文字列が必要です');
    };
    keys(data, '最上位', ['scope', 'guideBase', 'terms']);
    keys(data.scope, 'scope', ['units']);
    if (!Array.isArray(data.scope.units) || !data.scope.units.length) fail('scope.units', '単元IDの並びが必要です');
    data.scope.units.forEach((unit: any, i: number) => text(unit, `scope.units[${i}]`));
    text(data.guideBase, 'guideBase');
    if (!Array.isArray(data.terms)) fail('terms', '用語の並びが必要です');
    data.terms.forEach((term: any, i: number) => {
        const at = `terms[${i}]${term?.id ? ` (${term.id})` : ''}`;
        keys(term, at, ['id', 'term', 'reading', 'match', 'definition', 'explained'], ['except', 'guide']);
        if (typeof term.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(term.id)) fail(at + '.id', '英小文字・数字・ハイフンで書きます');
        for (const key of ['term', 'reading', 'definition']) text(term[key], `${at}.${key}`);
        if (!/^[ぁ-ゖー]+$/.test(term.reading)) fail(at + '.reading', 'ひらがなで書きます');
        if (!Array.isArray(term.match) || !term.match.length) fail(at + '.match', '正規表現の並びが必要です');
        term.match.forEach((m: any, j: number) => {
            text(m, `${at}.match[${j}]`);
            try { new RegExp(m, 'u'); } catch (error) { fail(`${at}.match[${j}]`, `正規表現が正しくありません：${(error as Error).message}`); }
        });
        const lineRefs = (list: any, where: string, extra: string[], optional: string[]) => {
            if (!Array.isArray(list) || !list.length) fail(where, 'セリフの並びが必要です');
            list.forEach((ref: any, j: number) => {
                const w = `${where}[${j}]`;
                keys(ref, w, ['unit', 'line', ...extra], optional);
                for (const key of ['unit', 'line', ...extra, ...optional.filter(k => k in ref)]) text(ref[key], `${w}.${key}`);
                if (!data.scope.units.includes(ref.unit)) fail(w + '.unit', `scope.units にない単元 ${ref.unit} です`);
            });
        };
        lineRefs(term.explained, at + '.explained', [], ['note']);
        if (term.except !== undefined) lineRefs(term.except, at + '.except', ['reason'], []);
        const key = (ref: any) => ref.unit + '/' + ref.line;
        for (const ref of term.except ?? []) if (term.explained.some((e: any) => key(e) === key(ref))) fail(at + '.except', `${key(ref)} は explained にもあります`);
        if (new Set(term.explained.map(key)).size !== term.explained.length) fail(at + '.explained', '同じセリフが重複しています');
        if (term.guide !== undefined) {
            if (!Array.isArray(term.guide)) fail(at + '.guide', '節の並びが必要です');
            term.guide.forEach((g: any, j: number) => {
                keys(g, `${at}.guide[${j}]`, ['page', 'anchor', 'label']);
                text(g.page, `${at}.guide[${j}].page`, true); text(g.anchor, `${at}.guide[${j}].anchor`, true); text(g.label, `${at}.guide[${j}].label`);
            });
        }
    });
    return data as Glossary;
}
export const lineAnchor = (unit: string, line: string) => `${unit}--${line}`;

const patterns = new Map<Term, RegExp>();
const patternOf = (term: Term) => {
    if (!patterns.has(term)) patterns.set(term, new RegExp(term.match.join('|'), 'gu'));
    return patterns.get(term)!;
};

/** 本文の中の用語。長い一致を優先し、重ならないように選ぶ。 */
export function findTerms(text: string, terms: Term[]): Hit[] {
    const all: Hit[] = [];
    for (const term of terms) for (const m of text.matchAll(patternOf(term))) if (m[0]) all.push({term, start: m.index!, end: m.index! + m[0].length});
    all.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
    const hits: Hit[] = [];
    for (const hit of all) if (!hits.length || hit.start >= hits[hits.length - 1].end) hits.push(hit);
    return hits;
}

/** 講座の会話を順に並べた一覧。 */
export function places(lessons: any[], units: string[]): Place[] {
    const result: Place[] = [];
    let order = 0, sceneOrder = 0;
    lessons.forEach(({entry, manifest}: any, unitIndex: number) => {
        if (!units.includes(entry.id)) return;
        for (const section of manifest.sections) {
            sceneOrder++;
            section.steps.forEach((step: any, i: number) => result.push({unit: entry.id, unitIndex, title: manifest.title, scene: section.id,
                sceneTitle: section.title, line: step.id, text: step.text, order: order++, sceneOrder, step: i + 1}));
        }
    });
    return result;
}

export type Analysis = {
    /** 用語を説明しているセリフ（読む順）。 */
    explanations: Map<Term, (Place & {note?: string})[]>;
    /** 用語が出てくるセリフ（読む順。except を除く）。 */
    occurrences: Map<Term, Place[]>;
    /** そのセリフで探す用語（except で外した用語を除く）。 */
    termsAt: (unit: string, line: string) => Term[];
    /** 単元の最初の場面の直前までの場面数（場面の通し番号の基準）。 */
    sceneBase: Map<string, number>;
    problems: string[];
};

export function analyse(glossary: Glossary, lessons: any[]): Analysis {
    const list = places(lessons, glossary.scope.units);
    const find = (ref: LineRef) => list.find(p => p.unit === ref.unit && p.line === ref.line);
    const explanations = new Map<Term, (Place & {note?: string})[]>(), occurrences = new Map<Term, Place[]>(), problems: string[] = [];
    const ids = new Set<string>();
    const excluded = new Map<string, Set<Term>>();
    for (const term of glossary.terms) {
        if (ids.has(term.id)) problems.push(`${term.id}: 用語IDが重複しています`);
        ids.add(term.id);
        for (const ref of term.except ?? []) {
            const place = find(ref);
            if (!place) problems.push(`${term.id}: except のセリフ ${ref.unit}/${ref.line} がありません`);
            else if (!findTerms(place.text, [term]).length) problems.push(`${term.id}: except のセリフ ${ref.unit}/${ref.line} に「${term.term}」が出てきません（不要な except）`);
            const k = ref.unit + '/' + ref.line;
            excluded.set(k, new Set([...(excluded.get(k) ?? []), term]));
        }
    }
    const termsAt = (unit: string, line: string) => {
        const out = excluded.get(unit + '/' + line);
        return out ? glossary.terms.filter(t => !out.has(t)) : glossary.terms;
    };
    // 同じ文字列に二つの用語が一致したら、どちらの意味かを except で決めてもらう。
    for (const place of list) {
        const terms = termsAt(place.unit, place.line), spans = new Map<string, Term>();
        for (const term of terms) for (const m of place.text.matchAll(patternOf(term))) {
            const span = `${m.index}:${m[0].length}`, other = spans.get(span);
            if (other && other !== term) problems.push(`${place.unit}/${place.line}: 「${m[0]}」が ${other.id} と ${term.id} の両方に一致します。違う方の except に書いてください`);
            spans.set(span, term);
        }
    }
    const hitsAt = new Map<Place, Hit[]>(list.map(p => [p, findTerms(p.text, termsAt(p.unit, p.line))]));
    for (const term of glossary.terms) {
        occurrences.set(term, list.filter(p => hitsAt.get(p)!.some(h => h.term === term)));
        const found: (Place & {note?: string})[] = [];
        for (const ref of term.explained) {
            const place = find(ref);
            if (!place) { problems.push(`${term.id}: 説明のセリフ ${ref.unit}/${ref.line} がありません`); continue; }
            if (!hitsAt.get(place)!.some(h => h.term === term)) problems.push(`${term.id}: 説明のセリフ ${ref.unit}/${ref.line} に「${term.term}」が出てきません`);
            found.push({...place, ...(ref.note ? {note: ref.note} : {})});
        }
        found.sort((a, b) => a.order - b.order);
        if (found.length && term.explained[0] && (found[0].unit !== term.explained[0].unit || found[0].line !== term.explained[0].line))
            problems.push(`${term.id}: explained は読む順に書いてください（最初は ${found[0].unit}/${found[0].line}）`);
        explanations.set(term, found);
        const first = found[0];
        if (!first) continue;
        for (const use of occurrences.get(term)!) {
            if (use.order >= first.order) break;
            const leading = use.sceneOrder === first.sceneOrder && first.order - use.order <= leadIn;
            if (!leading) problems.push(`${term.id}: 「${term.term}」が初めての説明（${first.unit}/${first.line}）より前の ${use.unit}/${use.line} で使われています：${use.text}`);
        }
    }
    const sceneBase = new Map<string, number>();
    for (const p of list) if (!sceneBase.has(p.unit)) sceneBase.set(p.unit, p.sceneOrder - 1);
    return {explanations, occurrences, termsAt, sceneBase, problems};
}

/**
 * 会話ページの1セリフ分のHTML。説明のセリフでは用語を <dfn> にし、
 * その場面で説明していない用語は、場面で最初に出てきた箇所を索引へリンクする。
 */
export function linkTerms(text: string, unit: string, line: string, sceneOrder: number, seen: Set<string>, glossary: Glossary, analysis: Analysis, toIndex: string) {
    let html = '', at = 0;
    const link = (term: Term, word: string) => `<a class="term" href="${toIndex}#term-${term.id}" title="索引：${escape(term.term)}">${word}</a>`;
    for (const hit of findTerms(text, analysis.termsAt(unit, line))) {
        const explained = analysis.explanations.get(hit.term) ?? [];
        html += escape(text.slice(at, hit.start)).replaceAll('\n', '<br>');
        const word = escape(text.slice(hit.start, hit.end));
        if (explained.some(p => p.unit === unit && p.line === line) && !seen.has('dfn:' + hit.term.id)) {
            html += `<dfn id="dfn-${unit}--${hit.term.id}">${link(hit.term, word)}</dfn>`;
            seen.add('dfn:' + hit.term.id); seen.add(hit.term.id);
        } else if (explained.length && !seen.has(hit.term.id) && !explained.some(p => p.unit === unit && p.sceneOrder === sceneOrder)) {
            html += link(hit.term, word);
            seen.add(hit.term.id);
        } else html += word;
        at = hit.end;
    }
    return html + escape(text.slice(at)).replaceAll('\n', '<br>');
}

/** 会話ページで #単元--セリフ を開いたとき、閉じた詳細を開いてそのセリフを見せる。 */
export const targetScript = '<script>function twOpenTarget(){const id=decodeURIComponent(location.hash.slice(1));const t=id&&document.getElementById(id);if(!t)return;for(let e=t.parentElement;e;e=e.parentElement)if(e.tagName==="DETAILS")e.open=true;t.scrollIntoView({block:"center"});}addEventListener("hashchange",twOpenTarget);twOpenTarget();</script>';
export const targetStyle = 'li:target,div.action:target{background:#fff3c4;outline:3px solid #f0c24b;border-radius:6px}a.term{color:inherit;text-decoration:underline dotted #7051b5 2px;text-underline-offset:3px}dfn{font-style:normal;font-weight:bold}';

const guideHref = (glossary: Glossary, g: {page: string; anchor: string}) => glossary.guideBase + (g.page ? g.page + '/' : '') + (g.anchor ? '#' + g.anchor : '');

/** 台本（.k4.yml）を行番号付きで表示し、各セリフのアクションを stableId で開けるページ。 */
export function scriptPage(entry: any, manifest: any, source: string, editorHref: string, style: string) {
    const lines = source.replace(/\n$/, '').split('\n');
    const blocks: {start: number; end: number; id: string}[] = [];
    const scenes = new Map<number, string>();
    let inScenes = false;
    for (let i = 0; i < lines.length; i++) {
        if (/^\S/.test(lines[i])) inScenes = lines[i].startsWith('scenes:');
        const scene = inScenes && /^  ([\w-]+):\s*$/.exec(lines[i]);
        if (scene) scenes.set(i, scene[1]);
        if (!/^  - (Pura|Moko)\.say:/.test(lines[i])) continue;
        let end = i + 1;
        while (end < lines.length && /^ {4,}\S/.test(lines[end])) end++;
        const id = lines.slice(i, end).map(l => /^\s+stableId:\s*(\S+)/.exec(l)?.[1]).find(Boolean);
        if (id) blocks.push({start: i, end, id});
    }
    const sceneTitle = (id: string) => manifest.sections.find((s: any) => s.id === id)?.title ?? id;
    let body = '';
    for (let i = 0; i < lines.length; i++) {
        const block = blocks.find(b => b.start === i);
        if (block) body += `<div class="action" id="${escape(block.id)}"><a class="say" href="../index.html#${escape(lineAnchor(entry.id, block.id))}">会話で読む</a>`;
        const scene = scenes.get(i);
        body += `<span class="ln" id="L${i + 1}">${i + 1}</span>${scene ? `<span id="scene-${scene}"></span>` : ''}${escape(lines[i])}\n`;
        if (blocks.find(b => b.end === i + 1)) body += '</div>';
    }
    const sceneNav = [...scenes.values()].map(s => `<a href="#scene-${s}">${escape(sceneTitle(s))}</a>`).join(' · ');
    return `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>台本：${escape(manifest.title)}</title>` +
        `<style>${style}pre{background:white;border:1px solid #d8dce7;border-radius:12px;padding:12px 0;overflow-x:auto;font:13px/1.6 ui-monospace,monospace}span.ln{display:inline-block;width:4em;padding-right:1em;text-align:right;color:#8a91a5;user-select:none}div.action{position:relative}a.say{position:absolute;right:12px;font:12px system-ui,sans-serif}${targetStyle}</style>` +
        `<main><nav><a href="../../glossary.html">用語索引</a> · <a href="../index.html">講座一覧</a> · <a href="${editorHref}">作品をエディターで開く</a></nav>` +
        `<h1>台本：${escape(manifest.title)}</h1><p>作品に入っている紙芝居の台本（<code>${escape(entry.id)}.k4.yml</code>）です。黄色の枠は、索引から選んだセリフを表示するシーンのアクションです。場面：${sceneNav}</p>` +
        `<pre>${body}</pre>` +
        `<script>const t=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(t)t.scrollIntoView({block:"center"});</script></main></html>\n`;
}

const rows: [string, string][] = [['あ', 'あ-お'], ['か', 'か-ご'], ['さ', 'さ-ぞ'], ['た', 'た-ど'], ['な', 'な-の'], ['は', 'は-ぽ'], ['ま', 'ま-も'], ['や', 'ゃ-よ'], ['ら', 'ら-ろ'], ['わ', 'ゎ-ん']];
const rowOf = (reading: string) => {
    const first = reading.normalize('NFKC')[0];
    for (const [label, range] of rows) if (new RegExp(`[${range}]`).test(first)) return label;
    return '英数字';
};

/** 索引ページ。用語 → 説明（講座のセリフ・台本のアクション・機能ガイド）と、出てくる単元。 */
export function glossaryPage(glossary: Glossary, analysis: Analysis, lessons: any[], editorHref: (unit: string) => string, chapterOf: (unit: string) => number, style: string) {
    const terms = [...glossary.terms].sort((a, b) => a.reading.localeCompare(b.reading, 'ja'));
    const groups = new Map<string, Term[]>();
    for (const term of terms) groups.set(rowOf(term.reading), [...(groups.get(rowOf(term.reading)) ?? []), term]);
    const order = [...rows.map(r => r[0]), '英数字'].filter(r => groups.has(r));
    const unitLabel = (p: Place) => `第${chapterOf(p.unit)}単元「${escape(p.title)}」`;
    const sayHref = (p: Place) => `talk-lessons/index.html#${lineAnchor(p.unit, p.line)}`;
    const entries = (term: Term) => {
        const explained = (analysis.explanations.get(term) ?? []).map((p, i) =>
            `<li><strong>${i === 0 ? '初めての説明' : '詳しい説明'}</strong>${p.note ? `（${escape(p.note)}）` : ''}：${unitLabel(p)} › ${escape(p.sceneTitle)} ${p.step}` +
            `<blockquote>${escape(p.text).replaceAll('\n', '<br>')}</blockquote>` +
            `<a href="${sayHref(p)}">会話で読む</a> · <a href="talk-lessons/scripts/${p.unit}.html#${encodeURIComponent(p.line)}">台本のアクションを見る</a> · <a href="${escape(editorHref(p.unit))}">作品をエディターで開く</a></li>`).join('');
        const byUnit = new Map<string, Place[]>();
        for (const p of analysis.occurrences.get(term) ?? []) byUnit.set(p.unit, [...(byUnit.get(p.unit) ?? []), p]);
        const isExplanation = (p: Place) => (analysis.explanations.get(term) ?? []).some(e => e.order === p.order);
        const uses = [...byUnit.values()].map(ps => `<li>${unitLabel(ps[0])}：` + ps.map(p =>
            `<a href="${sayHref(p)}" title="${escape(p.text)}">${escape(p.sceneTitle)} ${p.step}${isExplanation(p) ? '（説明）' : ''}</a>`).join('、') + '</li>').join('');
        const count = (analysis.occurrences.get(term) ?? []).length;
        const guide = (term.guide ?? []).map(g => `<li><a href="${escape(guideHref(glossary, g))}">機能ガイド：${escape(g.label)}</a></li>`).join('');
        return `<article id="term-${term.id}"><h3>${escape(term.term)} <small>（${escape(term.reading)}）</small></h3><p>${escape(term.definition)}</p>` +
            `<dl><dt>講座で説明しているところ</dt><dd><ul>${explained}</ul></dd>` +
            (guide ? `<dt>機能ガイド</dt><dd><ul>${guide}</ul></dd>` : '') +
            `<dt>出てくるところ（${count}か所）</dt><dd><ul class="uses">${uses}</ul></dd></dl></article>`;
    };
    const nav = order.map(r => `<a href="#row-${r}">${r}</a>`).join(' ');
    const units = glossary.scope.units.map(u => `第${chapterOf(u)}単元`).join('・');
    return `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>用語索引｜プラとモコのGit講座</title>` +
        `<style>${style}article:target{outline:3px solid #f0c24b}blockquote{margin:6px 0;padding:6px 12px;border-left:4px solid #b9a7e6;background:#f7f5fc}dt{font-weight:bold;margin-top:8px}dd{margin-left:1em}nav.rows a{display:inline-block;padding:2px 10px;margin:2px;border:1px solid #d8dce7;border-radius:6px;background:white}h2{margin-top:28px}</style>` +
        `<main><nav><a href="index.html">講座の目次</a> · <a href="talk-lessons/index.html">単元ごとの会話と解説</a></nav><h1>用語索引</h1>` +
        `<p>講座と機能ガイドに出てくる用語を、五十音順に並べています。「会話で読む」はその用語を説明しているセリフ、「出てくるところ」の場面名と番号（会話ページの番号と同じ）はその用語が出てくるセリフ、「台本のアクションを見る」は作品の台本の中でそのセリフを表示するアクションへ移動します。会話のページでは、まだ説明していない用語に点線の下線が付き、この索引へ移動できます。</p>` +
        `<p>（試行版：${units}と機能ガイド「11. 作品フォルダとGitで管理する」の用語のみを収録しています。）</p>` +
        `<nav class="rows" aria-label="五十音">${nav}</nav>` +
        order.map(r => `<section id="row-${r}"><h2>${r}</h2>${groups.get(r)!.map(entries).join('')}</section>`).join('') + `</main></html>\n`;
}

/** 機能ガイド（別リポジトリ）のアンカーが実在するかを確かめる。チェックアウトがなければ省略する。 */
export async function checkGuideAnchors(glossary: Glossary, introRoot: string) {
    const problems: string[] = [];
    if (!existsSync(path.join(introRoot, 'docs/features'))) return {checked: false, problems};
    for (const term of glossary.terms) for (const g of term.guide ?? []) {
        const file = path.join(introRoot, 'docs/features', g.page, 'index.html');
        if (!existsSync(file)) { problems.push(`${term.id}: 機能ガイドのページ ${g.page || '(目次)'} がありません`); continue; }
        if (g.anchor && !(await readFile(file, 'utf8')).includes(`id="${g.anchor}"`)) problems.push(`${term.id}: 機能ガイド ${g.page}#${g.anchor} がありません`);
    }
    return {checked: true, problems};
}

export async function writeScriptPages(root: string, lessons: any[], glossary: Glossary, editorHref: (unit: string) => string, style: string) {
    const dir = path.join(root, 'docs/talk-lessons/scripts');
    await mkdir(dir, {recursive: true});
    const written: string[] = [];
    for (const {entry, manifest, source} of lessons) {
        if (!glossary.scope.units.includes(entry.id)) continue;
        await writeFile(path.join(dir, entry.id + '.html'), scriptPage(entry, manifest, source, editorHref(entry.id), style));
        written.push('scripts/' + entry.id + '.html');
    }
    return written;
}
