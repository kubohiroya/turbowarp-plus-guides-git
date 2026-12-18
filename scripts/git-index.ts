// SPDX-License-Identifier: MPL-2.0
import {copyFile} from 'node:fs/promises';
import path from 'node:path';

// The illustrations come from the DSL story. Each route points at a real practice unit.
const routes = [
    ['git-snapshot', 'Record', '履歴に残す', 'リポジトリとコミット', 'ファイルの保存', '保存したら共有される？'],
    ['git-diff', 'Compare', '変更を比べる', 'diff（差分）', '変更の差分', '同じ絵なのに、違う版？'],
    ['git-stage', 'Capacity', '記録する範囲を選ぶ', 'ステージとコミット', 'コミットの対象', '途中の作業も入る？'],
    ['git-branch', 'Branch', '枝を分ける', 'ブランチと main', '作業ブランチの切り替え', '元の版を残して試せる？'],
    ['git-merge', 'Merge', '変更を合わせる', 'PR とマージ', 'マージ前の確認', '変更がぶつかったら？'],
    ['git-remote', 'Push', 'GitHubとやり取りする', 'fetch・pull・push', 'GitHubへ送る', '相手の画面が古いのはなぜ？']
];
const entries = ['Gitの機能', 'Git・GitHubの用語', 'Plus Editorの機能', 'FAQ'];
export const indexAssets = routes.map(([, image]) => 'rally/art/' + image + '.svg');

export async function gitIndex(root: string, ids: string[]) {
    const panels = entries.map((name, category) => {
        const links = routes.map(([id, image, ...labels]) => {
            const unit = ids.indexOf(id);
            if (unit < 0) throw new Error('Unknown Git unit ' + id);
            const number = String(unit + 1).padStart(2, '0');
            return `<a href="#chapter-${number}"><img alt="" width="480" height="360" src="assets/git-${image}.svg"><span>${number}　${labels[category]}</span></a>`;
        });
        return `<nav aria-label="${name}">${links.join('')}</nav>`;
    });
    for (const file of indexAssets) await copyFile(path.join(root, 'story', file),
        path.join(root, 'docs/talk-lessons/assets', 'git-' + path.basename(file)));
    const buttons = entries.map((name, category) =>
        `<label><input type="radio" name="git-route" ${category === 0 ? 'checked' : ''}>${name}</label>`);
    const selectors = entries.map((_, i) =>
        `.git-index:has(label:nth-of-type(${i + 1}) :checked) nav:nth-of-type(${i + 1})`).join(',');
    return `<style>
    .git-index{border:0;min-width:0;padding:0;margin:1.5em 0}
    .git-index legend{font-size:20px;font-weight:bold;margin-bottom:.5em}
    .git-index label{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;cursor:pointer;border-radius:8px}
    .git-index input{margin:0;accent-color:#473486}
    .git-index label:has(:checked){background:#e6e0ff;color:#35216d;font-weight:bold}
    .git-index label:focus-within,.git-index a:focus-visible{outline:3px solid #643db9;outline-offset:2px}
    .git-index nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:12px}
    .git-index a{border:1px solid #d8dce7;background:white;border-radius:10px;overflow:hidden;text-decoration:none}
    .git-index img{display:block;width:100%;height:auto;aspect-ratio:2;object-fit:cover;object-position:center 44%}
    .git-index span{display:block;padding:8px 12px;font-size:15px;font-weight:bold}
    .git-index a:hover,.git-index a:focus-visible{border-color:#584087;text-decoration:underline}
    article:target{border-color:#584087;outline:2px solid #584087;scroll-margin-top:12px}
    @supports selector(:has(*)){.git-index nav{display:none}${selectors}{display:grid}}
    </style><fieldset class="git-index" id="git-index"><legend>図から単元を選ぶ</legend>${buttons.join('')}${panels.join('')}</fieldset>`;
}
