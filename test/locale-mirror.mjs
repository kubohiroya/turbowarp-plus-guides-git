// SPDX-License-Identifier: MPL-2.0
// 英語版のシミュレーターの検査：node --import ./test/locale-mirror.mjs test/star-lab.browser.mjs
//
// 日本語版の検査をそのまま動かし、押した所と入れた値、そのときの画面の作りを記録する。終わったら同じ操作を
// docs/en のページで繰り返し、どの操作の前でも画面の作りが日本語版と同じで、日本語が見えず、横にはみ出さないことを確かめる。
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {unzipSync} from 'fflate';
import {chromium} from 'playwright';
import {hasJapanese} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';

const locale = 'en', docs = fileURLToPath(new URL('../docs/', import.meta.url)), site = 'http://locale.test/';
const pages = new Set(['practice-lab.html', 'star-lab.html', 'history-lab.html', 'workshop.html', 'remote.html']);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
/** docs からの場所。ほかのサイトなら undefined。 */
const place = url => { const {protocol, pathname} = new URL(url); return protocol === 'file:' ? pathname.split('/docs/')[1] : pathname.slice(1); };

/** ページの中で動く。画面の作り（文字以外）を書き出す。 */
function helpers() {
    const skip = e => ['SCRIPT', 'STYLE'].includes(e.tagName) || e.matches('[data-language],[data-guide-up],turbowarp-plus-header');
    const kids = e => [...e.children].filter(c => !skip(c));
    window.localeShape = () => {
        const out = [], walk = (e, depth) => {
            if (skip(e)) return;
            out.push(`${depth} ${e.tagName}#${e.id}${e.hidden ? ' hidden' : ''}${e.disabled ? ' disabled' : ''}${e.open ? ' open' : ''}${e.checked ? ' checked' : ''}${e.getAttribute('aria-pressed') ?? ''}${e.getAttribute('aria-current') ?? ''}`);
            for (const child of kids(e)) walk(child, depth + 1);
        };
        walk(document.body, 0);
        return out.join('\n');
    };
    window.localePath = e => { const steps = []; for (; e && e !== document.body; e = e.parentElement) steps.unshift(kids(e.parentElement).indexOf(e)); return steps; };
    window.localeFind = steps => steps.reduce((e, i) => kids(e)[i], document.body);
}
function recorder() {
    const send = (kind, more = {}) => window.localeStep(JSON.stringify({kind, url: location.href, shape: document.body && kind !== 'load' ? window.localeShape() : '', ...more}));
    const saved = s => { try { return {...s}; } catch { return {}; } };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)'), motion = () => reduced.matches ? 'reduce' : 'no-preference';
    send('load', {local: saved(localStorage), session: saved(sessionStorage), motion: motion()});
    // 検査の途中で「動きを減らす」の設定が変わったとき。
    reduced.addEventListener('change', () => send('motion', {motion: motion()}));
    const on = (type, use) => window.addEventListener(type, event => { if (event.target instanceof Element) use(event, event.target); }, true);
    // 選択肢の部品は change で記録する。キーで押したボタンは keydown で記録する。
    const choice = e => ['checkbox', 'radio'].includes(e.type);
    on('click', (event, e) => { if (event.isTrusted && event.detail && !choice(e) && !e.closest('label')) send('click', {path: window.localePath(e)}); });
    on('keydown', (event, e) => { if (event.isTrusted && e.type !== 'range') send('key', {key: event.key, path: window.localePath(e)}); });
    on('input', (event, e) => { if (!['file', 'checkbox', 'radio'].includes(e.type) && e.tagName !== 'SELECT') send('value', {value: e.value, path: window.localePath(e)}); });
    on('change', async (event, e) => {
        if (e.tagName === 'SELECT') send('value', {index: e.selectedIndex, path: window.localePath(e)});
        if (choice(e)) window.localeStep(JSON.stringify({kind: 'choice', url: location.href, path: window.localePath(e)}));
        if (e.type !== 'file') return;
        const path = window.localePath(e), shape = window.localeShape();
        const files = await Promise.all([...e.files].map(async f => ({name: f.name, type: f.type, bytes: [...new Uint8Array(await f.arrayBuffer())]})));
        window.localeStep(JSON.stringify({kind: 'files', url: location.href, shape, path, files}));
    });
}

const traces = [], open = new Map();
async function watch(context, options = {}) {
    const {reducedMotion, colorScheme, hasTouch, isMobile} = options;
    await context.addInitScript(helpers);
    await context.exposeBinding('localeStep', ({page, frame}, step) => {
        if (frame !== page.mainFrame()) return;
        if (!open.has(page)) { const trace = {options: {reducedMotion, colorScheme, hasTouch, isMobile}, steps: [], width: page.viewportSize()?.width, height: page.viewportSize()?.height}; open.set(page, trace); traces.push(trace); }
        open.get(page).steps.push(JSON.parse(step));
    });
    await context.addInitScript(recorder);
}
const last = async page => {
    if (!open.has(page) || page.isClosed()) return;
    const step = await page.evaluate(() => ({kind: 'end', url: location.href, shape: window.localeShape?.()})).catch(() => undefined);
    if (step) open.get(page).steps.push(step);
};

async function replay(browser) {
    const [ja, en] = await Promise.all(['', locale + '/'].map(async folder => unzipSync(await readFile(path.join(docs, folder, 'examples/practice-repositories.zip')))));
    const translated = new Map(Object.keys(ja).filter(name => name.endsWith('project.source.json')).map(name => [digest(ja[name]), en[name]]));
    let steps = 0;
    for (const {steps: list, width, height, options} of traces.splice(0)) {
        const context = await browser.newContext({...options, viewport: {width, height}}), errors = [], visited = new Set();
        await context.addInitScript(helpers);
        await context.route('**/*', route => {
            const url = new URL(route.request().url()), file = path.join(docs, url.pathname);
            return url.origin + '/' === site && existsSync(file) ? route.fulfill({path: file}) : route.abort();
        });
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        let active = false;
        for (const step of list) {
            const file = place(step.url), hash = new URL(step.url).hash, where = () => `${file}${hash} step ${steps} (${step.kind})`;
            if (step.kind === 'load') {
                active = pages.has(file);
                if (!active) continue;
                // 学習記録は日本語版と共通なので、日本語版のそのときの記録から始める。
                await page.emulateMedia({reducedMotion: step.motion});
                await page.goto(site + locale + '/glossary.html');
                await page.evaluate(([a, b]) => { localStorage.clear(); sessionStorage.clear(); Object.assign(localStorage, a); Object.assign(sessionStorage, b); }, [step.local, step.session]);
                await page.goto(site + locale + '/' + file + new URL(step.url).search + hash);
                visited.add(file);
                continue;
            }
            if (!active) continue;
            steps++;
            if (new URL(page.url()).hash !== hash) await page.evaluate(value => { location.hash = value; }, hash);
            // 記録は click のとき。その前の pointerdown で画面が変わることがある（再生の停止など）。
            if (step.kind === 'click') await page.evaluate(steps => window.localeFind(steps)?.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})), step.path);
            if (step.shape) await page.waitForFunction(shape => window.localeShape() === shape, step.shape, {timeout: 8000}).catch(async () => {
                const [a, b] = [step.shape, await page.evaluate(() => window.localeShape())].map(s => s.split('\n')), i = a.findIndex((line, n) => line !== b[n]);
                assert.fail(`${where()}: the screens differ\nja ${a.slice(i - 2, i + 4).join('\n   ')}\nen ${b.slice(i - 2, i + 4).join('\n   ')}`);
            });
            const seen = await page.evaluate(() => [document.title, document.body.innerText, ...[...document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')]
                .filter(e => e.lang !== 'ja').flatMap(e => ['aria-label', 'title', 'alt', 'placeholder'].map(name => e.getAttribute(name) ?? ''))].join('\n').replace(/日本語/g, ''));
            assert.ok(!hasJapanese(seen), `${where()}: Japanese left: ${seen.split('\n').filter(hasJapanese).slice(0, 5).join(' / ')}`);
            const wide = await page.evaluate(() => document.documentElement.scrollWidth);
            assert.ok(wide <= width, `${where()}: ${wide}px wide in ${width}px`);
            const handle = step.path && (await page.evaluateHandle(steps => window.localeFind(steps), step.path)).asElement();
            if (step.kind === 'click' || step.kind === 'choice') await handle.evaluate(e => e.click ? e.click() : e.dispatchEvent(new MouseEvent('click', {bubbles: true})));
            if (step.kind === 'motion') await page.emulateMedia({reducedMotion: step.motion});
            if (step.kind === 'key') { await handle.focus(); await page.keyboard.press(step.key); }
            if (step.kind === 'value') await handle.evaluate((e, {value, index}) => { if (index === undefined) e.value = value; else e.selectedIndex = index; for (const type of ['input', 'change']) e.dispatchEvent(new Event(type, {bubbles: true})); }, step);
            if (step.kind === 'files') await handle.setInputFiles(step.files.map(({name, type, bytes}) => {
                const buffer = Buffer.from(bytes);
                return {name, mimeType: type, buffer: Buffer.from(translated.get(digest(buffer)) ?? buffer)};
            }));
        }
        assert.deepEqual(errors, []);
        await context.close();
    }
    console.log(`${locale}: ${steps} steps mirrored`);
    assert.ok(steps > 0, 'no steps to mirror');
}

const launch = chromium.launch.bind(chromium);
chromium.launch = async options => {
    const browser = await launch(options), {newContext, newPage, close} = browser;
    const wrapPage = page => { const original = page.close; page.close = async (...args) => { await last(page); return original.apply(page, args); }; return page; };
    let own = false;
    browser.newContext = async (...args) => {
        const context = await newContext.apply(browser, args);
        if (!own) {
            await watch(context, args[0]);
            const {close: end, newPage: add} = context;
            context.newPage = async () => wrapPage(await add.call(context));
            context.close = async (...more) => { for (const page of context.pages()) await last(page); return end.apply(context, more); };
        }
        return context;
    };
    browser.newPage = async options => {
        const context = await browser.newContext(options), page = await context.newPage(), end = page.close;
        page.close = async () => { await end.call(page); await context.close(); };
        return page;
    };
    let done = false;
    browser.close = async (...args) => {
        if (!done) {
            done = true;
            for (const page of open.keys()) await last(page);
            try { own = true; await replay({newContext: options => newContext.call(browser, options)}); }
            finally { await close.apply(browser, args); }
        } else await close.apply(browser, args);
    };
    return browser;
};
