// SPDX-License-Identifier: MPL-2.0
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {unzipSync} from 'fflate';

const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_PATH});
const zip = unzipSync(await readFile('docs/examples/practice-repositories.zip'));
const input = name => ({name: 'project.source.json', mimeType: 'application/json',
    buffer: Buffer.from(zip[name + '/project.source.json'])});
try {
    for (const width of [320, 390, 1024]) {
        const page = await browser.newPage({viewport:{width,height:844}, colorScheme:width === 390 ? 'dark' : 'light'});
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route(/^https?:/, route => route.abort());
        const fit = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        const click = async (...names) => {
            for (const name of names) {
                await page.getByRole('button', {name,exact:true}).click();
                await fit();
            }
        };
        const hint = async text => assert.ok((await page.locator('#feedback').innerText()).includes(text), text);
        const file = async (id, name) => page.locator('#' + id).setInputFiles(input(name));
        const result = async text => page.locator('#result').filter({hasText:text}).waitFor();
        for (const route of ['local.html', 'talk-lessons/local.html']) {
            await page.goto(new URL('../docs/' + route, import.meta.url).href);
            const steps = await page.locator('.git-practice').evaluateAll(links => links.map(a => a.hash));
            assert.deepEqual(steps, ['#save', '#diff', '#commit', '#history', '#run', '#restore']);
        }
        await page.locator('.git-practice').first().click();
        await page.waitForSelector('#actions button');
        await fit();
        await click('保存');
        await hint('別の保存先');
        await click('コミット');
        await hint('ファイルに入っていない');
        await click('コピーを保存','コピー先');
        await hint('次の保存先');
        await click('コピー元','6個の版が増える','5個の版のまま');
        await hint('履歴の最後はA');
        await page.locator('.next').click();
        await click('タイトルを比べる','Aとの差分を開く','5 → 6','60 → 50','5個・間隔60');
        assert.equal(await page.evaluate(()=>gitLearning.get(3).sim),false);
        await click('6個・間隔60');
        assert.equal(await page.evaluate(()=>gitLearning.get(4).sim),false);
        await page.locator('.next').click();
        for (const first of [true,false]) {
            if (!first) await page.click('#reset');
            const compare = ['差分を見る','個数だけ'];
            const run = ['Gキーで試す','6個・間隔60'];
            await click('コミットする', ...(first ? compare : run), 'コミットする');
            await hint(first ? 'Gキー' : '差分');
            await click(...(first ? run : compare), 'コミットする', '①と②を一緒に記録する', '① 星の数だけを選ぶ', '修正した');
            await hint('履歴から探せる');
            await click('ゴールまで届くよう星を5個から6個に増やした');
            await hint('どちらが先でも');
        }
        await page.locator('.next').click();
        await click('間隔が60から50になった');
        await hint('両方');
        await click('B　ゴールに届くよう1個増やす','C　間隔を縮める','星の数が変わった','間隔が60から50になった');
        assert.equal(await page.evaluate(()=>gitLearning.get(6).sim),false);
        await page.locator('.next').click();
        await click('この版に戻す…','Bを別プレイヤーで開く','Gキーで実行','Bに切り替わる','Cのまま閉じる','Bをもう一度開く');
        await hint('開くだけ');
        await click('Bを選んで「この版に戻す…」');
        assert.equal(await page.evaluate(()=>gitLearning.get(7).sim),false);
        await page.locator('.next').click();
        const protect = '未保存の作業を保護し、フォルダを複製する';
        await click('今の作品を直接書き換える', protect, '元のフォルダで復元', '複製したフォルダで試す', 'Aを開く', 'Bを開く', 'Bに変わった');
        await hint('見るだけ');
        await click('Cのまま','Bを選ぶ','キャンセルして選び直す','Cを選ぶ',
            'Bを選ぶ','6個から5個に戻る','6個のまま、間隔が50から60になる','A → B','A → B → C → R');
        await hint('新しいR');
        assert.match(await page.locator('#progress').innerText(),/6 \/ 6 完了/);
        await page.locator('#actions a[href="#practice"]').click();
        await file('original','07-recovery');
        await file('restored','07-recovery');
        await result('差がありません');
        await file('restored','02-uninitialized');
        await result('個数も変わっています');
        assert.deepEqual(await page.evaluate(()=>[2,3,4,5,6,7].map(n=>gitLearning.get(n).sim)),[true,true,true,true,true,true]);
        assert.equal(await page.evaluate(()=>gitLearning.get(7).task),'');
        await file('restored','01-history');
        await result('数値の確認は完了');
        assert.equal(await page.evaluate(()=>gitLearning.get(7).task),'files');
        await page.locator('#restored').setInputFiles({...input('01-history'),buffer:Buffer.from('{}')});
        await result('読み取れません');
        await fit();
        assert.deepEqual(errors, []);
        await page.close();
        console.log('PASS',width,'choices, both commit orders, restore and project comparison');
    }
} finally {await browser.close();}
