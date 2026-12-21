// SPDX-License-Identifier: MPL-2.0
const {syncAppVersionLabels} = await import('./app-version-labels.ts');
await syncAppVersionLabels();
await import('./build-practice-starter.ts');
await import('./build-talk-lessons.ts');
const {buildDslLessons} = await import('./build-dsl-lessons.ts');
await buildDslLessons();
const {buildGitRally} = await import('./build-git-rally.ts');
await buildGitRally();
