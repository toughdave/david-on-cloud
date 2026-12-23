const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const home = read('index.html');
const projects = require('../js/projects.json').projects.filter(p => !p.hidden);
const { readContent, render } = require('../scripts/generate_home_fallback.js');

// Run the shipped handlers without a browser or network in the hosting build.
// Only model controls and values the demos read or update.
function control(nodes = {}) {
    const events = {}, classes = new Set();
    return {
        children: [], dataset: {}, style: { setProperty(key, value) { this[key] = value; } },
        classList: {
            add(name) { this.toggle(name, true); },
            remove(name) { this.toggle(name, false); },
            toggle(name, on) { if (on) classes.add(name); else classes.delete(name); },
            contains(name) { return classes.has(name); }
        },
        get textContent() { return this.text; },
        set textContent(value) { this.text = value; this.children = []; },
        querySelector: selector => nodes[selector],
        querySelectorAll: selector => nodes[selector] || [],
        addEventListener(type, handler) { events[type] = handler; },
        fire(type, target) { return events[type]({ target }); },
        append(child) { this.children.push(child); },
        focus() { this.focused = true; }
    };
}

function demo(name, inputs, hash = '') {
    const go = control(), status = control();
    status.scrollIntoView = () => { status.revealed = true; };
    const box = control({ '.go': go, '.demo-status': status, ...inputs });
    const section = control({ '.demo-body': box });
    section.dataset.demo = name;
    section.id = 'try-it';
    const link = { hidden: true };
    section.hidden = true;
    let scrolled = false;
    section.scrollIntoView = () => {
        assert.equal(section.hidden, false, 'Reveal the demo before scrolling to it');
        scrolled = true;
    };
    const document = control({ '[data-demo]': [section], '[data-demo-link]': [link] });
    document.createElement = () => control();
    vm.runInNewContext(read('js/demos.js'), {
        window: { addEventListener() {} }, AbortController,
        document, location: { hash }, matchMedia: () => ({ matches: true }), setTimeout: setImmediate
    });
    assert.equal(section.hidden, false);
    assert.equal(link.hidden, false);
    assert.equal(scrolled, hash === '#try-it');
    return { go, status, box };
}

test('only three public cases offer a demo and each starts hidden pending JavaScript', () => {
    const expected = {
        'booking-conflict-prevention-postgresql': 'booking',
        'support-ticket-workflow': 'tickets',
        'academic-results-analytics-dashboard': 'results'
    };
    for (const p of projects) {
        const page = read('projects/' + p.id + '.html');
        assert.equal(p.demo || undefined, expected[p.id]);
        if (expected[p.id]) {
            assert.match(page, /<a [^>]*href="#try-it"[^>]*data-demo-link[^>]*hidden/);
            assert.ok(page.includes('data-demo="' + p.demo + '"'));
            assert.match(page, /<section [^>]*id="try-it"[^>]*hidden/);
            assert.match(page, /made-up data/);
            assert.ok(page.includes('/js/demos.js?v=' + read('VERSION').trim() + '"'));
        } else assert.doesNotMatch(page, /data-demo|\/js\/demos\.js/);
    }
    assert.equal(projects.filter(p => p.demo).length, 3);
});

test('booking refuses equal and overlapping times only after the fix and accepts a shared endpoint', async () => {
    for (const mode of ['before', 'after']) for (const time of [600, 630, 660]) {
        const day = control(), a = control(), b = control();
        const { go, status } = demo('booking', {
            '.day': day, select: { value: String(time) }, '[name="fix"]:checked': { value: mode },
            '[data-log="a"]': a, '[data-log="b"]': b
        });
        assert.equal(day.style['--request-b'], { 600: '0%', 630: '25%', 660: '50%' }[time]);
        const refused = mode === 'after' && time !== 660;
        const clash = mode === 'before' && time !== 660;
        const run = go.fire('click');
        assert.equal(go.ariaDisabled, 'true');
        await go.fire('click'); // Ignore a second activation while busy.
        await run;
        assert.equal(go.ariaDisabled, 'false');
        assert.equal(day.classList.contains('clash'), clash);
        assert.equal(day.children.length, 2);
        assert.match(a.children.at(-1).textContent, /saved/i);
        assert.match(b.children.at(-1).textContent, refused ? /refused/i : /saved/i);
        assert.match(status.textContent, clash ? /double-booked/i : refused ? /refused/i : /nothing overlaps/i);
    }
});

test('changing the booking inputs cancels the pending run without writing stale feedback', async () => {
    const day = control();
    const { go, box, status } = demo('booking', {
        '.day': day, select: { value: '600' }, '[name="fix"]:checked': { value: 'before' },
        '[data-log="a"]': control(), '[data-log="b"]': control()
    });
    const run = go.fire('click');
    box.fire('change');
    await run;
    assert.deepEqual(day.children, []);
    assert.equal(status.textContent, '');
    assert.equal(go.ariaDisabled, 'false');
});

test('ticket triage scores four choices, records the visitor’s priority and resets the board', () => {
    const mail = control(), board = [control(), control(), control()];
    const choices = board.map((_, level) => Object.assign(control(), { dataset: { level: String(level) } }));
    const { go, status } = demo('tickets', { '.mail': mail, '[data-level]': choices, '.board ul': board }, '#try-it');
    // Sign-in before an imminent session, double charge, incorrect invite, feature idea.
    const next = ['Charged twice?', 'Wrong time on my invite', 'An idea for the calendar'];
    [0, 1, 1, 2].forEach((level, i) => {
        choices[level].fire('click');
        if (i < 3) assert.ok(status.children[0].textContent.includes(next[i]));
        else assert.equal(status.children.length, 0);
    });
    assert.match(mail.innerHTML, /4 of 4/);
    assert.ok(mail.focused);
    assert.deepEqual(board.map(col => col.children.length), [1, 2, 1]);
    assert.ok(choices.every(c => c.hidden) && !go.hidden);
    go.fire('click');
    assert.ok(board.every(col => !col.children.length));
    assert.ok(choices[0].focused);
    assert.equal(status.textContent, '');
    choices[2].fire('click');
    assert.match(status.textContent, /Urgent/);
    assert.match(board[2].children[0].textContent, /sign in/);
});

test('results hold a missing mark, an invalid score and an unregistered entry, preserving a recorded zero', () => {
    const rows = Array.from({ length: 6 }, () => control({ input: control(), small: control() }));
    const reset = control(), averages = control();
    const { go, status, box } = demo('results', {
        'tbody tr': rows, '[data-reset]': reset, '.averages': averages
    });
    const ids = [...box.innerHTML.matchAll(/id="hold-(S-\d+)"/g)].map(m => m[1]);
    assert.equal(ids.length, 6);
    rows.forEach((row, i) => { row.querySelector('input').checked = ['S-102', 'S-104', 'S-105'].includes(ids[i]); });
    go.fire('click');
    assert.ok(rows.every(row => row.className === 'hit'));
    assert.match(status.textContent, /all six/i);
    assert.ok(status.revealed);
    assert.equal(averages.hidden, false);
    const shown = [...box.innerHTML.matchAll(/<strong>([\d.]+)<\/strong>/g)].map(m => m[1]);
    assert.deepEqual(shown, [3, 4].map(count => ((72 + 0 + 64) / count).toFixed(1)));
    rows[ids.indexOf('S-103')].querySelector('input').checked = true;
    box.fire('change');
    assert.equal(averages.hidden, true);
    go.fire('click');
    assert.match(status.textContent, /5 of 6.*S-103/);
    rows.forEach((row, i) => assert.match(row.querySelector('small').textContent,
        ids[i] === 'S-103' ? /^Look again/ : /^Correct/));
    reset.fire('click');
    assert.ok(rows.every(row => !row.querySelector('input').checked && !row.className));
});

test('Now appears only in its own month and the next, including a year boundary', () => {
    const data = readContent();
    data.about.now = { month: '2026-12', text: 'Practise <sample> & review.' };
    const page = render(home, data);
    assert.ok(/<div class="about-now"[^>]*hidden[^>]*>/.test(page), 'Dates stay hidden until checked');
    assert.ok(page.includes('Practise &lt;sample&gt; &amp; review.'));
    for (const [year, month, visible] of [[2026, 11, false], [2026, 12, true], [2027, 1, true], [2027, 2, false]]) {
        const line = { hidden: true, dataset: { now: data.about.now.month } };
        vm.runInNewContext(read('js/about-now.js'), {
            document: { querySelector: () => line },
            Date: class extends Date { constructor() { super(year, month - 1, 1); } }
        });
        assert.equal(!line.hidden, visible, year + '-' + month);
    }
    data.about.now.month = '2026-13';
    assert.throws(() => render(home, data), /YYYY-MM/);
    delete data.about.now;
    assert.doesNotMatch(render(home, data), /data-now="/);
});

test('each hero label and its keyboard-accessible orbit icon preview the matching public project', () => {
    const matches = [
        ['sat-c', 'booking-conflict-prevention-postgresql'],
        ['sat-b', 'student-records-reconciliation-hub'],
        ['sat-a', 'systems-support-troubleshooting']
    ];
    const data = readContent();
    assert.equal(data.hero.heroTags.length, matches.length);
    data.hero.heroTags[2] = 'Identity & support';
    const mac = data.projects.projects.find(p => p.id === matches[2][1]);
    mac.title = 'Edited & reviewed';
    mac.thumbnailSmall = '/img/edited.webp';
    const updated = render(home, data);
    assert.ok(updated.includes('<span>Identity &amp; support</span>'));
    assert.match(updated, /satellite sat-a"[^>]+data-preview-title="Edited &amp; reviewed"[^>]+data-preview-image="\/img\/edited.webp"/);
    mac.hidden = true;
    assert.throws(() => render(home, data), /public project/);
    const tags = control(), hint = control();
    const nodes = { '.hero-tags': tags, '.orbit-hint': hint };
    const title = control(), image = control(), card = control({ b: title, img: image });
    hint.before = element => assert.equal(element, card);
    for (const [name, id] of matches) {
        const el = home.split('<a class="satellite ' + name + '"')[1].split('>')[0];
        assert.ok(el.includes(' href="projects/' + id + '.html"'));
        const icon = nodes['.' + name] = control();
        for (const [, key, value] of el.matchAll(/data-preview-(title|image|href)="([^"]*)"/g)) {
            icon.dataset['preview' + key[0].toUpperCase() + key.slice(1)] = value;
        }
        const tag = control();
        tag.closest = () => tag;
        tags.append(tag);
    }
    const document = control();
    document.getElementById = id => id === 'intro' ? control(nodes) : null;
    document.createElement = () => card;
    vm.runInNewContext(read('js/lively.js'), { document, matchMedia: () => ({ matches: false }) });
    for (const event of ['pointerover', 'click', 'focus']) matches.forEach(([name, id], i) => {
        const project = projects.find(p => p.id === id);
        if (event === 'focus') nodes['.' + name].fire('focus');
        else tags.fire(event, tags.children[i]);
        assert.equal(card.hidden, false);
        assert.equal(card.href, 'projects/' + id + '.html');
        assert.equal(title.textContent, project.title);
        assert.equal(image.src, project.thumbnailSmall);
        const expected = matches.map((_, j) => i === j);
        assert.deepEqual(tags.children.map(tag => tag.classList.contains('is-lit')), expected);
        assert.deepEqual(matches.map(([key]) => nodes['.' + key].classList.contains('is-lit')), expected);
    });
});

test('project covers respond once per mouse or keyboard visit and load on first use', async () => {
    const handlers = {}, scripts = [], calls = [];
    const document = control();
    let paused = false;
    document.addEventListener = (type, handler) => { handlers[type] = handler; };
    document.getElementById = id => id === 'pause-hero' ? { checked: paused } : null;
    document.currentScript = { src: 'https://example.test/js/lively.js?v=9' };
    document.createElement = () => ({});
    document.head = { append: script => scripts.push(script) };
    const window = {};
    vm.runInNewContext(read('js/lively.js'), { document, window, matchMedia: () => ({ matches: false }) });
    const inside = {}, card = { contains: el => el === inside };
    const target = { closest: () => card, matches: () => true };
    const settle = () => new Promise(setImmediate);
    handlers.pointerover({ target, pointerType: 'touch' });
    handlers.pointerover({ target, pointerType: 'mouse', buttons: 1 });
    paused = true;
    handlers.pointerover({ target, pointerType: 'mouse' });
    paused = false;
    card.inert = true;
    handlers.pointerover({ target, pointerType: 'mouse' });
    card.inert = false;
    handlers.focusin({ target: { ...target, matches: () => false } });
    assert.equal(scripts.length, 0);
    handlers.pointerover({ target, pointerType: 'mouse' });
    assert.equal(scripts[0].src, 'https://example.test/js/covers.js?v=9');
    window.coverMotion = { play: c => calls.push(['play', c]), leave: c => calls.push(['leave', c]) };
    scripts[0].onload();
    await settle();
    handlers.pointerover({ target, relatedTarget: inside, pointerType: 'mouse' });
    handlers.pointerout({ target, relatedTarget: inside });
    await settle();
    assert.deepEqual(calls.map(c => c[0]), ['play']);
    handlers.pointerout({ target });
    handlers.focusin({ target });
    await settle();
    assert.deepEqual(calls.map(c => c[0]), ['play', 'leave', 'play']);
    assert.equal(scripts.length, 1);
});
