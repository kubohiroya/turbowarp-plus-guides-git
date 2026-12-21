// SPDX-License-Identifier: MPL-2.0
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, mkdir, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {unzipSync} from 'fflate';
const env={...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null'};
test('配布ZIPの独立した開始状態・復元相当の記録・統合・競合・同期・ignore',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'git-lesson-verify-'));t.after(()=>rm(root,{recursive:true,force:true}));
 for(const [name,bytes] of Object.entries(unzipSync(await readFile(new URL('../docs/examples/practice-repositories.zip',import.meta.url))))){
  const file=path.resolve(root,name);assert.ok(file.startsWith(root+path.sep));if(name.endsWith('/'))await mkdir(file,{recursive:true});else{await mkdir(path.dirname(file),{recursive:true});await writeFile(file,bytes);}
 }
 const git=(dir:string,...args:string[])=>execFileSync('git',['-c','core.hooksPath=/dev/null','-c','commit.gpgsign=false','-C',path.join(root,dir),...args],{env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const state=(dir:string,ref:string)=>{const data=JSON.parse(git(dir,'show',ref+':project.source.json'));const target=data.targets.find(x=>!x.isStage);const block=Object.values(target.blocks).find((x:any)=>x.opcode==='procedures_call') as any;return JSON.parse(block.mutation.argumentids).map(x=>Number(block.inputs[x][1][1]));};
 const value=async(dir:string)=>{const data=JSON.parse(await readFile(path.join(root,dir,'project.source.json'),'utf8'));const block=Object.values(data.targets.find(x=>!x.isStage).blocks).find((x:any)=>x.opcode==='procedures_call') as any;return JSON.parse(block.mutation.argumentids).map(x=>Number(block.inputs[x][1][1]));};
 assert.throws(()=>git('02-uninitialized','rev-parse','--git-dir'));
 assert.throws(()=>git('03-start','rev-parse','--verify','HEAD'));
 assert.deepEqual(await value('02-uninitialized'),[5,60]);assert.deepEqual(await value('03-start'),[5,60]);
 const starter=unzipSync(await readFile(new URL('../docs/examples/star-start.sb3',import.meta.url)));
 assert.deepEqual(starter['project.json'],new Uint8Array(await readFile(path.join(root,'02-uninitialized','project.source.json'))));
 const project=JSON.parse(new TextDecoder().decode(starter['project.json']));
 assert.equal(project.targets.length,2);
 for(const target of project.targets)for(const costume of target.costumes)assert.ok(starter[costume.md5ext]);
 assert.ok(Object.keys(starter).every(name=>!name.startsWith('.git')));
 git('02-uninitialized','init','-b','main');git('02-uninitialized','config','user.name','Pura and Moko Practice');git('02-uninitialized','config','user.email','practice@example.invalid');
 assert.equal(git('02-uninitialized','symbolic-ref','--short','HEAD'),'main');assert.equal(git('02-uninitialized','config','user.email'),'practice@example.invalid');assert.throws(()=>git('02-uninitialized','rev-parse','--verify','HEAD'));assert.deepEqual(await value('02-uninitialized'),[5,60]);
 git('03-start','add','.');git('03-start','commit','-m','A: 5 stars');const first=git('03-start','rev-parse','HEAD');assert.deepEqual(state('03-start','HEAD'),[5,60]);
 await writeFile(path.join(root,'03-start','project.source.json'),git('04-history','show','HEAD:project.source.json'));
 assert.deepEqual(await value('03-start'),[6,60]);assert.deepEqual(state('03-start','HEAD'),[5,60]);assert.match(git('03-start','status','--short'),/M project.source.json/);assert.equal(git('03-start','rev-parse','HEAD'),first);
 git('03-start','add','project.source.json');git('03-start','commit','-m','B: 6 stars');assert.equal(git('03-start','rev-parse','HEAD^'),first);assert.deepEqual(state('03-start','HEAD'),[6,60]);assert.equal(git('03-start','status','--short'),'');
 const dir='01-history', b=git(dir,'rev-parse','HEAD'),a=git(dir,'rev-parse','HEAD^');
 assert.deepEqual(state(dir,a),[5,60]);assert.deepEqual(await value(dir),[6,60]);assert.equal(git(dir,'rev-parse','HEAD'),b);
 // CLI-equivalent restoration, not evidence of the Editor UI's restoration implementation.
 git(dir,'restore','--source='+a,'--','project.source.json');git(dir,'add','project.source.json');git(dir,'commit','-m','R: restore A');
 assert.deepEqual(await value(dir),[5,60]);assert.equal(git(dir,'rev-parse','HEAD^'),b);assert.deepEqual(state(dir,b),[6,60]);assert.deepEqual(await value('04-history'),[6,60]);
 git('05-select','add','project.source.json');git('05-select','commit','-m','C: spacing');assert.deepEqual(state('05-select','HEAD'),[6,50]);assert.match(git('05-select','status','--short'),/\?\? background-draft.svg/);
 assert.deepEqual(await value('06-history'),[6,50]);assert.deepEqual(await value('07-recovery'),[6,50]);
 const continuous='06-history', c=git(continuous,'rev-parse','HEAD'), originalA=git(continuous,'rev-parse','HEAD~2');
 git(continuous,'restore','--source='+originalA,'--','project.source.json');git(continuous,'add','project.source.json');git(continuous,'commit','-m','R: restore A after C');
 assert.deepEqual(state(continuous,'HEAD'),[5,60]);assert.equal(git(continuous,'rev-parse','HEAD^'),c);assert.deepEqual(state(continuous,c),[6,50]);assert.deepEqual(state(continuous,'HEAD~2'),[6,60]);assert.deepEqual(state(continuous,originalA),[5,60]);
 git('08-branch','switch','-c','experiment');assert.equal(git('08-branch','rev-parse','main'),git('08-branch','rev-parse','HEAD'));
 const branchBase=git('08-branch','rev-parse','HEAD');
 await writeFile(path.join(root,'08-branch','project.source.json'),git('09-fast-forward','show','experiment:project.source.json'));
 git('08-branch','add','project.source.json');git('08-branch','commit','-m','D: interval 50');
 assert.deepEqual(await value('08-branch'),[6,50]);git('08-branch','switch','main');assert.deepEqual(await value('08-branch'),[6,60]);assert.equal(git('08-branch','rev-parse','HEAD'),branchBase);
 await writeFile(path.join(root,'08-branch','background-note.txt'),'夕方の空');git('08-branch','add','background-note.txt');git('08-branch','commit','-m','E: background note');
 git('08-branch','switch','experiment');assert.deepEqual(await value('08-branch'),[6,50]);assert.equal(git('08-branch','merge-base','main','experiment'),branchBase);
 git('08-branch','switch','main');const squashParent=git('08-branch','rev-parse','HEAD');git('08-branch','merge','--squash','experiment');git('08-branch','commit','-m','Squash experiment');
 assert.equal(git('08-branch','rev-parse','HEAD^'),squashParent);assert.equal(git('08-branch','rev-list','--parents','-n','1','HEAD').split(' ').length,2);assert.deepEqual(await value('08-branch'),[6,50]);
 git('09-fast-forward','merge','--ff-only','experiment');assert.deepEqual(await value('09-fast-forward'),[6,50]);assert.equal(git('09-fast-forward','rev-parse','main'),git('09-fast-forward','rev-parse','experiment'));
 git('09-merge','merge','--no-edit','experiment');assert.equal(git('09-merge','rev-list','--parents','-n','1','HEAD').split(' ').length,3);assert.deepEqual(await value('09-merge'),[6,50]);
 const before=git('10-conflict','rev-parse','HEAD');assert.throws(()=>git('10-conflict','merge','experiment'));assert.match(git('10-conflict','status','--short'),/UU project.source.json/);git('10-conflict','merge','--abort');assert.equal(git('10-conflict','rev-parse','HEAD'),before);assert.deepEqual(await value('10-conflict'),[7,60]);assert.equal(git('10-conflict','status','--short'),'');
 assert.throws(()=>git('10-conflict','merge','experiment'));const other=git('10-conflict','rev-parse','experiment');git('10-conflict','restore','--source=HEAD','--','project.source.json');git('10-conflict','add','project.source.json');git('10-conflict','commit','-m','Agree on 7 stars');
 assert.deepEqual(await value('10-conflict'),[7,60]);assert.equal(git('10-conflict','rev-parse','HEAD^1'),before);assert.equal(git('10-conflict','rev-parse','HEAD^2'),other);assert.equal(git('10-conflict','status','--short'),'');
 git('.','clone','shared.git','practice-clone');assert.deepEqual(await value('practice-clone'),[6,60]);
 const old=git('moko','rev-parse','HEAD');await writeFile(path.join(root,'pura','project.source.json'),git('09-fast-forward','show','experiment:project.source.json'));git('pura','add','project.source.json');git('pura','commit','-m','sync interval 50');
 assert.equal(git('pura','remote','get-url','origin'),'../shared.git');
 assert.equal(git('shared.git','rev-parse','main'),old);assert.equal(git('moko','rev-parse','HEAD'),old);assert.deepEqual(await value('moko'),[6,60]);assert.deepEqual(await value('practice-clone'),[6,60]);
 git('pura','push','origin','main');assert.equal(git('shared.git','rev-parse','main'),git('pura','rev-parse','HEAD'));git('moko','fetch','origin');assert.equal(git('moko','rev-parse','HEAD'),old);assert.notEqual(git('moko','rev-parse','origin/main'),old);assert.deepEqual(await value('moko'),[6,60]);git('moko','pull','--ff-only','origin','main');assert.deepEqual(await value('moko'),[6,50]);assert.equal(git('moko','rev-parse','HEAD'),git('pura','rev-parse','HEAD'));
 git('pura','commit','--allow-empty','-m','pura new');git('moko','commit','--allow-empty','-m','moko new');git('pura','push','origin','main');const mokoHead=git('moko','rev-parse','HEAD');assert.throws(()=>git('moko','push','origin','main'));assert.throws(()=>git('moko','pull','--ff-only','origin','main'));assert.equal(git('moko','rev-parse','HEAD'),mokoHead);
 await writeFile(path.join(root,'15-safety','.gitignore'),'tracked-dummy.txt\nuntracked-dummy.txt\n');assert.match(git('15-safety','ls-files'),/tracked-dummy.txt/);assert.equal(git('15-safety','check-ignore','untracked-dummy.txt'),'untracked-dummy.txt');
 assert.equal(git('15-safety','show','HEAD:tracked-dummy.txt'),'DUMMY_NOT_A_SECRET');assert.doesNotMatch(git('15-safety','status','--short'),/untracked-dummy.txt/);
 // A tracked file remains in history even after deleting it and recording the deletion.
 await rm(path.join(root,'15-safety','tracked-dummy.txt'));git('15-safety','add','-u');git('15-safety','commit','-m','Remove dummy');assert.equal(git('15-safety','show','HEAD^:tracked-dummy.txt'),'DUMMY_NOT_A_SECRET');
});
