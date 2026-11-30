import type {Figure} from '../scripts/visual.ts';

export const figures = {
  "snapshot": {title: "記録の行き先", type: "compare",
    cards: [["保存", "現在の作品フォルダ"], ["コミット", "手元の Git 履歴"], ["プッシュ", "リモートの Git 履歴"]]},
  "diff": {title: "変更した引数を読む", type: "flow",
    cards: [["変更前", "星を並べる (5) (60)"], ["変更箇所", "2 番目の値だけ"], ["変更後", "星を並べる (5) (70)"]]},
  "stage": {title: "記録に入れる範囲", type: "flow",
    cards: [["変更したファイル", "コードと素材"], ["ステージ", "コードだけ選ぶ"], ["コミット", "選んだコードの記録"]]},
  "branch": {title: "例で見る分岐", type: "branch",
    cards: [["基点 B", "作業前のコミット"], ["main → C", "元の作品を続ける"], ["star → D → E", "星の改良を試す"]]},
  "merge": {title: "二つの変更を合わせる", type: "merge",
    cards: [["main の変更", "背景の説明"], ["作業ブランチの変更", "星の個数"], ["マージ結果", "両方を開いて動作確認"]]},
  "remote": {title: "矢印で見る同期", type: "compare",
    cards: [["fetch", "相手の履歴 → 手元に取得"], ["pull", "相手の履歴 → 作業へ統合"], ["push", "手元の履歴 → 相手へ送る"]]},
} satisfies Record<string, Figure>;
