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

    // Project covers: the first mouse or keyboard visit loads covers.js, which
    // moves the objects in each picture. Touch screens never fetch it.
    const source = document.currentScript?.src;
    let motion;
    const loadMotion = () => motion ||= new Promise(done => {
        const script = document.createElement('script');
        script.src = source.replace('lively.js', 'covers.js');
        script.onload = () => done(window.coverMotion);
        script.onerror = () => { script.remove(); motion = null; done(); };
        document.head.append(script);
    });
    let visited = null;
    // Crossings between the photo, copy and link belong to the same visit.
    for (const type of ['pointerover', 'focusin']) {
        document.addEventListener(type, event => {
            if (event.pointerType === 'touch' || event.buttons || !source || paused()) return;
            const card = event.target.closest?.('.project-card');
            if (!card || card.inert || (event.relatedTarget && card.contains(event.relatedTarget))) return;
            if (type === 'focusin' && !event.target.matches(':focus-visible')) return;
            visited = card;
            loadMotion().then(covers => { if (covers && visited === card) covers.play(card); });
        });
    }
    for (const type of ['pointerout', 'focusout']) {
        document.addEventListener(type, event => {
            const card = event.target.closest?.('.project-card');
            if (!card || card.contains(event.relatedTarget)) return;
            if (visited === card) visited = null;
            window.coverMotion?.leave(card);
        });
    }
})();
