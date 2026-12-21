// Optional presentation layer. Links, the CMS and navigation work without it.
(() => {
    'use strict';

    const nav = document.querySelector('#studio-nav');
    const links = document.querySelector('#desktop-nav-links');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    if (nav && links) {
        const glider = document.createElement('span');
        glider.className = 'nav-glider';
        glider.setAttribute('aria-hidden', 'true');
        links.append(glider);
        let pending;
        const update = () => {
            cancelAnimationFrame(pending);
            pending = requestAnimationFrame(() => {
                // Keep the indicator on the trigger while a pointer or keyboard
                // moves through its submenu, including the invisible bridge.
                const item = links.querySelector('.nav-link:hover, :is(.nav-item-secondary,.nav-item-projects):hover > .nav-link')
                    || links.querySelector('.nav-link:focus-visible, :is(.nav-item-secondary,.nav-item-projects):focus-within > .nav-link')
                    || links.querySelector('.nav-link.active-page');
                glider.style.opacity = item ? 1 : 0;
                if (!item) return;
                // Ignore temporary transforms while the menu text changes.
                let x = 0, y = 0;
                for (let node = item; node && node !== links; node = node.offsetParent) {
                    x += node.offsetLeft;
                    y += node.offsetTop;
                }
                glider.style.transform = `translate3d(${x}px,${y}px,0)`;
                glider.style.width = item.offsetWidth + 'px';
                glider.style.height = item.offsetHeight + 'px';
            });
        };
        for (const name of ['focusin', 'focusout', 'pointerover', 'pointerleave']) {
            links.addEventListener(name, update);
        }
        const observe = new MutationObserver(update);
        observe.observe(links, {subtree: true, childList: true, attributeFilter: ['class']});
        new ResizeObserver(update).observe(links);
        document.fonts.ready.then(update);
        // Use the same small icon set as the content. The CMS can reorder links.
        const icons = {hero: 'home', about: 'user', experience: 'briefcase', projects: 'layers',
            skills: 'cpu', skillSearch: 'search', toolsPlatforms: 'tool', scriptLibrary: 'terminal', process: 'settings', testimonials: 'message-circle'};
        const decorate = () => {
            nav.querySelectorAll('#mobile-menu a[data-nav-key], .secondary-dropdown-link').forEach(link => {
                const key = link.dataset.navKey;
                const symbol = window.feather?.icons[icons[key]];
                if (!symbol) return;
                const old = link.querySelector('.nav-symbol');
                if (old?.dataset.key === key) return;
                old?.remove();
                link.insertAdjacentHTML('afterbegin', symbol.toSvg({class: 'nav-symbol', 'data-key': key, 'aria-hidden': 'true'}));
            });
        };
        decorate();
        new MutationObserver(decorate).observe(nav, {childList: true, subtree: true, attributeFilter: ['data-nav-key']});
        links.querySelectorAll('.nav-item-secondary, .nav-item-projects').forEach(item => {
            const primary = item.querySelector(':scope > a');
            const menu = item.querySelector('#nav-projects-dropdown, #nav-secondary-dropdown');
            if (!primary || !menu) return;
            const sync = () => {
                const available = (item.classList.contains('nav-item-secondary') || item.classList.contains('mode-featured'))
                    && menu.style.display !== 'none' && menu.querySelector('a');
                if (!available) {
                    primary.removeAttribute('aria-expanded');
                    primary.removeAttribute('aria-controls');
                    return;
                }
                primary.setAttribute('aria-controls', menu.id);
                primary.setAttribute('aria-expanded', String(!item.classList.contains('dismissed')
                    && item.matches(':hover, :focus-within')));
            };
            const reopen = () => {
                item.classList.remove('dismissed');
                sync();
            };
            item.addEventListener('pointerenter', reopen);
            item.addEventListener('pointerleave', sync);
            item.addEventListener('focusin', event => {
                if (item.contains(event.relatedTarget)) sync();
                else reopen();
            });
            item.addEventListener('focusout', () => queueMicrotask(sync));
            item.addEventListener('keydown', event => {
                if (!primary.hasAttribute('aria-controls')) return;
                if (event.key === 'Escape') {
                    primary.focus({preventScroll: true});
                    item.classList.add('dismissed');
                    sync();
                    return;
                }
                if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
                reopen();
                const items = [primary, ...menu.querySelectorAll('a')];
                const step = event.key === 'ArrowDown' ? 1 : -1;
                event.preventDefault();
                items[(items.indexOf(event.target) + step + items.length) % items.length].focus();
            });
            new MutationObserver(sync).observe(item, {
                attributes: true, attributeFilter: ['class', 'style'], childList: true, subtree: true
            });
            sync();
        });
        // Hover can open a submenu while keyboard focus is elsewhere.
        // Dismiss it without stealing focus. Pointer re-entry reopens it.
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            links.querySelectorAll('.nav-item-secondary:hover, .nav-item-projects.mode-featured:hover')
                .forEach(item => item.classList.add('dismissed'));
        });
        const compact = () => nav.classList.toggle('compact-nav', window.scrollY > 64);
        compact();
        window.addEventListener('scroll', compact, {passive: true});
    }

    const pause = document.getElementById('pause-hero');
    if (pause) {
        try { pause.checked = localStorage.getItem('pause-hero') === 'true'; } catch { /* Optional preference. */ }
        const apply = () => {
            root.classList.toggle('pause-hero', pause.checked);
            try { localStorage.setItem('pause-hero', String(pause.checked)); } catch { /* Optional preference. */ }
        };
        apply();
        pause.addEventListener('change', apply);
    }
    const still = () => motion.matches || pause?.checked;
    const canvas = document.getElementById('sky');
    const stage = document.querySelector('.orbit-stage');
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const {sin, cos, PI} = Math;
    const stars = Array.from({length: 165}, () => ({
        x: Math.random(), y: Math.random(), radius: Math.random() ** 3 * 1.35 + .32,
        phase: Math.random() * 6.28
    }));
    let w, h, mobile, dark, palette, frame, last, time = .35;
    let visible = false, aim = 0;
    let idle = false, idleTimer;

    // Freeze decorative loops in place. Never change the visitor's motion
    // preference or the footer scene, which has its own visibility controls.
    function setIdle(value) {
        idle = value;
        root.classList.toggle('ambient-idle', idle);
        sync();
    }
    function rest() {
        clearTimeout(idleTimer);
        setIdle(true);
    }
    function wake() {
        if (document.hidden) return;
        if (idle) setIdle(false);
        clearTimeout(idleTimer);
        idleTimer = setTimeout(rest, 20000);
    }

    function sparkle(x, y, r) {
        ctx.beginPath();
        ctx.moveTo(x - r, y);
        ctx.quadraticCurveTo(x, y, x, y - 1.25 * r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.quadraticCurveTo(x, y, x, y + 1.25 * r);
        ctx.quadraticCurveTo(x, y, x - r, y);
        ctx.fill();
    }

    // Sample three twisting ribbons, sharing the centreline across each strand.
    function ribbon(band) {
        const samples = Math.ceil(w / 7);
        const strands = mobile ? 19 : 32;
        const clock = time * .56 + band * 1.95;
        const profile = [];
        for (let i = 0; i <= samples; i++) {
            const x = i / samples;
            const p = x * PI * 2;
            const wave = sin(p * 1.12 + clock) * .055 + cos(p * 1.7 - time * .37 + band) * .03;
            const sweep = mobile ? .34 - .095 * x : .90 - .46 * x ** 4;
            const y = sweep + wave + (band - 1) * .048 + aim * (x - .5);
            const twist = sin(1.28 * p + clock) * .068 + .027 * cos(p * 1.7 - clock);
            profile.push([x * w, y * h, twist * h, cos(p + clock) * h * .04]);
        }
        ctx.strokeStyle = palette;
        for (let j = 0; j < strands; j++) {
            const pos = j * 2 / (strands - 1) - 1;
            ctx.beginPath();
            for (const [x, centre, twist, bow] of profile) {
                ctx.lineTo(x, centre + twist * pos + bow * pos * pos);
            }
            ctx.lineWidth = j === 0 ? 1.4 : .78;
            ctx.globalAlpha = (dark ? .4 : .29) * (1 - .77 * j / strands);
            ctx.stroke();
            if (!j && dark) {
                ctx.globalAlpha = .035;
                ctx.lineWidth = 12;
                ctx.stroke();
            }
        }
    }

    function draw() {
        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
        for (let i = 0; i < (mobile ? 74 : stars.length); i++) {
            const star = stars[i];
            const x = star.x * w + sin(star.phase + time * .35) * 13;
            const y = star.y * h + cos(star.phase + time * .25) * 10;
            const twinkle = .52 + .32 * sin(time + star.phase);
            const behindText = mobile ? y > h * .48 : x < w * .54 && y > .22 * h && y < h * .82;
            ctx.globalAlpha = twinkle * (behindText ? .19 : 1);
            ctx.fillStyle = dark ? ['#68daff','#ce91ff','#ffffff'][i % 3] : '#8760ea';
            if (i % 12 === 0) sparkle(x, y, 2 + twinkle * 4);
            else {
                ctx.beginPath();
                ctx.arc(x, y, star.radius, 0, 2 * PI);
                ctx.fill();
            }
        }
        for (let b = 0; b < 3; b++) ribbon(b);
    }

    function play(now) {
        if (!last || now - last > 32) {
            time += last ? Math.min(now - last, 100) / 1000 : 0;
            last = now;
            draw();
        }
        frame = requestAnimationFrame(play);
    }

    function sync() {
        cancelAnimationFrame(frame);
        last = 0;
        canvas.parentElement.classList.toggle('hero-resting', idle || !visible);
        if (document.hidden || !visible) return;
        if (still()) tilt(0, 0);
        draw();
        if (!idle && !still()) frame = requestAnimationFrame(play);
    }
    function resize() {
        const ratio = Math.min(devicePixelRatio || 1, 1.6);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        mobile = w < 768;
        dark = root.dataset.theme === 'dark';
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        palette = ctx.createLinearGradient(0, 0, w, 0);
        const tones = dark ? ['#20ccff','#3863fa','#a13cf1','#ee65ed','#734ffc','#2cd6ff']
            : ['#079dcf','#785eff','#ac5bfd','#e03ab9','#6754ed','#087fcc'];
        tones.forEach((tone, i) => palette.addColorStop(i / (tones.length - 1), tone));
        sync();
    }
    function tilt(x, y) {
        aim = .036 * y;
        stage.style.setProperty('--orbit-x', (x * 15) + 'px');
        stage.style.setProperty('--orbit-y', (y * 12) + 'px');
    }
    canvas.parentElement.addEventListener('pointermove', e => {
        if (e.pointerType === 'mouse' && !still()) tilt(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5);
    }, {passive: true});
    canvas.parentElement.addEventListener('pointerleave', () => tilt(0, 0));
    resize();
    new ResizeObserver(resize).observe(canvas);
    new MutationObserver(resize).observe(root, {attributeFilter: ['data-theme']});
    // A resize or fast scroll can queue both exit and entry for this one target.
    new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        sync();
    }).observe(canvas);
    motion.addEventListener('change', sync);
    pause?.addEventListener('change', sync);
    for (const event of ['focus', 'pointerdown', 'pointermove', 'keydown', 'scroll']) {
        window.addEventListener(event, wake, {passive: true});
    }
    window.addEventListener('blur', rest);
    const visibilityChanged = () => document.hidden ? rest() : wake();
    document.addEventListener('visibilitychange', visibilityChanged);
    visibilityChanged();
})();
