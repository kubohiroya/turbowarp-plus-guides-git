// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';

// Reserve numbers without creating empty lessons, glossary entries or launch links.
export const appliedPlan = [
    ['story-tour', 'みんなで紙芝居を作ろう！'],
    ['story-home', '作品のおうちを作ろう'],
    ['story-lines', 'セリフを書き替えてみよう'],
    ['story-assets', '絵や音を取り替えよう'],
    ['story-issues', '誰が何を作る？'],
    ['story-ending', 'もう一つの結末を作ろう'],
    ['story-review', '友達の作品を見てみよう'],
    ['story-conflict', '二人とも同じセリフを直しちゃった！'],
    ['story-checks', '公開前に自動で点検しよう'],
    ['story-publish', '完成した紙芝居を世界に届けよう']
] as const;

const original = ['repository','snapshot','diff','stage','history','history-intro','recovery',
    'branch','merge','conflict','clone','remote','pr-review','pr-merge','publish-safely'];

export function checkRoutes(items: {unit:string; id:string; part:number}[], scope:string[]) {
    const names = [...original, ...appliedPlan.map(([name]) => name)];
    assert.ok(items.length >= original.length && items.length <= names.length, 'Git course size');
    for (const [i,item] of items.entries()) {
        assert.equal(item.unit, names[i], 'Unexpected unit at ' + (i+1));
        assert.equal(item.id, 'git-' + item.unit);
        assert.equal(item.part, i < 7 ? 1 : i < 10 ? 2 : i < 15 ? 3 : 4, item.id);
    }
    assert.deepEqual(scope, items.map(item => item.id), 'Glossary must cover every published lesson in order');
}
