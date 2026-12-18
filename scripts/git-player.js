// SPDX-License-Identifier: MPL-2.0
(() => {
    const root = document.getElementById('git-index');
    const routes = [...root.querySelectorAll('.git-routes input')];
    const panels = [...root.querySelectorAll('.git-grid')];
    const cycle = root.querySelector('.git-cycle');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let mode = reduced.matches ? null : 'cycle';
    let current = null;
    let timeout;
    let cards;
    const visible = new Set();

    function frame(card, index) {
        // Restart directly at the beginning so a push never looks like a pull.
        card.classList.toggle('advancing', card.classList.contains('playing') &&
            !card.querySelector('.git-motion.loaded') && index > Number(card.dataset.step));
        card.dataset.step = index;
        card.querySelector('.git-counter').textContent = (index + 1) + '/3';
        card.querySelectorAll('[data-frame]').forEach((button, i) => {
            button.setAttribute('aria-current', i === index ? 'step' : 'false');
        });
    }

    function playing(card, active) {
        if (!card) return;
        if (!active) {
            clearTimeout(timeout);
            const image = card.querySelector('.git-motion');
            if (image?.src.startsWith('blob:')) URL.revokeObjectURL(image.src);
            image?.remove();
            card.classList.remove('advancing');
        }
        card.classList.toggle('playing', active);
        const button = card.querySelector('.git-toggle');
        button.classList.toggle('playing', active);
        button.setAttribute('aria-label', active ? '図解を一時停止' : '図解を再生');
        button.title = button.getAttribute('aria-label') + '（左右の矢印キーで場面を選択）';
    }

    function firstVisible() {
        const candidates = cards.filter(card => visible.has(card));
        return candidates.find(card => {
            const bounds = card.getBoundingClientRect();
            return bounds.top >= 0 && bounds.bottom <= window.innerHeight;
        }) || candidates[0];
    }

    const stepMs = Number(root.dataset.stepMs);
    const tweenMs = Number(root.dataset.tweenMs);

    // GIF images cannot seek. On resume reuse the global palette and the
    // selected full frame onwards. No second copy of the animation is shipped.
    async function startGif(card) {
        const link = card.querySelector('.git-download');
        const step = Number(card.dataset.step);
        const image = new Image();
        image.alt = '';
        image.className = 'git-motion';
        card.querySelector('.git-plot').append(image);
        try {
            if (step === 0) {
                image.src = link.href;
            } else {
                if (link.protocol === 'file:') throw new Error('Local file');
                const response = await fetch(link.href);
                if (!response.ok) throw new Error(response.statusText);
                const data = await response.blob();
                if (!image.isConnected) return;
                const offsets = link.dataset.offsets.split(',').map(Number);
                const resumed = new Blob([data.slice(0, offsets[0]), data.slice(offsets[step])], {type: 'image/gif'});
                image.src = URL.createObjectURL(resumed);
            }
            await image.decode();
            if (!image.isConnected) return;
            image.classList.add('loaded');
            timeout = setTimeout(advance, stepMs - (step ? tweenMs : 0));
        } catch {
            // Keep the original selectable SVG and captions on read/decode failure.
            if (image.isConnected) timeout = setTimeout(advance, stepMs);
        }
    }

    function advance() {
        const step = Number(current.dataset.step);
        if (step < 2) {
            frame(current, step + 1);
            timeout = setTimeout(advance, stepMs);
            return;
        }
        playing(current, false);
        if (mode === 'cycle') {
            const start = cards.indexOf(current) + 1;
            current = cards.slice(start).concat(cards.slice(0, start)).find(card => visible.has(card));
            if (current) frame(current, 0);
        } else {
            mode = null;
        }
        schedule();
    }

    // A visibility change elsewhere must not restart the current GIF.
    function schedule() {
        cycle.classList.toggle('playing', !!mode);
        cycle.querySelector('span').textContent = mode ? '一時停止' : '連続再生';
        if (mode && !document.hidden && visible.has(current) && current.classList.contains('playing')) return;
        playing(current, false);
        if (!mode || document.hidden) return;
        if (mode === 'cycle' && !visible.has(current)) {
            current = firstVisible();
            if (current) frame(current, 0);
        }
        if (!visible.has(current)) return;
        playing(current, true);
        startGif(current);
    }

    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
        for (const entry of entries) {
            const card = entry.target.closest('.git-card');
            if (entry.intersectionRatio >= 0.45) visible.add(card);
            else visible.delete(card);
        }
        schedule();
    }, {threshold: 0.45});

    function route() {
        playing(current, false);
        current = null;
        if (mode === 'once') mode = null;
        const selected = routes.findIndex(radio => radio.checked);
        panels.forEach((panel, i) => { panel.hidden = i !== selected; });
        cards = [...panels[selected].children];
        observer?.disconnect();
        visible.clear();
        cards.forEach(card => {
            if (observer) observer.observe(card.querySelector('.git-plot'));
            else visible.add(card);
        });
        schedule();
    }

    function select(card, index) {
        playing(current, false);
        mode = null;
        current = card;
        frame(card, index);
        schedule();
    }

    cycle.addEventListener('click', () => {
        mode = mode ? null : 'cycle';
        if (mode && current && current.dataset.step === '2') frame(current, 0);
        schedule();
    });
    root.addEventListener('click', event => {
        const button = event.target.closest('button');
        const card = button?.closest('.git-card');
        if (!card) return;
        if (button.hasAttribute('data-frame')) {
            select(card, Number(button.dataset.frame));
            return;
        }
        const pause = card === current && mode;
        playing(current, false);
        current = card;
        mode = pause ? null : 'once';
        if (mode && card.dataset.step === '2') frame(card, 0);
        schedule();
    });
    root.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        const card = event.target.closest('.git-controls')?.closest('.git-card');
        if (!card) return;
        event.preventDefault();
        const next = (Number(card.dataset.step) + (event.key === 'ArrowRight' ? 1 : 2)) % 3;
        select(card, next);
        card.querySelectorAll('[data-frame]')[next].focus({preventScroll: true});
    });
    routes.forEach(radio => radio.addEventListener('change', route));
    reduced.addEventListener('change', () => {
        if (reduced.matches) {
            mode = null;
            schedule();
        }
    });
    document.addEventListener('visibilitychange', schedule);
    window.addEventListener('pageshow', () => {
        if (routes.some((radio, i) => radio.checked === panels[i].hidden)) route();
    });
    root.classList.add('ready');
    route();
})();
