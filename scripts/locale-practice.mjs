// SPDX-License-Identifier: MPL-2.0
// 日本語版の練習用ZIP（docs/examples/tamatebako.zip）の台本や説明を差し替え、開始版のコミットを作り直す。
// Git の記録もここで組み立てるので、Git や zlib の版が違っても同じファイルになる。通信はしない。
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {strFromU8, strToU8, unzipSync, zipSync, unzlibSync, zlibSync} from 'fflate';
import YAML from 'yaml';
import {hasJapanese} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';

const folder = 'tamatebako/', runtime = project => project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
const sha1 = bytes => createHash('sha1').update(bytes).digest();
const integrity = value => 'sha256-' + createHash('sha256').update(value).digest('base64');
const order = (a, b) => a < b ? -1 : 1;

/** ZIP の中身と台本を say で訳す。say が原文を返すと、元と同じ開始版になる。 */
export function practiceProject(zip, say) {
    const files = unzipSync(zip), work = {}, git = {};
    for (const [name, bytes] of Object.entries(files)) {
        const file = name.slice(folder.length);
        if (!file.startsWith('.git/')) work[file] = bytes;
        else if (!/^\.git\/(?:objects\/|index$|refs\/heads\/)/.test(file)) git[file] = bytes;
    }
    const head = strFromU8(files[folder + '.git/refs/heads/main']).trim();
    const [headers, message] = strFromU8(unzlibSync(files[`${folder}.git/objects/${head.slice(0, 2)}/${head.slice(2)}`])).replace(/^commit \d+\0/, '').split('\n\n');

    const project = JSON.parse(strFromU8(work['project.source.json'])), {source, artifact} = runtime(project);
    source.text = say(source.text);
    source.byteLength = Buffer.byteLength(source.text);
    source.integrity = artifact.sourceIntegrity = integrity(source.text);
    const walk = value => Array.isArray(value) ? value.map(walk) : value && typeof value === 'object' ?
        Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item)])) : typeof value === 'string' ? say(value) : value;
    const original = strFromU8(work['project.source.json']);
    const json = JSON.stringify(walk(project), null, /^\{\n( +|\t)/.exec(original)?.[1]) + (original.endsWith('\n') ? '\n' : '');
    work['project.source.json'] = strToU8(json);
    for (const name of ['CREDITS.json', 'README.md']) work[name] = strToU8(say(strFromU8(work[name])));

    // Git のオブジェクト（blob・tree・commit）と索引。
    const object = (type, body) => {
        const bytes = Buffer.concat([Buffer.from(`${type} ${body.length}\0`), body]), id = sha1(bytes), name = id.toString('hex');
        git[`.git/objects/${name.slice(0, 2)}/${name.slice(2)}`] = zlibSync(bytes);
        return id;
    };
    const blobs = Object.fromEntries(Object.entries(work).map(([name, bytes]) => [name, object('blob', Buffer.from(bytes))]));
    const tree = prefix => {
        const here = new Map();
        for (const name of Object.keys(work).filter(name => name.startsWith(prefix))) {
            const [first, ...rest] = name.slice(prefix.length).split('/');
            here.set(first, rest.length ? ['40000', () => tree(prefix + first + '/')] : ['100644', () => blobs[name]]);
        }
        return object('tree', Buffer.concat([...here].sort(([a, [x]], [b, [y]]) => order(a + (x === '40000' ? '/' : ''), b + (y === '40000' ? '/' : '')))
            .flatMap(([name, [mode, id]]) => [Buffer.from(`${mode} ${name}\0`), id()])));
    };
    const start = object('commit', Buffer.from(headers.replace(/^tree .*/, 'tree ' + tree('').toString('hex')) + '\n\n' + say(message))).toString('hex');
    const names = Object.keys(work).sort(order), header = Buffer.from('DIRC\0\0\0\0\0\0\0\0', 'latin1');
    header.writeUInt32BE(2, 4); header.writeUInt32BE(names.length, 8);
    const index = Buffer.concat([header, ...names.map(name => {
        const entry = Buffer.alloc(Math.ceil((62 + name.length + 1) / 8) * 8);
        entry.writeUInt32BE(0o100644, 24); blobs[name].copy(entry, 40); entry.writeUInt16BE(name.length, 60); entry.write(name, 62);
        return entry;
    })]);
    git['.git/index'] = Buffer.concat([index, sha1(index)]);
    git['.git/refs/heads/main'] = strToU8(start + '\n');
    return {files: Object.fromEntries(Object.entries({...work, ...git}).sort(([a], [b]) => order(a, b)).map(([name, bytes]) => [folder + name, new Uint8Array(bytes)])), start, text: source.text};
}

/** 訳した練習用ZIPと、練習室が照合に使う fixture.js を書き出す。 */
export async function localePractice(root, locale) {
    const docs = path.join(root, 'docs'), file = `story/locales/${locale}/practice/tamatebako.yml`;
    const {strings} = YAML.parse(await readFile(path.join(root, file), 'utf8'), {uniqueKeys: true}), used = new Set();
    const list = [...strings].sort((a, b) => b.ja.length - a.ja.length);
    const say = value => {
        for (const {ja, en} of list) if (value.includes(ja)) { used.add(ja); value = value.replaceAll(ja, en); }
        if (hasJapanese(value)) throw new Error(`${file}: no translation: ${value.match(/[^\n]*[\u3000-\u9fff\uff01-\uff60][^\n]*/)[0]}`);
        return value;
    };
    const {files, start, text} = practiceProject(await readFile(path.join(docs, 'examples/tamatebako.zip')), say);
    const [, before, json] = /^([\s\S]*?const storyFixture = )([\s\S]*);\s*$/.exec(await readFile(path.join(docs, 'story-lab/fixture.js'), 'utf8'));
    const fixture = JSON.parse(json);
    for (const item of Object.values(fixture.media)) item.changes = say(item.changes);
    const unused = strings.filter(({ja}) => !used.has(ja));
    if (unused.length) throw new Error(`${file}: unused: ${unused.map(({ja}) => ja).join(' / ')}`);
    await mkdir(path.join(docs, locale, 'story-lab'), {recursive: true});
    await writeFile(path.join(docs, locale, 'examples/tamatebako.zip'), zipSync(files, {mtime: new Date(1980, 0, 1)}));
    await writeFile(path.join(docs, locale, 'story-lab/fixture.js'), before.replace('build-story-practice', 'locale-practice') + JSON.stringify({...fixture, start, text}, null, 2) + ';\n');
}
