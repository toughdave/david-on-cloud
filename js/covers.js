// Project covers respond once to a mouse or keyboard visit. lively.js loads this
// file on the first visit, so phones and people who never hover do not fetch it.
//
// Each cover has a small layer sheet (img/projects/motion). It holds the moving
// objects and the background they hide, so the untouched cover stays underneath.
// All coordinates use a 600 x 400 frame. Times are in milliseconds.
(() => {
    const TAU = Math.PI * 2;
    const clamp = v => Math.min(1, Math.max(0, v));
    const mix = (a, b, p) => a + (b - a) * p;
    const span = (t, from, to) => clamp((t - from) / (to - from));
    const smooth = p => p * p * (3 - 2 * p);
    const glide = p => p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
    const there = (t, a, b, c, d) => smooth(span(t, a, b)) - smooth(span(t, c, d));
    // A push that dies away, starting and ending exactly at rest.
    const swing = (t, from, to, period, decay) => {
        if (t <= from || t >= to) return 0;
        const s = t - from;
        return Math.sin(TAU * s / period) * Math.exp(-s / decay) * span(s, 0, 160) * smooth(1 - span(t, to - 500, to));
    };
    const polygon = points => {
        const path = new Path2D();
        points.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y));
        path.closePath();
        return path;
    };

    // Drawing tools for one cover. `sheet` is its layer image, `parts` its map.
    const scratch = document.createElement('canvas').getContext('2d');
    function tools(ctx, sheet, parts, cover) {
        const stamp = (to, [u, v, w, h, x, y]) => to.drawImage(sheet, u, v, w, h, x, y, w / 2, h / 2);
        const g = {
            ctx,
            // Draw one object moved, turned (degrees) or scaled about a point (px, py).
            // `squash` is the width of a round face seen at an angle, such as a tilted dial.
            part(name, { x = 0, y = 0, turn = 0, px = 0, py = 0, sx = 1, sy = 1, squash = 1, alpha = 1, blend } = {}) {
                if (alpha <= 0 || !parts[name]) return;
                ctx.save();
                ctx.globalAlpha *= alpha;
                if (blend) ctx.globalCompositeOperation = blend;
                ctx.translate(px + x, py + y);
                ctx.scale(squash, 1);
                ctx.rotate(turn * Math.PI / 180);
                ctx.scale(sx / squash, sy);
                ctx.translate(-px, -py);
                stamp(ctx, parts[name]);
                ctx.restore();
            },
            inside(points, draw) {
                ctx.save();
                ctx.clip(points instanceof Path2D ? points : polygon(points));
                draw();
                ctx.restore();
            },
            // Wipe a mark away and write it again along its own strokes: [[points, width], ...].
            write(name, strokes, t, at, { wipe = 170, gap = 60, draw = 330, pop = .07 } = {}) {
                const end = at + wipe + gap + draw;
                if (t <= at || t >= end) {
                    const bump = 1 + pop * Math.sin(Math.PI * span(t, end, end + 240));
                    const [, , w, h, x, y] = parts[name];
                    return g.part(name, { px: x + w / 4, py: y + h / 4, sx: bump, sy: bump });
                }
                const erased = smooth(span(t, at, at + wipe)), drawn = smooth(span(t, end - draw, end));
                const writing = t >= at + wipe;
                if (writing && !drawn) return;
                const box = parts[name], m = ctx.getTransform();
                const px = Math.floor(m.a * box[4] + m.e) - 1, py = Math.floor(m.d * box[5] + m.f) - 1;
                const pw = Math.ceil(m.a * box[2] / 2) + 3, ph = Math.ceil(m.d * box[3] / 2) + 3;
                const { canvas } = scratch;
                if (canvas.width < pw || canvas.height < ph) {
                    canvas.width = Math.max(canvas.width, pw);
                    canvas.height = Math.max(canvas.height, ph);
                }
                scratch.setTransform(1, 0, 0, 1, 0, 0);
                scratch.globalCompositeOperation = 'source-over';
                scratch.clearRect(0, 0, canvas.width, canvas.height);
                scratch.setTransform(m.a, 0, 0, m.d, m.e - px, m.f - py);
                // Lay down the visible stretch of the strokes, then keep only the mark inside it.
                const lengths = strokes.map(([points]) => points.slice(1).reduce((sum, p, i) =>
                    sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0));
                const total = lengths.reduce((a, b) => a + b);
                let before = 0;
                scratch.lineJoin = scratch.lineCap = 'round';
                strokes.forEach(([points, width], i) => {
                    const from = writing ? 0 : clamp((erased * total - before) / lengths[i]);
                    const to = writing ? clamp((drawn * total - before) / lengths[i]) : 1;
                    before += lengths[i];
                    if (to <= from) return;
                    const first = points[0], last = points.at(-1), a = points[1], b = points.at(-2);
                    const push = ([x, y], [u, v]) => {
                        const d = Math.hypot(x - u, y - v) / width * 1.1;
                        return [x + (x - u) / d, y + (y - v) / d];
                    };
                    const line = [push(first, a), ...points.slice(1, -1), push(last, b)];
                    const full = lengths[i] + width / .55;
                    scratch.beginPath();
                    line.forEach(([x, y]) => scratch.lineTo(x, y));
                    scratch.lineWidth = width;
                    scratch.setLineDash([(to - from) * full, full * 2]);
                    scratch.lineDashOffset = -from * full;
                    scratch.stroke();
                });
                scratch.globalCompositeOperation = 'source-in';
                stamp(scratch, box);
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.drawImage(canvas, 0, 0, pw, ph, px, py, pw, ph);
                ctx.restore();
            },
            // Bend an object: every row slides by its own [dx, dy].
            bend(name, shift, step = 2) {
                const [u, v, w, h, x, y] = parts[name];
                if (!shift(y).concat(shift(y + h / 4), shift(y + h / 2)).some(d => Math.abs(d) > .01)) return g.part(name);
                for (let row = 0; row < h; row += step) {
                    const [dx, dy] = shift(y + row / 2), [, next] = shift(y + (row + step) / 2);
                    ctx.drawImage(sheet, u, v + row, w, Math.min(step, h - row), x + dx, y + row / 2 + dy, w / 2, step / 2 + next - dy + .3);
                }
            },
            // Ripple a strip of the cover itself: column x moves by lift(x) at height mid, and stays put at top and bottom.
            ripple(x0, x1, top, mid, bottom, lift, step = 2) {
                const kx = cover.naturalWidth / 600, ky = cover.naturalHeight / 400;
                for (let x = x0; x < x1; x += step) {
                    const d = lift(x), w = Math.min(step, x1 - x);
                    ctx.drawImage(cover, x * kx, top * ky, w * kx, (mid - top) * ky, x, top, w + .3, mid - top + d + .2);
                    ctx.drawImage(cover, x * kx, mid * ky, w * kx, (bottom - mid) * ky, x, mid + d, w + .3, bottom - mid - d);
                }
            },
            // Send a pulse of light along a path.
            pulse(path, length, p, width, colour, size = 34) {
                if (p <= 0 || p >= 1) return;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.lineCap = 'round';
                ctx.strokeStyle = colour;
                for (const [k, alpha] of [[1, .22], [.62, .34], [.26, .8]]) {
                    ctx.globalAlpha = alpha * Math.min(1, p * 6, (1 - p) * 6);
                    ctx.lineWidth = width * k;
                    ctx.setLineDash([size * (.5 + k / 2), length * 3]);
                    ctx.lineDashOffset = size - p * (length + size);
                    ctx.stroke(path);
                }
                ctx.restore();
            }
        };
        return g;
    }

    // Shared behaviour -------------------------------------------------------
    // The hands run forward a full hour and back again, geared together: the
    // minute hand turns 360 degrees while the hour hand turns 30.
    const hour = t => 360 * (glide(span(t, 0, 1350)) - glide(span(t, 1450, 2500)));
    const hands = (g, t, prefix, px, py, squash) => {
        const turn = hour(t);
        // The hands' own shadows always fall the same way, whatever the time.
        const shade = { px, py, squash, x: -2.4, y: 4, alpha: smooth(span(t, 0, 160) - span(t, 2400, 2560)) };
        g.part(prefix + 'hourShade', { ...shade, turn: turn / 12 });
        g.part(prefix + 'hour', { turn: turn / 12, px, py, squash });
        g.part(prefix + 'minShade', { ...shade, turn });
        g.part(prefix + 'min', { turn, px, py, squash });
        g.part(prefix + 'hub');
    };
    const route = points => {
        const at = [0];
        for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
        const total = at.at(-1);
        return s => {
            const d = clamp(s) * total, i = Math.max(1, at.findIndex(v => v >= d)), k = (d - at[i - 1]) / (at[i] - at[i - 1]);
            const [a, b] = [points[i - 1], points[i]];
            return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI];
        };
    };
    // Points on a smooth curve through the given ones.
    const curve = (points, n = 12) => points.slice(1).flatMap((b, i) => {
        const a = points[i], z = points[i - 1] || a, c = points[i + 2] || b;
        return Array.from({ length: n }, (_, j) => {
            const t = (j + 1) / n;
            return [0, 1].map(k => .5 * (2 * a[k] + (b[k] - z[k]) * t + (2 * z[k] - 5 * a[k] + 4 * b[k] - c[k]) * t * t + (3 * a[k] - z[k] - 3 * b[k] + c[k]) * t ** 3));
        });
    }).reduce((all, p) => [...all, p], [points[0]]);
    const flicker = (t, i, pace = 95) => {
        const n = Math.sin((Math.floor(t / pace + i * .37) + 1) * 12.9898 + i * 78.233) * 43758.5453;
        return n - Math.floor(n) > .42;
    };
    const stroke = (points, width) => [[points, width]];

    const top = route(curve([[186, 146], [207, 130], [241.5, 115], [276, 109.6], [306, 108.5], [337, 110.8], [356.5, 113.5], [380, 120.5], [406, 131]]));
    const low = route(curve([[424, 160], [402, 145.5], [380, 139.8], [357, 134.7], [315, 130.3], [273, 131.5], [242, 135.5], [214, 143.5]]));
    // Where a route passes nearest to a resting packet.
    const locate = (path, x) => {
        let best = 0;
        for (let i = 0; i <= 400; i++) if (Math.abs(path(i / 400)[0] - x) < Math.abs(path(best)[0] - x)) best = i / 400;
        return best;
    };
    const packets = (g, path, names, xs, p) => {
        const stops = [0, ...xs.map(x => locate(path, x)), 1], f = p % 1;
        for (let i = 0; i < stops.length - 1; i++) {
            const name = names[Math.max(0, i - 1)], home = path(stops[Math.max(1, i)]);
            const [x, y, turn] = path(mix(stops[i], stops[i + 1], f));
            const alpha = i === 0 ? span(f, .1, .5) : i === stops.length - 2 ? 1 - span(f, .5, .9) : 1;
            g.part(name, { px: home[0], py: home[1], x: x - home[0], y: y - home[1], turn: turn - home[2], alpha });
        }
    };
    const wire = d => new Path2D(d);
    const tube = side => wire('M300 200V240Q300 270 ' + (300 - 34 * side) + ' 270H' + (300 - 106 * side));
    const lane = [wire('M254 171C314 171 300 222 361 222'), wire('M254 274C314 274 300 222 361 222')];
    const cable = wire('M103 208C48 214 24 246 26 276C28 306 50 328 84 331');
    // The scanner on the student records cover: the space above its slot, its lamp and its light pipe.
    const mouth = [[60, 60], [225, 60], [225, 260.2], [60, 266.4]];
    const lamp = wire('M69.6 313.9L204.9 307.5'), lead = wire('M243.9 309.3L263.4 314.7L281.4 320.4L299 325.5L317 329.2L336.1 330.6L356.6 328.7L378.7 323');
    // Each row of its results table: the names and scores, then the tick.
    const rows = [
        [[[299.7, 96.4], [494.8, 96.8], [494.1, 122.4], [299.4, 120.5]], [[514.6, 110.3], [520.5, 116.0], [532.6, 103.6]]],
        [[[299.4, 120.5], [494.1, 122.4], [493.4, 147.9], [299.2, 144.4]], [[513.8, 136.0], [519.7, 141.8], [531.8, 129.5]]],
        [[[299.2, 144.4], [493.4, 147.9], [492.7, 173.2], [299.0, 168.2]], [[513.0, 161.6], [518.9, 167.3], [530.9, 155.2]]],
        [[[299.0, 168.2], [492.7, 173.2], [492.0, 198.4], [298.8, 191.8]], [[512.2, 187.0], [518.1, 192.8], [530.1, 180.8]]],
        [[[298.8, 191.8], [492.0, 198.4], [491.3, 223.5], [298.6, 215.4]], [[511.5, 212.3], [517.3, 218.1], [529.3, 206.3]]]
    ];
    const badge = wire('M0 0H600V400H0ZM336 87A31 31 0 1 0 274 87A31 31 0 1 0 336 87Z');
    const cloud = wire('M250 84A53 53 0 0 1 303 137V229H197V137A53 53 0 0 1 250 84Z');
    const smallCloud = wire('M462 111A17 17 0 0 1 479 128V149.5H445V128A17 17 0 0 1 462 111Z');
    // Belt positions of a report: stack, waiting, under the scanner, leaving, gone. Three corners each.
    const belt = {
        stack: [[474, 41], [526, 5], [535, 56]], a: [[387, 121], [451, 74.5], [455, 141.5]],
        b: [[196.5, 216.5], [279.5, 157.5], [270, 242]], c: [[69.5, 306], [159, 224], [155, 334.5]],
        out: [[-20, 505], [66, 440], [74, 545]]
    };
    const slide = (g, from, to, p, alpha = 1) => {
        const [a, b, c] = belt.c, [d, e, f] = belt[from].map(([x, y], i) => [mix(x, belt[to][i][0], p), mix(y, belt[to][i][1], p)]);
        const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - a[0], vy = c[1] - a[1], k = ux * vy - uy * vx;
        const m = i => [((e[i] - d[i]) * vy - (f[i] - d[i]) * uy) / k, ((f[i] - d[i]) * ux - (e[i] - d[i]) * vx) / k];
        const [m11, m21] = m(0), [m12, m22] = m(1);
        g.ctx.save();
        g.ctx.transform(m11, m12, m21, m22, d[0] - m11 * a[0] - m21 * a[1], d[1] - m12 * a[0] - m22 * a[1]);
        if (p) g.part('shade', { x: -2, y: 5, alpha: alpha * span(p, 0, .02) });
        g.part('doc', { alpha });
        g.ctx.restore();
    };

    // One entry per cover: how long it runs, and what is drawn above the filled background at time t.
    const covers = {
        // The envelope lifts out of frame and drops into the tray. The ticket is then ticked off.
        'support-ticket-workflow': [2250, (g, t) => {
            const up = smooth(span(t, 0, 620)) - span(t, 700, 1080) ** 2, hop = Math.sin(Math.PI * span(t, 1080, 1330));
            g.part('mail', { x: -50 * up - 5 * hop, y: -46 * up - 7 * hop, turn: -7 * up - hop, px: 40, py: 60 });
            g.write('tick', stroke([[462, 278], [487, 303], [540, 238]], 50), t, 1130, { draw: 420 });
        }],
        // The front score sheet feeds into the scanner, the next one steps up, and the table fills in row by row.
        'student-records-scanner': [2800, (g, t) => {
            const feed = smooth(span(t, 60, 860)), step = smooth(span(t, 260, 640));
            // Offsets from the front sheet to the two behind it, and one still hidden in the feeder.
            const places = [[0, 0], [3.2, -12.2], [6.3, -24.1], [6.6, -12]];
            g.inside(mouth, () => {
                for (let i = 3; i > 0; i--) {
                    const [x, y] = places[i], [u, v] = places[i - 1];
                    g.part('sheet', { x: mix(x, u, step), y: mix(y, v, step) });
                }
                if (feed < 1) g.part('sheet', { x: 3 * feed, y: 142 * feed });
            });
            [250, 520, 790].forEach(wait => g.pulse(lamp, 136, span(t, wait, wait + 420), 9, '#d9ffff', 30));
            [520, 800, 1080].forEach(wait => g.pulse(lead, 146, span(t, wait, wait + 620), 12, '#d9ffff', 34));
            rows.forEach(([quad, mark], i) => {
                const [a, b, c, d] = quad, clear = span(t, 40 + i * 50, 200 + i * 50), at = 960 + i * 190;
                const fill = t < at ? 0 : smooth(span(t, at, at + 260)), from = t < at ? clear : 0, to = t < at ? 1 : fill;
                const along = (p, q, v) => [mix(p[0], q[0], v), mix(p[1], q[1], v)];
                if (to > from) g.inside([along(a, b, from), along(a, b, to), along(d, c, to), along(d, c, from)], () => g.part('row' + i));
                g.write('tick' + i, stroke(mark, 13), t, 60 + i * 50, { wipe: 140, gap: 960 + i * 140, draw: 260, pop: .2 });
            });
        }],
        // Both clocks run through the hour together; the free slot is ticked and the clash crossed.
        'booking-slot': [2600, (g, t) => {
            hands(g, t, 'l', 110.5, 287.5, .97);
            hands(g, t, 'r', 427, 287.5, .97);
            g.write('tick', stroke([[177, 288], [191, 301], [212, 274]], 23), t, 1250);
            g.write('cross', [[[[498, 274], [527, 304]], 21], [[[527, 274], [498, 304]], 21]], t, 1500);
        }],
        // The bell swings from its hook. Its ball hangs separately, so it lags and strikes the rim.
        'department-score-submissions': [2900, (g, t) => {
            const bell = 19 * swing(t, 0, 2900, 560, 950);
            const a = (bell - 0) * Math.PI / 180, ball = 30 * swing(t, 95, 2900, 560, 1050);
            const [px, py] = [500.5, 74], [hx, hy] = [512, 138];
            g.part('bell', { turn: bell, px, py });
            g.ctx.save();
            g.ctx.translate(px, py);
            g.ctx.rotate(a);
            g.ctx.translate(-px, -py);
            g.part('ball', { turn: ball, px: hx, py: hy });
            g.ctx.restore();
            g.part('strap');
            g.write('tick', stroke([[366, 173], [381, 187], [409, 150]], 26), t, 700);
        }],
        // The clock is moved on an hour and put right. The invitation rises from its envelope.
        'coach-invitation-onboarding': [2600, (g, t) => {
            g.part('card', { y: -13 * there(t, 1150, 1600, 2050, 2550) });
            hands(g, t, '', 455.5, 245, .9);
        }],
        // Both downloads run: each arrow drops through its cloud and the next one follows it in.
        'staff-laptop-deployment': [2350, (g, t) => {
            const p = 2 * glide(span(t, 0, 1650)) % 1;
            g.inside(cloud, () => [0, -146].forEach(y => g.part('arrow', { y: y + 146 * p })));
            g.inside(smallCloud, () => [0, -40].forEach(y => g.part('arrow2', { y: y + 40 * p, x: -(y + 40 * p) * .05 })));
            g.write('tick', stroke([[398, 279], [419, 301], [461, 256]], 36), t, 1450, { draw: 420 });
        }],
        // The lock is tried and refuses. The other sign-in goes through.
        'systems-support-troubleshooting': [2000, (g, t) => {
            const turn = 13 * swing(t, 0, 1150, 210, 520), pull = there(t, 40, 220, 760, 880);
            const lock = { px: 243.5, py: 200, turn };
            g.ctx.save();
            g.ctx.translate(lock.px, lock.py);
            g.ctx.rotate(turn * Math.PI / 180);
            g.ctx.translate(-lock.px, -lock.py);
            g.part('shackle', { py: 171, sy: 1 + .3 * pull });
            g.part('body');
            g.ctx.restore();
            g.write('tick', stroke([[498, 181], [505, 188.5], [516.5, 174.5]], 13), t, 950, { draw: 400, pop: .2 });
        }],
        // The payment moves through the receipt while the fee coin flips over. The match is then ticked.
        'payment-reconciliation': [2300, (g, t) => {
            const p = 2 * glide(span(t, 0, 2100)) % 1;
            g.inside([[206, 150], [250, 150], [262.6, 235], [213, 235]], () => [0, -50].forEach(x => g.part('arrow1', { x: x + 50 * p })));
            g.inside([[393.4, 150], [451.5, 150], [451.5, 235], [406.4, 235]], () => [0, -52].forEach(x => g.part('arrow2', { x: x + 52 * p })));
            const toss = span(t, 350, 1350), hop = Math.sin(Math.PI * span(t, 1350, 1580)), face = Math.cos(TAU * 2 * smooth(toss));
            const lift = 4 * toss * (1 - toss);
            g.part('shade', { alpha: Math.max(0, 1 - 2.2 * lift) });
            g.part('coin', { py: 195, y: -66 * lift - 5 * hop, sy: Math.sign(face || 1) * Math.max(.12, Math.abs(face)), px: 354, turn: 10 * Math.sin(TAU * toss) });
            g.write('tick', stroke([[515, 243.5], [531, 258], [558, 226]], 17), t, 1400, { draw: 420 });
        }],
        // The guide is read chapter by chapter, then returns to the first.
        'Anchor-Platform-Documentation': [3000, (g, t) => {
            const stops = [150, 950, 1750, 2500];
            const at = stops.slice(0, 3).filter(s => t >= s).length, move = at ? glide(span(t, stops[at - 1], stops[at - 1] + 380)) : 1;
            const now = at % 3, was = (at + 2) % 3, rows = [0, 14.8, 29.7];
            g.part('pill', { y: mix(rows[was], rows[now], move) });
            [0, 1, 2].forEach(i => g.part('item' + i));
            g.inside([[173, 291], [189, 291], [189, 306.5], [173, 306.5]], () => {
                g.part('n' + (was + 1), { y: -15 * move });
                g.part('n' + (now + 1), { y: 15 * (1 - move) });
            });
            const out = 1 - span(move, 0, .4), back = span(move, .5, 1);
            g.part('head' + (was + 1), { alpha: out, y: -5 * (1 - out) });
            g.part('head' + (now + 1), { alpha: back, y: 6 * (1 - back) });
            g.part('copy', { alpha: Math.max(out, back), y: back ? 6 * (1 - back) : -5 * (1 - out) });
        }],
        // The warning rattles for attention, then the matching record is ticked.
        'admissions-data-quality-audit': [1900, (g, t) => {
            const hop = Math.sin(Math.PI * span(t, 0, 330));
            g.part('alert', { px: 240, py: 303, turn: 13 * swing(t, 60, 1300, 235, 430), y: -9 * hop });
            g.write('tick', stroke([[383, 273.5], [392, 286.5], [424, 259]], 26), t, 950, { draw: 400 });
        }],
        // Sign-in requests leave the server along the cable; its lights answer and both computers are let in.
        'directory-lab': [2300, (g, t) => {
            [0, 1, 2, 3].forEach(i => g.part('led' + i, { alpha: t > 1350 || t < 60 + i * 70 || flicker(t, i, 110) ? 1 : 0 }));
            [0, 330, 660].forEach(wait => [1, -1].forEach(side => g.pulse(tube(side), 196, span(t, 80 + wait, 900 + wait), 19, '#8ffff0')));
            [[146.5, 266, 154.3, 273, 170, 256.5], [499.5, 266, 507.3, 273, 523, 256.5]].forEach(([a, b, c, d, e, f], i) =>
                g.write('tick' + i, stroke([[a, b], [c, d], [e, f]], 19), t, 1150, { draw: 400, pop: .2 }));
        }],
        // Port lights flicker with traffic and a loose cable sways.
        'Cisco-network-switches': [2600, (g, t) => {
            const busy = t > 60 && t < 2350;
            for (let i = 0; i < 24; i++) g.part('led' + i, { alpha: busy && !flicker(t, i, 105) ? 0 : 1 });
            const sway = 17 * swing(t, 0, 2600, 900, 1200);
            g.bend('cable', y => [sway * Math.sin(Math.PI / 2 * clamp((y - 160) / 170)), 0]);
        }],
        // The scanner reads the whole print, top to bottom, before the match is confirmed.
        'exam-identity-check': [2600, (g, t) => {
            const live = span(t, 0, 140) - span(t, 2080, 2220);
            const y = t < 520 ? mix(194, 44, glide(span(t, 0, 520))) : t < 1450 ? mix(44, 276, smooth(span(t, 520, 1450))) : mix(276, 194, glide(span(t, 1450, 2080)));
            g.part('beam', { alpha: 1 - live });
            const reach = Math.sqrt(Math.max(.2, 1 - ((y - 175) / 175) ** 2));
            g.part('ray', { px: 182, py: 194, y: y - 194, sx: reach, alpha: live, blend: 'screen' });
            g.write('tick', stroke([[485, 95], [504, 118], [544, 71]], 30), t, 1650, { draw: 420 });
        }],
        // The belt advances one place: a fresh report leaves the stack and each one takes the next position.
        'operational-reporting-automation-pipeline': [2200, (g, t) => {
            const p = glide(span(t, 80, 1950)), rest = 1 - span(t, 20, 140) + span(t, 2030, 2180);
            slide(g, 'stack', 'a', p, span(t, 80, 260) * Math.min(1, 2 - 2 * rest));
            slide(g, 'a', 'b', p, Math.min(1, 2 - 2 * rest));
            slide(g, 'b', 'c', p, Math.min(1, 2 - 2 * rest));
            g.part('docA', { alpha: Math.min(1, 2 * rest) });
            g.part('docB', { alpha: Math.min(1, 2 * rest) });
            g.part('beam', { alpha: 1 - rest });
            g.part('leg', { alpha: 1 - rest });
            if (p === 1) g.part('doc', { alpha: Math.min(1, 2 * rest) });
            else slide(g, 'c', 'out', p ** 1.25);
        }],
        // Each answer feeds the test, which counts up to the same result and passes.
        'valid-alternatives': [2500, (g, t) => {
            [0, 260].forEach(wait => lane.forEach((path, i) => g.pulse(path, 128, span(t, 40 + wait, 720 + wait), 13, i ? '#e6c3ff' : '#a8f0ff', 26)));
            const n = Math.round(42 * (1 - (1 - span(t, 620, 1700)) ** 2));
            if (t < 560 || n === 42) g.part('42', { px: 453, py: 217, sx: 1 + .07 * Math.sin(Math.PI * span(t, 1700, 1950)), sy: 1 + .07 * Math.sin(Math.PI * span(t, 1700, 1950)) });
            else if (n < 10) g.part(String(n), { x: 21 });
            else {
                g.part(String(Math.floor(n / 10)));
                g.part(String(n % 10), { x: 42 });
            }
            g.write('tick', stroke([[421, 280], [426.7, 285.6], [438, 273.4]], 7), t, 1700, { pop: .25 });
        }],
        // The recorded mark rolls through every figure and comes back to a genuine zero.
        'academic-results-analytics-dashboard': [2700, (g, t) => {
            const roll = 10 * smooth(span(t, 0, 2600)), n = Math.min(9, Math.floor(roll)), f = roll - n;
            const step = smooth(span(f, .18, .82));
            g.inside([[317.5, 129.5], [416, 111], [426.5, 203.5], [332.5, 217.5]], () => {
                g.part(String(n), { x: 16 * step, y: 94 * step });
                g.part(String((n + 1) % 10), { x: -16 * (1 - step), y: -94 * (1 - step) });
            });
        }],
        // The arrow draws back along its own curve, then sweeps out again and changes the tile it points at.
        'systems-implementation-change-check': [2950, (g, t) => {
            const nudge = Math.sin(Math.PI * span(t, 2080, 2420)) + .6 * Math.sin(Math.PI * span(t, 2420, 2740));
            const reach = 1 - smooth(span(t, 60, 940)) + smooth(span(t, 1000, 2020)) - .1 * nudge;
            const flip = span(t, 180, 500) + span(t, 1880, 2200), blue = flip > .5 && flip < 1.5;
            g.part(blue ? 'navy' : 'amber', { px: 497.5, py: 190, sx: Math.max(.04, Math.abs(Math.cos(Math.PI * smooth(flip % 1)))) });
            g.part('f' + Math.round(23 * clamp(reach)));
        }],
        // The pointer goes to the button and clicks it; every step is then ticked.
        'technical-documentation-end-user-training': [2500, (g, t) => {
            const away = there(t, 0, 480, 560, 1020), press = there(t, 1040, 1110, 1200, 1300);
            g.part('button', { px: 419, py: 239, sx: 1 - .08 * press, sy: 1 - .14 * press, y: press });
            g.part('cursor', { px: 442, py: 232, x: 14 * away - 7 * press, y: -52 * away + 3 * press, sx: 1 - .12 * press, sy: 1 - .12 * press });
            [[106, 196, 113.5, 203, 126.5, 188], [113.5, 249.5, 121.5, 256, 135, 241], [122, 305.5, 131, 313, 144.5, 297.5]].forEach(([a, b, c, d, e, f], i) =>
                g.write('tick' + i, stroke([[a, b], [c, d], [e, f]], 10), t, 1180 + i * 210, { draw: 360, pop: .2 }));
        }],
        // The pad reads a print from the bottom up, its light turns green and the laptop confirms.
        'operational-readiness-checks': [2350, (g, t) => {
            const read = smooth(span(t, 330, 1300)), edge = v => [[mix(228, 258, v), mix(263, 213, v)], [mix(307, 337, v), mix(270, 221, v)]];
            g.part('print', { alpha: 1 - span(t, 0, 260) });
            const [a, b] = edge(read);
            if (read) g.inside([...edge(0), b, a], () => g.part('print'));
            const glow = there(t, 300, 400, 1230, 1330);
            if (glow > 0) {
                const { ctx } = g;
                g.inside([[258, 213], [337, 221], [307, 270], [228, 263]], () => {
                    ctx.globalCompositeOperation = 'lighter';
                    ctx.strokeStyle = '#7dfff0';
                    for (const [width, alpha] of [[17, .16], [8, .3], [2.4, .95]]) {
                        ctx.globalAlpha = glow * alpha;
                        ctx.lineWidth = width;
                        ctx.stroke(new Path2D('M' + a + 'L' + b));
                    }
                });
            }
            g.part('led', { alpha: t < 120 || t > 1330 || (t > 330 && Math.floor(t / 125) % 2) ? 1 : 0 });
            g.write('tick', stroke([[431, 83], [445.5, 100], [488, 61.5]], 22), t, 1250, { draw: 420 });
        }],
        // The stopwatch is run for a full turn while the finished items are ticked again.
        'exam-operations-sla-tracker': [2300, (g, t) => {
            g.part('hand', { px: 363.5, py: 281.5, turn: 360 * glide(span(t, 0, 2000)), squash: .94 });
            g.part('hub');
            g.write('tick0', stroke([[535, 153], [540, 161], [556, 141]], 9), t, 500, { pop: .2 });
            g.write('tick1', stroke([[532.5, 196.5], [537.5, 204.5], [553, 185]], 9), t, 1050, { pop: .2 });
        }],
        // The mismatched port is unplugged, goes dark, and links again once the cable is reseated.
        'vlan-ip-addressing-lab': [2700, (g, t) => {
            const out = smooth(span(t, 0, 420)) - span(t, 900, 1120) ** 2 + .07 * Math.sin(Math.PI * span(t, 1120, 1260));
            for (let i = 0; i < 12; i++) {
                const lit = i === 3 ? t < 170 || t > 2350 || (t > 1200 && flicker(t, i, 90)) : t > 2350 || t < 60 || i % 3 === 0 || flicker(t, i, 130);
                g.part('led' + i, { alpha: lit ? 1 : 0 });
            }
            g.bend('cable', y => {
                const k = out * (1 - smooth(clamp((y - 235) / 150)));
                return [21 * k, 17 * k];
            });
        }],
        // The links part and snap together. The address is confirmed; the name is still in question.
        'dns-dhcp-services-lab': [2500, (g, t) => {
            const apart = smooth(span(t, 0, 380)) - span(t, 620, 800) ** 2 - .16 * Math.sin(Math.PI * span(t, 800, 980));
            g.part('lo', { x: -17 * apart, y: 13 * apart });
            g.part('up', { x: 17 * apart, y: -13 * apart });
            g.write('tick', stroke([[83, 215], [100, 231], [126, 198]], 31), t, 820, { draw: 400 });
            g.part('ask', { px: 501, py: 238, turn: 15 * swing(t, 900, 2500, 520, 700) });
        }],
        // Traffic runs both ways through the tunnel and the lock closes over it.
        'routing-vpn-basics-lab': [2600, (g, t) => {
            const p = 2 * smooth(span(t, 0, 2500));
            const flow = p >= 2 ? 0 : p;
            g.inside(badge, () => packets(g, top, ['a', 'b'], [241.5, 356.5], flow));
            packets(g, low, ['g', 'e'], [357, 273], flow);
            g.part('shackle', { py: 82, sy: 1 + .3 * there(t, 100, 380, 1500, 1620) });
        }],
        // A release travels up the cable, the version tag swings and the domain is verified.
        'portfolio-release-checks': [2900, (g, t) => {
            [0, 300, 600].forEach(wait => g.pulse(cable, 176, 1 - span(t, 40 + wait, 860 + wait), 15, '#d9ffff', 36));
            g.part('tag', { px: 475.5, py: 80, turn: 14 * swing(t, 120, 2900, 860, 1050) });
            g.part('ring');
            g.write('tick', stroke([[515, 324], [526, 335.5], [547.5, 311.5]], 24), t, 1250, { draw: 420 });
        }],
        // The request travels from the phone, passes the check and wakes the host.
        'secured-system-internet-enabled-host-devices': [2500, (g, t) => {
            const run = 6 * smooth(span(t, 0, 1900)), f = run % 1;
            for (const [from, to] of [[0, 10], [10, 18]]) for (let i = from; i < to; i++) {
                g.part('dot' + i, { x: 10 * f, alpha: i === to - 1 ? 1 - f : 1 });
                if (i === from) g.part('dot' + i, { x: 10 * f - 10, alpha: f });
            }
            g.write('tick', stroke([[285, 231.5], [299.5, 246], [327, 216.5]], 18), t, 700, { draw: 400 });
            g.part('lamp', { alpha: 1 - there(t, 0, 150, 1350, 1450) });
            [2, 1, 0].forEach((bar, i) => g.part('bar' + bar, { alpha: 1 - there(t, 0, 150, 1480 + i * 170, 1540 + i * 170) }));
        }]
    };

    // Loading and playback ---------------------------------------------------
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const paused = () => reduced.matches || document.getElementById('pause-hero')?.checked;
    const base = new URL('.', document.currentScript.src);
    const map = fetch(new URL('cover-parts.json' + new URL(document.currentScript.src).search, base)).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    const sheets = new Map(), playing = new WeakMap();
    let wanted = null;
    const nameOf = img => (img.currentSrc || img.src).split('/').pop().replace(/-(?:web|\d+)\.webp(?:\?.*)?$/, '');

    async function load(name) {
        const entry = (await map)[name];
        if (!entry || !covers[name]) return null;
        if (!sheets.has(name)) {
            const sheet = new Image();
            sheet.src = entry.src;
            sheets.set(name, sheet.decode().then(() => ({ sheet, parts: entry.parts }), () => {
                sheets.delete(name);
                return null;
            }));
        }
        return sheets.get(name);
    }
    const usable = (card, img) => card.isConnected && !card.inert && !paused() && img?.complete && img.naturalWidth && img.clientWidth;

    async function play(card) {
        wanted = card;
        const running = playing.get(card);
        if (running) {
            running.rate = 1;
            return;
        }
        const img = card.querySelector('img');
        if (!usable(card, img)) return;
        const name = nameOf(img), layers = await load(name);
        // The pointer may have moved on while the sheet was loading.
        if (!layers || wanted !== card || playing.has(card) || !usable(card, img)) return;
        start(card, img, layers, covers[name]);
    }

    function start(card, img, { sheet, parts }, [length, draw], still) {
        const surface = document.createElement('canvas'), ctx = surface.getContext('2d');
        if (!ctx) return;
        const width = img.clientWidth, height = img.clientHeight, style = getComputedStyle(img);
        const ratio = Math.min(2, devicePixelRatio || 1);
        surface.className = 'cover-detail';
        surface.setAttribute('aria-hidden', 'true');
        surface.width = Math.round(width * ratio);
        surface.height = Math.round(height * ratio);
        surface.style.cssText = 'left:' + (img.offsetLeft + img.clientLeft) + 'px;top:' + (img.offsetTop + img.clientTop) + 'px;width:' + width + 'px;height:' + height +
            'px;border-radius:' + style.borderRadius;
        // Match the way the cover is fitted into its frame.
        const fit = style.objectFit === 'cover' ? Math.max : Math.min;
        const scale = fit(width / img.naturalWidth, height / img.naturalHeight);
        const sx = img.naturalWidth * scale / 600, sy = img.naturalHeight * scale / 400;
        const [px, py] = style.objectPosition.split(' ').map(v => parseFloat(v) / 100);
        const place = [ratio * sx, 0, 0, ratio * sy, ratio * (width - 600 * sx) * px, ratio * (height - 400 * sy) * py];
        const g = tools(ctx, sheet, parts, img), state = { rate: 1, stop };
        let t = 0, last = 0, frame = 0;
        function stop() {
            cancelAnimationFrame(frame);
            surface.remove();
            playing.delete(card);
        }
        const paint = now => {
            // Leaving a card runs the action quickly to its end, so nothing snaps back.
            t += last ? Math.min(50, now - last) * state.rate : 0;
            last = now;
            if (t >= length || !usable(card, img) || width !== img.clientWidth || height !== img.clientHeight) return stop();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, surface.width, surface.height);
            ctx.setTransform(...place);
            ctx.beginPath();
            for (const piece of parts.plate) ctx.drawImage(sheet, piece[0], piece[1], piece[2], piece[3], piece[4], piece[5], piece[2] / 2, piece[3] / 2);
            g.part('rest', { alpha: 1 - span(t, 0, 160) + span(t, length - 200, length - 40) });
            draw(g, t);
            // Hand over from and to the untouched picture without a visible step.
            ctx.globalAlpha = Math.max(1 - span(t, 0, 90), span(t, length - 130, length - 20));
            if (ctx.globalAlpha) ctx.drawImage(img, 0, 0, 600, 400);
            ctx.globalAlpha = 1;
            if (still === undefined) frame = requestAnimationFrame(paint);
        };
        if (still !== undefined) t = still;
        playing.set(card, state);
        paint(performance.now());
        if (playing.has(card)) img.parentElement.append(surface);
        return state;
    }

    window.coverMotion = {
        play,
        leave(card) {
            if (wanted === card) wanted = null;
            const state = playing.get(card);
            if (state) state.rate = 3;
        },
        covers,
        // Draw one still of a cover at time t, for checking single frames.
        still: async (card, t) => {
            const img = card.querySelector('img'), name = nameOf(img), layers = await load(name);
            return layers && start(card, img, layers, covers[name], t);
        }
    };
})();
