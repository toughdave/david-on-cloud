// Collect literal site image URLs from the files selected for publication.
// Generated HTML can reference different sizes from the CMS JSON, and CSS
// and social metadata include assets that do not appear in the CMS at all.
const fs = require('node:fs');
const path = require('node:path');

// Private originals only belong in the separate recovery archive.
// David chose to publish the classroom photo again, so its web copy is allowed. The
// full-size file stays out because it still carries private photo metadata.
const retiredImages = [
    'img/projects/web/Booking-Conflict-Prevention.jpg',
    'img/projects/web/Booking-Conflict-Prevention-web.webp',
    'img/experience/Teaching-Students-Anambra.jpg'
];

function publicImages(directory) {
    const images = new Set();
    const url = /(?:^|["'`(,\s])(?:https?:\/\/(?:www\.)?davidoncloud\.com\/|\/|(?:\.\.?\/)*)(img\/[^"<>?#\r\n]+?\.(?:avif|gif|ico|jpe?g|png|svg|webp))(?=[?#,\s"'`)\]]|$)/gi;
    for (const file of fs.readdirSync(directory, { recursive: true, withFileTypes: true })) {
        if (!file.isFile() || !/\.(?:html|css|js|json|webmanifest|md)$/i.test(file.name)) continue;
        const text = fs.readFileSync(path.join(file.parentPath, file.name), 'utf8');
        for (const [, match] of text.replaceAll('&#39;', "'").matchAll(url)) {
            const image = decodeURIComponent(match.replaceAll('&amp;', '&'));
            if (image.includes('\\') || image.split('/').some(part => !part || part === '.' || part === '..')) {
                throw Error('Invalid image path: ' + image);
            }
            images.add(image);
        }
    }
    return images;
}

module.exports = { publicImages, retiredImages };
