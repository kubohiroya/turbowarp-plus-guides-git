// SPDX-License-Identifier: MPL-2.0
import {starPractice} from '../../scripts/talk-star-practice.ts';
export function createPractice(unit: string, title: string) {return starPractice('git', unit, title, ['history-intro', 'repository', 'snapshot'].includes(unit) ? 5 : 6);}
