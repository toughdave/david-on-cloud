// Small responses to the visitor. Links and content work without this file.
(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const paused = () => reduced.matches || document.getElementById('pause-hero')?.checked;

    // Hero: a skill label and its orbit icon light up together and show one matching project.
    const intro = document.getElementById('intro');
    const hint = intro?.querySelector('.orbit-hint');
    const icons = ['.sat-c', '.sat-b', '.sat-a'].map(s => intro?.querySelector(s)); // order of the skill labels
    if (hint && icons.every(Boolean)) {
        const card = document.createElement('a');
        card.className = 'orbit-preview';
        card.hidden = true;
        card.innerHTML = '<img alt="" width="96" height="64"><span><b></b><small>View project</small></span>';
        hint.before(card);
        const tags = intro.querySelector('.hero-tags');
        const light = active => {
            icons.forEach((icon, i) => icon.classList.toggle('is-lit', i === active));
            [...tags.children].forEach((tag, i) => tag.classList.toggle('is-lit', i === active));
        };
        const show = i => {
            const { previewTitle, previewHref, previewImage } = icons[i]?.dataset || {};
            if (!previewTitle) return;
            light(i);
            card.href = previewHref;
            card.querySelector('b').textContent = previewTitle;
            card.querySelector('img').src = previewImage;
            card.hidden = false;
        };
        icons.forEach((icon, i) => {
            icon.addEventListener('pointerenter', () => show(i));
            icon.addEventListener('focus', () => show(i));
        });
        // The CMS redraws the labels, so listen on their container.
        for (const type of ['pointerover', 'click']) {
            tags.addEventListener(type, event => {
                const i = [...tags.children].indexOf(event.target.closest('.hero-tags > *'));
                if (i >= 0) show(i);
            });
        }
    }

    // Covers: one short effect placed over the matching detail in the artwork.
    // Named by image file, because each box belongs to that artwork.
    // Boxes are percentages of the 3:2 cover: left, top, width, height.
    const effects = {
        'booking-slot': ['glow', 47.6, 37.6, 9.8, 13.8],
        'exam-identity-check': ['scan', 11, 6, 40, 68],
        'support-ticket-workflow': ['ring', 70, 47.5, 24.4, 42],
        'academic-results-analytics-dashboard': ['glow', 31, 34, 21.6, 25],
        'student-records-reconciliation-hub': ['drop', 83.4, 21, 9.8, 38]
    };
    const coverName = img => img?.src.match(/\/covers\/([\w-]+?)(?:-\d+|-web)?\.\w+$/)?.[1];
    function play(card) {
        if (paused() || card.querySelector('.cover-fx')) return;
        const img = card.querySelector('img');
        const effect = effects[coverName(img)];
        if (!effect || !img?.complete || !img.naturalWidth || !img.clientWidth) return;
        const [name, left, top, width, height] = effect;
        const fit = getComputedStyle(img).objectFit === 'cover' ? Math.max : Math.min;
        const scale = fit(img.clientWidth / 3, img.clientHeight / 2);
        const w = scale * 3;
        const h = scale * 2;
        const x = img.offsetLeft + (img.clientWidth - w) / 2;
        const y = img.offsetTop + (img.clientHeight - h) / 2;
        const fx = document.createElement('span');
        fx.className = `cover-fx fx-${name}`;
        fx.setAttribute('aria-hidden', 'true');
        fx.style.cssText = `left:${x + w * left / 100}px;top:${y + h * top / 100}px;width:${w * width / 100}px;height:${h * height / 100}px`;
        fx.addEventListener('animationend', () => fx.remove(), {once: true});
        fx.addEventListener('animationcancel', () => fx.remove(), {once: true});
        img.parentElement.append(fx);
    }
    for (const type of ['pointerover', 'focusin']) {
        document.addEventListener(type, event => {
            const card = event.target.closest?.('.project-card');
            if (!card || (event.relatedTarget && card.contains(event.relatedTarget))) return;
            play(card);
        });
    }
})();
