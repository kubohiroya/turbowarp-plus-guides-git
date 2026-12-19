// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readCourse} from '../scripts/lesson-dsl.ts';
import {analyse, findTerms, lineAnchor, readGlossary, type Glossary} from '../scripts/glossary.ts';

const root = fileURLToPath(new URL('../', import.meta.url));

test('順に読むと、用語は説明より前に使われない', async () => {
    const {lessons} = await readCourse(root);
    const glossary = await readGlossary(root);
    assert.deepEqual(analyse(glossary, lessons).problems, []);
});

test('説明より前の使用を見つけ、同じ場面の問いかけは導入として許す', () => {
    const lesson = (id: string, lines: [string, string][]) => ({entry: {id}, manifest: {title: id, sections: [
        {id: 'motivation', title: '動機', steps: lines.map(([line, text]) => ({id: line, actor: 'pura', text}))}]}});
    const glossary: Glossary = {scope: {units: ['a', 'b']}, guideBase: '', terms: [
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
    const talk = await readFile(path.join(root, 'docs/talk-lessons/index.html'), 'utf8');
    for (const term of glossary.terms) {
        assert.ok(index.includes(`id="term-${term.id}"`), term.id);
        for (const ref of term.explained) {
            assert.ok(talk.includes(`id="${lineAnchor(ref.unit, ref.line)}"`), term.id);
            const script = await readFile(path.join(root, `docs/talk-lessons/scripts/${ref.unit}.html`), 'utf8');
            const action = new RegExp(`<div class="action" id="${ref.line}">[\\s\\S]*?</div>`).exec(script);
            assert.ok(action, `${term.id}: 台本にセリフのアクションがない`);
            assert.match(action[0], /(Pura|Moko)\.say:/);
            assert.match(action[0], new RegExp(`stableId: ${ref.line}\\n`));
        }
    }
    for (const href of index.matchAll(/href="talk-lessons\/index\.html#([\w-]+)"/g)) assert.ok(talk.includes(`id="${href[1]}"`), href[1]);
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
    await assert.rejects(broken(source.replace('      - unit: git-history-intro\n        line: git-definition\n', '      - unit: git-nope\n        line: git-definition\n')), /scope.units にない単元/);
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
    const ambiguous = analyse({scope, guideBase: '', terms: [stage, staging]}, lessons);
    assert.ok(ambiguous.problems.some(p => p.includes('両方に一致')));
    // except で意味を決めると、説明の順序も出現箇所も用語ごとに分かれる
    const resolved = analyse({scope, guideBase: '', terms: [
        {...stage, except: [{unit: 'b', line: 'git', reason: 'Gitのステージ'}]},
        {...staging, except: [{unit: 'a', line: 'def', reason: 'Scratchのステージ'}, {unit: 'a', line: 'use', reason: 'Scratchのステージ'}, {unit: 'b', line: 'more', reason: 'Scratchのステージ'}]}]}, lessons);
    assert.deepEqual(resolved.problems, []);
    const [s1, s2] = [...resolved.explanations.values()];
    assert.deepEqual(s1.map(p => p.line), ['def', 'more']);
    assert.equal(s1[1].note, '背景');
    assert.deepEqual(s2.map(p => p.line), ['git']);
    assert.deepEqual([...resolved.occurrences.values()].map(ps => ps.map(p => p.line)), [['def', 'use', 'more'], ['git']]);
    // 一致しないセリフを except に書くと、不要な except として知らせる
    const stale = analyse({scope, guideBase: '', terms: [{...stage, except: [{unit: 'a', line: 'nope', reason: 'x'}]}]}, lessons);
    assert.ok(stale.problems.some(p => p.includes('except のセリフ a/nope がありません')));
    // explained が読む順でない
    const reversed = analyse({scope, guideBase: '', terms: [{...stage, explained: [...stage.explained].reverse()}]}, lessons);
    assert.ok(reversed.problems.some(p => p.includes('読む順')));
});
