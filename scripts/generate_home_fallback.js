#!/usr/bin/env node
// Keep the initial home page usable without JavaScript. Only the CMS-backed
// fields below are generated. Refuse to silently lose a field on template drift.
const fs = require('node:fs');
const path = require('node:path');
const home = path.resolve(__dirname, '../index.html');

const escape = value => String(value ?? '').replace(/\s+/g, ' ').trim().replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
function href(value) {
    if (!value || /[\s\\]/.test(value) || !/^(?:https:\/\/|#|\/(?!\/)|[a-z0-9_.-]+(?:\/|$))/i.test(value)) {
        throw Error('Invalid public link in the home page content');
    }
    return escape(value);
}
function replaceOne(source, pattern, render) {
    let count = 0;
    const result = source.replace(new RegExp(pattern, 'g'), (...args) => {
        count++;
        return render(...args);
    });
    if (count !== 1) throw Error(`Expected one match for ${pattern}, found ${count} in the home template`);
    return result;
}
// Multi-line collections end at their matching, equally indented closing tag.
// This avoids selecting a closing tag inside a nested card or contact row.
function list(source, tag, className, items) {
    const pattern = new RegExp(`(?:^|\\n)( *)(<${tag} class="${className}">)[\\s\\S]*?\\n\\1</${tag}>`);
    return replaceOne(source, pattern, (_, spaces, open) =>
        '\n' + spaces + open + '\n' + items.join('\n').split('\n').map(line =>
            spaces + '    ' + line).join('\n') + '\n' + spaces + '</' + tag + '>');
}
function text(source, pattern, value) {
    return replaceOne(source, pattern, (_, start, end) => start + escape(value) + end);
}
function anchor(source, css, url, label) {
    const pattern = new RegExp(`(<a [^>]*class="[^"]*\\b${css}\\b[^"]*"[^>]*>)([\\s\\S]*?)</a>`);
    return replaceOne(source, pattern, (_, start, inner) =>
        replaceOne(start, /href="[^"]*"/, () => `href="${href(url)}"`) +
        (label == null ? inner : escape(label)) + '</a>');
}
function location(source, value) {
    const city = value.replace(/\s*\(.*\)\s*/g, '').trim();
    return anchor(source, 'contact-location-text',
        'https://www.google.com/maps/search/' + encodeURIComponent(city + ', Canada'), value);
}

// Keep each orbit preview on the current title and cover of the project it links to.
function previews(source, projects) {
    return source.replace(/<a class="satellite [^>]*>/g, link => {
        const id = link.match(/ href="projects\/([a-z0-9-]+)\.html"/)?.[1];
        const project = projects.find(p => p.id === id && !p.hidden);
        if (!project) throw Error('An orbit icon needs a public project: ' + id);
        const set = (html, name, value) => replaceOne(html, new RegExp(`data-preview-${name}="[^"]*"`),
            () => `data-preview-${name}="${escape(value)}"`);
        return set(set(link, 'title', project.title), 'image', project.thumbnailSmall || project.thumbnail);
    });
}

function intro(source, data, projects) {
    source = previews(source, projects);
    source = text(source, /(<span class="availability-text">).*?(<\/span>)/, data.availabilityText);
    source = text(source, /(<span class="hero-fullname">).*?(<\/span>)/, data.fullName);
    source = replaceOne(source, /(<span id="typing-text"[^>]*data-text=")[^"]*">.*?<\/span>/,
        (_, start) => start + escape(data.title) + '">' + escape(data.title) + '</span>');
    source = text(source, /(<h2[^>]*>).*?(<\/h2>)/, data.subtitle);
    source = text(source, /(<p class="text-lg">).*?(<\/p>)/, data.introText);
    source = replaceOne(source, /<img [^>]*class="hero-portrait-img"[^>]*>/, img =>
        img.replace(/src="[^"]*"/, () => `src="${href(data.profileImage)}"`)
            .replace(/alt="[^"]*"/, () => `alt="${escape(data.fullName)}"`));
    source = replaceOne(source, /<div class="hero-tags">.*?<\/div>/,
        () => `<div class="hero-tags">${(data.heroTags || []).map(tag => `<span>${escape(tag)}</span>`).join('')}</div>`);
    for (const [i, css] of ['sat-c', 'sat-b', 'sat-a'].entries()) {
        if (data.heroTags?.[i]) {
            source = text(source, new RegExp(`(<a class="satellite ${css}"[^>]*>.*?<span>).*?(</span>)`), data.heroTags[i]);
        }
    }
    source = anchor(source, 'hero-primary-btn', data.primaryCTA.href, data.primaryCTA.text);
    source = anchor(source, 'hero-secondary-btn', data.secondaryCTA.href, data.secondaryCTA.text);
    return anchor(source, 'resume-link', data.resumePath);
}

// One dated sentence. An empty text leaves a hidden line, so the template stays valid.
function nowLine(now) {
    if (!now?.text?.trim()) return '<div class="about-now" hidden></div>';
    if (!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(now.month)) throw Error('Write the Now month as YYYY-MM');
    const label = new Date(now.month + '-01T00:00:00Z').toLocaleString('en-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    return `<div class="about-now" hidden data-now="${now.month}"><b>Now</b> <span>${escape(now.text)}</span> <time datetime="${now.month}">${label}</time></div>`;
}

function about(source, data) {
    const [lead, ...rest] = data.professionalSummary.map(p => `<p class="text-gray-600">${escape(p)}</p>`);
    source = list(source, 'div', 'about-lead', [lead]);
    source = list(source, 'div', 'about-rest', rest);
    source = replaceOne(source, /<img class="about-photo"[^>]*>/, img =>
        img.replace(/src="[^"]*"/, () => `src="${escape(storyImage(data.photo))}"`)
            .replace(/alt="[^"]*"/, () => `alt="${escape(data.photoAlt)}"`));
    source = replaceOne(source, /<div class="about-now"[^>]*>.*?<\/div>/, () => nowLine(data.now));
    source = location(source, data.location);
    source = replaceOne(source, /<a href="mailto:[^"]*" class="contact-email-text ml-1">.*?<\/a>/,
        () => `<a href="mailto:${escape(data.email)}" class="contact-email-text ml-1">${escape(data.email)}</a>`);
    source = list(source, 'div', 'space-y-6', data.education.map(e => `<div>
    <h4 class="font-medium">${escape(e.degree)}</h4>
    <p class="text-gray-600">${escape(e.institution)} • ${escape(e.year)}</p>
</div>`));
    return text(source, /(Additional Practical Experience<\/h4>\s*<p[^>]*>).*?(<\/p>)/, data.additionalExperience);
}

const storyOrder = ['anchor', 'outlier', 'pures', 'futa', 'teacher'];

function storyImage(value) {
    if (!/^\/?img\/[\w .+/-]+$/.test(value || '') || value.split('/').includes('..')) {
        throw Error('Use a local image in img/ for experience');
    }
    return '/' + value.replace(/^\//, '');
}

function storyYears(period) {
    const years = period.match(/\d{4}/g);
    if (!years) throw Error('Give each role its years: ' + period);
    const [from, to = from] = years;
    return from === to ? from : `${from}–${to.slice(2)}`;
}

// `beside` is a role held at the same time. It sits in the picture column of this one.
function storyRole(job, projects, beside = null) {
    const { story } = job;
    const id = `role-${story.key}`;
    const { beats, figures = [], storyOutcomes, caseStudy } = story;
    if (!escape(story.headline) || (story.key !== 'outlier' && !escape(story.thread))) {
        throw Error('Incomplete experience story: ' + story.key);
    }
    if (!Array.isArray(beats) || beats.length !== 3 || beats.some(b => !escape(b.label) || !escape(b.text))) {
        throw Error('Each experience story needs three beats: ' + story.key);
    }
    if (!Array.isArray(figures) || figures.length > 3 || figures.some(f => !escape(f.label) || !escape(f.value))) {
        throw Error('Expected up to three figures: ' + story.key);
    }
    if (!Number.isInteger(storyOutcomes) || storyOutcomes < 0 || storyOutcomes > job.outcomes.length) {
        throw Error('Invalid storyOutcomes count: ' + story.key);
    }
    if (caseStudy?.id || caseStudy?.label) {
        if (!/^[a-z0-9-]+$/.test(caseStudy.id || '') || !escape(caseStudy.label) ||
            !projects.some(project => project.id === caseStudy.id && !project.hidden)) {
            throw Error('A case study needs a public project ID and link text: ' + story.key);
        }
    }
    const more = job.outcomes.slice(story.storyOutcomes);
    const metrics = figures.map(f => `<div><dt>${escape(f.label)}</dt><dd>${escape(f.value)}</dd></div>`).join('');
    const nested = story.key === 'outlier';
    const [title, step] = nested ? ['h4', 'h5'] : ['h3', 'h4'];
    return [
        `<article class="story-role" id="${id}" aria-labelledby="${id}-title">`,
        '    <div class="story-text">',
        `        <p class="story-years" aria-hidden="true">${storyYears(job.period)}</p>`,
        `        <${title} class="story-title" id="${id}-title">${escape(job.title)}</${title}>`,
        `        <p class="story-meta">${escape(job.company)} · ${escape(job.location)}<br><b>${escape(job.period)}</b></p>`,
        `        <p class="story-headline">${escape(story.headline)}</p>`,
        '        <ol class="story-beats">',
        ...story.beats.map(b => `            <li><${step}>${escape(b.label)}</${step}><p>${escape(b.text)}</p></li>`),
        '        </ol>',
        more.length && `        <${step} class="story-also">Also in this role</${step}>`,
        more.length && '        <ul class="story-more">',
        ...more.map(o => `            <li>${escape(o)}</li>`),
        more.length && '        </ul>',
        // Phones show the first three points. CSS hides this control elsewhere, so it needs no script.
        more.length > 4 && `        <label class="story-all"><input type="checkbox"> <span>Show all ${more.length} points<span class="sr-only"> for ${escape(job.company)}</span></span></label>`,
        story.caseStudy?.id && `        <a class="story-case" href="projects/${story.caseStudy.id}.html">${escape(story.caseStudy.label)}</a>`,
        '    </div>',
        ...(nested ? [] : [
            '    <div class="story-side">',
            '        <div class="story-art">',
            `            <div class="story-frame"><img src="${escape(storyImage(job.insetImage))}" alt="${escape(story.imageAlt)}" loading="lazy" decoding="async"></div>`,
            metrics && `            <dl class="story-figures">${metrics}</dl>`,
            '        </div>',
            beside && `        <div class="story-beside">\n            <p class="story-thread">${escape(story.thread)}</p>`,
            beside && storyRole(beside, projects).replace(/^/gm, '            '),
            beside && '        </div>',
            '    </div>'
        ]),
        '</article>'
    ].filter(Boolean).join('\n');
}

function experience(source, data, projects) {
    const ordered = storyOrder.map(key => {
        const job = data.entries.find(entry => entry.story?.key === key);
        if (!job) throw Error('Missing experience story: ' + key);
        return job;
    });
    if (data.entries.length !== ordered.length) throw Error('A new role needs its own place in the storyline');
    const [anchor, outlier, ...earlier] = ordered;
    source = text(source, /(<p class="story-intro">).*?(<\/p>)/, data.intro);
    return list(source, 'div', 'story-roles', [
        storyRole(anchor, projects, outlier),
        ...earlier.flatMap(job => [
            `<p class="story-thread">${escape(job.story.thread)}</p>`,
            storyRole(job, projects)
        ])
    ]);
}

function processCards(data) {
    const cards = data.steps.map(step => `<div class="process-card" data-aos="fade-up">
                    <div class="process-icon" aria-hidden="true"><i data-feather="${escape(step.icon)}"></i></div>
                    <h3>${escape(step.title)}</h3>
                    <p>${escape(step.description)}</p>
                    <ul class="process-list">${step.items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>
                </div>`);
    return `<div class="process-grid mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                ${cards.join('\n                ')}
            </div>
            <div class="process-tags mt-10 flex flex-wrap justify-center gap-3" data-aos="fade-up">
                ${(data.tags || []).map(tag => `<span class="process-tag">${escape(tag)}</span>`).join('\n                ')}
            </div>`;
}

function testimonialCards(data) {
    const cards = data.entries.map(t => `<figure class="testimonial-card" data-aos="fade-up">
                    <div class="testimonial-quote">
                        <span class="testimonial-mark" aria-hidden="true">&ldquo;</span>
                        <p class="testimonial-text">${escape(t.quote)}</p>
                    </div>
                    <figcaption class="testimonial-author">
                        <div class="testimonial-avatar" aria-hidden="true">${escape(t.initial)}</div>
                        <div>
                            <div class="testimonial-name">${escape(t.name)}</div>
                            <div class="testimonial-role">${escape(t.role)}</div>
                        </div>
                    </figcaption>
                </figure>`);
    return `<div class="testimonial-grid mt-12 grid md:grid-cols-2 gap-8">
                ${cards.join('\n                ')}
            </div>`;
}

// Ship optional CMS content only after explicit opt-in. Rebuild enabled sections
// from their JSON so toggling either one also works without JavaScript.
function optionalSections(source, data) {
    const blocks = [];
    for (const [id, title, background, cards] of [
        ['process', 'Process & Services', 'bg-white', processCards],
        ['testimonials', 'Testimonials', 'bg-gray-50', testimonialCards]
    ]) {
        const previous = new RegExp(`    <!-- ${title} Section -->\\s*<section id="${id}"[^>]*>[\\s\\S]*?</section>\\s*\\n`);
        source = source.replace(previous, '');
        if (source.includes(`<section id="${id}"`)) throw Error(`Unexpected ${id} section in home template`);
        if (data.config.settings.sections?.[id] !== true) continue;
        const section = data[id];
        if (id === 'testimonials' && !section.entries?.length) {
            throw Error('Add approved testimonials before enabling the section');
        }
        blocks.push(`    <!-- ${title} Section -->
    <section id="${id}" class="snap-section fun-galaxy-section py-20 ${background}">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="section-title-container sticky-section-title text-center mb-16" data-aos="fade-up">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">${escape(section.sectionTitle || title)}</h2>
                <div class="section-title-underline"></div>
            </div>
            <p class="text-gray-600 text-center max-w-3xl mx-auto" data-aos="fade-up">${escape(section.subtitle)}</p>
            ${cards(section)}
        </div>
    </section>`);
    }
    return replaceOne(source, /    <!-- Contact Section -->/, marker => [...blocks, marker].join('\n\n'));
}

function contact(source, data) {
    source = text(source, /(<h3 class="text-2xl[^"]*">).*?(<\/h3>)/, data.heading);
    source = text(source, /(<p class="text-gray-600 mb-8">).*?(<\/p>)/, data.subtitle);
    source = location(source, data.location);
    source = list(source, 'div', 'contact-email-block', data.emails.map((email, i) => `<div class="contact-email-line${i ? ' contact-email-line--secondary' : ''}">
    <span class="contact-email-label">${escape(email.label)}</span>
    <a href="mailto:${escape(email.address)}" class="contact-email-text">${escape(email.address)}</a>
</div>`));
    source = list(source, 'div', 'contact-socials', data.socialLinks.map(s => `<a href="${href(s.url)}" class="contact-social-btn" data-umami-event="outbound-${escape(s.platform)}" data-umami-event-from="contact" aria-label="${escape(s.label)}" target="_blank" rel="noopener noreferrer">
    <i data-feather="${escape(s.platform)}" class="text-gray-700"></i>
</a>`));
    if (!/^https:\/\/formspree\.io\/f\/[\w-]+$/.test(data.formAction)) throw Error('Invalid contact form route');
    return replaceOne(source, /(<form [^>]*id="contactForm"[^>]*action=")[^"]*"/,
        (_, start) => start + data.formAction + '"');
}

// The case links work before hydration, if scripts are blocked or if JSON fails.
function renderDirectory(source, projects, featured) {
    const visible = projects.filter(p => !p.hidden && (!featured || p.featured));
    const rank = featured ? 'featuredOrder' : 'galleryOrder';
    visible.sort((a, b) => (a[rank] || Infinity) - (b[rank] || Infinity)
        || (featured ? 0 : Date.parse(b.posted) - Date.parse(a.posted)));
    return list(source, 'ul', 'case-directory', visible.map(p => {
        if (!/^[a-z0-9-]+$/.test(p.id)) throw Error('Invalid project ID');
        return `<li><a href="projects/${p.id}.html">${escape(p.title)}</a><p>${escape(p.mobileSummary || p.summary)}</p></li>`;
    }));
}

function render(source, data) {
    for (const [id, name, populate] of [
        ['intro', 'hero', intro], ['about', 'about', about],
        ['experience', 'experience', experience], ['contact', 'contact', contact]
    ]) {
        const pattern = new RegExp(`<section id\\s*=\\s*"${id}"[\\s\\S]*?</section>`);
        source = replaceOne(source, pattern, block => {
            if (data[name].sectionTitle) block = text(block, /(<h2[^>]*>).*?(<\/h2>)/, data[name].sectionTitle);
            return populate(block, data[name], data.projects.projects);
        });
    }
    source = optionalSections(source, data);
    source = renderDirectory(source, data.projects.projects, true);
    const samples = data['script-library'];
    source = replaceOne(source, /<section id="script-library"[\s\S]*?<\/section>/, block => {
        block = text(block, /(<h2[^>]*>).*?(<\/h2>)/, samples.sectionTitle);
        block = text(block, /(<p class="scripts-library-subtitle[^>]*>).*?(<\/p>)/, samples.subtitle);
        return list(block, 'ul', 'script-directory', samples.entries.map(item =>
            `<li><a href="${href(item.sampleUrl)}">${escape(item.title)}</a><p>${escape(item.summary)}</p></li>`));
    });
    return list(source, 'ul', 'impact-fallback', data.about.impact.map(m =>
        `<li><strong>${escape(m.value)}</strong> ${escape(m.label)} · ${escape(m.context)}</li>`));
}

function readContent() {
    return Object.fromEntries(['hero', 'about', 'experience', 'contact', 'config', 'process', 'testimonials', 'projects', 'script-library'].map(name =>
        [name, JSON.parse(fs.readFileSync(path.resolve(__dirname, '../js/' + name + '.json'), 'utf8'))]));
}

if (require.main === module) {
    const current = fs.readFileSync(home, 'utf8');
    const data = readContent();
    const updated = render(current, data);
    const gallery = path.resolve(__dirname, '../projects.html');
    const before = fs.readFileSync(gallery, 'utf8');
    const after = renderDirectory(anchor(before, 'resume-link', data.hero.resumePath), data.projects.projects, false);
    if (before !== after) fs.writeFileSync(gallery, after, 'utf8');
    if (current !== updated) fs.writeFileSync(home, updated, 'utf8');
    console.log('Home page fallback synchronized with CMS content.');
}
module.exports = { render, renderDirectory, readContent };
