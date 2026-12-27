// SPDX-License-Identifier: MPL-2.0
import {readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
import gifenc from 'gifenc';
import {simulatorIntro, simulatorDiagram, simulatorUnits} from './simulator-intro.ts';

// Render the same three steps as the transcript, with captions for the chat's small viewport.
const css = await readFile(new URL('git-diagram.css', import.meta.url),'utf8');
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
try {
    const page = await browser.newPage({viewport:{width:360,height:304}, deviceScaleFactor:2, reducedMotion:'no-preference'});
    for (const unit of simulatorUnits) {
        const item = simulatorDiagram(unit)!;
        await page.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8"><style>${css}
            body,figure{margin:0;font:700 16px/36px system-ui,sans-serif;text-align:center;color:#233352}
            svg{height:268px}figcaption,button,p{display:none}
            </style>${simulatorIntro(unit)}<div id="caption"></div></html>`);
        const gif = gifenc.GIFEncoder();
        for (const [i, text] of item.captions.entries()) {
            await page.evaluate(({i,text})=>{
                document.querySelector('figure')!.dataset.step = String(i);
                document.getElementById('caption')!.textContent = (i+1)+' / 3　'+text;
            },{i,text});
            const {data,width,height} = PNG.sync.read(await page.screenshot());
            const palette = gifenc.quantize(data,256);
            gif.writeFrame(gifenc.applyPalette(data,palette),width,height,{palette, delay:2700, repeat:0});
        }
        gif.finish();
        await writeFile(new URL('../docs/talk-lessons/'+item.src, import.meta.url),gif.bytes());
    }
} finally {await browser.close();}
