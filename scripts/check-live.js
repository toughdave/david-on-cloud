#!/usr/bin/env node
// Check a local build with --local, or compare the exact URLs visitors load
// with the reviewed release. No release query is added to stable URLs.
const fs = require('node:fs');
const path = require('node:path');
const { publicImages, retiredImages } = require('./public-images');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file));
const canonical = 'https://davidoncloud.com';
const local = process.argv[2] === '--local';
const site = new URL(local ? canonical : process.argv[2] || canonical);
const version = String(read('VERSION')).trim();
const resume = JSON.parse(read('js/hero.json')).resumePath;
const { legacyPath } = require('./fact-lock.json').resume;
const sections = JSON.parse(read('js/config.json')).settings.sections || {};
const projects = JSON.parse(read('js/projects.json')).projects;
const resources = new Set([
    '/VERSION', '/css/case.css', '/img/branding/night-orbit.svg',
    '/favicon.ico', '/favicon.svg', '/favicon-96x96.png', '/apple-touch-icon.png',
    '/web-app-manifest-192x192.png', '/web-app-manifest-512x512.png',
    '/css/demos.css?v=' + version, '/js/demos.js?v=' + version, '/css/not-found.css?v=' + version,
    '/robots.txt', '/sitemap.xml', '/site.webmanifest', '/admin/cms-config.yml', '/admin/',
    '/llms.txt', '/index.html.md', '/projects.html.md', '/' + legacyPath, '/' + resume.replace(/^\//, '')
]);

// Include fonts and the shipped vendor bundles. Three and Vanta are retired.
for (const folder of ['fonts', 'vendor/feather', 'vendor/aos', 'vendor/decap-cms']) {
    for (const name of fs.readdirSync(path.join(root, 'static', folder))) {
        resources.add('/static/' + folder + '/' + encodeURIComponent(name));
    }
}

// Catch stale uploads as well as accidental copies of private originals.
async function checkRetiredImages() {
    for (const image of retiredImages) {
        if (local) {
            if (fs.existsSync(path.join(root, 'dist', image))) throw Error('Retired image in build: ' + image);
        } else {
            const response = await fetch(new URL('/' + image, site), {
                method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(15000)
            });
            if (response.status !== 404) throw Error('Expected 404 for retired image: ' + image + ' (' + response.status + ')');
        }
    }
}

// Verify responsive, detail, experience and social images, not just the
// project cover URLs. A remote-only check can run without a local dist.
const output = path.join(root, 'dist');
if (local || fs.existsSync(output)) {
    const images = publicImages(output);
    for (const image of images) resources.add('/' + image.split('/').map(encodeURIComponent).join('/'));
    if (local) {
        for (const file of fs.readdirSync(path.join(output, 'img'), { recursive: true, withFileTypes: true })) {
            if (file.isDirectory()) continue;
            const name = path.relative(output, path.join(file.parentPath, file.name)).split(path.sep).join('/');
            if (!file.isFile() || !images.has(name)) throw Error('Unexpected public image: ' + name);
        }
    }
}

// A membership check on the release files alone would miss omitted sitemap entries.
const pages = new Set();
for (const match of String(read('sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const page = new URL(match[1]);
    if (page.origin !== canonical) throw Error('Unexpected sitemap host');
    if (pages.has(page.pathname)) throw Error('Duplicate sitemap URL ' + page.pathname);
    pages.add(page.pathname);
    resources.add(page.pathname);
}
for (const page of ['/', '/projects.html', ...projects.map(p => '/projects/' + p.id + '.html')]) {
    if (!pages.has(page)) throw Error('Missing sitemap URL ' + page);
}
if (pages.has('/404.html')) throw Error('The error page must stay out of the sitemap');

for (const page of ['index.html', 'projects.html']) {
    for (const match of String(read(page)).matchAll(/\b(?:src|href)="\/?((?:css|js)\/[^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)) {
        const route = '/' + match[1];
        if (!route.endsWith('?v=' + version)) throw Error('Missing or stale version on ' + route);
        resources.add(route);
    }
}
for (const name of fs.readdirSync(path.join(root, 'js'))) {
    if (!name.endsWith('.json')) continue;
    const section = path.basename(name, '.json');
    if (['testimonials', 'process'].includes(section) && sections[section] === false) {
        if (local && fs.existsSync(path.join(root, 'dist/js', name))) throw Error('Hidden section copied: ' + name);
        continue;
    }
    resources.add('/js/' + name);
}
for (const project of projects) {
    for (const cover of [project.image, project.thumbnail, project.thumbnailSmall]) {
        if (/^\/?img\//.test(cover)) resources.add('/' + cover.replace(/^\//, ''));
    }
    for (const file of [project.link, project.pdf]) {
        if (/^\/?docs\/.+\.(md|pdf)$/.test(file)) resources.add('/' + file.replace(/^\//, ''));
    }
}

async function compare(route) {
    const target = new URL(route, site);
    if (target.origin !== site.origin) throw Error('Unexpected destination');
    const filename = decodeURIComponent(target.pathname.slice(1)) + (target.pathname.endsWith('/') ? 'index.html' : '');
    const expected = read(filename);
    if (local) {
        if (!read('dist/' + filename).equals(expected)) throw Error(route + ' differs from the reviewed release');
        return;
    }
    const response = await fetch(target, { signal: AbortSignal.timeout(15000), redirect: 'error' });
    if (response.status !== 200) throw Error(route + ' returned ' + response.status);
    const body = Buffer.from(await response.arrayBuffer());
    if (!body.equals(expected)) throw Error(route + ' differs from the reviewed release');
    if (filename.endsWith('.pdf') && !response.headers.get('content-type')?.includes('application/pdf')) {
        throw Error('Unexpected PDF content type for ' + route);
    }
}

// Python's static server has its own 404 body. On production, verify the status
// and actual recovery page reached by a visitor following a broken link.
const production = !local && site.origin === canonical;
async function checkMissingPage() {
    if (!production) return compare('/404.html');
    const missing = new URL('/_portfolio_missing_page_check', site);
    const response = await fetch(missing, { signal: AbortSignal.timeout(15000), redirect: 'error' });
    if (response.status !== 404 || !Buffer.from(await response.arrayBuffer()).equals(read('404.html'))) {
        throw Error('Missing route did not return the reviewed 404 page and status');
    }
}

(async () => {
    const attempts = production ? 20 : 1;
    for (let i = 1; i <= attempts; i++) {
        try {
            await compare('/VERSION');
            const rest = [...resources].filter(route => route !== '/VERSION');
            for (let n = 0; n < rest.length; n += 5) await Promise.all(rest.slice(n, n + 5).map(compare));
            await checkMissingPage();
            await checkRetiredImages();
            console.log('Release ' + version + ' verified at ' + (local ? 'dist/' : site.origin) + '. ' + (resources.size + 1) + ' files matched.');
            return;
        } catch (error) {
            if (i === attempts) throw error;
            console.log('Waiting for release (' + i + '/' + attempts + '). ' + error.message);
            await new Promise(resolve => setTimeout(resolve, 15000));
        }
    }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
