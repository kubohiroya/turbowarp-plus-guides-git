// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readCourse} from '../scripts/lesson-dsl.ts';
import {analyse, findTerms, lineAnchor, readGlossary, readGuidePages} from '@kubohiroya/turbowarp-plus-guides-template/src/glossary.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

test('順に読むと、用語は説明より前に使われない', async () => {
    const {lessons} = await readCourse(root);
    const glossary = await readGlossary(root);
    assert.deepEqual(analyse(glossary, lessons).problems, []);
});

test('説明より前の使用を見つけ、同じ場面の問いかけは導入として許す', () => {
    const lesson = (id: string, lines: [string, string][]) => ({entry: {id}, manifest: {title: id, sections: [
        {id: 'motivation', title: '動機', steps: lines.map(([line, text]) => ({id: line, actor: 'pura', text}))}]}});
    const glossary: any = {title: 't', scope: {units: ['a', 'b']}, guideBase: '', terms: [
        {id: 'commit', term: 'コミット', reading: 'こみっと', match: ['コミット'], definition: '', explained: [{unit: 'b', line: 'def'}]}]};
    const early = analyse(glossary, [lesson('a', [['x', 'コミットしよう']]), lesson('b', [['def', '記録することをコミットと呼ぶよ']])]);
    assert.equal(early.problems.length, 1);
    const leadIn = analyse(glossary, [lesson('a', [['x', '前置き']]), lesson('b', [['q', 'コミットって何？'], ['def', '記録することをコミットと呼ぶよ']])]);
    assert.deepEqual(leadIn.problems, []);
});

test('長い用語を優先し、別の語の一部には反応しない', async () => {
    const glossary = await readGlossary(root);
    assert.deepEqual(findTerms('GitHubとローカルリポジトリ', glossary.terms).map(h => h.term.id), ['github', 'local-repository']);
    assert.deepEqual(findTerms('最終版の最終版.sb3', glossary.terms), []);
    assert.deepEqual(findTerms('09-merge と practice-clone と Web版', glossary.terms), []);
    assert.deepEqual(findTerms('git merge と origin/main', glossary.terms).map(h => h.term.id), ['merge', 'origin-main']);
});

test('索引のリンク先が会話・台本のページにある', async () => {
    const glossary = await readGlossary(root);
    const index = await readFile(path.join(root, 'docs/glossary.html'), 'utf8');
    const pages = new Map<string,string>();
    for (const file of ['local.html','github.html','applied.html']) {
        pages.set(file, await readFile(path.join(root, 'docs/talk-lessons',file),'utf8'));
    }
    const talk = [...pages.values()].join('\n');
    for (const term of glossary.terms) {
        assert.ok(index.includes(`id="term-${term.id}"`), term.id);
        for (const ref of term.explained) {
            assert.ok(talk.includes(`id="${lineAnchor(ref.unit, ref.line)}"`), term.id);
            const script = await readFile(path.join(root, `docs/talk-lessons/scripts/${ref.unit}.html`), 'utf8');
            const action = new RegExp(`<div class="action" id="${ref.line}">[\\s\\S]*?</div>`).exec(script);
            const destination = action?.[0].match(/href="\.\.\/(\w+\.html)#([\w-]+)"/);
            assert.ok(destination && pages.get(destination[1])?.includes('id="' + destination[2] + '"'));
            assert.equal(destination[2], lineAnchor(ref.unit, ref.line));
            assert.ok(action, `${term.id}: 台本にセリフのアクションがない`);
            assert.match(action[0], /(Pura|Moko)\.say:/);
            assert.match(action[0], new RegExp(`anchor: ${ref.line}\\n`));
        }
    }
    assert.doesNotMatch(index, /talk-lessons\/index\.html#/);
    const links = [...index.matchAll(/href="talk-lessons\/(\w+\.html)#([\w-]+)"/g)];
    assert.ok(links.length);
    for (const [,file,id] of links) assert.ok(pages.get(file)?.includes(`id="${id}"`), id);
    for (const href of talk.matchAll(/href="\.\.\/glossary\.html#(term-[\w-]+)"/g)) assert.ok(index.includes(`id="${href[1]}"`), href[1]);
});

test('正本YAMLの書き間違いを読み込み時に止める', async () => {
    const {mkdtemp, mkdir, writeFile} = await import('node:fs/promises');
    const {tmpdir} = await import('node:os');
    const source = await readFile(path.join(root, 'story/glossary.yml'), 'utf8');
    const broken = async (yaml: string) => {
        const dir = await mkdtemp(path.join(tmpdir(), 'glossary-'));
        await mkdir(path.join(dir, 'story'));
        await writeFile(path.join(dir, 'story/glossary.yml'), yaml);
        return readGlossary(dir);
    };
    await assert.rejects(broken(source.replace('    reading: ぎっと\n', '    reading: ギット\n')), /reading: ひらがな/);
    await assert.rejects(broken(source.replace('      - Git(?!Hub)\n', '      - Git(?!Hub\n')), /match\[0\]: 正規表現/);
    await assert.rejects(broken(source.replace('    term: Git\n', '    term: Git\n    tern: Git\n')), /知らない項目 tern/);
    await assert.rejects(broken(source.replace('      - unit: git-repository\n        line: git-definition\n', '      - unit: git-nope\n        line: git-definition\n')), /scope.units にない単元/);
    await assert.rejects(broken(source.replace('        note: 保存との違い\n', '        note: 保存との違い\n    except:\n      - unit: git-snapshot\n        line: capability\n        reason: 試験\n')), /explained にもあります/);
});

test('複数の説明・except・二つの用語への一致を扱う', () => {
    const lesson = (id: string, lines: [string, string][]) => ({entry: {id}, manifest: {title: id, sections: [
        {id: 'motivation', title: '動機', steps: lines.map(([line, text]) => ({id: line, actor: 'pura', text}))}]}});
    const lessons = [lesson('a', [['def', 'Scratchの舞台をステージと呼ぶよ'], ['use', 'ステージをクリック']]),
        lesson('b', [['git', '次のコミットに入れることもステージと呼ぶよ'], ['more', 'ステージの背景を変える']])];
    const stage = {id: 'stage', term: 'ステージ', reading: 'すてーじ', match: ['ステージ'], definition: '', explained: [{unit: 'a', line: 'def'}, {unit: 'b', line: 'more', note: '背景'}]};
    const staging = {id: 'staging', term: 'ステージ（Git）', reading: 'すてーじ', match: ['ステージ'], definition: '', explained: [{unit: 'b', line: 'git'}]};
    const scope = {units: ['a', 'b']};
    // 同じ文字列に二つの用語が一致し、どちらか決めていない
    const ambiguous = analyse({title: 't', scope, guideBase: '', terms: [stage, staging]}, lessons);
    assert.ok(ambiguous.problems.some(p => p.includes('両方に一致')));
    // except で意味を決めると、説明の順序も出現箇所も用語ごとに分かれる
    const resolved = analyse({title: 't', scope, guideBase: '', terms: [
        {...stage, except: [{unit: 'b', line: 'git', reason: 'Gitのステージ'}]},
        {...staging, except: [{unit: 'a', line: 'def', reason: 'Scratchのステージ'}, {unit: 'a', line: 'use', reason: 'Scratchのステージ'}, {unit: 'b', line: 'more', reason: 'Scratchのステージ'}]}]}, lessons);
    assert.deepEqual(resolved.problems, []);
    const [s1, s2] = [...resolved.explanations.values()];
    assert.deepEqual(s1.map(p => p.line), ['def', 'more']);
    assert.equal(s1[1].note, '背景');
    assert.deepEqual(s2.map(p => p.line), ['git']);
    assert.deepEqual([...resolved.occurrences.values()].map(ps => ps.map(p => p.line)), [['def', 'use', 'more'], ['git']]);
    // 一致しないセリフを except に書くと、不要な except として知らせる
    const stale = analyse({title: 't', scope, guideBase: '', terms: [{...stage, except: [{unit: 'a', line: 'nope', reason: 'x'}]}]}, lessons);
    assert.ok(stale.problems.some(p => p.includes('except の a/nope がありません')));
    // explained が読む順でない
    const reversed = analyse({title: 't', scope, guideBase: '', terms: [{...stage, explained: [...stage.explained].reverse()}]}, lessons);
    assert.ok(reversed.problems.some(p => p.includes('読む順')));
});

test('機能ガイドの節を読む順に検査し、用語リンクを付け直せる', async () => {
    const {analyse: run, linkGuidePage, parseGuide} = await import('@kubohiroya/turbowarp-plus-guides-template/src/glossary.mjs');
    const html = (body: string) => `<html><head><title>x</title></head><body><header>ヘッダーのコミット</header><main><p class="breadcrumb">パンくずのコミット</p><h1>保存</h1>${body}</main></body></html>`;
    const pages = [
        {page: 'save', title: '保存', file: '', html: html('<section id="a"><h2>保存する</h2><p>保存したらコミットします。</p></section><section id="b"><h2>記録</h2><p>変更を記録することをコミットと呼びます。コミットは何度でも。</p><!-- lesson-block:start --><p>コミット</p><!-- lesson-block:end --></section>')},
        {page: 'git', title: 'Git', file: '', html: html('<section id="c"><h2>履歴</h2><p>コミットを<code>コミット</code>で見ます。</p></section>')}];
    const term = {id: 'commit', term: 'コミット', reading: 'こみっと', match: ['コミット'], definition: ''};
    const base = {title: 't', scope: {units: ['none'], guidePages: ['save', 'git']}, guideBase: ''};
    // 節 a で、節 b の説明より前に使っている
    const early = run({...base, terms: [{...term, explained: [{page: 'save', anchor: 'b'}]}]}, [], pages);
    assert.ok(early.problems.some(p => p.includes('guide:save#b') && p.includes('guide:save#a')));
    // 説明がなければ、そう知らせる
    const missing = run({...base, terms: [{...term, explained: [{unit: 'none', line: 'x'}]}]}, [], pages);
    assert.ok(missing.problems.some(p => p.includes('機能ガイドに説明がありません')));
    // 節 a で説明すれば問題はない。パンくず・ヘッダー・講座への入口は読まない
    const ok = run({...base, terms: [{...term, explained: [{page: 'save', anchor: 'a'}]}]}, [], pages);
    assert.deepEqual(ok.problems, []);
    assert.deepEqual(ok.occurrences.get(ok.explanations.keys().next().value!)!.map(p => p.line), ['a', 'b', 'c']);
    // 説明の節では dfn、ほかの節では最初の一つをリンクし、code の中は触らない。付け直しても同じ結果になる
    const once = linkGuidePage(pages[0], ok, '../../glossary.html');
    assert.match(once, /<dfn data-glossary id="dfn-commit"><a class="term" data-glossary href="\.\.\/\.\.\/glossary\.html#term-commit"[^>]*>コミット<\/a><\/dfn>します/);
    assert.equal((once.match(/class="term"/g) ?? []).length, 2);
    assert.equal(linkGuidePage({...pages[0], html: once}, ok, '../../glossary.html'), once);
    const other = linkGuidePage(pages[1], ok, '../../glossary.html');
    assert.match(other, /<code>コミット<\/code>/);
    assert.equal(parseGuide(once).segments.map(s => s.text).join('|'), parseGuide(pages[0].html).segments.map(s => s.text).join('|'));
});

test('単元の題名と要約は、その単元かそれより前で説明する用語だけを使う', async () => {
    const {lessons} = await readCourse(root);
    const glossary = await readGlossary(root);
    const guide = await readGuidePages(root, glossary.scope.guidePages ?? []);
    const analysis = analyse(glossary, lessons, guide);
    const units = lessons.map((l: any) => l.manifest.id).filter((id: string) => !glossary.scope.units || glossary.scope.units.includes(id));
    const late: string[] = [];
    for (const lesson of lessons) {
        const at = units.indexOf(lesson.manifest.id);
        if (at < 0) continue;
        for (const hit of findTerms(`${lesson.manifest.title}\n${lesson.manifest.summary}`, glossary.terms)) {
            const first = analysis.explanations.get(hit.term)!.find(p => p.doc === 'course');
            if (!first || units.indexOf(first.unit) > at) late.push(`${lesson.manifest.id}: 「${hit.term.term}」（説明は ${first ? first.unit : 'なし'}）`);
        }
    }
    assert.deepEqual(late, []);
});
