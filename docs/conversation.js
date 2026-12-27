// SPDX-License-Identifier: MPL-2.0
for (const figure of document.querySelectorAll('.walkthrough, .sim-compare')) {
    const frames = Array.from(figure.querySelectorAll('.frames button'));
    const play = figure.querySelector('.play');
    let timer;
    function show(step) {
        figure.classList.toggle('advancing', step > Number(figure.dataset.step));
        figure.dataset.step = step;
        frames.forEach((frame, i) => frame.setAttribute('aria-pressed', String(i === step)));
    }
    function stop() {
        clearInterval(timer);
        timer = undefined;
        play.textContent = Number(figure.dataset.step) === frames.length - 1 ? 'もう一度再生' : '順に再生';
    }
    frames.forEach((frame, i) => {
        frame.disabled = false;
        frame.onclick = () => { show(i); stop(); };
    });
    play.hidden = false;
    play.onclick = () => {
        if (timer) return stop();
        if (Number(figure.dataset.step) === frames.length - 1) show(0);
        play.textContent = '一時停止';
        timer = setInterval(() => {
            const step = Number(figure.dataset.step) + 1;
            show(step);
            if (step === frames.length - 1) stop();
        }, 2400);
    };
}
