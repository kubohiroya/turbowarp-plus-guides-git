// SPDX-License-Identifier: MPL-2.0
// Read only the files needed for the fixed practice project. No general-purpose Git client.
const practiceCheck = (() => {
    const {text, start, media} = storyFixture;
    const before = 'Please don\'t open this box.';
    const after = 'Please don\'t open this tamatebako.';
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
        const notRecorded = 'The record of B can\'t be confirmed. From the practice starting version A, change only the line, write the reason and commit it.';
        const unavailable = 'The history can\'t be checked. Use the practice folder on main, unpacked from the ZIP. A packed (compressed) history isn\'t covered.';
        try {
            if (decode(await read(root,'.git/HEAD')).trim() !== 'ref: refs/heads/main') return unavailable;
            const head = decode(await read(root,'.git/refs/heads/main')).trim();
            if (head === start) return current === changed ? 'It\'s saved. It\'s still A, so commit B next.' : 'The history has only starting version A.';
            const tip = await commit(root,head);
            const restored = tip.parent !== start;
            const b = restored ? await commit(root,tip.parent) : tip;
            if (b.parent !== start || !b.message) return notRecorded;
            const a = await commit(root,start);
            const entry = await projectEntry(root,b.tree);
            if (entry.rest !== (await projectEntry(root,a.tree)).rest ||
                await script(await object(root,entry.id,'blob')) !== changed) return notRecorded;
            if (!restored) return current === changed ?
                '✓ B is recorded. Now try "Restore This Version…" on A in the history.' :
                'B is the latest. Just writing the line back doesn\'t leave a record of restoring. Check the changes you haven\'t recorded.';
            if (tip.tree !== a.tree || tip.message !== 'Restore project from ' + start)
                return 'There\'s no record of restoring starting version A after B. Rewriting it by hand and restoring it from the history are treated as different records.';
            if(current === text) verified();
            return current === text ? '✓ A → B → restore: confirmed. B is still there, and there\'s one more version with the same content as A. Now perform what the Princess and Urashima say to each other.' :
                'There\'s a record of restoring A, but the line you\'re working on is different. Check where it\'s saved and the latest diff.';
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
            return 'The practice project can\'t be read. Choose the folder with project.source.json, validate the script in Plus Editor, and save the project again.';
        }
        if (mode === 'media') {
            if (root) {
                for (const name of ['Dragon Castle','Beach1','Gong','Ocean Wave']) {
                    try {
                        const data = await read(root,'assets/'+media[name].file,3000000);
                        requireValue(hex(await digest(data)) === media[name].sha256);
                    } catch {
                        return `The file for ${name} is missing, or its content is different. Put back the original file from assets in the same ZIP, freshly unpacked.`;
                    }
                }
            }
            if(root && current===wave) verified();
            const status = current === text ? 'This is the starting version. First change only the backdrop of welcome.' :
                current === beach ? '✓ Only the backdrop changed. Listen to Gong, then change the sound, too.' :
                current === wave ? '✓ The backdrop and the sound changed, and ending is as it was. Can you tell when the scene changes?' :
                'Something other than the backdrop and sound of welcome changed, too, or the changes were made in a different order. Look again at ending and the names of the assets.';
            return status + (root ? ' Checked the 4 picture and sound files.' : ' Checked the script only. The asset files aren\'t checked.');
        }
        if (current !== text && current !== changed) return 'This differs from the practice script. Change only Princess.say in welcome, and check the punctuation and the other lines, too.';
        return (current === text ? 'This is the line of A.' : '✓ This is the line of B. The rest of the script is the same.') +
            (root ? await history(root,current,verified) : ' Checked the script only. To check the commit and the restore, choose the folder.');
    }
    return check;
})();
