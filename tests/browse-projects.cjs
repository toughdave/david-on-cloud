// npm run test:browser launches a loopback server for dist/ and tests both engines.
// Pass a loopback URL to test an existing build. See tests/README.md for versions.
const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require('playwright');
const path = require('node:path');
const { once } = require('node:events');
const catalog = require('../js/projects.json').projects.filter(p => !p.hidden);

async function verify(browser, base, width, height, route) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
    page.setDefaultTimeout(6000);
    const gallery = route === 'projects.html';
    const rank = gallery ? 'galleryOrder' : 'featuredOrder';
    const projects = catalog.filter(p => gallery || p.featured).sort((a, b) =>
        (a[rank] || Infinity) - (b[rank] || Infinity) || (gallery ? Date.parse(b.posted) - Date.parse(a.posted) : 0));
    const start = new URL(route + '?ref=review#projects', base).href;
    await page.goto(start);
    const pageTitle = await page.title();
    const modal = page.locator('.project-modal-overlay.is-active');
    const prev = modal.getByRole('button', { name: 'Previous project' });
    const next = modal.getByRole('button', { name: 'Next project' });
    const check = async (p, index, size) => {
        const uri = new URL(start);
        uri.searchParams.set('project', p.id);
        assert.equal(page.url(), uri.href);
        assert.equal(await modal.locator('h3').innerText(), p.title);
        assert.equal(await page.title(), p.title + ' | ' + pageTitle);
        assert.equal(await modal.getByRole('dialog', { name: p.title, exact: true }).count(), 1);
        assert.equal(await modal.locator('.case-number').textContent(), String(index + 1));
        assert.equal(await modal.locator('.case-count').textContent(), String(size));
        assert.equal(await modal.locator('.case-pager').isVisible(), size > 1);
        assert.ok((await modal.locator('.project-modal-link--page').getAttribute('href')).endsWith('/' + p.id + '.html'));
        assert.ok(await modal.locator('.project-modal-card').evaluate(e =>
            e.clientWidth >= e.scrollWidth - 1 && !e.querySelector('.project-modal-content').scrollTop &&
            !e.querySelector('.project-modal-body').scrollTop));
    };
    await page.waitForSelector('.project-card');
    if (gallery) {
        assert.equal(await page.locator('#projects h2').first().textContent(), 'Project collection');
    }
    const filters = ['all', ...new Set(projects.map(p => p.category))];
    for (const filter of filters) {
        if (filter !== 'all') await page.locator('#projects button[data-filter="' + filter + '"]').click();
        const subset = projects.filter(p => filter === 'all' || p.category === filter);
        const size = subset.length;
        const cards = page.locator('.project-card:not(.fun-filter-hidden,.fun-filter-dim)');
        assert.equal(await cards.count(), size);
        const opener = cards.first().locator('.view-link');
        await opener.click();
        await modal.waitFor();
        await check(subset[0], 0, size);
        if (filter === 'all') {
            // The close button and the dialog itself are outside the scroll region.
            // Expect scrolling from both, including when a shorter screen uses one pane.
            const position = () => modal.evaluate(el =>
                el.querySelector('.project-modal-content').scrollTop + el.querySelector('.project-modal-body').scrollTop);
            await page.keyboard.press('ArrowDown');
            assert.ok(await position() > 0);
            await page.keyboard.press('Home');
            assert.equal(await position(), 0);
            await page.keyboard.press('Tab');
            assert.ok(await modal.locator('.project-modal-close').evaluate(el => el === document.activeElement));
            await page.keyboard.press('ArrowDown');
            const firstRow = await position();
            assert.ok(firstRow > 0);
            await page.keyboard.press('PageDown');
            assert.ok(await position() > firstRow);
            await page.keyboard.press('Home');
            assert.equal(await position(), 0);
        }
        if (size > 1) {
            await prev.click();
            await check(subset.at(-1), size - 1, size);
            assert.ok(await prev.evaluate(el => el === document.activeElement));
            await next.click();
            await check(subset[0], 0, size);
            for (let i = 0; i < size; i++) {
                if (filter === 'all' && subset[i].link.endsWith('.md')) {
                    await modal.locator('[data-case-study]').click();
                    await modal.locator('.project-modal-casestudy-download').waitFor();
                    assert.ok(!(await modal.locator('.project-modal-casestudy-body').innerText()).includes(subset[i].summary));
                }
                await page.keyboard.press('ArrowRight');
                const j = (i + 1) % size;
                await check(subset[j], j, size);
                assert.ok((await modal.locator('[role=status]').innerText()).includes(subset[j].title));
            }
        }
        await page.keyboard.press('ArrowLeft');
        await check(subset.at(-1), size - 1, size);
        await page.keyboard.press('Escape');
        await modal.waitFor({ state: 'hidden' });
        await page.waitForURL(start);
        assert.equal(await page.title(), pageTitle);
        assert.ok(await opener.evaluate(el => el === document.activeElement));
        if (filter === 'all') {
            await page.goForward();
            await modal.waitFor();
            await check(subset.at(-1), size - 1, size);
            await page.goBack();
            await modal.waitFor({ state: 'hidden' });
            assert.equal(page.url(), start);
        }
    }
    await page.goto(start.replace('#projects', '&project=' + projects[0].id + '#projects'));
    await next.click();
    await check(projects[1], 1, projects.length);
    await modal.locator('.project-modal-close').click();
    await modal.waitFor({ state: 'hidden' });
    assert.equal(page.url(), start);
    assert.equal(await page.title(), pageTitle);
    assert.deepEqual(errors, []);
    console.log('Passed', route, width, filters.join(', '));
    await page.close();
}

// Back can scroll a focused card below the viewport when the URL contains a fragment.
async function verifyReturnToCard(browser, base, reducedMotion) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion });
    await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
    page.setDefaultTimeout(6000);
    const start = new URL('index.html?ref=review#projects', base).href;
    await page.goto(start);
    const title = await page.title();
    const opener = page.locator('#projectsCarousel .view-link').first();
    const modal = page.locator('.project-modal-overlay.is-active');
    await opener.waitFor();
    await page.evaluate(() => document.fonts.ready);
    // A user keystroke stops initial hash alignment as content loads.
    await page.keyboard.press('Shift');
    await opener.click({ trial: true });
    for (const action of ['Back', 'Escape']) {
        const y = await opener.evaluate(el => {
            el.focus({ preventScroll: true });
            el.scrollIntoView({ block: 'center', behavior: 'instant' });
            return window.scrollY;
        });
        await page.keyboard.press('Enter');
        await modal.waitFor();
        await page.keyboard.press('ArrowRight');
        if (action === 'Back') await page.goBack();
        else await page.keyboard.press('Escape');
        await page.waitForURL(start);
        await modal.waitFor({ state: 'hidden' });
        // Wait for the browser's fragment navigation and any queued restoration.
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.equal(await page.title(), title);
        assert.ok(await opener.evaluate(el => {
            const rect = el.getBoundingClientRect();
            return el === document.activeElement && rect.top >= 0 && rect.bottom <= innerHeight;
        }), action + ' should restore visible focus');
        const after = await page.evaluate(() => window.scrollY);
        assert.ok(Math.abs(after - y) <= 1, action + ' changed scroll from ' + y + ' to ' + after);
    }
    await page.close();
    console.log('Passed Back and Escape at #projects', reducedMotion);
}

async function run(base) {
    assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
    const engines = { chromium, firefox, webkit };
    const selected = process.env.BROWSER ? [process.env.BROWSER] : process.argv[2] ? ['chromium'] : ['chromium', 'firefox'];
    for (const name of selected) {
        assert.ok(Object.hasOwn(engines, name), 'Choose chromium, firefox or webkit');
        const executablePath = process.env[name.toUpperCase() + '_PATH'] || process.env.BROWSER_PATH;
        const browser = await engines[name].launch({ executablePath });
        try {
            console.log(name, browser.version());
            for (const motion of ['reduce', 'no-preference']) await verifyReturnToCard(browser, base, motion);
            for (const [width, height] of [[996, 1130], [390, 844]]) {
                for (const route of ['projects.html', 'index.html']) await verify(browser, base, width, height, route);
            }
        } finally {
            await browser.close();
        }
    }
}

(async () => {
    if (process.argv[2]) return run(new URL(process.argv[2]));
    const server = require('http-server').createServer({ root: path.join(__dirname, '../dist'), cache: -1 });
    server.listen(0, '127.0.0.1');
    await once(server.server, 'listening');
    try {
        await run(new URL('http://127.0.0.1:' + server.server.address().port + '/'));
    } finally {
        server.close();
    }
})().catch(e => { console.error(e); process.exitCode = 1; });
