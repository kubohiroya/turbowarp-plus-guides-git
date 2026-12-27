// SPDX-License-Identifier: MPL-2.0
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {readCourse} from './lesson-dsl.ts';
import {buildTalkAssets} from './build-talk-assets.ts';
import {buildLessonPages, recordTalkBuild} from './build-lesson-pages.ts';
const root = fileURLToPath(new URL('../', import.meta.url));
export async function buildTalkLessons(buildProjects?: () => Promise<void>) {
    const {course, lessons} = await readCourse(root);
    await mkdir(path.join(root, 'docs/work'), {recursive: true});
    await buildTalkAssets(root, course, lessons);
    if (buildProjects) await buildProjects();
    await buildLessonPages(root, course, lessons);
    await recordTalkBuild(root, course, lessons);
    console.log(`${course.id}: ${lessons.length} conversation guides generated from editable DSL`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildTalkLessons();
