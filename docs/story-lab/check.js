// SPDX-License-Identifier: MPL-2.0
// Read only the files needed for the fixed practice project. No general-purpose Git client.
const practiceCheck = (() => {
    const {text, start, media} = storyFixture;
    const before = 'この箱は開けないでくださいね。';
    const after = 'この玉手箱は、開けないでね。';
    const changed = text.replace(before, after);
    const beach = text.replace('stage: Dragon Castle', 'stage: Beach1');
    const wave = beach.replace('sound: Gong', 'sound: Ocean Wave');
    const decode = bytes => new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
    const digest = async data => new Uint8Array(await crypto.subtle.digest('SHA-256',data));
    function requireValue(ok) {
        if (!ok) throw new Error('Unexpected practice data');
    }
    async function read(root, path, limit = 256000) {
        const names = path.split('/');
        const file = names.pop();
        for (const name of names) root = await root.getDirectoryHandle(name);
        const data = await (await root.getFileHandle(file)).getFile();
        requireValue(data.size <= limit);
        return new Uint8Array(await data.arrayBuffer());
    }
    async function script(bytes) {
        const project = JSON.parse(decode(bytes));
        const {source,artifact} = project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
        const data = new TextEncoder().encode(source.text);
        const signature = 'sha256-' + btoa(String.fromCharCode(...await digest(data)));
        requireValue(source.byteLength === data.length && source.integrity === signature && artifact.sourceIntegrity === signature);
        const stage = project.targets.find(t => t.isStage);
        for (const name of ['Dragon Castle','Beach1','Gong','Ocean Wave']) {
            const list = name === 'Gong' || name === 'Ocean Wave' ? stage.sounds : stage.costumes;
            requireValue(list.some(a => a.name === name && a.md5ext === media[name].file));
        }
        return source.text.replace(/\r\n/g,'\n');
    }
    // The supplied repository and new Plus Editor commits use loose Git objects.
    async function object(root, id, type) {
        requireValue(/^[a-f0-9]{40}$/.test(id));
        const raw = await read(root, '.git/objects/' + id.slice(0,2) + '/' + id.slice(2));
        const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'));
        const buf = new Uint8Array(256000);
        let size = 0;
        for await (const chunk of stream) {
            buf.set(chunk,size);
            size += chunk.length;
        }
        const end = buf.indexOf(0);
        requireValue(end > 0 && decode(buf.subarray(0,end)) === type + ' ' + (size-end-1));
        return buf.slice(end+1,size);
    }
    async function commit(root, id) {
        const raw = decode(await object(root,id,'commit'));
        const [headers, message] = raw.split('\n\n');
        const parents = headers.match(/^parent .+$/gm) || [];
        requireValue(parents.length <= 1 && headers.startsWith('tree '));
        return {tree:headers.split('\n')[0].slice(5), parent:parents[0]?.slice(7), message:message.trim()};
    }
    async function projectEntry(root, tree) {
        const bytes = await object(root, tree, 'tree');
        for (let i = 0; i < bytes.length;) {
            const end = bytes.indexOf(0,i);
            requireValue(end > i && end+21 <= bytes.length);
            if (decode(bytes.subarray(i,end)) === '100644 project.source.json') {
                const id = hex(bytes.slice(end+1,end+21));
                bytes.fill(0,end+1,end+21);
                return {id, rest:hex(bytes)};
            }
            i = end+21;
        }
        throw new Error('Missing project');
    }
    async function history(root, current, verified) {
        const notRecorded = 'Bの記録を確認できません。練習用の開始版Aからセリフだけを変え、理由を書いてコミットしましょう。';
        const unavailable = '履歴は判定できません。ZIPを展開した main の練習フォルダーを使ってくださいね。履歴を圧縮した場合は対象外です。';
        try {
            if (decode(await read(root,'.git/HEAD')).trim() !== 'ref: refs/heads/main') return unavailable;
            const head = decode(await read(root,'.git/refs/heads/main')).trim();
            if (head === start) return current === changed ? '保存できました。まだAのままなので、次にBをコミットしましょう。' : '履歴は開始版Aだけです。';
            const tip = await commit(root,head);
            const restored = tip.parent !== start;
            const b = restored ? await commit(root,tip.parent) : tip;
            if (b.parent !== start || !b.message) return notRecorded;
            const a = await commit(root,start);
            const entry = await projectEntry(root,b.tree);
            if (entry.rest !== (await projectEntry(root,a.tree)).rest ||
                await script(await object(root,entry.id,'blob')) !== changed) return notRecorded;
            if (!restored) return current === changed ?
                '✓ Bを記録しました。履歴のAから「この版に戻す…」を試しましょう。' :
                'Bが最新です。セリフを書き戻すだけでは復元の記録は残りません。未記録の変更を確認しましょう。';
            if (tip.tree !== a.tree || tip.message !== 'Restore project from ' + start)
                return 'Bのあとに開始版Aを復元した記録が見つかりません。手で書き直した記録と、履歴からの復元は区別します。';
            if(current === text) verified();
            return current === text ? '✓ A → B → 復元を確認。Bを残して、Aと同じ内容の版が増えました。乙姫と浦島のやりとりを上演してみましょう。' :
                'Aの復元記録はありますが、作業中のセリフが違います。保存先と最新の差分を確認しましょう。';
        } catch {
            return unavailable;
        }
    }
    async function check(mode, root, file, verified=()=>{}) {
        let current;
        try {
            if (file) requireValue(file.size <= 256000);
            current = await script(file ? await file.arrayBuffer() : await read(root,'project.source.json'));
        } catch {
            return '練習用の作品を読み取れません。project.source.json があるフォルダーを選び、Plus Editor で台本を検証して作品を保存し直しましょう。';
        }
        if (mode === 'media') {
            if (root) {
                for (const name of ['Dragon Castle','Beach1','Gong','Ocean Wave']) {
                    try {
                        const data = await read(root,'assets/'+media[name].file,3000000);
                        requireValue(hex(await digest(data)) === media[name].sha256);
                    } catch {
                        return `${name} のファイルがないか、中身が異なります。新しく展開した同じZIPの assets から元のファイルを戻しましょう。`;
                    }
                }
            }
            if(root && current===wave) verified();
            const status = current === text ? '開始版です。まず welcome の背景だけ替えてみましょう。' :
                current === beach ? '✓ 背景だけ替わりました。Gong を聞いてから音も替えましょう。' :
                current === wave ? '✓ 背景と音が替わり、ending は元のままです。場面が変わる合図は分かるでしょうか？' :
                'welcome の背景と音以外にも変更があるか、変更の順序が違います。ending と素材名を見直しましょう。';
            return status + (root ? ' 絵と音の4ファイルを確認しました。' : ' 台本のみ確認。素材ファイルは未確認です。');
        }
        if (current !== text && current !== changed) return '練習の台本と違います。welcome の Princess.say だけを変更し、句読点やほかの行も確かめましょう。';
        return (current === text ? 'Aのセリフです。' : '✓ Bのセリフです。ほかの台本は同じです。') +
            (root ? await history(root,current,verified) : ' 台本のみ確認。コミットと復元はフォルダーを選ぶと判定できます。');
    }
    return check;
})();
