// SPDX-License-Identifier: MPL-2.0
// Three frames share the transcript's keyboard, playback and reduced-motion controls.
const exercises: Record<string, {title: string; frames: string[]; result: string; picture: string}> = {
    repository: {
        title: '「保存」を押したら、どこに残る？',
        frames: ['元の作品を選ぶ', '練習でコピーを保存', '本当に残すなら実習で保存'],
        result: '練習のコピーは画面内だけ。Plus Editor で実際に保存すると、自分のフォルダからもう一度開けます。',
        picture: folder(27,65,'星集め') + at('12', arrow(119,76,202) + folder(215,65,'コピー')) +
            at('01',label(175,212,'コピーはまだない')) +
            at('2',folder(42,200,'コピー') + label(233,216,'また開ける'))
    },
    branch: {
        title: '枝を作ると、丸はいくつ増える？',
        frames: ['本編は B', '試作も B から出発', '試作に D を記録'],
        result: '枝を作るだけでは丸は増えません。練習で D を記録しても、実際の作品に試作の枝はできません。',
        picture: dot(88,63,'B') + label(158,63,'本編') +
            at('1',label(88,106,'試作 ↑')) + at('2',`<path class="wire" pathLength="1" d="M102 78Q123 106 190 106" fill="none" stroke="#167466" stroke-width="4"/>` +
                dot(209,106,'D')+label(269,106,'試作')) +
            dot(88,205,'B') + label(193,205,'本編だけ')
    },
    clone: {
        title: '複製した作品を編集すると、誰に届く？',
        frames: ['共有先は星6個', '二人が複製する', '片方だけ7個にして保存'],
        result: '保存しただけでは共有先も仲間の作品も変わりません。練習では三つともブラウザーの中にあり、実際の共有先には接続しません。',
        picture: label(175,59,'共有先')+dot(175,99,'6') +
            at('12',arrow(153,99,83)+arrow(197,99,267)+label(60,59,'新しい手元')+label(290,59,'モコ')+dot(290,99,'6')) +
            at('1',dot(60,99,'6')) + at('2',dot(60,99,'7','#a74d07')) +
            label(175,203,'練習の変更は届かない')+label(175,230,'本当に共有するには Git で送信')
    },
    'story-tour': {
        title: '二つの結末、どこが変わった？',
        frames: ['開始版を見る', '見本と比べる', '班の作品を確認する'],
        result: '一人で上演を比較できます。班の作品に反映するには、実際に台本と絵を直して記録を共有しましょう。',
        picture: box(30,true)+label(72,118,'開始版')+
            at('12',arrow(118,78,217)+box(229,false)+label(271,118,'見本'))+
            at('01',label(175,208,'班の作品は？')) + at('2',box(38,true,130)+label(223,208,'変わらない'))
    }
};
function at(steps: string, content: string) {
    return `<g class="reveal ${[...steps].map(n=>'s'+n).join(' ')}">${content}</g>`;
}
function label(x:number,y:number,text:string,color='#203457') {
    return `<text x="${x}" y="${y}" fill="${color}" font-size="16">${text}</text>`;
}
function dot(x:number,y:number,text:string,color='#14675c') {
    return `<circle cx="${x}" cy="${y}" r="18" fill="${color}"/>`+label(x,y,text,'white');
}
function arrow(x:number,y:number,end:number) {
    const d=end>x?-8:8;
    return `<path class="wire" pathLength="1" d="M${x} ${y}H${end}m${d} -7L${end} ${y}l${d} 7" stroke="#14675c" stroke-width="3" fill="none"/>`;
}
function folder(x:number,y:number,title:string) {
    return `<path transform="translate(${x} ${y})" d="M0 -14h31l9 10h48v48H0Z" fill="#ffdb84" stroke="#946109" stroke-width="2"/>`+label(x+44,y+21,title);
}
function box(x:number,open:boolean,offset=0) {
    return `<g transform="translate(${x} ${offset})"><rect x="11" y="73" width="62" height="23" rx="4" fill="#bd3e40"/>
        <path d="M39 73h7v23h-7" fill="#ffcd68"/>
        <rect x="8" y="65" width="68" height="9" rx="3" fill="#672e3e" ${open?'transform="rotate(-30 8 70)"':''}/>
        ${open?'<path d="M49 67q-7-13 9-12t8-16m-1 26q16-7 13-15" stroke="#7c879a" fill="none" stroke-width="5" stroke-linecap="round"/>':''}</g>`;
}
export const simulatorUnits = Object.keys(exercises);
type Translate = (japanese: string) => string;
export function simulatorDiagram(unit: string, t: Translate = value => value) {
    if (!Object.hasOwn(exercises, unit)) return;
    const item = exercises[unit]!;
    return {category:t('練習'), title:t(item.title), description:t(item.result),
        src:'assets/simulator-' + unit + '.gif', captions:item.frames.map(t)};
}
export function simulatorIntro(unit:string, t: Translate = value => value) {
    const item = exercises[unit];
    if (!item) return '';
    return `<figure class="sim-compare" data-step="0"><figcaption><strong>${t(item.title)}</strong></figcaption>
        <svg class="git-diagram" viewBox="0 0 350 262" text-anchor="middle" aria-hidden="true">
        <rect x="3" y="5" width="344" height="132" rx="12" fill="#dcf8ef" stroke="#218477" stroke-dasharray="5 4"/>
        <rect x="3" y="146" width="344" height="112" rx="12" fill="#e7eeff" stroke="#5272c2"/>
        ${(label(175,26,'シミュレーターの中','#10564e')+label(175,166,'実際の作品','#24499c')+item.picture)
            .replace(/(<text\b[^>]*>)([^<]*)(<\/text>)/g, (_, open, text, close) => open + t(text) + close)}</svg>
        <div class="frames">${item.frames.map((text,i)=>`<button type="button" disabled aria-pressed="${i===0}">${i+1}　${t(text)}</button>`).join('')}</div>
        <button type="button" class="play" hidden>${t('順に再生')}</button><p>${t(item.result)}</p></figure>`;
}
