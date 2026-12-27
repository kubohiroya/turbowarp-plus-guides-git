// SPDX-License-Identifier: MPL-2.0
(() => {
    const bar = document.getElementById('simulator-nav');
    bar.innerHTML = `<div class="switch-unit">
        <a id="previous-unit" aria-label="前の単元">← <span>前の単元</span></a>
        <select id="all" aria-label="練習する単元を選ぶ"></select>
        <a id="next-unit" aria-label="次の単元"><span>次の単元</span> →</a>
    </div>
    <div class="unit-links">
        <a id="diagram">図解に戻る</a>
        <a id="lesson"></a>
        <a data-learning href="progress.html">進捗と確認問題</a>
        <button type="button" id="reset" title="保存済みの学習記録は残ります"><span aria-hidden="true">↺</span> この単元をやり直す</button>
    </div>`;
    const select = bar.querySelector('#all');
    for (const u of gitUnits) select.add(new Option(u.title,u.exercise));
    select.onchange = () => { location.href = select.value; };

    function adjacent(id, unit) {
        const link = bar.querySelector(id);
        if (unit) {
            link.href = unit.exercise;
            link.title = `第${unit.n}単元　${unit.title}`;
            link.removeAttribute('aria-disabled');
        } else {
            link.removeAttribute('href');
            link.removeAttribute('title');
            link.setAttribute('aria-disabled','true');
        }
    }
    window.addEventListener('git-learning-refresh', ({detail:n}) => {
        for (const item of gitUnits) {
            const mark = gitLearning.get(item.n).sim ? '✓ ' : '';
            select.options[item.n-1].text = `${mark}第${item.n}単元　${item.title}`;
        }
        const u = gitUnits[n-1];
        select.value = u.exercise;
        adjacent('#previous-unit',gitUnits[n-2]);
        adjacent('#next-unit',gitUnits[n]);
        bar.querySelector('#diagram').href = u.file+'#unit-'+u.unit;
        const lesson = bar.querySelector('#lesson');
        lesson.href = 'talk-lessons/'+u.file+'#chapter-'+String(n).padStart(2,'0');
        lesson.textContent = '第'+n+'単元の会話と解説';
    });
})();
