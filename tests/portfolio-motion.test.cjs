const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const asHtml = text => text.replace(/\s+/g, ' ').trim().replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');
const cases = JSON.parse(read('js/projects.json')).projects;
const version = read('VERSION').trim();

test('the portfolio keeps the same working controls and release assets across both pages', () => {
    for (const page of [html, read('projects.html')]) {
        // Cross-document transitions must be enabled before the first blocking script.
        const styles = page.indexOf('href="css/style.css?');
        assert.ok(styles > 0 && styles < page.indexOf('<script'));
        for (const id of ['menu-toggle', 'theme-toggle', 'mobile-menu', 'funLabPanel', 'pause-hero']) {
            assert.equal(page.split('id="' + id + '"').length, 2, id);
        }
        for (const asset of ['css/studio.css', 'css/gallery.css', 'js/studio.js', 'js/gallery.js',
            'css/night.css', 'js/night.js', 'js/expandable-text.js']) {
            assert.ok(page.includes(asset + '?v=' + version + '"'), asset);
            assert.ok(read(asset).length);
        }
    }
});

test('portrait shortcuts and featured project filters resolve after generating cases', () => {
    const links = [...html.matchAll(/<a class="satellite [^"]+" href="([^"]+)"/g)].map(m => m[1]);
    assert.equal(links.length, 3);
    for (const href of links) {
        if (href.startsWith('#')) assert.ok(html.includes('id="' + href.slice(1) + '"'));
        else assert.match(read(href), /<article>/);
    }
    const filters = new Set([...html.matchAll(/data-filter="([^"]+)"/g)].map(m => m[1]));
    for (const project of cases) {
        if (project.featured) assert.ok(filters.has(project.category), project.id);
        assert.match(read('projects/' + project.id + '.html'), /href="\/css\/case\.css"/);
    }
});

test('the CMS and fast first paint agree on the hero and both calls to action', () => {
    const hero = JSON.parse(read('js/hero.json'));
    for (const text of [hero.title, hero.subtitle, hero.fullName, hero.introText, hero.availabilityText, hero.profileImage, hero.resumePath]) {
        assert.ok(html.includes(asHtml(text)), text);
    }
    for (const cta of [hero.primaryCTA, hero.secondaryCTA]) {
        assert.ok(html.includes('href="' + asHtml(cta.href) + '">' + asHtml(cta.text) + '</a>'));
    }
});

test('Fun Lab starts closed and keeps optional motion out of the main reading path', () => {
    assert.equal(require('../js/config.json').settings.defaultFunMode, false);
    for (const page of [html, read('projects.html')]) {
        assert.match(page, /id="funLabPanel"[^>]* inert aria-hidden="true"/);
        assert.match(page, /aria-expanded="false" aria-controls="funLabPanel"/);
        assert.match(page, /class="night-shift" type="button" hidden/);
        assert.doesNotMatch(page, /SYSTEM LOG|SYSTEM CONSOLE|footer-ticker|vanta\.|three\.min\.js/i);
    }
    const scene = read('js/night.js');
    assert.match(scene, /panel\.inert = !open/);
    assert.match(scene, /reduced\.matches \|\| pause\.checked/);
    assert.match(scene, /scene\.hidden \|\| !visible \|\| still \|\| document\.hidden/);
    assert.doesNotMatch(scene, /setInterval|requestAnimationFrame/);
});

test('skills keep their legacy anchor, visible quick choices and corroborated design tools', () => {
    assert.match(html, /id="tools-platforms"><div id="skillBrowser"/);
    const tools = require('../js/tools-platforms.json').categories.flatMap(group => group.items);
    const shortcuts = tools.map(item => item.shortcut).filter(Boolean);
    assert.ok(shortcuts.length >= 12);
    assert.equal(shortcuts.length, new Set(shortcuts).size);
    for (const item of tools.filter(item => item.shortcut)) {
        assert.ok(item.name?.trim() && item.usage?.trim(), 'Every possible initial choice needs an example');
    }
    for (const featured of ['Active Directory', 'Power BI', 'SQL']) assert.ok(shortcuts.includes(featured));
    for (const name of ['Photoshop', 'CorelDRAW', 'Cinema 4D', 'Illustrator', 'InDesign', 'After Effects']) {
        assert.ok(tools.some(item => item.name.includes(name) && item.usage), name);
    }
    const results = require('../js/about.json').impact;
    assert.equal(results.length, 5);
    assert.equal(new Set(results.map(item => item.value)).size, results.length);
});

test('the night scene runs only when visible and motion is enabled', () => {
    const vm = require('node:vm');
    const element = () => {
        const target = new EventTarget();
        const names = new Set();
        target.classList = {
            add: name => names.add(name), remove: name => names.delete(name),
            toggle: (name, enabled) => enabled ? names.add(name) : names.delete(name),
            contains: name => names.has(name)
        };
        target.setAttribute = () => {};
        return target;
    };
    const scene = element(), pause = element(), reduced = element(), toggle = element();
    const document = element();
    const panel = element();
    panel.querySelector = element;
    document.body = element();
    document.documentElement = {scrollHeight: 2400};
    document.querySelector = key => key === '.night-shift' ? scene : element();
    document.querySelectorAll = () => [toggle];
    document.getElementById = id => id === 'pause-hero' ? pause : panel;
    let inView;
    vm.runInNewContext(read('js/night.js'), {
        document, window: {innerHeight: 768}, scrollY: 0, matchMedia: () => reduced,
        IntersectionObserver: class {
            constructor(update) { inView = (...ratios) => update(ratios.map(intersectionRatio => ({intersectionRatio}))); }
            observe(node) { assert.equal(node, scene); }
        }
    });
    const playing = () => scene.classList.contains('playing');
    assert.equal(scene.hidden, true);
    toggle.dispatchEvent(new Event('click'));
    assert.equal(playing(), false);
    inView(1);
    assert.equal(playing(), true);
    for (const [target, key, event] of [[pause,'checked','change'],[reduced,'matches','change'],[document,'hidden','visibilitychange']]) {
        target[key] = true;
        target.dispatchEvent(new Event(event));
        scene.dispatchEvent(new Event('click'));
        assert.equal(playing(), false, key);
        target[key] = false;
        target.dispatchEvent(new Event(event));
        assert.equal(playing(), true, key);
    }
    inView(1, 0);
    assert.equal(playing(), false);
    inView(0, 1);
    assert.equal(playing(), true);
    toggle.dispatchEvent(new Event('click'));
    assert.equal(playing(), false);
    assert.equal(scene.hidden, true);
});

test('rover crosses the card, keeps moving and rolls the wheels with the chassis', () => {
    const css = read('css/night.css');
    const seconds = Number(css.match(/--cycle:\s*([\d.]+)s/)[1]);
    // The transforms share an easing curve, so matching their stops checks the full journey.
    const stops = name => {
        const block = css.split('@keyframes ' + name + ' {')[1].split('\n}')[0];
        const frames = new Map();
        for (const [, times, value] of block.matchAll(/([\d.%,\s]+)\{\s*transform:\s*\w+\((-?[\d.]+)/g)) {
            for (const t of times.split(',')) frames.set(parseFloat(t), Number(value));
        }
        return frames;
    };
    const path = stops('rover-run'), angles = stops('wheel-run');
    assert.deepEqual([...path.keys()].sort(), [...angles.keys()].sort());
    assert.equal(path.get(0), path.get(100));
    let lastMove = 0, previous = path.get(0), crossings = 0;
    for (const t of [...path.keys()].sort((a,b) => a-b)) {
        const x = path.get(t);
        assert.ok(Math.abs(angles.get(t) - x / 11 * 180 / Math.PI) < 1, 'wheel slip at ' + t + '%');
        if (previous < 300 && x >= 300) crossings++;
        if (x !== previous) lastMove = t;
        assert.ok((t - lastMove) * seconds / 100 < 3, 'parked too long at ' + t + '%');
        previous = x;
    }
    assert.ok(crossings >= 2, 'drive off the right edge more than once per minute');
});

test('settings labels and field edges stay readable in both palettes', () => {
    const css = read('css/studio.css');
    const lum = hex => hex.match(/../g).map(x => parseInt(x,16) / 255)
        .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
        .reduce((sum,c,i) => sum + c * [.2126,.7152,.0722][i],0);
    for (const selector of [':root {',':root[data-theme="dark"] {']) {
        const rules = css.split(selector)[1].split('}')[0];
        const colours = Object.fromEntries([...rules.matchAll(/--studio-([a-z]+): #([a-f0-9]{3}|[a-f0-9]{6});/g)]
            .map(([,name,hex]) => [name,lum(hex.length === 3 ? hex.replace(/./g, c => c+c) : hex)]));
        const contrast = (a,b) => (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
        for (const text of ['ink','muted']) assert.ok(contrast(colours[text],colours.panel) >= 4.5, selector + text);
        for (const surface of ['bg','panel']) assert.ok(contrast(colours.field,colours[surface]) >= 3, selector + surface);
    }
    for (const page of [html, read('projects.html')]) {
        for (const id of ['pause-hint','lab-hint']) {
            assert.ok(page.includes('id="' + id + '"'));
            assert.ok(page.includes('aria-describedby="' + id + '"'));
        }
        assert.ok(page.includes('class="night-sky" aria-hidden="true"'));
    }
});

test('blocked browser storage leaves both entry pages usable and still delivers site settings', async () => {
    const vm = require('node:vm');
    for (const page of [html, read('projects.html')]) {
        const calls = [];
        const document = {
            documentElement: {
                classList: { add() {} },
                setAttribute(key, value) { calls.push([key, value]); }
            },
            body: { classList: { toggle() {} } },
            dispatchEvent(event) { calls.push(event.type); }
        };
        const sandbox = vm.createContext({
            document, window: { location: { hostname: 'example.org' } }, Event,
            fetch: async () => ({ ok: true, json: async () => ({ settings: { defaultTheme: 'light' } }) })
        });
        vm.runInContext('Object.defineProperty(this, "localStorage", {get() { throw new Error("blocked"); }})', sandbox);
        const startup = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(code => code.includes('localStorage'));
        assert.equal(startup.length, 2);
        for (const script of startup) vm.runInContext(script, sandbox);
        assert.deepEqual(calls, [['data-theme', 'dark']]);
        const config = read('js/scripts.js').split('const escapeHTML =')[0];
        await vm.runInContext(config, sandbox);
        assert.deepEqual(calls.slice(1), [['data-theme', 'light'], 'siteconfig:loaded']);
    }
});

test('mobile project details remain readable without entrance animations', () => {
    const style = read('css/style.css');
    const gallery = read('css/gallery.css');
    for (const name of ['img', 'intro', 'body']) {
        assert.match(style, new RegExp('@keyframes modal-' + name + '-enter\\s*\\{\\s*from\\s*\\{\\s*opacity: 0;'));
        assert.match(style, new RegExp('animation: modal-' + name + '-enter [^;]+ backwards;'));
    }
    assert.match(gallery, /\.project-modal-content\s*\{\s*overflow-y: auto;/);
    assert.doesNotMatch(style, /\.project-modal-links\s*\{[^}]*max-height:\s*4rem/);
    assert.match(gallery, /\.project-modal-overlay,\s*\.project-modal-overlay::before,[^{}]*\{\s*transition: none !important/);
    assert.match(read('js/scripts.js'), /themeToggle\?\.setAttribute\('aria-pressed', String\(theme === 'dark'\)\)/);
});

test('homepage presents the CMS keywords and clearly labelled controls without waiting for hydration', () => {
    const row = html.match(/<div class="hero-tags">(.+?)<\/div>/)[1];
    for (const label of require('../js/hero.json').heroTags) assert.ok(row.includes(asHtml(label)));
    for (const page of [html, read('projects.html')]) {
        assert.match(page, /data-fun-toggle aria-pressed="false" aria-label="Fun Lab"/);
        assert.match(page, /class="cloud-brand" aria-label="DavidonCloud"/);
        assert.match(page.replace(/<[^>]+>/g, ''), /Résumé \(PDF\)/);
    }
    assert.match(html, /data-filter-mode="hide" data-filter-scope="#projectsCarousel"/);
});

test('featured ranks are unambiguous and mobile cards keep a concise alternative to the full case', () => {
    const visible = cases.filter(p => !p.hidden && p.featured);
    const ranks = visible.map(p => p.featuredOrder).filter(n => n != null);
    assert.equal(new Set(ranks).size, ranks.length);
    for (const p of cases) {
        if (p.mobileSummary) assert.ok(p.mobileSummary.length < p.summary.length, p.id);
        const heading = p.impact?.some(m => /^\d[\d,]*\+$/.test(m.value)) ? 'Impact' : 'At a glance';
        if (p.impact?.length) assert.ok(read('projects/' + p.id + '.html').includes('<h2 id="impact">' + heading + '</h2>'), p.id);
    }
});

test('no public case or experience uses the retired booking dashboard', () => {
    for (const path of ['index.html', 'js/projects.json', 'js/experience.json', ...cases.map(p => 'projects/' + p.id + '.html')]) {
        assert.doesNotMatch(read(path), /Booking-Conflict-Prevention(?:-web)?\.(?:jpg|webp)|Chief Technical Officer/i, path);
    }
});
