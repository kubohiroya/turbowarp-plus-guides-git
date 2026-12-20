// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {strToU8, strFromU8, unzipSync, zipSync} from 'fflate';
import {bindRuntime, runtimeReference} from './kamishibai-loader.ts';
import {createHash} from 'node:crypto';
import {projectRoot, readAppRelease} from './app-dependency.ts';
import {lessonWorkspace} from './build-dsl-lessons.ts';

const zip = (files: Record<string, Uint8Array>) => zipSync(files, {mtime: new Date(1980, 0, 1)});

/** Keep the illustrated standalone story independent of the six practice manifests. */
export async function buildGitRally() {
    const story = path.join(projectRoot, 'story/rally');
    const output = path.join(projectRoot, 'docs/work');
    const app = process.env.KAMISHIBAI_APP_ROOT || path.join(projectRoot, 'node_modules/@kubohiroya/turbowarp-kamishibai-app');
    const scratch = await mkdtemp(path.join(tmpdir(), 'git-rally-'));
    try {
        const file = path.join(scratch, 'rally.sb3');
        execFileSync(process.execPath, [path.resolve(app, 'bin/turbowarp-kamishibai.mjs'), 'build-dsl4',
            '--project-root', story, '--source', 'git-rally.k4.yml', '--control-profile', 'tutorial',
            '--channel', 'bundled', '--sprites', path.join(story, 'sprites'), '--output', file]);
        const files = unzipSync(await readFile(file));
        const project = JSON.parse(strFromU8(files['project.json']));
        const release = await readAppRelease(projectRoot);
        assert.equal(JSON.parse(await readFile(path.join(app, 'package.json'), 'utf8')).version, release.version);
        const runtime = await readFile(path.join(app, 'dist/builder/generated/dsl4-playback-runtime-extension.js'));
        assert.equal(project.extensionURLs.kubohiroyakamishibai4, 'data:text/javascript;base64,' + runtime.toString('base64'));
        bindRuntime(project, runtimeReference(release.version, 'playback', createHash('sha256').update(runtime).digest('hex')));
        const component = project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
        component.application.startup = 'story';
        project.targets[0].blocks.titleFlagShow.opcode = 'kubohiroyakamishibai4_kubohiroyakamishibairuntime4__startStory';
        project.meta.agent = 'Pura and Moko / editable tutorial DSL';
        files['project.json'] = strToU8(JSON.stringify(project));
        files['tw-plus/workspace.json'] = strToU8(JSON.stringify(lessonWorkspace(project,
            'kamishibai-dsl4', 'file:git-rally.k4.yml', 'Moko')));
        const archive: Record<string, Uint8Array> = {};
        for (const name of (await readdir(story, {recursive: true})).sort()) {
            if (!/^(?:README\.ja\.md|NOTICE\.md|LICENSE\.MPL-2\.0|[\w-]+\.k4\.yml|(?:art|sprites)\/[\w/-]+\.(?:png|svg))$/.test(name)) continue;
            archive[name] = await readFile(path.join(story, name));
            if (name.endsWith('.k4.yml')) assert.equal(component.sourceDocuments.files[name].source, strFromU8(archive[name]));
        }
        await writeFile(path.join(output, 'git-rally-dsl4.zip'), zip(archive));
        await writeFile(path.join(output, 'git-rally-4.0.sb3'), zip(files));
    } finally {
        await rm(scratch, {force: true, recursive: true});
    }
}
