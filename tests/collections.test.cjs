const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const asHtml = text => text.replace(/\s+/g, ' ').trim().replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const read = file => fs.readFileSync(path.join(__dirname, '..', file));
const projects = require('../js/projects.json').projects.filter(p => !p.hidden);
const { impact } = require('../js/about.json');
const scripts = require('../js/script-library.json');

test('work figures link to visible cases and agree with the initial page', () => {
    const html = read('index.html').toString();
    const ids = new Set(projects.map(project => project.id));
    assert.ok(impact.length);
    for (const metric of impact) {
        assert.ok(ids.has(metric.caseId), metric.caseId);
        assert.ok(metric.linkText && metric.story && metric.context);
        assert.ok(html.includes('<strong>' + asHtml(metric.value) + '</strong> ' + asHtml(metric.label) + ' · ' + asHtml(metric.context)), metric.label);
    }
});

test('each project describes the work and the period on its permanent page', () => {
    for (const project of projects) {
        const page = read('projects/' + project.id + '.html').toString();
        assert.ok(project.workType && project.workPeriod, project.id);
        let label = asHtml(project.workType + ' · ' + project.workPeriod);
        if (project.journal) {
            const { name, url } = project.journal;
            label += ` · <a href="${asHtml(url)}" target="_blank" rel="noopener noreferrer">${asHtml(name)}</a>`;
        }
        assert.ok(page.includes('<p class="case-context">' + label + '</p>'), project.id);
    }
});

test('the 2020 study credits its journal on the publisher’s article page', () => {
    const study = projects.find(project => project.id === 'secured-system-internet-enabled-host-devices');
    assert.deepEqual(study.journal, {
        name: 'Network and Communication Technologies',
        url: 'https://www.ccsenet.org/journal/index.php/nct/article/view/0/41982'
    });
    assert.equal(study.link, 'https://doi.org/10.5539/nct.v5n1p26');
});

test('optimized card images are valid WebP files smaller than their matching originals', () => {
    for (const project of projects.filter(p => p.thumbnail)) {
        const thumbnail = read(project.thumbnail);
        assert.equal(thumbnail.toString('ascii', 8, 12), 'WEBP');
        assert.ok(thumbnail.length < read(project.image).length, project.id);
        assert.equal(project.thumbnail, project.image.replace(/\.(jpe?g|png)$/i, '-web.webp'));
    }
});

test('every code sample points to a specific file, revision and starting line', () => {
    assert.ok(scripts.entries.length);
    for (const item of scripts.entries) {
        assert.ok(scripts.filterLabels[item.category]);
        assert.ok(item.excerpt.trim() && item.highlights.length);
        assert.ok(Number.isInteger(item.line) && item.line >= 1);
        assert.match(item.sampleUrl, /^https:\/\/github\.com\/toughdave\/scripting\/blob\/main\//);
        assert.match(item.revision, /^[a-f0-9]{40}$/);
        assert.ok(item.sampleUrl.includes('/' + item.path), item.path);
    }
});

test('responsive project covers keep their shape, description and share image', () => {
    const covers = projects.filter(project => project.thumbnailSmall);
    assert.ok(covers.length);
    for (const project of covers) {
        const { id, image, thumbnail, thumbnailSmall, imageAlt } = project;
        assert.ok(imageAlt?.trim(), id);
        assert.ok(read(thumbnailSmall).length < read(thumbnail).length, id);
        for (const [src, width, height] of [[thumbnailSmall, 720, 480], [thumbnail, 1200, 800]]) {
            // The cover encoder writes lossy WebP stills, whose VP8 header stores the frame dimensions.
            const bytes = read(src);
            assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8 ', src);
            assert.equal(bytes.readUInt16LE(26) & 0x3fff, width, src);
            assert.equal(bytes.readUInt16LE(28) & 0x3fff, height, src);
        }
        const html = read('projects/' + id + '.html').toString();
        assert.ok(html.includes(`srcset="${thumbnailSmall} 720w, ${thumbnail} 1200w"`), id);
        assert.ok(html.includes(`alt="${asHtml(imageAlt)}"`), id);
        assert.ok(html.includes(`property="og:image" content="https://davidoncloud.com${image}"`), id);
    }
});

test('case titles and metric deep links match published documents', () => {
    const ranks = new Set();
    for (const project of projects) {
        if (project.galleryOrder != null) {
            assert.ok(Number.isInteger(project.galleryOrder) && project.galleryOrder > 0 && !ranks.has(project.galleryOrder));
            ranks.add(project.galleryOrder);
        }
        const title = asHtml(project.pageTitle?.trim() || project.title);
        const page = read('projects/' + project.id + '.html').toString();
        assert.ok(page.includes('<title>' + title + ' | Tope David Matthew</title>'), project.id);
        for (const key of ['og:title', 'twitter:title']) assert.ok(page.includes(key + '" content="' + title + '"'));
    }
    for (const metric of impact.filter(m => m.caseSection)) {
        const page = read('projects/' + metric.caseId + '.html').toString();
        assert.ok(['details', 'case-study', 'impact'].includes(metric.caseSection));
        assert.ok(page.includes('id="' + metric.caseSection + '"'));
    }
});

test('every public project has a specific description for its cover image', () => {
    for (const project of projects) {
        assert.ok(project.imageAlt?.trim(), project.id);
        assert.notEqual(project.imageAlt.trim(), project.title.trim(), project.id);
    }
});
