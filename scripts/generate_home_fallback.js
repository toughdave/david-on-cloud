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
function image(value) {
    if (!value) return 'none';
    if (!/^\/?img\/[\w .+/-]+$/.test(value) || value.split('/').includes('..')) throw Error('Use a local image in img/ for experience');
    // CSS resolves custom-property URLs from the consuming stylesheet under css/.
    return "url('/" + value.replace(/^\//, '') + "')";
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

function intro(source, data) {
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

function about(source, data) {
    source = replaceOne(source, /(<h3[^>]*>Professional Summary<\/h3>)[\s\S]*?(\n *<div class="flex flex-wrap gap-4">)/,
        (_, start, end) => start + data.professionalSummary.map((p, i, all) =>
            `\n                    <p class="text-gray-600 mb-${i + 1 === all.length ? 6 : 4}">${escape(p)}</p>`).join('') + end);
    source = location(source, data.location);
    source = replaceOne(source, /<a href="mailto:[^"]*" class="contact-email-text ml-1">.*?<\/a>/,
        () => `<a href="mailto:${escape(data.email)}" class="contact-email-text ml-1">${escape(data.email)}</a>`);
    source = list(source, 'div', 'space-y-6', data.education.map(e => `<div>
    <h4 class="font-medium">${escape(e.degree)}</h4>
    <p class="text-gray-600">${escape(e.institution)} • ${escape(e.year)}</p>
</div>`));
    return text(source, /(Additional Practical Experience<\/h4>\s*<p[^>]*>).*?(<\/p>)/, data.additionalExperience);
}

function experience(source, data) {
    return list(source, 'div', 'space-y-8', data.entries.map(job => `<div class="experience-item relative">
    <div class="experience-card" style="--experience-image: ${image(job.backgroundImage)}; --experience-inset-image: ${image(job.insetImage)};">
        <div class="experience-card-content">
            <div>
                <h3 class="experience-title">${escape(job.title)}</h3>
                <p class="experience-meta">${escape(job.company)} - ${escape(job.location)} • ${escape(job.period)}</p>
                <p class="experience-summary"><span class="experience-summary-title">Focus:</span> ${escape(job.focus)}</p>
                <p class="experience-bullet-title">Key outcomes</p>
                <ul class="experience-list">
                    ${job.outcomes.map(o => `<li>${escape(o)}</li>`).join('\n                    ')}
                </ul>
            </div>
        </div>
        <div class="experience-inset" aria-hidden="true" style="background-image: ${image(job.insetImage)};"></div>
    </div>
</div>`));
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
            return populate(block, data[name]);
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
