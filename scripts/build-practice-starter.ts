// SPDX-License-Identifier: MPL-2.0
// Export the same clean starting project as the independent practice ZIP.
import {readFile, writeFile} from 'node:fs/promises';
import {unzipSync, zipSync} from 'fflate';
import {localeArgument} from './locale.mjs';
const locale = localeArgument(process.argv);
const directory = new URL(`../docs/${locale ? locale + '/' : ''}examples/`, import.meta.url);
const fixture = unzipSync(await readFile(new URL('practice-repositories.zip', directory)));
const prefix = '02-uninitialized/';
const files: Record<string, Uint8Array> = {'project.json': fixture[prefix+'project.source.json']};
for (const [name, data] of Object.entries(fixture)) {
    if (name.startsWith(prefix+'assets/') && !name.endsWith('/')) files[name.slice((prefix+'assets/').length)] = data;
}
await writeFile(new URL('star-start.sb3', directory), zipSync(files, {mtime:new Date(1980,0,1)}));
