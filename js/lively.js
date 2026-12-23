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

    // Trace a single movable part in each thumbnail. Coordinates are in a
    // 600 x 400 reference frame, mapped back to the actual image below.
    const badge = (x, y, rx, ry = rx, lift = .17) => ({ x, y, rx, ry, lift });
    const key = (x, y, w, h, lift = .17) => ({ x, y, w, h, lift });
    const hand = (x, y, outline, sample, mask) => ({ x, y, outline, sample, mask, degrees: 48 });
    const details = {
        'support-ticket-workflow': badge(493, 274, 74, 84, .12),
        'student-records-reconciliation-hub': { x: 530, y: 218, lift: .48, outline: 'M517 214L521 212L527 216L540 208L544 212L528 228Z' },
        'booking-slot': hand(110, 288, 'M106 284L104 249Q107 245 110 250L113 284Z', [115, 253, 8, 39], 'M104 282L103 247Q108 243 113 248L115 282Z'),
        'department-score-submissions': {
            x: 500, y: 97, degrees: -19, swing: true, sample: [565, 94, 28, 86],
            outline: 'M496 99Q528 90 537 124L552 145Q556 160 527 167Q518 176 506 171Q470 177 479 154C489 135 469 113 496 99Z'
        },
        'coach-invitation-onboarding': hand(455, 245, 'M459 238L513 199Q517 198 516 203L463 244Z', [468, 214, 7, 10], 'M461 234L514 197Q521 197 518 205L466 244Z'),
        'staff-laptop-deployment': {
            x: 248, y: 172, dy: 10, sample: [196, 113, 5, 90],
            mask: 'M228 120H273V166H292V187L253 224H241L202 185V166H228Z',
            outline: 'M234 124H268V171H286Q292 174 286 181L253 221H243L208 181Q203 172 212 171H233Z'
        },
        'systems-support-troubleshooting': badge(507, 181, 22, 24, .34),
        'payment-reconciliation': badge(354, 194, 29, 23, .27),
        'Anchor-Platform-Documentation': key(154, 235, 84, 19, .19),
        'admissions-data-quality-audit': key(403, 273, 64, 50, .16),
        'directory-lab': key(510, 265, 37, 31, .34),
        'Cisco-network-switches': { ...key(409, 218, 9, 8, 1.1), blink: true },
        'exam-identity-check': badge(516, 93, 59, 59, .14),
        'operational-reporting-automation-pipeline': {
            x: 179, y: 262, lift: .42, outline: 'M161 273L191 243L206 246L177 278Z'
        },
        'valid-alternatives': key(453, 280, 105, 32, .2),
        'academic-results-analytics-dashboard': badge(373, 166, 29, 36, .29),
        'systems-implementation-qa-playbooks': key(497, 190, 60, 54),
        'technical-documentation-end-user-training': key(132, 306, 42, 36, .3),
        'operational-readiness-checks': key(460, 82, 78, 60, .23),
        'exam-operations-sla-tracker': hand(364, 281, 'M368 275L406 247L409 250L372 280Z', [370, 237, 9, 42], 'M367 273L406 244L412 251L372 281Z'),
        'vlan-ip-addressing-lab': { ...key(310, 171, 10, 9, 1.1), blink: true },
        'dns-dhcp-services-lab': key(303, 180, 117, 93, .16),
        'routing-vpn-basics-lab': badge(305, 87, 32, 31, .23),
        'portfolio-release-checks': {
            x: 529, y: 323, lift: .15,
            outline: 'M486 322Q483 295 500 293Q503 273 526 281Q550 272 555 294Q578 297 568 323Q577 346 552 350Q548 372 528 364Q507 372 503 352Q481 348 486 322Z'
        },
        'secured-system-internet-enabled-host-devices': key(137, 253, 81, 34)
    };

    function play(card) {
        if (paused() || card.inert || card.querySelector('.cover-detail')) return;
        const img = card.querySelector('img');
        if (!img?.complete || !img.naturalWidth || !img.clientWidth) return;
        const name = img.src.split('/').pop().replace(/-(?:web|\d+)\.webp(?:\?.*)?$/, '');
        const part = details[name];
        if (!part) return;

        const { x, y, w, h, rx, ry, outline, sample, degrees = 0, lift = 0, dx = 0, dy = 0 } = part;
        const path = new Path2D(outline || '');
        const mask = part.mask ? new Path2D(part.mask) : path;
        if (rx) path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        if (w) path.roundRect(x - w / 2, y - h / 2, w, h, Math.min(8, h / 2));
        const style = getComputedStyle(img);
        const fit = style.objectFit === 'cover' ? Math.max : Math.min;
        const width = img.clientWidth, height = img.clientHeight;
        const scale = fit(width / img.naturalWidth, height / img.naturalHeight);
        const sx = img.naturalWidth * scale / 600, sy = img.naturalHeight * scale / 400;
        const [px, py] = style.objectPosition.split(' ').map(v => parseFloat(v) / 100);
        const ox = (width - 600 * sx) * px, oy = (height - 400 * sy) * py;
        // Clip even the moving portion to the visible frame. Limit repaint
        // to a small square around the pivot, including room for its arc.
        const radius = 115;
        const left = Math.max(0, ox + (x - radius) * sx), top = Math.max(0, oy + (y - radius) * sy);
        const cw = Math.min(width, ox + (x + radius) * sx) - left;
        const ch = Math.min(height, oy + (y + radius) * sy) - top;
        if (cw < 1 || ch < 1) return;
        const surface = document.createElement('canvas');
        const ctx = surface.getContext('2d');
        if (!ctx) return;
        surface.className = 'cover-detail';
        surface.setAttribute('aria-hidden', 'true');
        const ratio = Math.min(2, devicePixelRatio);
        surface.width = Math.ceil(cw * ratio);
        surface.height = Math.ceil(ch * ratio);
        surface.style.cssText = 'left:' + (img.offsetLeft + left) + 'px;top:' + (img.offsetTop + top) +
            'px;width:' + cw + 'px;height:' + ch + 'px';
        ctx.setTransform(surface.width / cw * sx, 0, 0, surface.height / ch * sy,
            (ox - left) * surface.width / cw, (oy - top) * surface.height / ch);
        img.parentElement.append(surface);
        const start = performance.now();
        const paint = now => {
            const t = Math.max(0, (now - start) / (part.swing ? 860 : 680));
            if (t >= 1 || !surface.isConnected || paused() || card.inert || !card.isConnected ||
                width !== img.clientWidth || height !== img.clientHeight) {
                surface.remove();
                return;
            }
            const ease = Math.sin(Math.PI * t) ** 2;
            const motion = part.swing ? Math.sin(4 * Math.PI * t) * (1 - t) : ease;
            ctx.clearRect(x - radius, y - radius, radius * 2, radius * 2);
            if (sample) {
                // Where a part swings or slides away, expose neighbouring
                // background texture instead of leaving a second copy behind.
                ctx.save();
                ctx.clip(mask);
                const [u, v, a, b] = sample;
                // Use the full source, even with density-corrected srcset sizes.
                ctx.translate(x, y);
                ctx.scale(radius * 2 / a, radius * 2 / b);
                ctx.translate(-u - a / 2, -v - b / 2);
                ctx.drawImage(img, 0, 0, 600, 400);
                ctx.restore();
            }
            ctx.save();
            ctx.translate(x + dx * motion, y + dy * motion);
            ctx.rotate(degrees * motion * Math.PI / 180);
            ctx.scale(1 + lift * ease, 1 + lift * ease);
            ctx.translate(-x, -y);
            ctx.clip(path);
            if (part.blink) ctx.filter = 'brightness(' + (1 + ease) + ')';
            ctx.drawImage(img, 0, 0, 600, 400);
            ctx.restore();
            requestAnimationFrame(paint);
        };
        requestAnimationFrame(paint);
    }

    for (const type of ['pointerout', 'focusout']) {
        document.addEventListener(type, event => {
            const card = event.target.closest?.('.project-card');
            if (card && !card.contains(event.relatedTarget)) card.querySelector('.cover-detail')?.remove();
        });
    }
    // Crossings between the photo, copy and link belong to the same visit.
    for (const type of ['pointerover', 'focusin']) {
        document.addEventListener(type, event => {
            if (event.pointerType === 'touch' || event.buttons) return;
            const card = event.target.closest?.('.project-card');
            if (!card || (event.relatedTarget && card.contains(event.relatedTarget))) return;
            if (type === 'focusin' && !event.target.matches(':focus-visible')) return;
            play(card);
        });
    }
})();
