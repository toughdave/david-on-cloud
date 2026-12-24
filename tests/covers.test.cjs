const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const root = path.join(__dirname, '..');
const parts = require('../js/cover-parts.json');
const projects = require('../js/projects.json').projects.filter(p => !p.hidden);
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const nameOf = file => path.basename(file).replace(/-web\.webp$/, '');

function load(extra = {}) {
    const context = {
        window: {}, URL, Path2D: class {}, matchMedia: () => ({ matches: false }), fetch: async () => ({ ok: false }),
        document: {
            createElement: () => ({ getContext: () => ({}) }), getElementById: () => null,
            currentScript: { src: 'https://example.test/js/covers.js?v=1' }
        }, ...extra
    };
    vm.runInNewContext(read('js/covers.js'), context);
    return context.window.coverMotion;
}

test('every animated cover has motion, and every project without layers is reported', t => {
    const { covers } = load();
    for (const name of Object.keys(parts)) assert.ok(covers[name], 'motion for ' + name);
    // A cover replaced in the CMS may stay still, so this must not stop a release.
    for (const p of projects) {
        if (!parts[nameOf(p.thumbnail || p.image)]) t.diagnostic('Still cover: ' + p.id);
    }
});

test('layers were cut from the current pictures', () => {
    const hash = file => createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
    for (const [name, { src, cover, sha256 }] of Object.entries(parts)) {
        assert.equal(hash(cover), sha256, name);
        const [file, version] = src.slice(1).split('?v=');
        assert.ok(hash(file).startsWith(version), 'cache key of ' + name);
    }
});

test('each motion only asks for parts that exist and stays finite throughout', () => {
    for (const [name, [length, draw]] of Object.entries(load().covers)) {
        if (!parts[name]) continue;
        assert.ok(length >= 1500 && length <= 3000, name + ' length');
        const numbers = value => {
            if (typeof value === 'number') assert.ok(Number.isFinite(value), name);
            else if (value && typeof value === 'object') Object.values(value).forEach(numbers);
        };
        const used = new Set();
        const use = (part, ...rest) => {
            assert.ok(parts[name].parts[part], name + ' has no part ' + part);
            used.add(part);
            numbers(rest);
        };
        const ctx = new Proxy({}, { get: () => (...args) => numbers(args), set: () => true });
        const g = {
            ctx, part: use, write: use, flow: use, pulse() {}, ripple() {},
            inside: (_, paint) => paint(),
            bend(part, shift) { use(part); for (let y = 0; y <= 400; y += 50) numbers(shift(y)); }
        };
        for (let t = 0; t < length; t += 10) draw(g, t);
        for (const part of Object.keys(parts[name].parts)) {
            if (!['plate', 'rest'].includes(part)) assert.ok(used.has(part), name + ' never moves ' + part);
        }
    }
});
