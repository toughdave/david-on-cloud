const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file),'utf8');
const projects = JSON.parse(read('js/projects.json')).projects;

test('case notes match the case ID, title, summary and context in the CMS', () => {
    for (const p of projects.filter(p => p.link.endsWith('.md'))) {
        const notes = read(p.link).replaceAll('\r\n','\n');
        assert.equal(notes.split('\n')[0], '# ' + p.title, p.id);
        assert.ok(notes.includes(p.summary), p.id);
        const asDetails = notes.replace(/^## (.+)\n/gm, '$1: ');
        assert.match(notes, /^## A closer look\n\S/m, p.id);
        for (const line of p.details) {
            assert.ok(asDetails.includes(line), p.id);
        }
        if (p.sourceUrl) assert.ok(notes.includes(p.sourceUrl), p.id);
    }
});
