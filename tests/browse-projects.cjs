// npm run test:browser launches a loopback server for dist/ and tests both engines.
// Pass a loopback URL to test an existing build. See tests/README.md for versions.
const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require('playwright');
const path = require('node:path');
const { once } = require('node:events');
const catalog = require('../js/projects.json').projects.filter(p => !p.hidden);

function orderedProjects(gallery) {
    const rank = gallery ? 'galleryOrder' : 'featuredOrder';
    return catalog.filter(p => gallery || p.featured).sort((a, b) =>
        (a[rank] || Infinity) - (b[rank] || Infinity) || (gallery ? Date.parse(b.posted) - Date.parse(a.posted) : 0));
}

// Wait until the row, its cards and their fade have been still for a moment.
// A fixed pause fails on a busy computer and says nothing about the site.
async function settled(row) {
    await row.evaluate(el => new Promise((resolve, reject) => {
        const read = () => [...el.querySelectorAll('.project-card')].map(card =>
            Math.round(card.getBoundingClientRect().left) + card.className + getComputedStyle(card).opacity).join();
        const began = performance.now();
        let last = read(), since = began, frames = 0;
        requestAnimationFrame(function look(now) {
            const state = read();
            if (state !== last) { last = state; since = now; frames = 0; }
            if (now - since > 350 && ++frames > 12) return resolve();
            if (now - began > 8000) return reject(Error('The project row did not come to rest'));
            requestAnimationFrame(look);
        });
    }));
}

async function verify(browser, base, width, height, route) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
    page.setDefaultTimeout(6000);
    const gallery = route === 'projects.html';
    const projects = orderedProjects(gallery);
    const start = new URL(route + '?ref=review#projects', base).href;
    await page.goto(start);
    const pageTitle = await page.title();
    const modal = page.locator('.project-modal-overlay.is-active');
    const prev = modal.getByRole('button', { name: 'Previous project' });
    const next = modal.getByRole('button', { name: 'Next project' });
    const check = async (p, index, size) => {
        const uri = new URL(start);
        uri.searchParams.set('project', p.id);
        await page.waitForURL(uri.href);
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
            await page.waitForURL(start);
        }
    }
    await page.goto(start.replace('#projects', '&project=' + projects[0].id + '#projects'));
    await next.click();
    await check(projects[1], 1, projects.length);
    await modal.locator('.project-modal-close').click();
    await modal.waitFor({ state: 'hidden' });
    await page.waitForURL(start);
    assert.equal(await page.title(), pageTitle);
    assert.deepEqual(errors, []);
    console.log('Passed', route, width, filters.join(', '));
    await page.close();
}

// Checking activeElement alone misses focused links behind a sticky header or
// thousands of pixels below the viewport. Never scroll here to make a check pass.
async function checkReturn(opener, action, expectedY) {
    const state = await opener.evaluate(async el => {
        // Let history traversal and the deferred scroll restoration settle.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const { left, right, top, bottom } = el.getBoundingClientRect();
        return {
            focused: el === document.activeElement,
            inView: left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight,
            hittable: el.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2)),
            top, y: scrollY
        };
    });
    assert.ok(state.focused && state.inView && state.hittable,
        action + ' should restore visible, unobscured focus: ' + JSON.stringify(state));
    if (expectedY !== undefined) {
        assert.ok(Math.abs(state.y - expectedY) <= 1, action + ' changed scroll from ' + expectedY + ' to ' + state.y);
    }
}

// Standalone case pages link directly to the gallery with no saved card position.
// Cover the actual query-only route as well as the #projects checks above.
async function verifyGalleryEntry(browser, base, width, height, reducedMotion) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion, hasTouch: width < 600 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
    page.setDefaultTimeout(8000);
    const start = new URL('projects.html?ref=review', base).href;
    const modal = page.locator('.project-modal-overlay.is-active');
    const close = modal.locator('.project-modal-close');
    const openerFor = id => page.locator('#projectsList .view-link[href$="?project=' + id + '"]');
    const projects = orderedProjects(true);
    const deep = projects.at(-1);
    const finish = async (opener, action, expectedY) => {
        await modal.waitFor({ state: 'hidden' });
        await page.waitForURL(start);
        await checkReturn(opener, action + ' at ' + width + 'px ' + reducedMotion, expectedY);
    };

    // Test every published case without waiting for motion on every individual
    // open/close. For full motion choose an opener far down the gallery.
    const direct = reducedMotion === 'reduce' ? catalog : [deep];
    for (const project of direct) {
        await page.goto(start + '&project=' + encodeURIComponent(project.id));
        await modal.waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await modal.locator('h3').innerText(), project.title);
        assert.equal(await modal.locator('.project-work-context').textContent(),
            [project.workType, project.workPeriod, project.journal?.name].filter(Boolean).join(' · '));
        if (project.journal) {
            const card = page.locator('#projectsList .project-card').filter({ has: page.locator(`.view-link[href$="?project=${project.id}"]`) });
            for (const parent of [card, modal]) {
                const credit = parent.locator('.project-work-context a');
                assert.equal(await credit.textContent(), project.journal.name);
                assert.equal(await credit.getAttribute('href'), project.journal.url);
                assert.equal(await credit.getAttribute('rel'), 'noopener noreferrer');
            }
        }
        assert.equal(await modal.locator('.project-modal-summary').textContent(), project.summary);
        assert.deepEqual(await modal.locator('.project-modal-tag').allTextContents(), project.tags);
        const bodies = await modal.locator('.project-modal-details p > strong').evaluateAll(labels =>
            labels.map(label => label.parentElement.textContent.slice(label.textContent.length).trim()));
        assert.ok(bodies.length && bodies.every(body => body && !body.startsWith(':')), project.id + ' detail punctuation');
        const demos = await modal.locator('.project-modal-link--demo').evaluateAll(links => links.map(link => link.getAttribute('href')));
        assert.deepEqual(demos, project.demo ? ['/projects/' + project.id + '.html#try-it'] : []);
        const dark = await page.locator('html').getAttribute('data-theme') === 'dark';
        const images = await modal.locator('.project-detail-img').evaluateAll(nodes =>
            nodes.map(img => [img.getAttribute('src'), img.alt]));
        assert.deepEqual(images, (project.images || []).map(img => [(dark && img.srcDark) || img.src, img.alt || '']));
        await page.keyboard.press('Escape');
        await finish(openerFor(project.id), 'Direct Escape ' + project.id);
    }

    // Stepping replaces the query but must keep the original return target.
    const opener = openerFor(deep.id);
    for (const step of [false, true]) {
        await page.goto(start + '&project=' + encodeURIComponent(deep.id));
        await modal.waitFor();
        await page.evaluate(() => document.fonts.ready);
        if (step) {
            await page.keyboard.press('ArrowRight');
            await page.waitForURL(start + '&project=' + encodeURIComponent(projects[0].id));
        }
        await close.click();
        await finish(opener, step ? 'Direct step then close' : 'Direct close');
    }

    // A reload preserves the history entry but discards in-memory returnScroll.
    // Ordinary card visits must also keep their exact original scroll position.
    for (const reload of [false, true]) {
        // Activate from the keyboard. A simulated pointer click can implicitly
        // scroll before dispatch, invalidating the saved-position comparison.
        const y = await opener.evaluate(el => {
            el.focus({ preventScroll: true });
            el.scrollIntoView({ block: 'center', behavior: 'instant' });
            return window.scrollY;
        });
        await page.keyboard.press('Enter');
        await modal.waitFor();
        if (reload) {
            await page.reload();
            await modal.waitFor();
            await page.evaluate(() => document.fonts.ready);
        }
        await page.keyboard.press('Escape');
        await finish(opener, reload ? 'Reload then Escape' : 'Card then Escape', reload ? undefined : y);
    }
    assert.deepEqual(errors, []);
    console.log('Passed gallery focus', width, reducedMotion, direct.length, 'direct Escape, direct close, step, card, reload');
    await page.close();
}

// Every featured card must be selectable, including those already in view when the row cannot scroll further.
async function verifyCarousel(browser, base, reducedMotion) {
    for (const width of [390, 1280]) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
        await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
        await page.goto(new URL('index.html', base).href);
        const row = page.locator('#projectsCarousel');
        await page.locator('#projectsCarousel.loaded .project-card.is-active').waitFor({ state: 'attached' });
        await row.evaluate(el => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); el.focus({ preventScroll: true }); });
        const read = () => row.evaluate(el => {
            const cards = [...el.querySelectorAll('.project-card')];
            const at = cards.findIndex(card => card.classList.contains('is-active'));
            const box = el.getBoundingClientRect(), card = cards[at].getBoundingClientRect();
            return { at, total: cards.length, shown: card.left >= box.left - 2 && card.right <= box.right + 2 };
        });
        const { total } = await read();
        assert(total > 2, 'the row needs several cards for this check');
        const forward = Array.from({ length: total + 1 }, (_, i) => (i + 1) % total);
        const back = Array.from({ length: total + 1 }, (_, i) => (total - i) % total);
        const step = async (action, expected, label) => {
            for (const at of expected) {
                // Track the outgoing card, since scrollLeft can rebase at a wrap.
                const tracing = reducedMotion !== 'reduce' && label === 'next button';
                if (tracing) await row.evaluate(el => {
                    const card = el.querySelector('.is-active');
                    const start = card.getBoundingClientRect().left;
                    el.travel = [];
                    const sample = () => {
                        el.travel.push(start - card.getBoundingClientRect().left);
                        if (el.travel) el.sample = requestAnimationFrame(sample);
                    };
                    sample();
                });
                await action();
                // Wait past the smooth scroll. A late scroll event must not change the choice.
                await settled(row);
                if (tracing) {
                    const { travel, stride } = await row.evaluate(el => {
                        cancelAnimationFrame(el.sample);
                        const stride = el.children[1].offsetLeft - el.children[0].offsetLeft;
                        return { travel: el.travel, stride };
                    });
                    assert.ok(Math.abs(travel.at(-1) - stride) < 2, 'advance exactly one card including at wrap');
                    assert.ok(travel.some(x => x > 1 && x < stride - 1), 'move through intermediate positions');
                    assert.ok(travel.every((x, i) => !i || x >= travel[i - 1] - 1), 'no backwards frame');
                }
                assert.deepEqual(await read(), { at, total, shown: true }, `${label} at ${width}`);
            }
        };
        await page.keyboard.press('ArrowRight');
        await settled(row);
        await page.setViewportSize({ width: width - 10, height: 880 });
        await settled(row);
        assert.equal((await read()).at, 1, `selection after resizing from ${width}`);
        await page.setViewportSize({ width, height: 900 });
        await settled(row);
        await page.keyboard.press('ArrowLeft');
        await settled(row);
        await step(() => page.keyboard.press('ArrowRight'), forward, 'right arrow key');
        await step(() => page.keyboard.press('ArrowLeft'), back, 'left arrow key');
        await step(() => page.locator('#scrollRight').click(), forward.slice(0, -1), 'next button');
        await row.focus();
        for (let i = 0; i < total - 1; i++) await page.keyboard.press('ArrowRight');
        assert.equal((await read()).at, total - 1, `quick presses at ${width}`);
        // A filter greys the other cards out instead of removing them, so the row stays full.
        for (const category of new Set(orderedProjects(false).map(p => p.category))) {
            await page.locator(`#projects button[data-filter="${category}"]`).click();
            await settled(row);
            const filtered = () => row.evaluate((el, category) => {
                const box = el.getBoundingClientRect(), cards = [...el.querySelectorAll('.project-card')];
                const matches = cards.filter(card => card.dataset.category === category);
                const others = cards.filter(card => card.dataset.category !== category);
                const inView = card => {
                    const { left, right } = card.getBoundingClientRect();
                    return right > box.left + 2 && left < box.right - 2;
                };
                const active = cards.filter(card => card.classList.contains('is-active'));
                return {
                    total: cards.length, matches: matches.length, at: matches.indexOf(active[0]), selected: active.length,
                    shown: inView(active[0]), filled: cards.filter(inView).length,
                    grey: others.every(card => card.inert && card.offsetWidth && +getComputedStyle(card).opacity < .6),
                    clear: matches.every(card => !card.inert && getComputedStyle(card).opacity === '1'),
                    inPlace: cards.every((card, i) => !i || card.offsetLeft > cards[i - 1].offsetLeft)
                };
            }, category);
            const { matches } = await filtered();
            await row.focus();
            for (let i = 0; i <= matches; i++) {
                const state = await filtered();
                assert.ok(state.filled >= (width < 768 ? 1 : 3), `${category} row is full at ${width}`);
                delete state.filled;
                assert.deepEqual(state, { total, matches, at: i % matches, selected: 1, shown: true, grey: true, clear: true, inPlace: true }, `${category} at ${width}, step ${i}`);
                await page.keyboard.press('ArrowRight');
                await settled(row);
            }
        }
        await page.locator('#projects button[data-filter="all"]').click();
        assert.equal(await row.locator('.project-card:is([inert],.fun-filter-dim)').count(), 0);
        await settled(row);
        // Closing a project must leave its card where the visitor opened it, and the next step must start there.
        if (width > 860) {
            const lefts = () => row.locator('.project-card').evaluateAll(cards => cards.map(card => Math.round(card.getBoundingClientRect().left)));
            const opened = (await lefts()).findLastIndex((left, i, all) => left > 0 && left + (all[1] - all[0]) <= width);
            const before = await lefts();
            await row.locator('.view-link').nth(opened).click();
            await page.locator('.project-modal-overlay.is-active').waitFor();
            await page.keyboard.press('Escape');
            await page.locator('.project-modal-overlay.is-active').waitFor({ state: 'hidden' });
            await settled(row);
            assert.deepEqual(await lefts(), before, 'closing a project moved the row');
            const from = (await read()).at;
            await page.locator('#scrollRight').click();
            await settled(row);
            assert.deepEqual(await read(), { at: (from + 1) % total, total, shown: true }, 'step after closing a project');
        }
        await page.close();
    }
    console.log('Passed featured carousel', reducedMotion);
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
    const actions = ['Back', 'Escape'];
    if (reducedMotion === 'no-preference') actions.push('Back with late fragment scroll');
    for (const action of actions) {
        const y = await opener.evaluate(el => {
            el.focus({ preventScroll: true });
            el.scrollIntoView({ block: 'center', behavior: 'instant' });
            return window.scrollY;
        });
        await page.keyboard.press('Enter');
        await modal.waitFor();
        await page.keyboard.press('ArrowRight');
        if (action === 'Back with late fragment scroll') {
            // Simulate #projects winning the first frame of a busy Back navigation.
            // The test never scrolls to the opener after closing the dialog.
            await page.evaluate(() => {
                window.addEventListener('popstate', () => requestAnimationFrame(() => {
                    document.getElementById('projects').scrollIntoView({ behavior: 'instant' });
                }), { once: true });
            });
        }
        if (action === 'Escape') await page.keyboard.press('Escape');
        else await page.goBack();
        await page.waitForURL(start);
        await modal.waitFor({ state: 'hidden' });
        assert.equal(await page.title(), title);
        await checkReturn(opener, action, y);
    }
    await page.close();
    console.log('Passed Back and Escape at #projects', reducedMotion);
}

async function verifyHero(browser, base) {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
    page.setDefaultTimeout(6000);
    try {
        for (const [width, height] of [[390, 844], [1024, 600], [1280, 720], [1366, 768]]) {
            await page.setViewportSize({ width, height });
            await page.goto(new URL('index.html', base).href);
            await page.waitForSelector('#skill-search', { state: 'attached' });
            await page.evaluate(() => document.fonts.ready);
            const positions = () => page.evaluate(() => ['#intro h1', '.portrait-shell', '#about']
                .map(selector => Math.round(document.querySelector(selector).getBoundingClientRect().top)));
            const initial = await positions();
            const preview = page.locator('.orbit-preview');
            for (const [i, name] of ['c', 'b', 'a'].entries()) {
                const icon = page.locator('.sat-' + name);
                const tag = page.locator('.hero-tags > *').nth(i);
                if (i === 1) await icon.focus();
                else await tag.dispatchEvent('pointerover');
                assert.equal(await preview.getAttribute('href'), await icon.getAttribute('href'));
                assert.equal(await preview.isVisible(), width >= 768);
                assert.equal(await page.locator('.orbit-hint').isVisible(), width < 768);
                await preview.locator('img').evaluate(img => img.decode());
                assert.deepEqual(await positions(), initial, 'Hero shift at ' + width + ' on ' + name);
                if (width >= 970) assert.ok(await preview.evaluate(card => {
                    const a = card.getBoundingClientRect();
                    const b = document.querySelector('.fun-lab-button-wrap').getBoundingClientRect();
                    return a.right <= b.left || a.bottom <= b.top || a.top >= b.bottom;
                }), 'Fun Lab covers the project preview at ' + width);
            }
            if (width === 1280) {
                for (const query of ['MFA', 'macOS', 'ticket']) {
                    await page.locator('#skill-search').fill(query);
                    await page.locator('.skill-group[open] :is(li, dl > div):visible').filter({ hasText: query }).first().waitFor();
                }
                await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
                await page.locator('#menu-toggle').click();
                await page.locator('#mobile-menu a[href*="contact"]').first().waitFor();
            }
        }
        console.log('Passed hero matches and layout stability on mobile and desktop');
    } finally { await page.close(); }
}

async function verifyStory(browser, base, width, height) {
    const open = async javaScriptEnabled => {
        const page = await browser.newPage({ viewport: {width, height}, javaScriptEnabled, reducedMotion: 'reduce' });
        await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
        page.setDefaultTimeout(5000);
        return page;
    };
    for (const js of [false, true]) {
        const page = await open(js);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
            await page.goto(new URL('index.html#role-futa', base).href);
            // Firefox cannot resolve a page Promise when scripting is disabled.
            // The script-free layout and content are already present at load.
            if (js) await page.evaluate(() => document.fonts.ready);
            assert.equal(await page.locator('.story-role:visible').count(), 5);
            assert.equal(await page.locator('#experience button, #experience details').count(), 0);
            assert.equal(await page.locator('.story-beats li:visible').count(), 15);
            assert.equal(await page.locator('#role-anchor #role-outlier').count(), 1);
            if (width <= 860) {
                const order = await page.locator('.story-roles > .story-role').evaluateAll(roles =>
                    roles.map(role => role.querySelector('.story-meta').getBoundingClientRect().bottom <=
                        role.querySelector('.story-art').getBoundingClientRect().top + 1));
                assert.deepEqual(order, Array(4).fill(true), 'Role details before artwork at ' + width);
            }
            if (js) {
                await page.waitForSelector('.story-ribbon .lit .core', {state: 'attached'});
                const years = await page.locator('.story-years').evaluateAll(items => items.map(item =>
                    item.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(item).lineHeight)) &&
                    item.scrollWidth <= item.clientWidth + 1));
                assert.deepEqual(years, Array(5).fill(true), 'A date wraps or overflows at ' + width);
                await page.waitForFunction(() => {
                    const r = document.getElementById('role-futa').getBoundingClientRect();
                    return r.top >= document.getElementById('studio-nav').getBoundingClientRect().bottom && r.top < 160;
                });
                await page.waitForFunction(() => {
                    const nav = document.getElementById('studio-nav');
                    const header = nav.getBoundingClientRect();
                    const edge = document.querySelector('.story-wrap').getBoundingClientRect().right;
                    return ['#backToTop', '.fun-lab-button-wrap'].every(selector => {
                        const button = document.querySelector(selector);
                        const rect = button.getBoundingClientRect();
                        return rect.width > 0 && getComputedStyle(button).visibility === 'visible' && (nav.contains(button)
                            ? rect.top >= header.top && rect.bottom <= header.bottom && rect.right <= header.right
                            : rect.left >= edge);
                    });
                });
                await page.locator('.story-frame img').evaluateAll(images => Promise.all(images.map(img => {
                    img.loading = 'eager';
                    return img.decode();
                })));
                await page.locator('.story-now').focus();
                await page.keyboard.press('Tab');
                if (width <= 860) {
                    assert.ok(await page.locator('#role-anchor > .story-text .story-all input:focus').count());
                    await page.keyboard.press('Tab');
                }
                assert.ok(await page.locator('#role-anchor > .story-text .story-case:focus').count());
            }
            // Phones open long roles with three points. The rest appear on request, with or without scripts.
            const points = page.locator('#role-futa .story-more li');
            const all = page.locator('#role-futa .story-all input');
            const last = page.getByText(/printed and laminated them/);
            if (width <= 860) {
                assert.equal(await page.locator('#role-futa .story-more li:visible').count(), 3);
                assert.ok(!await last.isVisible());
                await all.focus();
                await page.keyboard.press('Space');
                assert.equal(await page.locator('#role-futa .story-more li:visible').count(), await points.count());
            } else assert.ok(!await all.isVisible());
            assert.ok(await last.isVisible());
            assert.deepEqual(errors, []);
        } finally {
            await page.close();
        }
    }
    console.log(width, 'continuous experience, direct link, keyboard, artwork and script-free roles passed');
}

// Decorative motion must run once, clean up and stop for the pause and system settings.
async function verifyMotion(browser, base) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
        const page = await browser.newPage({ viewport: { width: 1366, height: 800 }, reducedMotion });
        await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
        page.setDefaultTimeout(6000);
        try {
            await page.goto(new URL('index.html', base).href);
            await page.waitForSelector('.story-ribbon .lit .core', { state: 'attached' });
            const pause = on => page.evaluate(checked => {
                const box = document.getElementById('pause-hero');
                box.checked = checked;
                box.dispatchEvent(new Event('change', { bubbles: true }));
            }, on);
            // 15 main strands and 9 beside the concurrent role, drawn dim and lit.
            assert.equal(await page.locator('.story-ribbon path').count(), 48);
            const lit = () => page.locator('#story-seen rect').evaluate(r => Number(r.getAttribute('height')));
            const reach = async id => {
                await page.evaluate(key => document.getElementById(key).scrollIntoView({ behavior: 'instant' }), id);
                // Wait for the scroll observer to paint the new position, including on slower engines.
                if (reducedMotion !== 'reduce') {
                    await page.waitForFunction(() => {
                        const top = document.querySelector('#experience .story-wrap').getBoundingClientRect().top;
                        const height = +document.querySelector('#story-seen rect').getAttribute('height');
                        return Math.abs(height - (50 + innerHeight * .6 - top)) < 1.5;
                    });
                }
                return lit();
            };
            const early = await reach('role-anchor');
            const later = await reach('role-futa');
            if (reducedMotion === 'reduce') assert.equal(early, later, 'The whole ribbon stays lit');
            else {
                assert.ok(early > 50 && later > early + 500, 'The light follows the reader');
                const gap = await page.locator('.story-ribbon').evaluate(svg =>
                    +svg.querySelector('#story-seen rect').getAttribute('height') - 50 - +svg.querySelector('circle').getAttribute('cy'));
                assert.ok(Math.abs(gap) < 1, 'The dot follows the illuminated end');
                await reach('role-anchor');
                await pause(true);
                assert.ok(await lit() > later, 'Pause lights the whole ribbon');
                await pause(false);
            }
            await page.goto(new URL('projects.html', base).href);
            await page.waitForSelector('#projectsList .project-card', { state: 'attached' });
            const cards = page.locator('#projectsList .project-card');
            const effects = page.locator('.cover-detail');
            await page.mouse.move(1, 1);
            for (const [i, project] of orderedProjects(true).entries()) {
                const card = cards.nth(i);
                await card.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
                await card.locator('img').evaluate(img => { img.loading = 'eager'; return img.decode(); });
                await card.dispatchEvent('pointerover', { pointerType: 'touch' });
                assert.equal(await effects.count(), 0, project.id + ' on touch');
                const enter = () => card.dispatchEvent('pointerover', { pointerType: 'mouse' });
                await enter();
                if (reducedMotion === 'reduce') assert.equal(await effects.count(), 0, project.id);
                else {
                    await effects.waitFor({ state: 'attached' });
                    await enter();
                    assert.equal(await effects.count(), 1, 'one canvas for ' + project.id);
                    await card.dispatchEvent('pointerout', { pointerType: 'mouse' }); // Leaving hurries it to its end.
                    await page.waitForFunction(() => !document.querySelector('.cover-detail'));
                    await card.evaluate(el => el.querySelector('img').dispatchEvent(
                        new PointerEvent('pointerover', { bubbles: true, relatedTarget: el })));
                    assert.equal(await effects.count(), 0, 'no replay inside ' + project.id);
                }
                await pause(true);
                assert.equal(await page.evaluate(() => document.getAnimations().filter(animation =>
                    ['sticker-pulse', 'availabilityPulse'].includes(animation.animationName) && animation.playState === 'running').length), 0);
                await enter();
                assert.equal(await effects.count(), 0, project.id + ' while paused');
                await pause(false);
            }
            const lab = page.locator('button[data-fun-toggle]');
            if (await lab.getAttribute('aria-pressed') !== 'true') await lab.click();
            const gate = page.locator('.night-shift');
            await gate.scrollIntoViewIfNeeded();
            if (reducedMotion === 'reduce') {
                assert.ok(await gate.isDisabled());
                assert.equal(await gate.locator('.gate-open').evaluate(el => getComputedStyle(el).opacity), '1');
                assert.equal(await gate.locator('.resolved').evaluate(el => getComputedStyle(el).opacity), '0');
            } else {
                await page.waitForSelector('.night-shift.playing');
                const phases = await gate.evaluate(el => {
                    const animations = el.getAnimations({ subtree: true });
                    // Seek synchronously. Calling pause() would put the animations under script
                    // control in Chromium and keep them alive after the reduced-motion switch.
                    const style = selector => getComputedStyle(el.querySelector(selector));
                    // Check both scans and the shutter throughout the return trip.
                    const transform = sel => new DOMMatrixReadOnly(style(sel).transform);
                    return [0, 2200, 3500, 4320, 6100, 7900, 9720, 12100, 14100, 14600, 15000].map(ms => {
                        for (const animation of animations) animation.currentTime = ms;
                        const y = transform('.barrier').f;
                        const open = +style('.gate-open').opacity;
                        const resolved = +style('.resolved').opacity;
                        const direction = transform('.gate-motion').d;
                        const scan = +style('.scan').opacity > .5;
                        const left = transform('.cab').a < 0;
                        if (open && !resolved && y <= -69.99) return scan && !left ? 'scan' : 'open';
                        if (resolved && !open && y === 0) return scan && left ? 'inspect' : 'locked';
                        if (!open && !resolved && y < 0 && y > -70 && direction) return direction > 0 ? 'up' : 'down';
                        return { ms, y, open, resolved, direction };
                    });
                });
                assert.deepEqual(phases, ['open', 'scan', 'down', 'locked', 'locked', 'locked', 'inspect',
                    'locked', 'locked', 'up', 'open']);
                await gate.evaluate(el => el.getAnimations({ subtree: true }).forEach(a => { a.currentTime = 9700; }));
                await page.emulateMedia({ reducedMotion: 'reduce' });
                await page.waitForFunction(() => document.querySelector('.night-shift').disabled);
                assert.equal(await gate.locator('.gate-open').evaluate(el => getComputedStyle(el).opacity), '1');
                assert.equal(await gate.locator('.resolved').evaluate(el => getComputedStyle(el).opacity), '0');
            }
        } finally { await page.close(); }
    }
    console.log('Passed cover effects, ribbon light and rover checkpoint with motion, pause and reduced motion');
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
            await verifyHero(browser, base);
            await verifyMotion(browser, base);
            await verifyStory(browser, base, 320, 720);
            for (const motion of ['reduce', 'no-preference']) {
                for (const [width, height] of [[1440, 900], [390, 844]]) {
                    await verifyGalleryEntry(browser, base, width, height, motion);
                }
                await verifyCarousel(browser, base, motion);
                await verifyReturnToCard(browser, base, motion);
            }
            for (const [width, height] of [[996, 1130], [390, 844]]) {
                await verifyStory(browser, base, width, height);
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
