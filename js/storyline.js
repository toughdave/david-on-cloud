// Draws the ribbon behind Work Experience and lights it as the page scrolls.
// Every role is plain HTML, so the section is complete without this script.
(() => {
    const wrap = document.querySelector('#experience .story-wrap');
    if (!wrap) return;
    const svg = wrap.querySelector('.story-ribbon');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = matchMedia('(max-width: 860px)');
    let samples = []; // points down the main strand, for the light at its tip
    const pause = document.getElementById('pause-hero');
    const still = () => calm.matches || pause?.checked;
    let visible = false;
    let queued = false;

    // One bundle of strands. Each point is [x, y, spread]; a negative spread twists the ribbon.
    function bundle(points, strands) {
        let paths = '';
        for (let i = 0; i < strands; i++) {
            const k = i / (strands - 1) * 2 - 1;
            const at = points.map(([x, y, spread]) => [x + k * spread, y]);
            const d = at.slice(1).map(([x, y], n) => {
                const [px, py] = at[n];
                const bend = (y - py) * .5;
                return `C${px} ${py + bend} ${x} ${y - bend} ${x} ${y}`;
            }).join('');
            paths += `<path${i === (strands - 1) / 2 ? ' class="core"' : ''} d="M${at[0]}${d}"/>`;
        }
        return paths;
    }

    function draw() {
        const box = wrap.getBoundingClientRect();
        const rect = el => {
            const r = el.getBoundingClientRect();
            return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top, x: (r.left + r.right) / 2 - box.left };
        };
        if (!box.width || !box.height || !svg) return;
        const from = wrap.querySelector('.story-dot');
        const inner = wrap.querySelector('.story-beside .story-role');
        const roles = [...wrap.querySelectorAll('.story-roles > .story-role')];
        const sides = roles.map(role => role.querySelector(':scope > .story-side'));
        // If the story template changes, leave the content readable without the ribbon.
        if (!from || !inner || !roles.length || sides.includes(null)) {
            samples = [];
            svg.replaceChildren();
            return;
        }
        const dot = rect(from);
        const beside = rect(inner);
        const start = [dot.x, dot.bottom, 0];
        let main, branch, strands;
        if (narrow.matches) {
            strands = 5;
            const end = rect(roles.at(-1)).bottom;
            main = [start];
            for (let y = start[1] + 180, side = 1; y < end - 100; y += 260, side = -side) main.push([dot.x, y, 6 * side]);
            main.push([dot.x, end, 0]);
            branch = [[dot.x, beside.top - 90, 0], [beside.left - 10, beside.top + 30, 3], [beside.left - 10, beside.bottom - 30, -3], [dot.x, beside.bottom + 70, 0]];
        } else {
            strands = 15;
            main = [start];
            sides.forEach((element, i) => {
                const side = rect(element);
                if (i === 0) {
                    main.push([side.x, side.top + 200, 60], [side.x, beside.top - 60, 14], [beside.left - 13, beside.top + 60, -10], [beside.left - 13, beside.bottom - 60, 10], [side.x, Math.max(side.bottom, beside.bottom + 90), 14]);
                    branch = [[side.x, beside.top - 60, 14], [beside.right + 13, beside.top + 60, 10], [beside.right + 13, beside.bottom - 60, -10], [side.x, Math.max(side.bottom, beside.bottom + 90), -14]];
                    return;
                }
                const tall = side.bottom - side.top;
                main.push([side.x, side.top + 180, 70 * (i % 2 ? -1 : 1)]);
                if (tall > 700) main.push([side.x + (i % 2 ? -70 : 70), side.top + tall * .66, 60 * (i % 2 ? 1 : -1)]);
                main.push([side.x, side.bottom, i === roles.length - 1 ? 0 : 30]);
            });
        }
        const lines = bundle(main, strands) + bundle(branch, narrow.matches ? 3 : 9);
        const end = main.at(-1);
        svg.innerHTML = `<defs>
            <linearGradient id="story-hue" gradientUnits="userSpaceOnUse" x1="0" y1="${start[1]}" x2="0" y2="${end[1]}"><stop stop-color="var(--story-c3)"/><stop offset=".5" stop-color="var(--story-c2)"/><stop offset="1" stop-color="var(--story-c1)"/></linearGradient>
            <clipPath id="story-seen"><rect x="-400" y="-50" width="${box.width + 800}" height="0"/></clipPath>
        </defs><g class="rest">${lines}</g><g class="lit" clip-path="url(#story-seen)">${lines}</g><circle r="6"/>`;
        const core = svg.querySelector('.rest .core');
        const length = core.getTotalLength();
        samples = Array.from({ length: 241 }, (_, i) => core.getPointAtLength(length * i / 240));
        light();
    }

    function light() {
        queued = false;
        if (!samples.length) return;
        const seen = still() ? Infinity : innerHeight * .6 - wrap.getBoundingClientRect().top;
        const next = samples.findIndex(p => p.y >= seen);
        const b = next < 0 ? samples.at(-1) : samples[next];
        const a = next > 0 ? samples[next - 1] : b;
        // Follow the exact height between two samples, so the dot stays on the lit end.
        const part = b.y > a.y ? (seen - a.y) / (b.y - a.y) : 1;
        const tip = { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
        svg.querySelector('#story-seen rect').setAttribute('height', Math.max(0, tip.y) + 50);
        const circle = svg.querySelector('circle');
        circle.setAttribute('cx', tip.x);
        circle.setAttribute('cy', tip.y);
    }

    addEventListener('scroll', () => {
        if (!visible || queued || !samples.length || still()) return;
        queued = true;
        requestAnimationFrame(light);
    }, { passive: true });
    calm.addEventListener('change', light);
    pause?.addEventListener('change', light);
    const inView = new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        document.body.classList.toggle('reading-story', visible);
        if (visible) light();
    });
    inView.observe(wrap.closest('section'));
    new ResizeObserver(draw).observe(wrap);
    narrow.addEventListener('change', draw);
})();
