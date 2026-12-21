#!/usr/bin/env node
// Copy only public site files; never copy the repository into its own output.
const fs = require('node:fs');
const path = require('node:path');
const { publicImages, retiredImages } = require('./public-images');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const sections = require('../js/config.json').settings.sections || {};
const entries = [
    '404.html', 'index.html', 'projects.html', 'index.html.md', 'projects.html.md',
    'VERSION', 'robots.txt', 'sitemap.xml', 'site.webmanifest',
    'favicon.ico', 'favicon.svg', 'favicon-96x96.png', 'apple-touch-icon.png',
    'web-app-manifest-192x192.png', 'web-app-manifest-512x512.png',
    'llms.txt', 'css', 'js', 'static', 'docs', 'admin', 'projects'
];
// Keep retired dependencies and private images out of the public output.
const excluded = new Set([
    'static/vendor/three', 'static/vendor/vanta',
    ...retiredImages
].map(file => path.join(root, file)));
if (output !== path.join(root, 'dist')) throw new Error('Invalid build output path');
if (fs.existsSync(path.join(root, 'llms-full.txt'))) entries.push('llms-full.txt');
for (const entry of entries) {
    if (!fs.existsSync(path.join(root, entry))) throw Error('Missing public build input: ' + entry);
}
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const entry of entries) {
    const source = path.join(root, entry);
    fs.cpSync(source, path.join(output, entry), {
        recursive: true,
        filter: file => !excluded.has(file) && !file.endsWith(':Zone.Identifier') && !file.endsWith('/tailwind.css')
            && !(sections.testimonials !== true && path.basename(file) === 'testimonials.json')
            && !(sections.process !== true && path.basename(file) === 'process.json')
    });
}
// Only copy requested assets, including dark and small variants.
for (const image of publicImages(output)) {
    const source = path.join(root, image);
    if (excluded.has(source) || fs.realpathSync(source) !== source) {
        throw Error('Cannot publish this image: ' + image);
    }
    fs.cpSync(source, path.join(output, image));
}
console.log('Public site built in dist/.');
