const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readContent, render } = require('../scripts/generate_home_fallback.js');
const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('the initial page matches CMS content before scripts run', () => {
    const data = readContent();
    assert.ok(render(page, data) === page, 'Run node scripts/generate_home_fallback.js');
    assert.equal((page.match(/class="experience-title"/g) || []).length, data.experience.entries.length);
    assert.doesNotMatch(page, /class="experience-log"/);
});

test('a CMS-only edit updates the correct fields without rewriting the rest of the page', () => {
    const data = readContent();
    data.hero.primaryCTA = {text: 'Check & review', href: '#about'};
    data.hero.introText = 'Multiple\nlines';
    delete data.experience.entries.at(-1).insetImage;
    data.about.professionalSummary = ['Compare $1 & $2', 'Then review <records>.'];
    data.about.education.push({ degree: 'Practice <sample>', institution: 'Example', year: '2030' });
    data.experience.entries.at(-1).outcomes = ['Check <records> and test $& handling.'];
    data.contact.emails.push({label: 'Extra', address: 'review@example.org'});
    const after = render(page, data);
    assert.match(after, /href="#about">Check &amp; review<\/a>/);
    assert.ok(after.includes('Multiple lines'));
    assert.ok(after.includes('background-image: none;'));
    assert.ok(after.includes('Compare $1 &amp; $2'));
    assert.ok(after.includes('Then review &lt;records&gt;.'));
    assert.ok(after.includes('Practice &lt;sample&gt;'));
    assert.ok(after.includes('Check &lt;records&gt; and test $&amp; handling.'));
    assert.ok(after.includes('href="mailto:review@example.org"'));
    assert.equal(after.slice(after.indexOf('<footer')), page.slice(page.indexOf('<footer')));
    assert.ok(render(after, data) === after);
});

test('a broken home template or invalid target stops generation', () => {
    const data = readContent();
    assert.throws(() => render(page.replace('class="impact-fallback"', ''), data), /Expected one match/);
    data.hero.primaryCTA.href = 'invalid:route';
    assert.throws(() => render(page, data), /Invalid public link/);
});

test('the hosting build gates generated content on the fact lock before making the output', () => {
    const config = require('../vercel.json');
    assert.equal(config.buildCommand, 'npm run build:vercel');
    assert.ok(config.buildCommand.length <= 256, 'Vercel limits buildCommand to 256 characters');
    const steps = require('../package.json').scripts['build:vercel'].split(' && ');
    const audit = steps.indexOf('node scripts/audit.js --web');
    assert.ok(audit > 0);
    for (const generator of ['generate_home_fallback', 'generate_project_pages', 'generate_llm_docs']) {
        assert.ok(steps.slice(0, audit).includes('node scripts/' + generator + '.js'));
    }
    assert.ok(steps.indexOf('node scripts/build.js') > audit);
    assert.equal(steps.at(-1), 'node scripts/check-live.js --local');
    const csp = config.headers.flatMap(h => h.headers).find(h => h.key === 'Content-Security-Policy').value;
    assert.match(csp, /frame-src 'none';/);
    assert.doesNotMatch(csp, /google\.com/);
});

test('CMS defaults opt into dark mode and keep optional content and effects off', () => {
    const yaml = fs.readFileSync(path.join(__dirname, '..', 'admin', 'cms-config.yml'), 'utf8');
    for (const [key, value] of Object.entries({
        defaultTheme: 'dark', defaultFunMode: false, process: false, testimonials: false
    })) {
        assert.match(yaml, new RegExp(`name: "${key}", [^\\n]*default: ${JSON.stringify(value)}[,}]`));
    }
});

test('an empty testimonial list cannot produce a blank public section', () => {
    const data = readContent();
    data.config.settings.sections.testimonials = true;
    data.testimonials.entries = [];
    assert.throws(() => render(page, data), /approved testimonials/);
});

test('optional CMS sections can be turned on and off independently, including without JavaScript', () => {
    const data = readContent();
    const settings = data.config.settings.sections;
    data.process.steps[0].title = 'Investigate <sample>';
    data.testimonials = {
        subtitle: 'Reader feedback',
        entries: [{ quote: 'Review & verify', name: 'Test Reader', initial: 'T', role: 'Reviewer' }]
    };
    let result = page;
    for (const [process, testimonials] of [[true, true], [true, false], [false, true], [false, false]]) {
        Object.assign(settings, { process, testimonials });
        result = render(result, data);
        assert.equal(result.includes('<section id="process"'), process);
        assert.equal(result.includes('<section id="testimonials"'), testimonials);
        assert.equal(result.includes('Investigate &lt;sample&gt;'), process);
        assert.equal(result.includes('Review &amp; verify'), testimonials);
        assert.equal(result.includes(data.process.subtitle), process);
        assert.equal(result.includes(data.testimonials.subtitle), testimonials);
        assert.doesNotMatch(result, /<section id="(?:process|testimonials)"[^>]*display: none/);
        assert.ok(result === render(result, data));
    }
    delete settings.process;
    delete settings.testimonials;
    assert.ok(result === render(page, data));
});

test('experience backgrounds resolve from the web root in HTML and external CSS', () => {
    const data = readContent();
    const job = data.experience.entries[0];
    job.backgroundImage = 'img/jobs/Class room.webp';
    job.insetImage = '/img/jobs/portrait.webp';
    const result = render(page, data);
    assert.ok(result.includes("--experience-image: url('/img/jobs/Class room.webp')"));
    assert.ok(result.includes("--experience-inset-image: url('/img/jobs/portrait.webp')"));
    assert.ok(result.includes("background-image: url('/img/jobs/portrait.webp')"));
    job.backgroundImage = 'img/../private.png';
    assert.throws(() => render(page, data), /local image/);
});

test('case and script directories remain usable before JavaScript and exclude hidden work', () => {
    const data = readContent();
    const { renderDirectory } = require('../scripts/generate_home_fallback.js');
    const gallery = fs.readFileSync(path.join(__dirname, '..', 'projects.html'), 'utf8');
    const styles = fs.readFileSync(path.join(__dirname, '..', 'css/gallery.css'), 'utf8');
    assert.match(styles, /html:not\(\.aos-ready\) #main-content \[data-aos\][^{]*\{[^}]*opacity: 1 !important/);
    assert.equal(renderDirectory(gallery, data.projects.projects, false), gallery);
    for (const project of data.projects.projects) {
        const link = `<li><a href="projects/${project.id}.html"`;
        assert.equal(gallery.includes(link), !project.hidden, project.id);
        assert.equal(page.includes(link), Boolean(!project.hidden && project.featured), project.id);
    }
    for (const example of data['script-library'].entries) assert.ok(page.includes(example.sampleUrl));
    assert.doesNotMatch(page + gallery, /Loading (?:featured projects|projects|script library)|Message sent!|https:\/\/x\.com\/toughdave/);
    const sample = data.projects.projects.find(p => p.featured && !p.hidden);
    sample.hidden = true;
    assert.ok(!render(page, data).includes('<li><a href="projects/' + sample.id + '.html"'));
    sample.hidden = false;
    sample.id = '../access';
    assert.throws(() => render(page, data), /Invalid project ID/);
});
