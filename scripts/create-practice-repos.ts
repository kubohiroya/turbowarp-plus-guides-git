// SPDX-License-Identifier: MPL-2.0
// Create only new, disposable local repositories. Never contacts a remote service.
import {execFileSync} from 'node:child_process';
import {mkdir, writeFile, readFile, readdir, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {zipSync, strToU8} from 'fflate';
import {localizeProject} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {fileURLToPath} from 'node:url';
import {localeArgument, wording} from './locale.mjs';
import {starPractice} from '@kubohiroya/turbowarp-plus-guides-template/src/talk-star-practice.mjs';

// --locale=en を付けると、同じ履歴を英語の作品とコミットメッセージで作る。
const locale = localeArgument(process.argv);
const t: any = await wording(fileURLToPath(new URL('../', import.meta.url)), locale, ['fixtures']);

const dest = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? `docs/${locale ? locale + '/' : ''}examples/practice-repositories.zip`);
const temp = await mkdtemp(path.join(tmpdir(), 'pura-moko-git-'));
const env = {...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null', GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z', GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z'};
function git(cwd:string,...args:string[]) {
    return execFileSync('git', ['-c','core.hooksPath=/dev/null','-c','commit.gpgsign=false','-C',cwd,...args], {env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
}
const star = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path d="m50 4 13 30 33 3-25 22 8 33-29-17-29 17 8-33L4 37l33-3z" fill="#ffd45b" stroke="#9a6429" stroke-width="3"/></svg>';
const bg = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#eef2fb"/></svg>';
const asset = (name:string, svg:string, w:number,h:number) => {
    const assetId=createHash('md5').update(svg).digest('hex');
    return {name,assetId,md5ext:assetId+'.svg',dataFormat:'svg',bitmapResolution:1,rotationCenterX:w/2,rotationCenterY:h/2};
};
const costume = asset('星',star,100,100), backdrop=asset('背景',bg,480,360);
const writeJSON = (file:string,value:unknown) => writeFile(file, JSON.stringify(value,null,2)+'\n');
/** 名前とメモを訳す。変数のIDにも名前が入っていて、差分で読めるので、IDもそろえる。 */
function translated(project:any) {
    const copy=localizeProject(project,t.catalog);
    const ids=copy.targets.flatMap((target:any)=>Object.entries(target.variables).map(([id,[name]]:any)=>[id,'git-fixture-variable-'+name.replaceAll(' ','-')]));
    return JSON.parse(ids.reduce((text:string,[from,to]:any)=>text.replaceAll(JSON.stringify(from),JSON.stringify(to)),JSON.stringify(copy)));
}
async function writeProject(folder:string,count:number,spacing:number) {
    const {target} = starPractice('git','fixture','星集め',count);
    target.costumes=[costume];
    const call=Object.values(target.blocks).find((b:any)=>b.opcode==='procedures_call') as any;
    const args=JSON.parse(call.mutation.argumentids);
    call.inputs[args[1]]=[1,[4,String(spacing)]];
    const stage={isStage:true,name:'Stage',variables:{},lists:{},broadcasts:{},blocks:{},comments:{},currentCostume:0,costumes:[backdrop],sounds:[],volume:100,layerOrder:0,tempo:60,videoTransparency:50,videoState:'on',textToSpeechLanguage:null};
    await mkdir(path.join(folder,'assets'),{recursive:true});
    const project={targets:[stage,{...target,layerOrder:1}],monitors:[],extensions:[],meta:{semver:'3.0.0',vm:'0.2.0',agent:''}};
    await writeJSON(path.join(folder,'project.source.json'),locale?translated(project):project);
    await writeFile(path.join(folder,'assets',costume.md5ext),star);
    await writeFile(path.join(folder,'assets',backdrop.md5ext),bg);
    await writeJSON(path.join(folder,'embedded-extensions.json'),{formatVersion:1,extensions:[]});
    await writeJSON(path.join(folder,'sb3-source.json'),{formatVersion:1,project:'project.source.json',embeddedExtensions:'embedded-extensions.json',assetsDirectory:'assets',archiveEntries:['project.json',costume.md5ext,backdrop.md5ext]});
}
async function init(name:string) {
    const dir=path.join(temp,name); await mkdir(dir); git(dir,'init','-b','main');
    git(dir,'config','user.name','Pura and Moko Practice');git(dir,'config','user.email','practice@example.invalid');
    await writeFile(path.join(dir,'.gitignore'),'.tw-plus/\n');
    await writeProject(dir,5,60);return dir;
}
function commit(dir:string,msg:string) {git(dir,'add','.');git(dir,'commit','-m',msg);}
async function ab(name:string) {const dir=await init(name);commit(dir,t('A: 星5個・間隔60'));await writeProject(dir,6,60);commit(dir,t('B: 星6個・間隔60'));return dir;}
async function abc(name:string){const dir=await ab(name);await writeProject(dir,6,50);commit(dir,t('C: 星6個・間隔50'));return dir;}
try {
    const empty=path.join(temp,'02-uninitialized');await mkdir(empty);await writeProject(empty,5,60);
    await init('03-start');
    await ab('01-history');
    await ab('04-history');
    const stage=await ab('05-select');await writeProject(stage,6,50);await writeFile(path.join(stage,'background-draft.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#ffe8c0"/></svg>\n');
    await abc('06-history');
    await abc('07-recovery');
    await ab('08-branch');
    const ff=await ab('09-fast-forward');git(ff,'switch','-c','experiment');await writeProject(ff,6,50);commit(ff,t('D: 間隔50'));git(ff,'switch','main');
    const merge=await ab('09-merge');git(merge,'switch','-c','experiment');await writeProject(merge,6,50);commit(merge,t('D: 間隔50'));git(merge,'switch','main');await writeFile(path.join(merge,'background-note.txt'),t('背景案：夕方の空')+'\n');commit(merge,t('E: 背景案の説明'));
    const conflict=await ab('10-conflict');git(conflict,'switch','-c','experiment');await writeProject(conflict,8,60);commit(conflict,t('D: 星8個'));git(conflict,'switch','main');await writeProject(conflict,7,60);commit(conflict,t('E: 星7個'));
    const origin=await ab('11-12-shared');const bare=path.join(temp,'shared.git');git(temp,'clone','--bare','--no-hardlinks',origin,bare);
    for(const name of ['pura','moko']){git(temp,'clone','--no-hardlinks',bare,name);const dir=path.join(temp,name);git(dir,'remote','set-url','origin','../shared.git');git(dir,'config','user.name',name);git(dir,'config','user.email',name+'@example.invalid');}
    const safe=await ab('15-safety');await writeFile(path.join(safe,'tracked-dummy.txt'),'DUMMY_NOT_A_SECRET\n');commit(safe,t('練習用の追跡済みダミー'));await writeFile(path.join(safe,'untracked-dummy.txt'),'DUMMY_NOT_A_SECRET\n');
    // Store the actual Git directories; all files are disposable. Exclude hooks/sample files and logs.
    const files:Record<string,Uint8Array>={};
    async function walk(dir:string,prefix='') {for(const e of await readdir(dir,{withFileTypes:true})){const rel=prefix+e.name;if(rel.includes('/.git/hooks')||rel.includes('/.git/logs')||rel.includes('shared.git/hooks')||rel.includes('shared.git/logs'))continue;const file=path.join(dir,e.name);if(e.isDirectory()){files[rel+'/']=new Uint8Array();await walk(file,rel+'/');}else if(e.isFile())files[rel]=await readFile(file);}}
    await walk(temp);
    files['README.txt']=strToU8(t('全て使い捨ての練習用フォルダです。展開後、対象のフォルダをPlus Editorで開いてください。隠しフォルダ .git を残してください。pura/moko の origin は ../shared.git（ローカル練習のみ）です。実際のGitHub操作には別途許可された練習リポジトリが必要です。')+'\n');
    await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,zipSync(files,{mtime:new Date(1980,0,1)}));
    t.finish(['fixtures']);
    console.log(dest,Object.keys(files).length,'files');
} finally {await rm(temp,{recursive:true,force:true});}
