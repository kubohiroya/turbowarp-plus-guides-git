// SPDX-License-Identifier: MPL-2.0
const {syncAppVersionLabels} = await import('./app-version-labels.ts');
await syncAppVersionLabels();
await import('./build-practice-starter.ts');
const {buildTalkLessons} = await import('./build-talk-lessons.ts');
await buildTalkLessons(async () => {
    const {buildDslLessons} = await import('./build-dsl-lessons.ts');
    await buildDslLessons();
    const {buildGitRally} = await import('./build-git-rally.ts');
    await buildGitRally();
});
// 英語版は、できた日本語版から作る。
const {buildLocales} = await import('./locales.mjs');
await buildLocales();
