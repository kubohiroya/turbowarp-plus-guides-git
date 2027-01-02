// SPDX-License-Identifier: MPL-2.0
// 外部Gitの操作の図を作り、台詞に付ける：npm run figures:terminal [-- 単元ID ...] [-- --locale=en]
//
// 定義は scripts/terminal-figures.mjs。配布ZIPを一時フォルダに展開し、commands を本当に実行して、その出力を写す。
// commands は [フォルダ, コマンド, 見出し]。見出しがあれば、長いコマンドの代わりに出す。
// setup は図に出さない準備。text は出力に出ているはずの文字で、なければ図を作らずに止まる。mark に合う行を強調する。
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {unzipSync} from 'fflate';
import {terminalsFor} from './terminal-figures.mjs';
import {describe,publish} from '@kubohiroya/turbowarp-plus-guides-template/src/attach-figure.mjs';
import {localeArgument,wording} from './locale.mjs';
// 英語版は、docs/en の練習用ZIPで同じ操作をする。
const locale=localeArgument(process.argv),t=await wording(process.cwd(),locale,['fixtures','figures']),{zip,terminals}=terminalsFor(t,locale);
const only=new Set(process.argv.slice(2).filter(a=>!a.startsWith('--'))),course=JSON.parse(await fs.readFile('story/course.json','utf8'));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const wide=s=>[...s].reduce((n,c)=>n+(/[^\x00-\x7f]/.test(c)?2:1),0),when='2026-01-02T09:00:00+09:00';
const env={...process.env,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1',GIT_PAGER:'cat',LC_ALL:'C.UTF-8',GIT_AUTHOR_NAME:'Pura and Moko Practice',GIT_AUTHOR_EMAIL:'practice@example.invalid',GIT_COMMITTER_NAME:'Pura and Moko Practice',GIT_COMMITTER_EMAIL:'practice@example.invalid',GIT_AUTHOR_DATE:when,GIT_COMMITTER_DATE:when,GIT_MERGE_AUTOEDIT:'no'};
const files=Object.entries(unzipSync(await fs.readFile(zip)));
for(const [id,byAnchor] of Object.entries(terminals)){
 if(only.size&&!only.has(id))continue;
 const lesson=course.lessons.find(l=>l.id===id);assert.ok(lesson,id);
 for(const [anchor,original] of Object.entries(byAnchor)){
  const f=await describe(locale,id,anchor,original);
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'terminal-figure-'));
  for(const [n,b] of files)if(!n.endsWith('/')){await fs.mkdir(path.dirname(path.join(dir,n)),{recursive:true});await fs.writeFile(path.join(dir,n),b)}
  for(const n of ['shared.git/refs/heads','shared.git/refs/tags','shared.git/objects/info'])await fs.mkdir(path.join(dir,n),{recursive:true});
  const run=(command,cwd)=>{const r=spawnSync(process.env.SHELL_BIN??'bash',['-c',command+' 2>&1'],{cwd:path.join(dir,cwd),env,encoding:'utf8'});return r.stdout.replaceAll(dir+'/','').replace(/\s+$/,'')};
  for(const [cwd,c] of f.setup??[])run(c,cwd);
  const lines=[];
  for(const [cwd,c,shown] of f.commands){lines.push({t:shown??`${cwd||'.'} $ ${c}`,head:true});for(const line of run(c,cwd).split('\n'))if(line)lines.push({t:line.replaceAll('\t','        ')})}
  const all=lines.map(l=>l.t).join('\n');for(const text of f.text)assert.ok(all.includes(text),`${id} ${anchor}: 「${text}」がない\n${all}`);
  await fs.rm(dir,{recursive:true,force:true});
  const cw=8.4,w=Math.ceil(Math.max(460,...lines.map(l=>wide(l.t)*cw+32))),h=lines.length*22+54;
  const body=lines.map((l,i)=>{const y=56+i*22,hit=!l.head&&f.mark?.test(l.t);
   return `${hit?`<rect x="8" y="${y-16}" width="${w-16}" height="21" rx="4" fill="#fff0a8"/>`:''}<text x="16" y="${y}" xml:space="preserve" font-family="monospace" font-size="14" ${l.head?'font-weight="bold" fill="#0b57b7"':'fill="#24384a"'} textLength="${Math.round(wide(l.t)*cw*10)/10}" lengthAdjust="spacingAndGlyphs">${esc(l.t)}</text>`}).join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(f.alt)}"><title>${esc(f.caption)}</title><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="8" fill="#fdfdfd" stroke="#9fb0bf" stroke-width="2"/><path d="M2 30 V9 a7 7 0 0 1 7 -7 H${w-9} a7 7 0 0 1 7 7 V30 z" fill="#dfe7ef"/><text x="14" y="21" font-family="sans-serif" font-size="13" fill="#24384a">${esc(t('ターミナル（外部Git）'))}</text>${body}</svg>\n`;
  await publish({course,lesson,anchor,svg,figure:f,locale});console.log(id,anchor,w+'x'+h);if(process.env.FIGURE_CHECK)console.log(all+'\n');
 }
}
