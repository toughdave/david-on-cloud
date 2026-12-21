// Render the portfolio collections from the same data used by the CMS.
(() => {
    'use strict';
    const encode = value => String(value ?? '').replace(/[&<>"']/g, ch =>
        ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', '\'':'&#39;'})[ch]);
    const icon = name => (Object.hasOwn(window.feather?.icons || {}, name)
        ? window.feather.icons[name].toSvg({'aria-hidden':'true', focusable:'false'}) : '');
    const accent = i => 'tone-' + (i % 6);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const heading = (section, data) => {
        if (data.sectionTitle) section.querySelector('h2').textContent = data.sectionTitle;
        const subtitle = section.querySelector('[class*="-subtitle"]');
        if (subtitle) subtitle.textContent = data.subtitle || '';
    };

    // One tab stop per collection. Follow the selected item across wraparound,
    // and keep the keyboard and pointer experience consistent.
    function tabs(host, name, entries, buttons, content, vertical = false) {
        const id = host.id;
        host.innerHTML = `<div role="tablist" class="switch-list" aria-label="${encode(name)}"
            aria-orientation="${vertical ? 'vertical' : 'horizontal'}">
            ${entries.map((entry, i) => `<button class="switch-tab ${accent(i)}" role="tab" type="button"
                id="${id}-tab-${i}" aria-controls="${id}-panel-${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${buttons(entry, i)}</button>`).join('')}
            </div>
            <div class="switch-content">
            ${entries.map((entry, i) => `<div role="tabpanel" tabindex="0" id="${id}-panel-${i}" class="switch-panel ${accent(i)}"
                aria-labelledby="${id}-tab-${i}" ${i ? 'hidden' : ''}>${content(entry, i)}</div>`).join('')}
            </div>`;
        const list = host.querySelector('[role="tablist"]');
        const controls = [...list.children];
        const panels = host.querySelectorAll('[role="tabpanel"]');
        function choose(i, focus = false) {
            controls.forEach((button, j) => {
                button.tabIndex = i === j ? 0 : -1;
                button.setAttribute('aria-selected', i === j);
                panels[j].hidden = i !== j;
            });
            if (focus) {
                controls[i].focus({preventScroll: true});
                const rect = controls[i].getBoundingClientRect();
                if (rect.top < 84 || rect.bottom > innerHeight - 54) {
                    controls[i].scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'});
                }
            }
            if (list.scrollWidth > list.clientWidth) list.scrollTo({
                left: controls[i].offsetLeft - (list.clientWidth - controls[i].offsetWidth) / 2,
                behavior: reduced.matches ? 'instant' : 'smooth'
            });
        }
        controls.forEach((button, i) => {
            button.addEventListener('click', () => choose(i));
            button.addEventListener('keydown', event => {
                let index = {Home: 0, End: controls.length - 1, ArrowLeft: i - 1, ArrowRight: i + 1}[event.key];
                if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                    const step = event.key === 'ArrowUp' ? -1 : 1;
                    if (vertical) index = i + step;
                    if (id === 'impactExplorer') {
                        // A five-card grid wraps 3+2 or 2+2+1. Follow the visible
                        // rows instead of CSS tracks, which can span several cells.
                        const rows = [...new Set(controls.map(el => el.offsetTop))];
                        if (rows.length < 2) return;
                        const row = (rows.indexOf(button.offsetTop) + step + rows.length) % rows.length;
                        const centre = el => el.offsetLeft + el.offsetWidth / 2;
                        const distance = el => Math.abs(centre(button) - centre(el));
                        const adjacent = controls.filter(el => el.offsetTop === rows[row]);
                        index = controls.indexOf(adjacent.reduce((a,b) => distance(a) <= distance(b) ? a : b));
                    }
                }
                if (index === undefined) return;
                event.preventDefault();
                choose((index + controls.length) % controls.length, true);
            });
        });
        return choose;
    }

    function impactBoard(items) {
        const host = document.getElementById('impactExplorer');
        if (!host || !items?.length) return;
        host.className = 'impact-board';
        const cue = document.createElement('p');
        cue.className = 'metric-cue';
        cue.textContent = 'Select a result to see how I got there.';
        host.before(cue);
        tabs(host, 'Work in numbers', items,
            item => `<span class="metric-top"><strong>${encode(item.value)}</strong>${icon(item.icon)}</span>
                <span class="metric-name">${encode(item.label)}</span>
                <small>${encode(item.context)}</small>`,
            item => `<div class="metric-art" aria-hidden="true"><span></span><span></span>${icon(item.icon)}</div>
                <h4>${encode(item.label)}</h4><p>${encode(item.story)}</p>
                ${/^[a-z0-9-]+$/.test(item.caseId) ? `<a class="detail-link" href="projects/${item.caseId}.html${['details', 'impact', 'case-study'].includes(item.caseSection) ? '#' + item.caseSection : ''}">${encode(item.linkText)} ${icon('arrow-up-right')}</a>` : ''}`);
    }

    // Two CMS collections share a directory. Match by title, so reordering
    // either list or adding an unmatched group still shows every entry.
    function skillsBoard(skills, tools) {
        const host = document.getElementById('skillBrowser');
        if (!host) return;
        const index = new Map();
        function include(data, kind) {
            for (const category of data?.categories || []) {
                const key = category.title.trim().toLowerCase();
                if (!index.has(key)) index.set(key, {
                    title: category.title, icon: category.icon, skills: [], tools: []
                });
                index.get(key)[kind].push(...category.items);
            }
        }
        include(skills, 'skills');
        include(tools, 'tools');
        const groups = [...index.values()];
        if (!groups.length) return;
        heading(host.closest('section'), skills || tools);
        const examples = groups.flatMap(group => group.tools);
        const shortcuts = examples.filter(item => item.shortcut);
        // Draw once per visit. The selected example and directory search are independent.
        const initial = shortcuts.length ? shortcuts[Math.floor(Math.random() * shortcuts.length)] : null;
        const shortcutMarkup = item => {
            const i = groups.findIndex(group => group.tools.includes(item));
            return `<button class="${accent(i)}" type="button" aria-controls="toolExample" aria-pressed="${item === initial}">
                ${icon(groups[i].icon)}${encode(item.shortcut)}</button>`;
        };
        const plural = (n, singular) => n + ' ' + singular + (n === 1 ? '' : 's');
        const normal = value => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

        function groupMarkup(group, i) {
            const names = new Set(group.tools.map(item => normal(item.name)));
            const chips = group.skills.filter(skill => !names.has(normal(skill)));
            return `<details class="skill-group ${accent(i)}">
                <summary><span class="area-icon">${icon(group.icon)}</span>
                    <span class="skill-label">${encode(group.title)}</span>
                    <span class="group-size"></span>${icon('chevron-down')}</summary>
                <div class="skill-body">
                    <ul>${chips.map(label => `<li>${encode(label)}</li>`).join('')}</ul>
                    <dl>${group.tools.map(item => `<div><dt>${encode(item.name)}</dt><dd>${encode(item.usage)}</dd></div>`).join('')}</dl>
                </div>
            </details>`;
        }
        // Stable columns prevent opening one group from moving its neighbours.
        const stacks = [];
        const perColumn = Math.ceil(groups.length / 3);
        for (let i = 0; i < groups.length; i += perColumn) {
            stacks.push(groups.slice(i, i + perColumn).map((group,j) => groupMarkup(group, i+j)).join(''));
        }
        host.className = 'skill-browser';
        host.innerHTML = `${shortcuts.length ? `<div class="tool-overview">
            <div class="tool-intro"><strong>${encode(tools.sectionTitle || 'Tools I use')}</strong>
                <span>${encode(tools.subtitle)}</span></div>
            <div class="tool-shortcuts" role="group" aria-label="Tool examples">${shortcuts.map(shortcutMarkup).join('')}</div>
            <div class="tool-example" id="toolExample" role="status" aria-atomic="true">
                ${icon('check-circle')}
                <div><strong>${encode(initial.name)}</strong> <span>${encode(initial.usage)}</span></div>
            </div></div>` : ''}
            <div class="skill-controls">
                <label class="skill-search">${icon('search')}<input id="skill-search" type="search" placeholder="Find a skill or tool" aria-label="Search skills and tools" aria-controls="skillGroups" autocomplete="off"></label>
                <span class="skill-total" role="status"></span>
                <button type="button" class="group-switch" aria-controls="skillGroups">Expand all</button>
            </div>
            <div id="skillGroups" class="skill-groups">${stacks.map(stack =>
        `<div class="skill-stack">${stack}</div>`).join('')}</div>`;

        const input = host.querySelector('input');
        // A gallery link may arrive before this CMS-backed field exists.
        if (location.hash === '#skill-search' && document.activeElement === document.body) {
            input.focus({preventScroll: true});
        }
        const details = [...host.querySelectorAll('details')];
        const columns = [...host.querySelectorAll('.skill-stack')];
        const buttons = [...host.querySelectorAll('.tool-shortcuts button')];
        const total = host.querySelector('.skill-total');
        const toggle = host.querySelector('.group-switch');
        const visible = () => details.filter(group => !group.hidden);
        let saved;

        const example = host.querySelector('.tool-example');
        buttons.forEach((button,i) => button.addEventListener('click', () => {
            if (button.getAttribute('aria-pressed') === 'true') return;
            buttons.forEach(other => other.setAttribute('aria-pressed', other === button));
            example.querySelector('strong').textContent = shortcuts[i].name;
            example.querySelector('span').textContent = shortcuts[i].usage;
            // Only a deliberate choice may move the page. Keep the example above the floating controls.
            if (matchMedia('(max-width: 767px) and (min-height: 600px)').matches) {
                example.scrollIntoView({block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth'});
            }
        }));

        function sync() {
            const list = visible();
            toggle.disabled = !list.length;
            toggle.textContent = list.length && list.every(d => d.open) ? 'Collapse all' : 'Expand all';
        }
        toggle.addEventListener('click', () => {
            const expand = visible().some(d => !d.open);
            visible().forEach(d => { d.open = expand; });
            sync();
        });
        details.forEach(d => d.addEventListener('toggle', sync));

        function filter() {
            const query = normal(input.value);
            if (query && !saved) saved = details.map(d => d.open);
            let count = 0;
            details.forEach((d,i) => {
                const byTitle = normal(groups[i].title).includes(query);
                const chips = [...d.querySelectorAll('li')];
                const rows = [...d.querySelectorAll('dl > div')];
                chips.forEach(li => { li.hidden = !(byTitle || normal(li.textContent).includes(query)); });
                rows.forEach((row,j) => {
                    const item = groups[i].tools[j];
                    const text = [item.name, item.shortcut, item.usage].join(' ');
                    row.hidden = !(byTitle || normal(text).includes(query));
                });
                const skillsShown = chips.filter(chip => !chip.hidden).length;
                const toolsShown = rows.filter(row => !row.hidden).length;
                const matches = skillsShown + toolsShown;
                d.querySelector('ul').hidden = !skillsShown;
                d.querySelector('dl').hidden = !toolsShown;
                const size = d.querySelector('.group-size');
                size.textContent = matches;
                size.setAttribute('aria-label', plural(matches, 'item'));
                d.hidden = !matches;
                d.open = query ? Boolean(matches) : Boolean(saved?.[i]);
                count += matches;
            });
            columns.forEach(col => { col.hidden = !col.querySelector('details:not([hidden])'); });
            if (!query) saved = null;
            // Count only rendered skills, after removing duplicates from the tool list.
            const summary = [
                count > examples.length && plural(count - examples.length, 'skill'),
                examples.length && examples.length + ' tools & methods'
            ].filter(Boolean).join(' · ');
            const status = query ? plural(count, 'result') : summary;
            total.textContent = count ? status + ' · ' + plural(visible().length, 'area') : 'No matches. Try another search.';
            sync();
        }
        input.addEventListener('input', filter);
        filter();
    }
    // Format the verbatim repository excerpt as text. Never execute CMS code.
    function highlight(line) {
        return line.split(/('[^']*'|"[^"]*"|\b(?:SELECT|FROM|WHERE|AS|NULL|OR|COUNT|IS|if|in|continue|then|else|each|const|true|false|type|text|null|\d+)\b)/g)
            .map((part, i) => {
                if (i % 2 === 0) return encode(part);
                const token = /^['"]/.test(part) ? 'literal' : /^\d/.test(part) ? 'number' : 'keyword';
                return `<span class="${token}">${encode(part)}</span>`;
            }).join('');
    }
    function scriptBoard(data, sanitizeUrl) {
        const host = document.getElementById('scriptLibraryGrid');
        if (!host || !data?.entries?.length) return;
        heading(host.closest('section'), data);
        const safe = href => encode(sanitizeUrl(href, {allowHash: false, allowMailto: false, fallback: ''}));
        const cta = document.querySelector('.scripts-library-cta');
        if (cta && data.cta) {
            cta.href = safe(data.cta.href) || 'https://github.com/toughdave/scripting';
            cta.innerHTML = encode(data.cta.text) + icon('arrow-up-right');
        }
        const label = item => encode(data.filterLabels?.[item.category] || item.category);
        tabs(host, 'Script samples', data.entries,
            item => `${icon(item.icon)}<span>${label(item)}</span>`,
            item => {
                const file = encode(item.sampleUrl?.split('/').pop() || item.path).replace(/_/g, '_<wbr>');
                const start = Number(item.line) || 1;
                const lines = String(item.excerpt || '').split('\n');
                const pinned = /^[a-f0-9]{40}$/.test(item.revision) && item.excerpt;
                const source = pinned ? item.sampleUrl?.replace('/blob/main/', '/blob/' + item.revision + '/') +
                    '#L' + start + '-L' + (start + lines.length - 1) : item.sampleUrl;
                return `<div class="sample-intro">
                    <h3>${encode(item.title)}</h3><p>${encode(item.summary)}</p>
                    <ul>${item.highlights.map(text => `<li>${icon('check')}${encode(text)}</li>`).join('')}</ul>
                    <div class="sample-actions">
                        ${safe(source) ? `<a href="${safe(source)}" target="_blank" rel="noopener noreferrer">${icon('github')} View source ${icon('arrow-up-right')}</a>` : ''}
                        ${safe(item.repoUrl) ? `<a href="${safe(item.repoUrl)}" target="_blank" rel="noopener noreferrer">${icon('folder')} Folder</a>` : ''}
                    </div></div>
                    <div class="code-window">
                        <div class="code-top">${icon('file-text')}<span>${file}</span>
                        ${item.excerpt ? `<button type="button" class="copy-code" aria-label="Copy code excerpt" title="Copy code excerpt">${icon('copy')}</button>` : ''}</div>
                        <pre role="region" tabindex="0" aria-label="${label(item)} code excerpt"><code>${lines.map((line,j)=> `<span class="code-line" data-line="${j+start}">${highlight(line)}</span>`).join('\n')}</code></pre>
                        <div class="code-bottom"><span>${item.stack.map(encode).join(' · ')}</span><span role="status"></span></div>
                    </div>`;
            });
        host.querySelectorAll('.copy-code').forEach(button => {
            button.addEventListener('click', async () => {
                const box = button.closest('.code-window');
                const code = box.querySelector('code');
                const status = box.querySelector('[role="status"]');
                try {
                    await navigator.clipboard.writeText(code.textContent);
                    status.textContent = 'Copied';
                    button.innerHTML = icon('check');
                } catch {
                    const range = document.createRange();
                    range.selectNodeContents(code);
                    window.getSelection().removeAllRanges();
                    window.getSelection().addRange(range);
                    status.textContent = 'Selected. Copy with Ctrl+C or ⌘C.';
                }
                setTimeout(() => { status.textContent = ''; button.innerHTML = icon('copy'); }, 3000);
            });
        });
    }

    // Only the short labels scale to fit. Addresses must grow with the reader's text settings.
    function fitContactLabels() {
        const block = document.querySelector('.contact-email-block');
        if (!block) return;
        const fit = () => {
            const labels = block.querySelectorAll('.contact-email-label');
            for (const label of labels) {
                label.style.removeProperty('font-size');
                const size = parseFloat(getComputedStyle(label).fontSize);
                if (label.scrollWidth > label.clientWidth && label.clientWidth > 0) {
                    label.style.fontSize = (size * (label.clientWidth - 2) / label.scrollWidth) + 'px';
                }
            }
        };
        document.fonts.ready.then(fit);
        let width;
        new ResizeObserver(([entry]) => {
            if (entry.contentRect.width !== width) {
                width = entry.contentRect.width;
                fit();
            }
        }).observe(block);
    }
    window.portfolioShowcase = ({skills, toolsPlatforms, scriptLibrary, impact, sanitizeUrl}) => {
        impactBoard(impact);
        skillsBoard(skills, toolsPlatforms);
        scriptBoard(scriptLibrary, sanitizeUrl);
        fitContactLabels();
    };
})();
