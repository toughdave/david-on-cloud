const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const projects = require('../js/projects.json').projects.filter(p => !p.hidden);

test('work context replaces posting age on cards and in the project dialog', () => {
    const renderer = read('js/scripts.js');
    assert.doesNotMatch(renderer, /data-posted|data-modified|timeAgo\(|Posted ·|Updated ·/);
    assert.equal((renderer.match(/class="project-work-context"/g) || []).length, 2, 'gallery and carousel');
    assert.ok(renderer.includes("addElement(modalHeader, 'p', 'project-work-context', projectContext(project))"));
    for (const page of ['index.html', 'projects.html']) {
        assert.doesNotMatch(read(page), /js\/project-times\.js/);
    }
});

test('each case retains its query link and publishing metadata without visible publication stamps', () => {
    for (const p of projects) {
        const page = read('projects/' + p.id + '.html');
        assert.ok(page.includes('href="/projects.html?project=' + p.id + '"'), p.id);
        assert.doesNotMatch(page, /Posted <time|Updated <time/);
        const json = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
        const entry = JSON.parse(json)['@graph'].find(obj => obj.datePublished);
        const day = date => new Date(date).toISOString().slice(0, 10);
        assert.equal(entry.datePublished, day(p.posted), p.id);
        assert.equal(entry.dateModified, day(p.modified || p.posted), p.id);
    }
});

test('Anchor examples can be found as Production support in both galleries', () => {
    for (const slug of ['booking-conflict-prevention-postgresql',
        'stripe-payment-reconciliation-coaching-platform', 'role-based-documentation-system']) {
        assert.equal(projects.find(p => p.id === slug)?.category, 'support', slug);
    }
    for (const page of ['index.html', 'projects.html']) {
        const html = read(page);
        assert.match(html, /data-filter="support"[^>]*>Production support<\/button>/);
        const controls = new Set([...html.matchAll(/data-filter="([^"]+)"/g)].map(m => m[1]));
        for (const p of projects.filter(p => page === 'projects.html' || p.featured)) {
            assert.ok(controls.has(p.category), p.id);
        }
    }
    assert.match(read('admin/cms-config.yml'), /name: "category", widget: "select"[^\n]*"support"/);
});
