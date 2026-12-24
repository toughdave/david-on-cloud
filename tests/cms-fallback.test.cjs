const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readContent, render } = require('../scripts/generate_home_fallback.js');
const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('initial section order matches navigation before CMS requests finish', () => {
    const ids = { hero: 'intro', scriptLibrary: 'script-library' };
    const { sectionOrder, sections } = readContent().config.settings;
    const expected = sectionOrder.filter(key => sections[key] !== false).map(key => ids[key] || key);
    const initial = [...page.matchAll(/<section id\s*=\s*"([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(initial.filter(id => expected.includes(id)), expected);
});

test('the initial page matches CMS content before scripts run', () => {
    const data = readContent();
    assert.ok(render(page, data) === page, 'Run node scripts/generate_home_fallback.js');
    assert.equal((page.match(/class="story-role"/g) || []).length, data.experience.entries.length);
    assert.doesNotMatch(page, /class="experience-log"/);
});

test('a CMS-only edit updates the correct fields without rewriting the rest of the page', () => {
    const data = readContent();
    data.hero.primaryCTA = {text: 'Check & review', href: '#about'};
    data.hero.introText = 'Multiple\nlines';
    const pures = data.experience.entries.find(job => job.story.key === 'pures');
    pures.story.headline = 'A <lab> & more';
    data.about.professionalSummary = ['Compare $1 & $2', 'Then review <records>.'];
    data.about.education.push({ degree: 'Practice <sample>', institution: 'Example', year: '2030' });
    pures.outcomes.push('Check <records> and test $& handling.');
    data.contact.emails.push({label: 'Extra', address: 'review@example.org'});
    const after = render(page, data);
    assert.match(after, /href="#about">Check &amp; review<\/a>/);
    assert.ok(after.includes('Multiple lines'));
    assert.ok(after.includes('A &lt;lab&gt; &amp; more'));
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

test('experience images resolve from the web root and cannot escape img/', () => {
    const data = readContent();
    const job = data.experience.entries.find(entry => entry.story.key === 'anchor');
    for (const value of ['img/jobs/Class room.webp', '/img/jobs/Class room.webp']) {
        job.insetImage = value;
        assert.ok(render(page, data).includes('<div class="story-frame"><img src="/img/jobs/Class room.webp"'));
    }
    for (const value of ['img/../private.png', '', 'https://example.org/photo.png']) {
        job.insetImage = value;
        assert.throws(() => render(page, data), /local image/);
    }
});

test('every role and remaining outcome is easy to find without opening a control', () => {
    const data = readContent();
    const story = page.split('<section id="experience"')[1].split('</section>')[0];
    assert.doesNotMatch(story, /<button|<details|<article[^>]+ hidden|story-(?:steps|stops|map)\b/);
    assert.ok(story.includes('class="story-now" href="#contact"'));
    assert.ok(story.indexOf('class="story-beside"') < story.indexOf('id="role-outlier"'));
    assert.equal(story.split('class="story-frame"').length - 1, 4);
    assert.ok(story.includes('Same-day results at the Centre'));
    data.experience.entries.reverse();
    assert.ok(render(page, data) === page, 'CMS order must not separate overlapping roles');
    const roles = page.split('<article class="story-role" id="role-').slice(1);
    assert.deepEqual(roles.map(role => role.split('"')[0]), ['anchor', 'outlier', 'pures', 'futa', 'teacher']);
    for (const job of data.experience.entries) {
        const { story, outcomes } = job;
        const article = roles.find(role => role.startsWith(story.key)).split('</article>')[0];
        assert.equal(article.split(/<li><h[45]>/).length - 1, 3);
        const years = job.period.match(/\d{4}/g);
        const range = years[1] && years[1] !== years[0] ? years[0] + '–' + years[1].slice(-2) : years[0];
        assert.ok(article.includes('>' + range + '</p>'));
        if (story.key === 'outlier') assert.doesNotMatch(article, /<img /);
        const extra = article.split('<ul class="story-more">')[1] || '';
        assert.equal(extra.split('<li>').length - 1 + story.storyOutcomes, outcomes.length);
        for (const outcome of outcomes.slice(story.storyOutcomes)) {
            assert.ok(extra.includes(outcome.replaceAll('&', '&amp;')), story.key);
        }
        if (story.caseStudy) {
            assert.ok(data.projects.projects.some(p => !p.hidden && p.id === story.caseStudy.id));
            assert.ok(article.includes('href="projects/' + story.caseStudy.id + '.html"'));
        } else assert.ok(!article.includes('class="story-case"'));
    }
});

test('incomplete roles, invalid counts and unavailable case studies stop generation', () => {
    const data = readContent();
    const entries = data.experience.entries;
    entries.push(entries[0]);
    assert.throws(() => render(page, data), /own place/);
    entries.pop();
    const job = entries.find(entry => entry.story.key === 'anchor');
    const original = job.story;
    const check = (patch, error) => {
        job.story = { ...original, ...patch };
        assert.throws(() => render(page, data), error);
    };
    for (const key of ['new', 'futa']) check({ key }, /Missing experience story/);
    check({ beats: original.beats.slice(1) }, /three beats/);
    check({ figures: [...original.figures, ...original.figures] }, /three figures/);
    for (const storyOutcomes of [-1, 1.5, job.outcomes.length + 1]) check({ storyOutcomes }, /storyOutcomes/);
    check({ caseStudy: { id: 'unknown', label: 'Example' } }, /public project/);
    data.projects.projects.find(p => p.id === original.caseStudy.id).hidden = true;
    check({}, /public project/);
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
    assert.ok(!renderDirectory(page, data.projects.projects, true).includes('<li><a href="projects/' + sample.id + '.html"'));
    sample.hidden = false;
    sample.id = '../access';
    assert.throws(() => renderDirectory(page, data.projects.projects, true), /Invalid project ID/);
});
