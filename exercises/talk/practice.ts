// SPDX-License-Identifier: MPL-2.0
import {starPractice} from '@kubohiroya/turbowarp-plus-guides-template/src/talk-star-practice.mjs';
import {SpriteBuilder, block, named} from '@kubohiroya/turbowarp-plus-guides-template/src/talk-sprite-builder.mjs';
import {topics} from '../../scripts/git-topics.ts';

export function createPractice(unit: string, title: string) {
    if (!unit.startsWith('story-')) return starPractice('git', unit, title, ['history-intro', 'repository', 'snapshot'].includes(unit) ? 5 : 6);
    const topic = topics[0].items.find(item => item[0] === unit);
    if (!topic) throw new Error('Missing practice sequence for ' + unit);
    const b = new SpriteBuilder('git-' + unit, title);
    b.variable('手順');
    const steps = topic.slice(4);
    b.stack([named('preview', b.key('g')), b.set('手順', 0), block('looks_show'),
        ...steps.flatMap((line, i) => {
            const say = block('looks_sayforsecs', {MESSAGE: line, SECS: 2});
            return [b.change('手順', 1), i === steps.length - 1 ? named('finish', say) : say];
        }),
        block('looks_hide')]);
    b.note('このブロックでは実習の順番だけを予習します。班の作品やGitHubは変更されません。',
        {x: 420, y: 40, width: 310, height: 162});
    return {builder: b, target: b.target, check: {key: 'g', variables: {'手順': steps.length}}};
}
