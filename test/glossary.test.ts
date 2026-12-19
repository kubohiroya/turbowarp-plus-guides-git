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
        {id: 'commit', term: 'コミット', reading: 'こみっと', match: ['コミット'], definition: '', course: {unit: 'b', line: 'def'}}]};
    const early = analyse(glossary, [lesson('a', [['x', 'コミットしよう']]), lesson('b', [['def', '記録することをコミットと呼ぶよ']])]);
    assert.equal(early.problems.length, 1);
    const leadIn = analyse(glossary, [lesson('a', [['x', '前置き']]), lesson('b', [['q', 'コミットって何？'], ['def', '記録することをコミットと呼ぶよ']])]);
    assert.deepEqual(leadIn.problems, []);
});

test('長い用語を優先し、別の語の一部には反応しない', async () => {
    const glossary = await readGlossary(root);
    assert.deepEqual(findTerms('GitHubとローカルリポジトリ', glossary.terms).map(h => h.term.id), ['github', 'local-repository']);
    assert.deepEqual(findTerms('最終版の最終版.sb3', glossary.terms), []);
});

test('索引のリンク先が会話・台本のページにある', async () => {
    const glossary = await readGlossary(root);
    const index = await readFile(path.join(root, 'docs/glossary.html'), 'utf8');
    const talk = await readFile(path.join(root, 'docs/talk-lessons/index.html'), 'utf8');
    for (const term of glossary.terms) {
        assert.ok(index.includes(`id="term-${term.id}"`), term.id);
        assert.ok(talk.includes(`id="${lineAnchor(term.course.unit, term.course.line)}"`), term.id);
        const script = await readFile(path.join(root, `docs/talk-lessons/scripts/${term.course.unit}.html`), 'utf8');
        const action = new RegExp(`<div class="action" id="${term.course.line}">[\\s\\S]*?</div>`).exec(script);
        assert.ok(action, `${term.id}: 台本にセリフのアクションがない`);
        assert.match(action[0], /(Pura|Moko)\.say:/);
        assert.match(action[0], new RegExp(`stableId: ${term.course.line}\\n`));
    }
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
    await assert.rejects(broken(source.replace('      unit: git-history-intro\n      line: git-definition\n', '      unit: git-merge\n      line: git-definition\n')), /scope.units にない単元/);
});
