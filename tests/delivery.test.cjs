const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const rules = JSON.parse(read('vercel.json')).headers;

// The cache rules in this repository use literal paths and regex groups.
// Do not let one path match conflicting immutable and revalidation rules.
function cachePolicy(route) {
    return rules.filter(rule => new RegExp('^' + rule.source + '$').test(route))
        .flatMap(rule => rule.headers)
        .filter(header => header.key.toLowerCase() === 'cache-control')
        .map(header => header.value);
}

test('CMS data, the public résumé and unversioned pages and styles can be refreshed in place', () => {
    const resume = JSON.parse(read('js/hero.json')).resumePath;
    for (const route of ['/', '/VERSION', '/index.html', '/projects.html', '/css/case.css',
        '/js/config.json', '/js/hero.json', '/js/projects.json', '/admin/cms-config.yml',
        '/' + resume.replace(/^\//, '')]) {
        assert.deepEqual(cachePolicy(route), ['public, max-age=0, must-revalidate'], route);
    }
    for (const route of ['/css/studio.css', '/js/site-loader.js']) {
        assert.deepEqual(cachePolicy(route), ['public, max-age=31536000, immutable'], route);
    }
});

test('the recovery page works from nested URLs without scripts and is excluded from search', () => {
    const page = read('404.html');
    assert.match(page, /<meta name="robots" content="noindex">/);
    assert.match(page, /<h1>Page not found<\/h1>/);
    const targets = [...page.matchAll(/<a href="([^"]+)"/g)].map(match => match[1]);
    assert.ok(targets.includes('/') && targets.includes('/projects.html'));
    for (const href of targets) {
        assert.match(href, /^\/(?!\/)/);
        const [route, fragment] = href.split('#');
        const destination = read(route === '/' ? 'index.html' : route.slice(1));
        if (fragment) assert.ok(destination.includes('id="' + fragment + '"'), href);
    }
    assert.ok(!read('sitemap.xml').includes('/404.html'));
});

test('the CMS stages both directories and all generated case files before bumping the version', t => {
    const workflow = '.github/workflows/cms-auto-patch-bump.yml';
    // Some hosting source packages omit GitHub metadata. CI checks the full checkout.
    if (process.env.VERCEL && !fs.existsSync(path.join(root, workflow))) {
        return t.skip('Workflow unavailable in this hosting snapshot');
    }
    const beforeBump = read(workflow).split('bash scripts/bump_version.sh')[0];
    const staged = beforeBump.match(/^ +git add -A (.+)$/m);
    assert.ok(staged, 'Stage regenerated files before the clean-tree check');
    const outputs = staged[1].trim().split(/\s+/);
    for (const file of ['index.html', 'projects.html', 'llms.txt', 'index.html.md',
        'projects.html.md', 'sitemap.xml', 'projects']) {
        assert.ok(outputs.includes(file), 'Missing generated path: ' + file);
    }
});

test('the hosting build runs every Node-only regression suite', () => {
    const steps = require('../package.json').scripts['build:vercel'].split(' && ');
    const tests = steps.find(step => step.startsWith('node --test ')).split(' ').slice(2);
    const required = fs.readdirSync(__dirname).filter(name =>
        name.endsWith('.test.cjs') && name !== 'resume-accessibility.test.cjs');
    assert.deepEqual(tests.sort(), required.map(name => 'tests/' + name).sort());
});

test('the image inventory includes CMS variants, generated case images, CSS and social URLs only', t => {
    const { publicImages } = require('../scripts/public-images');
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'portfolio-images-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    fs.mkdirSync(path.join(dir, 'projects'));
    fs.writeFileSync(path.join(dir, 'projects', 'lab.html'), [
        '<img src="img/new.webp" srcset="/img/small.webp 720w, /img/new.webp 1200w">',
        '<meta property="og:image" content="https://davidoncloud.com/img/lab%20photo.jpg?v=1">',
        '<img src="https://example.org/img/unrelated.jpg">'
    ].join('\n'));
    fs.writeFileSync(path.join(dir, 'projects.json'), '{"images":[{"srcDark":"/img/night.png"}]}');
    fs.writeFileSync(path.join(dir, 'night.css'), 'body { background: url("../img/orbit.svg"); }');
    assert.deepEqual(publicImages(dir), new Set([
        'img/new.webp', 'img/small.webp', 'img/lab photo.jpg', 'img/night.png', 'img/orbit.svg'
    ]));
    fs.writeFileSync(path.join(dir, 'bad.html'), '<img src="/img/%2e%2e/other.png">');
    assert.throws(() => publicImages(dir), /Invalid image path/);
});

test('retired images and the full-size classroom photo stay outside the release checkout', () => {
    const { retiredImages } = require('../scripts/public-images');
    assert.equal(new Set(retiredImages).size, 3);
    for (const image of retiredImages) {
        assert.equal(fs.existsSync(path.join(root, image)), false, image);
    }
    // The published copy must carry no camera, author or location data.
    const photo = fs.readFileSync(path.join(root, 'img/experience/Teaching-Students-Anambra-web.webp'));
    for (const chunk of ['EXIF', 'XMP ', 'ICCP']) assert.equal(photo.includes(chunk), false, chunk);
});

test('every résumé download uses the neutral filename and the old link still serves identical bytes', () => {
    const { resume } = require('../scripts/fact-lock.json');
    assert.equal(resume.path, 'docs/T-David-Matthew-Resume.pdf');
    assert.equal(resume.legacyPath, 'docs/T-David-Matthew-Resume-Information-Systems-Analyst.pdf');
    assert.equal(require('../js/hero.json').resumePath, resume.path);
    const bytes = name => fs.readFileSync(path.join(root, name));
    assert.ok(bytes(resume.path).equals(bytes(resume.legacyPath)));
    for (const file of [resume.path, resume.legacyPath]) {
        assert.deepEqual(cachePolicy('/' + file), ['public, max-age=0, must-revalidate']);
    }
    const pages = ['index.html', 'projects.html', ...require('../js/projects.json').projects
        .filter(p => !p.hidden).map(p => 'projects/' + p.id + '.html')];
    for (const page of pages) {
        const buttons = read(page).match(/<a [^>]*data-umami-event="resume-download"[^>]*>/g) || [];
        assert.equal(buttons.length, page.startsWith('projects/') ? 2 : 1, page);
        for (const button of buttons) {
            assert.match(button, /href="\/?docs\/T-David-Matthew-Resume\.pdf"/, page);
            assert.match(button, /download="T-David-Matthew-Resume\.pdf"/, page);
        }
    }
});

test('public review rules contain no private overlays or local file paths', () => {
    const rules = require('../scripts/fact-lock.json');
    assert.equal(rules.bannedPhrases, undefined);
    assert.equal(rules.bannedInExperience, undefined);
    assert.equal(rules.resume.mustNotContain, undefined);
    assert.ok(!/\b[A-Za-z]:[\\/]|\/(?:Users|home|mnt)\//.test(JSON.stringify(rules)));
    assert.ok(!fs.existsSync(path.join(root, 'scripts', 'review-rules.json')));
});

test('staff laptop dates are scoped separately from employment and Gradent labels its sample link', () => {
    const projects = require('../js/projects.json').projects;
    const laptops = projects.find(p => p.id === 'staff-laptop-deployment');
    assert.equal(laptops.workPeriod, 'FUTA');
    assert.doesNotMatch(laptops.details[0], /2017/);
    assert.doesNotMatch(read('docs/case-studies/' + laptops.id + '.md'), /2017/);
    const gradent = projects.find(p => p.id === 'student-records-reconciliation-hub');
    assert.equal(gradent.workType, 'Employer project');
    assert.match(gradent.sourceText, /sample/i);
});
