/* ===== CONFIGURATION ===== */
window.siteConfig = {
    settings: {
        defaultFunMode: false,
        defaultTheme: 'dark',
        primaryNavOrder: ['hero', 'about', 'experience', 'projects'],
        secondaryNavOrder: ['skills', 'scriptLibrary', 'process', 'testimonials'],
        customNavItems: [],

    }
};

const DEBUG_MODE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const debugLog = (...args) => {
    // eslint-disable-next-line no-console -- Local diagnostics only.
    if (DEBUG_MODE) console.log(...args);
};
const debugWarn = (...args) => {
    // eslint-disable-next-line no-console -- Local diagnostics only.
    if (DEBUG_MODE) console.warn(...args);
};

// Reuse the same CMS response as site-loader.js, including on a slow connection.
window.__portfolioConfigRequest ??= fetch('js/config.json')
    .then(response => response.ok ? response.json() : null)
    .catch(() => null);
window.__portfolioConfigRequest
    .then(data => {
        if (data && data.settings) {
            window.siteConfig.settings = { ...window.siteConfig.settings, ...data.settings };

            let storedTheme;
            try { storedTheme = localStorage.getItem('theme'); } catch { /* Storage is optional. */ }
            if (!storedTheme) {
                const configuredTheme = window.siteConfig.settings.defaultTheme === 'dark' ? 'dark' : 'light';
                document.documentElement.setAttribute('data-theme', configuredTheme);
            }

            if (typeof document !== 'undefined') {
                document.dispatchEvent(new Event('siteconfig:loaded'));
            }

        }
    })
    .catch(() => debugLog('Using default config'));

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', '\'':'&#39;'})[ch]);

const sanitizeUrl = (value, options = {}) => {
    const {
        allowHash = true,
        allowMailto = true,
        allowRelative = true,
        fallback = '#'
    } = options;
    const raw = String(value ?? '').trim();
    if (!raw || /[\p{Cc}\\]/u.test(raw) || raw.startsWith('//')) return fallback;
    if (!allowHash && raw.startsWith('#')) return fallback;

    if (allowHash && raw.startsWith('#')) return raw;

    const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(raw);
    const isProtocolRelative = raw.startsWith('//');
    const isRelativePath = /^(\/(?!\/)|\.\/|\.\.\/)/.test(raw) || (!hasScheme && !isProtocolRelative);

    if (allowRelative && isRelativePath) {
        return raw;
    }

    try {
        const parsed = new URL(raw, window.location.origin);
        const protocol = parsed.protocol.toLowerCase();
        const allowedProtocols = ['https:', 'http:'];
        if (allowMailto) allowedProtocols.push('mailto:');
        if (!allowedProtocols.includes(protocol)) return fallback;
        return raw;
    } catch (_err) {
        return fallback;
    }
};

// Optional analytics (Umami). Does nothing if the script is absent or blocked,
// so an ad blocker can never break the site.
const trackEvent = (name, data) => {
    try {
        if (window.umami && typeof window.umami.track === 'function') window.umami.track(name, data);
    } catch (_err) { /* analytics must never break the page */ }
};

document.addEventListener('click', (event) => {
    const mail = event.target.closest && event.target.closest('a[href^="mailto:"]');
    if (mail) trackEvent('email-click', { to: mail.getAttribute('href').slice(7).split('?')[0].split('@')[1] || '' });
});

// A case study stored as .md is served as application/octet-stream, so a plain
// link downloads a file instead of opening one. These two helpers let the modal
// read the same file in place; the download stays available as a secondary link.
const isLocalMarkdown = (href) => /^(?!https?:)[^:]*\.md(?:[?#].*)?$/i.test(String(href || '').trim());

const renderCaseStudyMarkdown = (source) => {
    const lines = String(source ?? '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let listType = null;
    let inCode = false;
    let paragraph = [];

    const inline = (text) => escapeHTML(text)
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\(([^)\s"'<>]+)\)/g, (match, label, url) => {
            const safe = sanitizeUrl(url, { allowHash: true, allowMailto: true, fallback: '' });
            if (!safe) return label;
            const external = /^https?:/i.test(safe);
            const rel = external ? ' target="_blank" rel="noopener noreferrer"' : '';
            return `<a href="${escapeHTML(safe)}"${rel}>${label}</a>`;
        });

    const closeList = () => { if (listType) { out.push(`</${listType}>`); listType = null; } };
    const closeParagraph = () => {
        if (paragraph.length) { out.push(`<p>${inline(paragraph.join(' '))}</p>`); paragraph = []; }
    };
    const openList = (type) => {
        if (listType !== type) { closeList(); out.push(`<${type}>`); listType = type; }
    };

    for (const line of lines) {
        const fence = line.trim().startsWith('```');
        if (fence) {
            closeParagraph(); closeList();
            out.push(inCode ? '</code></pre>' : '<pre><code>');
            inCode = !inCode;
            continue;
        }
        if (inCode) { out.push(escapeHTML(line) + '\n'); continue; }

        if (!line.trim()) { closeParagraph(); closeList(); continue; }

        const heading = line.match(/^(#{1,6})\s+(.*)$/);
        if (heading) {
            closeParagraph(); closeList();
            // The modal already shows the project title as an h3, so the case
            // study's own levels start one step lower and never clash with it.
            const level = Math.min(6, heading[1].length + 3);
            out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
            continue;
        }
        if (/^\s*([-*_])\s*\1\s*\1[\s\S]*$/.test(line.trim())) {
            closeParagraph(); closeList(); out.push('<hr>'); continue;
        }
        const bullet = line.match(/^\s*[-*+]\s+(.*)$/);
        if (bullet) { closeParagraph(); openList('ul'); out.push(`<li>${inline(bullet[1])}</li>`); continue; }

        const ordered = line.match(/^\s*\d+[.)]\s+(.*)$/);
        if (ordered) { closeParagraph(); openList('ol'); out.push(`<li>${inline(ordered[1])}</li>`); continue; }

        const quote = line.match(/^\s*>\s?(.*)$/);
        if (quote) { closeParagraph(); closeList(); out.push(`<blockquote>${inline(quote[1])}</blockquote>`); continue; }

        closeList();
        paragraph.push(line.trim());
    }
    closeParagraph();
    closeList();
    if (inCode) out.push('</code></pre>');
    return out.join('');
};

const externalLink = (anchor, href) => {
    anchor.href = href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
};

const appendJournal = (context, { journal }) => {
    if (typeof journal?.name !== 'string' || !journal.name.trim()) return;
    const href = sanitizeUrl(journal.url, { allowRelative: false, allowHash: false, allowMailto: false, fallback: '' });
    if (!href.startsWith('https://')) return;
    const link = externalLink(document.createElement('a'), href);
    link.textContent = journal.name.trim();
    context.append(' · ', link);
};

// Publication timestamps determine display order, never the period of the work.
const projectContext = project => [project.workType, project.workPeriod]
    .filter(Boolean).join(' · ');

// Phone and tablet cards keep the context to one line. The full period stays in the case.
const shortContext = project => {
    const years = (project.workPeriod || '').split(' · ')[0]
        .replace(/\b(?:Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec)[a-z]* (?=\d{4})/g, '')
        .replace(/ – /g, '–');
    const label = [project.workType, years].filter(Boolean).join(' · ');
    return label.length <= 34 ? label : project.workType || label;
};

// Lazy cards can use their actual layout width. Older browsers get a conservative estimate.
const coverData = (project, sizes, detail = false) => {
    const clean = url => sanitizeUrl(url, {allowHash: false, allowMailto: false, fallback: ''});
    const small = clean(project.thumbnailSmall);
    const src = clean(detail && !small ? project.image : project.thumbnail || project.image);
    const attributes = {src, alt: project.imageAlt || project.title || '', loading: 'lazy', decoding: 'async'};
    if (!small || !project.thumbnail || !src || /[,\s]/.test(src + small)) return attributes;
    return {...attributes, width: 1200, height: 800, sizes: `auto, ${sizes}`, srcset: `${small} 720w, ${src} 1200w`};
};
const coverAttributes = (project, sizes) => Object.entries(coverData(project, sizes))
    .map(([name, value]) => `${name}="${escapeHTML(value)}"`).join(' ');

// Load and render projects dynamically
const showProjectFallback = (message) => {
    const container = document.querySelector('#projectsList, #projectsCarousel');
    if (!container) return;
    const section = container.closest('section');
    section.querySelectorAll('.fun-project-filters, .carousel-nav').forEach(control => control.hidden = true);
    if (container.querySelector('.case-directory a')) return;
    const note = document.createElement('p');
    note.className = 'project-fallback';
    note.setAttribute('role', 'status');
    note.textContent = message + ' ';
    const link = document.createElement('a');
    link.href = 'projects/booking-conflict-prevention-postgresql.html';
    link.textContent = 'Read the booking case study';
    note.appendChild(link);
    container.replaceChildren(note);
};

// Keep CMS objects in memory. The DOM determines display order, never project data.
const projectCards = new WeakMap();
const projectForCard = card => projectCards.get(card);
const registerProjectCard = (card, project) => {
    projectCards.set(card, project);
    if (project.journal) appendJournal(card.querySelector('.project-work-context'), project);
};
const loadProjects = () => {
    fetch('js/projects.json')
        .then(response => response.json())
        .then(data => {
            if (!Array.isArray(data?.projects)) throw Error('Missing project list');
            
            const projectsList = document.getElementById('projectsList');
            const projectsCarousel = document.getElementById('projectsCarousel');
            const allProjects = (Array.isArray(data.projects) ? data.projects : []).filter(project => project && project.hidden !== true);
            window.portfolioProjects = allProjects;
            const visibleProjects = projectsCarousel
                ? allProjects.filter(p => p.featured).sort((a, b) =>
                    (a.featuredOrder || Infinity) - (b.featuredOrder || Infinity))
                : allProjects;
            if (visibleProjects.length === 0) {
                showProjectFallback('There are no projects in this collection.');
                return;
            }
            const categories = new Set(visibleProjects.map(project => project.category));
            document.querySelectorAll('#projects [data-filter]').forEach(button => {
                button.hidden = button.dataset.filter !== 'all' && !categories.has(button.dataset.filter);
            });
            const getProjectSummary = (project) => project.summary || project.description || '';
            const compactCards = window.matchMedia('(max-width: 1099px)');
            const cardSummaries = new Map();
            const getCardSummary = (project) => {
                if (compactCards.matches && project.mobileSummary) return project.mobileSummary;
                return getProjectSummary(project);
            };
            const getCardContext = project => compactCards.matches ? shortContext(project) : projectContext(project);
            // 1. Render Projects Page (List View)
            if (projectsList) {
                projectsList.innerHTML = '';
                const sortedProjects = [...allProjects].sort((a, b) => {
                    return (a.galleryOrder || Infinity) - (b.galleryOrder || Infinity)
                        || Date.parse(b.posted) - Date.parse(a.posted);
                });

                sortedProjects.forEach((project, index) => {
                    const uniqueId = `body-dyn-${index}`;
                    const summary = getCardSummary(project);
                    const safeCategory = escapeHTML(project.category || 'other');
                    const safeTitle = escapeHTML(project.title || '');
                    const safeSummary = escapeHTML(summary);
                    const tagsHtml = (project.tags || []).map(tag => 
                        `<span class="px-2 py-1 bg-gray-100 rounded-full text-xs">${escapeHTML(tag)}</span>`
                    ).join('');

                    const stickerText = escapeHTML(project.ribbonText || 'Published');
                    const publishedSticker = (project.published && project.showRibbon !== false) ? `<span class="published-sticker">${stickerText}</span>` : '';
                    const cardHtml = `
                        <div data-aos="fade-up" class="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 w-full flex flex-col md:flex-row project-card" data-category="${safeCategory}" style="position:relative;">
                            ${publishedSticker}
                            <div class="w-full md:w-1/3 flex-shrink-0">
                                <img ${coverAttributes(project, '(max-width: 768px) 94vw, 540px')} class="w-full h-full">
                            </div>
                            <div class="p-8 flex flex-col flex-1 justify-start">
                                <div class="project-times-row">
                                    <span class="project-work-context">${escapeHTML(getCardContext(project))}</span>
                                </div>
                                <h3 class="text-xl font-semibold mb-2">${safeTitle}</h3>
                                <p class="text-gray-600 card-body" id="${uniqueId}">
                                    ${safeSummary}
                                </p>
                                <button type="button" class="more-link" data-target="${uniqueId}" aria-controls="${uniqueId}" aria-expanded="false" data-collapsed-label="Read more..." data-expanded-label="Show less">
                                    <span class="more-link-text">Read more...</span>
                                    <span class="more-link-icon" aria-hidden="true"></span>
                                </button>
                                <div class="flex flex-wrap gap-2 mb-4 mt-3">
                                    ${tagsHtml}
                                </div>
                                <div class="project-card-footer mt-auto">
                                    <div class="flex justify-end items-center">
                                        <a href="#projects" class="text-indigo-600 font-medium hover:text-indigo-800 flex items-center view-link">
                                            View Project <i data-feather="arrow-right" class="ml-2 w-4 h-4"></i>
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                    projectsList.insertAdjacentHTML('beforeend', cardHtml);
                    registerProjectCard(projectsList.lastElementChild, project);
                    cardSummaries.set(projectsList.lastElementChild.querySelector('.card-body'), project);
                });
            }

            // 2. Render Home Page (Carousel View - Featured Only)
            if (projectsCarousel) {
                projectsCarousel.innerHTML = '';
                const featuredProjects = visibleProjects;
                featuredProjects.forEach((project) => {
                    const summary = getCardSummary(project);
                    const safeCategory = escapeHTML(project.category || 'other');
                    const safeTitle = escapeHTML(project.title || '');
                    const safeSummary = escapeHTML(summary);
                    const tagsHtml = (project.tags || []).map(tag => 
                        `<span class="project-tag">${escapeHTML(tag)}</span>`
                    ).join('');

                    const stickerTextC = escapeHTML(project.ribbonText || 'Published');
                    const publishedStickerC = (project.published && project.showRibbon !== false) ? `<span class="published-sticker">${stickerTextC}</span>` : '';
                    const cardHtml = `
                        <div class="project-card" data-aos="fade-up" data-category="${safeCategory}">
                            ${publishedStickerC}
                            <img ${coverAttributes(project, '(max-width: 767px) 88vw, 380px')}>
                            <div class="project-card-content">
                                <div class="project-times-row">
                                    <span class="project-work-context">${escapeHTML(getCardContext(project))}</span>
                                </div>
                                <h3>${safeTitle}</h3>
                                <p>${safeSummary}</p>
                                <div class="project-tags">
                                    ${tagsHtml}
                                </div>
                                <div class="flex justify-end items-center mt-auto pt-4">
                                    <a href="projects.html" class="text-indigo-600 font-medium hover:text-indigo-800 flex items-center view-link">
                                        View Project <i data-feather="arrow-right" class="ml-2 w-4 h-4"></i>
                                    </a>
                                </div>
                            </div>
                        </div>
                    `;
                    projectsCarousel.insertAdjacentHTML('beforeend', cardHtml);
                    registerProjectCard(projectsCarousel.lastElementChild, project);
                    cardSummaries.set(projectsCarousel.lastElementChild.querySelector('.project-card-content > p'), project);
                });
                
                // Trigger carousel readiness (if logic depends on content presence)
                if (window.initCarousel) window.initCarousel();
            }

            // A phone rotation or a change of preview width must not leave the wrong summary in place.
            compactCards.addEventListener('change', () => {
                for (const [paragraph, project] of cardSummaries) {
                    if (!paragraph) continue;
                    paragraph.textContent = getCardSummary(project);
                    // The journal link, when there is one, follows this text.
                    const context = paragraph.closest('.project-card').querySelector('.project-work-context');
                    context.firstChild.textContent = getCardContext(project);
                }
                window.refreshProjectOverflow?.();
                window._equalizeCarouselCards?.();
            });

            // Re-initialize components
            if (typeof feather !== 'undefined') feather.replace();
            if (typeof window.setupProjectCardReveal === 'function') window.setupProjectCardReveal();
            if (typeof window.setupProjectFilters === 'function') window.setupProjectFilters();
            if (typeof window.updateViewLinks === 'function') window.updateViewLinks();
            if (typeof window.openRequestedProject === 'function') window.openRequestedProject();
            if (typeof window.refreshProjectOverflow === 'function') window.refreshProjectOverflow();
            
            // Refresh AOS
            if (typeof AOS !== 'undefined') {
                setTimeout(() => AOS.refresh(), 100);
            }

            // Equalize carousel card heights based on tallest card
            if (projectsCarousel) {
                const equalizeCarouselCards = () => {
                    const cards = projectsCarousel.querySelectorAll('.project-card');
                    if (!cards.length) return;
                    cards.forEach(c => { c.style.height = 'auto'; c.style.minHeight = 'auto'; });
                    let maxH = 0;
                    cards.forEach(c => { const h = c.scrollHeight; if (h > maxH) maxH = h; });
                    if (maxH > 0) cards.forEach(c => { c.style.height = maxH + 'px'; c.style.minHeight = maxH + 'px'; });
                };
                // Wait for images to load then equalize
                const imgs = projectsCarousel.querySelectorAll('img');
                let loaded = 0;
                const onLoad = () => { loaded++; if (loaded >= imgs.length) equalizeCarouselCards(); };
                imgs.forEach(img => {
                    if (img.complete) { loaded++; } else { img.addEventListener('load', onLoad); img.addEventListener('error', onLoad); }
                });
                if (loaded >= imgs.length) equalizeCarouselCards();
                // Also equalize after a fallback delay
                setTimeout(equalizeCarouselCards, 1500);
                window._equalizeCarouselCards = equalizeCarouselCards;
            }

        })
        .catch(err => {
            debugWarn('Error loading projects:', err);
            showProjectFallback('The gallery could not load.');
        });
};

/* ===== DARK MODE THEME SWITCHER ===== */
// Initialize theme before page renders to prevent flash
(function() {
    let savedTheme = window.siteConfig?.settings?.defaultTheme || 'dark';
    try { savedTheme = localStorage.getItem('theme') || savedTheme; } catch { /* Storage is optional. */ }
    const normalizedTheme = savedTheme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalizedTheme);
})();

/* ===== INITIALIZATION ===== */
// Initialize AOS animations
document.documentElement.classList.add('site-active');
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const scrollBehavior = () => reducedMotionQuery.matches ? 'instant' : 'smooth';
if (typeof AOS !== 'undefined') {
    AOS.init({
        duration: 800,
        easing: 'ease-in-out',
        once: true,
        disable: reducedMotionQuery.matches
    });
    document.documentElement.classList.add('aos-ready');
} else {
    debugWarn('[AOS] Skipped: AOS library not available.');
}

/* ===== ENHANCED CAROUSEL WITH INFINITE LOOP ===== */
document.addEventListener('DOMContentLoaded', function() {
    const isMobileScrollReduce = window.matchMedia('(max-width: 768px)').matches;
    if (isMobileScrollReduce) {
        let scrollTimer = null;
        window.addEventListener('scroll', () => {
            document.body.classList.add('is-scrolling');
            if (scrollTimer) clearTimeout(scrollTimer);
            scrollTimer = setTimeout(() => {
                document.body.classList.remove('is-scrolling');
            }, 200);
        }, { passive: true });
    }
    const carousel = document.getElementById('projectsCarousel');
    const leftBtn = document.getElementById('scrollLeft');
    const rightBtn = document.getElementById('scrollRight');
        
    if (!carousel || !leftBtn || !rightBtn) return;

    // Keep one copy of each card in document order. Empty space on both
    // sides lets scrollLeft travel through either end of the collection.
    // Move a card by one whole lap only when it is outside the viewport.
    let cards = [];
    let stride = 0, lap = 0, origin = 0;
    let frame = 0, settle = 0, destination = 0;
    let drag = null, touching = false;
    const matches = () => cards.filter(c => !c.inert && !c.classList.contains('fun-filter-hidden'));
    const active = () => cards.find(c => c.classList.contains('is-active'));
    const select = card => cards.forEach(c => c.classList.toggle('is-active', c === card));
    const place = left => {
        if (!lap) return;
        const center = left + carousel.clientWidth / 2 - lap - stride / 2;
        cards.forEach((card, i) => {
            const shift = Math.round((center - i * stride) / lap) * lap;
            const value = shift ? shift + 'px' : '';
            if (card.style.translate !== value) card.style.translate = value;
        });
    };
    const move = left => {
        place(left);
        carousel.scrollLeft = left;
    };
    const stop = () => {
        clearTimeout(settle);
        cancelAnimationFrame(frame);
        frame = 0;
    };
    const position = card => origin + cards.indexOf(card) * stride;
    const measure = () => {
        stop();
        cards = Array.from(carousel.querySelectorAll('.project-card'));
        if (!cards.length) return;
        const gap = parseFloat(getComputedStyle(carousel).columnGap);
        const width = parseFloat(getComputedStyle(cards[0]).width);
        stride = width + gap;
        lap = stride * cards.length > carousel.clientWidth + width ? stride * cards.length : 0;
        carousel.style.setProperty('--runway', (lap - gap) + 'px');
        carousel.classList.toggle('looping', !!lap);
        cards.forEach(card => card.style.translate = '');
        // Derive the start edge from the run length. In WebKit a freshly
        // inserted spacer can still have zero width on its first layout.
        const padding = parseFloat(getComputedStyle(carousel).paddingLeft);
        const inset = carousel.clientWidth > width * 1.7 ? padding : (carousel.clientWidth - width) / 2;
        origin = lap + padding - inset;
        const current = active() || matches()[0];
        if (current) {
            select(current);
            move(position(current));
        }
    };

    // One timeline for arrows, filters and settling after a swipe. A new
    // command takes over at the actual position, even halfway through a glide.
    function go(card, direction = 0) {
        if (!card || !stride) return;
        const previous = active();
        const from = carousel.scrollLeft;
        let target = position(card);
        if (lap) {
            const reference = direction && frame ? destination : from;
            target += Math.round((reference - target) / lap) * lap;
            if (direction && previous !== card && (target - reference) * direction < -1) target += direction * lap;
        }
        stop();
        select(card);
        // Bound rapid inputs to one lap. Keep enough runway on the
        // requested side even if repeated commands arrive during a wrap.
        let start = from;
        if (lap) {
            const extra = Math.trunc((target - start) / lap);
            if (extra) target -= extra * lap;
            const shift = target < 0 ? lap : target > carousel.scrollWidth - carousel.clientWidth ? -lap : 0;
            if (shift) {
                start += shift;
                target += shift;
                move(start);
            }
        }
        destination = target;
        const distance = target - start;
        if (reducedMotionQuery.matches || document.getElementById('pause-hero')?.checked || Math.abs(distance) < 1) {
            move(position(card));
            return;
        }
        const duration = Math.min(660, 320 + 90 * Math.abs(distance) / stride);
        const began = performance.now();
        const tick = now => {
            const t = Math.max(0, Math.min(1, (now - began) / duration));
            if (t === 1) {
                frame = 0;
                move(position(card));
                return;
            }
            move(start + distance * t * t * (3 - 2 * t));
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
    }

    function navigate(direction) {
        const available = matches();
        if (available.length < 2) return;
        const next = available[(available.indexOf(active()) + direction + available.length) % available.length];
        go(next, direction);
        if (carousel.contains(document.activeElement) && document.activeElement !== carousel) {
            next.querySelector('.view-link')?.focus({ preventScroll: true });
        }
    }
    leftBtn.addEventListener('click', () => navigate(-1));
    rightBtn.addEventListener('click', () => navigate(1));
    carousel.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        if (event.repeat && frame) return;
        navigate(event.key === 'ArrowLeft' ? -1 : 1);
    });
    carousel.addEventListener('focusin', event => {
        const card = event.target.closest('.project-card');
        if (!card || card === active() || drag) return;
        // Closing a dialog returns focus to its opener. Leave a fully visible card where it is.
        if (event.relatedTarget?.closest('.project-modal-overlay')) {
            const row = carousel.getBoundingClientRect(), box = card.getBoundingClientRect();
            if (box.left >= row.left - 1 && box.right <= row.right + 1) return;
        }
        go(card);
    });

    function snap() {
        if (frame || touching || drag || !stride) return;
        const left = carousel.scrollLeft;
        let nearest, best = Infinity;
        for (const card of matches()) {
            let delta = position(card) - left;
            if (lap) delta -= Math.round(delta / lap) * lap;
            if (Math.abs(delta) < best) {
                nearest = card;
                best = Math.abs(delta);
            }
        }
        if (nearest && (nearest !== active() || Math.abs(position(nearest) - left) > 1)) go(nearest);
    }
    function onScroll() {
        if (frame || !stride) return;
        place(carousel.scrollLeft);
        clearTimeout(settle);
        if (!touching && !drag) settle = setTimeout(snap, 120);
    }
    carousel.addEventListener('scroll', onScroll, { passive: true });
    carousel.addEventListener('wheel', event => {
        if (event.deltaX || event.shiftKey) stop();
    }, { passive: true });
    carousel.addEventListener('touchstart', () => { stop(); touching = true; }, { passive: true });
    for (const event of ['touchend', 'touchcancel']) {
        carousel.addEventListener(event, () => { touching = false; onScroll(); }, { passive: true });
    }

    // Let the browser handle touch inertia. Mouse drags capture the pointer
    // only after the click threshold, so a normal link click still works.
    carousel.addEventListener('dragstart', event => event.preventDefault());
    carousel.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        stop();
        drag = { x: event.clientX, left: carousel.scrollLeft, id: event.pointerId };
    });
    carousel.addEventListener('pointermove', event => {
        if (event.pointerId !== drag?.id) return;
        const delta = drag.x - event.clientX;
        if (!drag.moved && Math.abs(delta) < 5) return;
        if (!drag.moved) {
            carousel.setPointerCapture(event.pointerId);
            drag.moved = true;
        }
        move(drag.left + delta);
    });
    const release = event => {
        if (drag && event.pointerId === drag.id) {
            drag = null;
            onScroll();
        }
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) carousel.addEventListener(event, release);
    carousel.addEventListener('pointerleave', event => { if (!drag?.moved) release(event); });

    window.selectCarouselCard = card => go(card);
    window.initCarousel = () => {
        measure();
        carousel.classList.add('loaded');
    };
    if ('ResizeObserver' in window) {
        let width = carousel.clientWidth;
        new ResizeObserver(() => {
            if (width === carousel.clientWidth) return;
            width = carousel.clientWidth;
            measure();
        }).observe(carousel);
    } else window.addEventListener('resize', measure);
    reducedMotionQuery.addEventListener('change', measure);
    document.getElementById('pause-hero')?.addEventListener('change', measure);
});

/* ===== NAVIGATION FUNCTIONALITY ===== */
const SECTION_KEY_TO_ID = {
    hero: 'intro',
    about: 'about',
    experience: 'experience',
    projects: 'projects',
    skills: 'skills',
    scriptLibrary: 'script-library',
    process: 'process',
    testimonials: 'testimonials',
    contact: 'contact'
};

const SECTION_ID_TO_KEY = Object.entries(SECTION_KEY_TO_ID).reduce((acc, [key, id]) => {
    acc[id] = key;
    return acc;
}, {});

const DEFAULT_SECONDARY_NAV_KEYS = ['skills', 'scriptLibrary', 'process', 'testimonials'];

const DEFAULT_SCROLL_SPY_SECTION_IDS = [
    'intro',
    'about',
    'experience',
    'projects',
    'skills',
    'script-library',
    'process',
    'testimonials',
    'contact'
];

let navScrollObserver = null;
let projectLabelTimer;
let navResizeTimer;

const getSecondaryNavKeys = () => {
    if (Array.isArray(window.__siteSecondaryNavOrder) && window.__siteSecondaryNavOrder.length) {
        return window.__siteSecondaryNavOrder;
    }
    return DEFAULT_SECONDARY_NAV_KEYS;
};

const getDefaultSecondaryNavKey = () => {
    const secondaryKeys = getSecondaryNavKeys();
    if (!secondaryKeys.length) return '';
    const configuredDefault = window.__siteSecondaryNavDefaultKey;
    if (configuredDefault && secondaryKeys.includes(configuredDefault)) {
        return configuredDefault;
    }
    return secondaryKeys[0];
};

const setSecondaryNavCurrent = (nextKey, options = {}) => {
    if (typeof window.__setSecondaryNavCurrentKey !== 'function') return false;
    return window.__setSecondaryNavCurrentKey(nextKey, options);
};

const syncSecondaryNavForSection = (sectionId, animate = true) => {
    const secondaryKeys = getSecondaryNavKeys();
    if (!secondaryKeys.length) return;

    const key = SECTION_ID_TO_KEY[sectionId] || '';
    if (key && secondaryKeys.includes(key)) {
        setSecondaryNavCurrent(key, { animate });
        return;
    }

    const defaultKey = getDefaultSecondaryNavKey();
    if (defaultKey) {
        setSecondaryNavCurrent(defaultKey, { animate: false });
    }
};

const isSectionVisible = (section) => {
    if (!section) return false;
    if (section.getAttribute('data-section-visible') === 'false') return false;
    if (section.style.display === 'none') return false;
    return true;
};

const isFeaturedProjectsSectionVisible = () => {
    const projectsSection = document.getElementById('projects');
    return isSectionVisible(projectsSection);
};

const ensureProjectsNavDefaultState = () => {
    const projectsContainer = document.querySelector('.nav-item-projects');
    const projectsLink = document.getElementById('nav-projects-link');

    if (projectsContainer) {
        projectsContainer.classList.remove('mode-featured');
    }

    if (projectsLink) {
        const projectsText = projectsLink.querySelector('.nav-link-text');
        projectsLink.setAttribute('href', 'projects.html');
        if (projectsText) {
            projectsText.classList.remove('morphing');
            projectsText.textContent = 'Projects';
        } else {
            projectsLink.textContent = 'Projects';
        }
    }
};

const setActiveNavLink = (targetId) => {
    const cleanedId = (targetId || '').replace('#', '').trim();
    const normalized = cleanedId === 'intro' || cleanedId === 'home' || cleanedId === ''
        ? 'home'
        : cleanedId;

    if (normalized === 'home') {
        syncSecondaryNavForSection('intro', false);
    } else if (normalized !== 'contact') {
        syncSecondaryNavForSection(normalized, true);
    }

    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active-page', 'transition-none', 'font-bold');
    });
    // Also clear from contact button (not a .nav-link)
    const contactBtn = document.getElementById('nav-contact-btn');
    if (contactBtn) {
        contactBtn.classList.remove('active-page', 'transition-none', 'font-bold');
    }

    if (normalized === 'projects') {
        const onProjectsPage = window.location.pathname.includes('projects.html');
        if (onProjectsPage) {
            // On projects page: highlight all projects links (desktop + mobile)
            document.querySelectorAll('a[href="projects.html"]').forEach(link => {
                if (link.classList.contains('btn-explore-universe')) return;
                link.classList.add('active-page', 'transition-none', 'font-bold');
            });
        } else if (!isFeaturedProjectsSectionVisible()) {
            ensureProjectsNavDefaultState();
        }
        // On index page: only highlight the desktop nav link (not mobile menu)
        const projectsLink = document.getElementById('nav-projects-link');
        if (projectsLink) {
            projectsLink.classList.add('active-page', 'transition-none', 'font-bold');
        }
        return;
    }

    if (normalized === 'home') {
        document.querySelectorAll('#studio-nav a[data-nav-key="hero"]').forEach(link => {
            link.classList.add('active-page', 'transition-none', 'font-bold');
        });
        return;
    }

    document.querySelectorAll(`a[href="index.html#${normalized}"], a[href="#${normalized}"]`).forEach(link => {
        // Contact button needs smooth transitions (FLIP + ::before fill) — skip transition-none
        if (link.id === 'nav-contact-btn') {
            link.classList.add('active-page', 'font-bold');
        } else {
            link.classList.add('active-page', 'transition-none', 'font-bold');
        }
    });
};

function updateActiveNavStates() {
    const currentPage = window.location.pathname;
    const currentHash = window.location.hash;

    if (currentPage.includes('projects.html')) {
        setActiveNavLink('projects');
        return;
    }

    if (currentHash) {
        const section = document.getElementById(currentHash.slice(1))?.closest('section');
        if (section) setActiveNavLink(section.id);
        return;
    }

    setActiveNavLink('home');
}

const setupScrollSpy = () => {
    clearTimeout(projectLabelTimer);
    if (navScrollObserver) {
        navScrollObserver.disconnect();
        navScrollObserver = null;
    }

    if (window.location.pathname.includes('projects.html')) return;

    const configuredSectionIds = Array.isArray(window.__siteSectionOrder)
        ? window.__siteSectionOrder.map((key) => SECTION_KEY_TO_ID[key]).filter(Boolean)
        : [];
    const sectionIds = [...new Set([...configuredSectionIds, ...DEFAULT_SCROLL_SPY_SECTION_IDS])];

    const sections = sectionIds
        .map((id) => document.getElementById(id))
        .filter((section) => section && isSectionVisible(section));
    if (!sections.length) return;

    // Observe a thin band in viewport pixels. Comparing fractions of entire
    // sections favours a short neighbour over a long section at the reading line.
    const line = Math.round(window.innerHeight * .32);
    const visibilityMap = new Map();
    sections.forEach((section) => visibilityMap.set(section.id, 0));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            visibilityMap.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });

        const sorted = Array.from(visibilityMap.entries()).sort((a, b) => b[1] - a[1]);
        if (!sorted.length) return;
        const [activeId, ratio] = sorted[0];
        
        if (ratio > 0) {
            setActiveNavLink(activeId);
            
            // Handle Contact Button Active State
            const contactBtn = document.getElementById('nav-contact-btn');
            if (contactBtn) {
                if (activeId === 'contact') {
                    contactBtn.classList.add('active-contact');
                } else {
                    contactBtn.classList.remove('active-contact');
                }
            }

            // Handle Projects Nav Morphing
            const projectsContainer = document.querySelector('.nav-item-projects');
            const projectsLink = document.getElementById('nav-projects-link');
            // Helper to get or create the text span if it was wiped
            const getProjectTextSpan = () => {
                let span = projectsLink.querySelector('.nav-link-text');
                if (!span) {
                    // Restore span if missing
                    const text = projectsLink.textContent;
                    projectsLink.textContent = '';
                    span = document.createElement('span');
                    span.className = 'nav-link-text';
                    span.textContent = text;
                    projectsLink.appendChild(span);
                }
                return span;
            };
            
            if (projectsContainer && projectsLink) {
                const featuredSectionVisible = isFeaturedProjectsSectionVisible();
                if (!featuredSectionVisible) {
                    ensureProjectsNavDefaultState();
                    return;
                }

                const projectsText = getProjectTextSpan();
                
                // FLIP animation helper: smoothly slide ALL sibling nav items
                const flipNavSiblings = (callback) => {
                    if (reducedMotionQuery.matches) return callback();
                    const navItems = Array.from(document.querySelectorAll('.nav-primary-track > *, .nav-links > .nav-item-secondary'));
                    // FIRST: capture current positions
                    const firstRects = navItems.map(el => el.getBoundingClientRect());
                    
                    // Execute the layout change
                    callback();
                    
                    // LAST: capture new positions & INVERT + PLAY
                    requestAnimationFrame(() => {
                        navItems.forEach((el, i) => {
                            const lastRect = el.getBoundingClientRect();
                            // When the projects label grows, preserve its right edge
                            // so it never paints over the neighbouring link.
                            const deltaX = el.classList.contains('nav-item-projects')
                                ? firstRects[i].right - lastRect.right : firstRects[i].left - lastRect.left;
                            if (Math.abs(deltaX) > 0.5) {
                                el.style.transition = 'none';
                                el.style.transform = `translateX(${deltaX}px)`;
                                requestAnimationFrame(() => {
                                    el.style.transition = 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1)';
                                    el.style.transform = '';
                                });
                            }
                        });
                    });
                };
                
                // A second scroll or a hash jump can supersede the delayed swap.
                clearTimeout(projectLabelTimer);
                const featured = activeId === 'projects';
                if (projectsContainer.classList.contains('mode-featured') === featured) {
                    projectsText.classList.remove('morphing');
                    return;
                }
                projectsText.classList.add('morphing');
                projectLabelTimer = setTimeout(() => {
                    flipNavSiblings(() => {
                        projectsContainer.classList.toggle('mode-featured', featured);
                        projectsText.textContent = featured ? 'Featured Projects' : 'Projects';
                        projectsLink.setAttribute('href', featured ? '#projects' : 'projects.html');
                    });
                    projectsText.classList.remove('morphing');
                }, reducedMotionQuery.matches ? 0 : 120);
            }
        }
    }, {
        rootMargin: `-${line}px 0px -${Math.max(0, window.innerHeight - line - 2)}px 0px`,
        threshold: 0
    });

    sections.forEach((section) => observer.observe(section));
    navScrollObserver = observer;
};
window.addEventListener('resize', () => {
    clearTimeout(navResizeTimer);
    navResizeTimer = setTimeout(setupScrollSpy, 150);
});

/* ===== MOBILE NAVIGATION ===== */
(function() {
    const toggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;
    const setOpen = (open, restoreFocus = false) => {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
        menu.setAttribute('aria-hidden', String(!open));
        menu.inert = !open;
        if (!open) {
            const details = menu.querySelector('details');
            if (details) details.open = false;
            if (restoreFocus) toggle.focus();
        }
    };
    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
    toggle.addEventListener('click', () => setOpen(!isOpen()));
    menu.addEventListener('click', event => {
        if (event.target.closest('a[href]')) setOpen(false);
    });
    document.addEventListener('click', event => {
        if (isOpen() && !menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && isOpen()) {
            event.preventDefault();
            setOpen(false, true);
        }
    });
    document.addEventListener('focusin', event => {
        if (isOpen() && !menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    });
    window.matchMedia('(min-width: 970px)').addEventListener('change', event => {
        if (event.matches) setOpen(false);
    });
    setOpen(false);
})();

/* ===== UTILITY FUNCTIONS ===== */
// Section title animations
document.querySelectorAll('.section-title-container').forEach(container => {
    const underline = container.querySelector('.section-title-underline');
    if (underline) {
        container.addEventListener('mouseenter', () => {
            underline.classList.add('active');
        });
        container.addEventListener('mouseleave', () => {
            underline.classList.remove('active');
        });
    }
});

// Footer year auto-update
function updateFooterYear() {
    const yearElement = document.getElementById('year-display');
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }
}

// Version loading
async function loadVersion() {
    try {
        const response = await fetch('/VERSION');
        if (response.ok) {
            const version = await response.text();
            const versionElement = document.getElementById('version-display');
            if (versionElement) {
                versionElement.textContent = version.trim();
            }
        } else {
            debugWarn('Could not fetch version file');
        }
    } catch (error) {
        debugWarn('Error fetching version:', error);
    }
}

/* ===== EVENT LISTENERS ===== */
document.addEventListener('DOMContentLoaded', function() {
    // Initialize theme toggle
    const themeToggle = document.getElementById('theme-toggle');
    const sunIcon = document.getElementById('theme-icon-sun');
    const moonIcon = document.getElementById('theme-icon-moon');
    
    function updateThemeIcon(theme) {
        themeToggle?.setAttribute('aria-pressed', String(theme === 'dark'));
        if (theme === 'dark') {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        } else {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        }
    }
    
    // Set initial icon state
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    updateThemeIcon(currentTheme);
    document.addEventListener('siteconfig:loaded', () => updateThemeIcon(document.documentElement.dataset.theme));
    
    // Theme toggle click handler
    if (themeToggle) {
        const changeTheme = () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            
            document.documentElement.setAttribute('data-theme', newTheme);
            try { localStorage.setItem('theme', newTheme); } catch { /* Keep this page usable. */ }
            updateThemeIcon(newTheme);

        };
        let pulse;
        themeToggle.addEventListener('click', () => {
            changeTheme();
            pulse?.remove();
            if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            // A root view transition freezes hit testing. This wave never covers
            // the interactive surface, even when the theme changes mid-animation.
            const rect = themeToggle.getBoundingClientRect();
            const x = rect.left + rect.width / 2;
            const y = rect.top + rect.height / 2;
            const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
            pulse = document.createElement('span');
            pulse.setAttribute('aria-hidden', 'true');
            pulse.className = 'theme-pulse';
            pulse.style.left = x + 'px';
            pulse.style.top = y + 'px';
            pulse.style.setProperty('--reach', String(radius / 220));
            const remove = event => event.currentTarget.remove();
            pulse.addEventListener('animationend', remove);
            pulse.addEventListener('animationcancel', remove);
            document.body.append(pulse);
        });
    }

    const setupStickySectionTitles = () => {
        const stickyTitles = Array.from(document.querySelectorAll('.sticky-section-title'));
        const stickyFilters = Array.from(document.querySelectorAll('#projects .fun-project-filters'));

        const updateStickyStates = () => {
            stickyTitles.forEach(title => {
                const style = getComputedStyle(title);
                const rect = title.getBoundingClientRect();
                const stuck = style.position === 'sticky' && Math.abs(rect.top - parseFloat(style.top)) < 1;
                if (stuck === title.classList.contains('is-sticky')) return;
                if (stuck) {
                    // Preserve the title's original space so the reader's line never jumps.
                    title.style.setProperty('--title-space', (rect.height + parseFloat(style.marginBottom)) + 'px');
                }
                title.classList.toggle('is-sticky', stuck);
            });
            stickyFilters.forEach((filters) => {
                const stickyTop = parseFloat(getComputedStyle(filters).top) || 0;
                const rect = filters.getBoundingClientRect();
                const isSticky = Math.abs(rect.top - stickyTop) < 5;
                filters.classList.toggle('is-sticky', isSticky);
            });
        };

        let ticking = false;
        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                updateStickyStates();
                ticking = false;
            });
        };

        updateStickyStates();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', () => {
            stickyTitles.forEach(title => title.classList.remove('is-sticky'));
            updateStickyStates();
        });
    };

    const setupProjectFilters = () => {
        const filterGroups = document.querySelectorAll('.fun-project-filters');
        filterGroups.forEach((group) => {
            const scopeSelector = group.dataset.filterScope;
            if (!scopeSelector) return;
            const scope = document.querySelector(scopeSelector);
            if (!scope) return;

            const filterMode = group.dataset.filterMode || 'hide';
            const items = group.dataset.filterItems === 'children'
                ? Array.from(scope.children)
                : Array.from(scope.querySelectorAll('.project-card'));

            const updateItemInteractivity = (item, disabled) => {
                const controls = item.querySelectorAll('a, button, [role="button"]');
                controls.forEach((control) => {
                    if (disabled) {
                        if (control.dataset.funDisabled !== 'true') {
                            const prevTabIndex = control.getAttribute('tabindex');
                            control.dataset.prevTabindex = prevTabIndex === null ? '' : prevTabIndex;
                            control.dataset.funDisabled = 'true';
                        }
                        control.setAttribute('tabindex', '-1');
                        control.setAttribute('aria-disabled', 'true');
                    } else if (control.dataset.funDisabled === 'true') {
                        control.removeAttribute('aria-disabled');
                        const prevTabIndex = control.dataset.prevTabindex;
                        if (prevTabIndex === undefined || prevTabIndex === '') {
                            control.removeAttribute('tabindex');
                        } else {
                            control.setAttribute('tabindex', prevTabIndex);
                        }
                        delete control.dataset.prevTabindex;
                        delete control.dataset.funDisabled;
                    }
                });
            };

            const refreshAosVisibility = () => {
                if (typeof AOS === 'undefined') return;
                items.forEach((item) => {
                    if (item.classList.contains('fun-filter-hidden')) return;
                    if (item.hasAttribute('data-aos')) {
                        item.classList.add('aos-animate');
                    }
                });
                if (typeof AOS.refreshHard === 'function') {
                    AOS.refreshHard();
                } else if (typeof AOS.refresh === 'function') {
                    AOS.refresh();
                }
            };

            const applyFilter = (button, shouldScroll = true) => {
                if (typeof window.closeProjectModal === 'function') {
                    window.closeProjectModal();
                }

                const filter = button.dataset.filter || 'all';
                const keywords = (button.dataset.keywords || '')
                    .split(',')
                    .map((value) => value.trim().toLowerCase())
                    .filter(Boolean);
                let firstMatch = null;
                const shouldFlip = shouldScroll && !reducedMotionQuery.matches && !scope.classList.contains('carousel-track');
                const firstRects = shouldFlip ? new Map() : null;

                if (shouldFlip) {
                    items.forEach((item) => {
                        if (item.classList.contains('fun-filter-hidden')) return;
                        firstRects.set(item, item.getBoundingClientRect());
                    });
                }

                group.querySelectorAll('.fun-filter-btn').forEach((btn) => {
                    const isActive = btn === button;
                    btn.classList.toggle('is-active', isActive);
                    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                });

                items.forEach((item) => {
                    const text = item.textContent.toLowerCase();
                    const category = item.dataset.category; 
                    let matches = false;
                    
                    if (filter === 'all') {
                        matches = true;
                    } else if (category && category === filter) {
                        matches = true;
                    } else {
                        // Fallback to keyword search
                        matches = keywords.some((keyword) => text.includes(keyword));
                    }

                    if (matches && !firstMatch) {
                        firstMatch = item;
                    }

                    const allowFocus = !scope.classList.contains('carousel-track');
                    item.classList.toggle('fun-filter-hit', filter !== 'all' && matches);
                    item.classList.toggle('fun-filter-focus', allowFocus && filter !== 'all' && matches && item === firstMatch);

                    if (filterMode === 'soft') {
                        item.classList.toggle('fun-filter-dim', !matches);
                        item.classList.remove('fun-filter-hidden');
                    } else {
                        item.classList.toggle('fun-filter-hidden', !matches);
                        item.classList.remove('fun-filter-dim');
                    }

                    updateItemInteractivity(item, !matches);
                    // Greyed cards are only a backdrop, so keep them away from the keyboard and screen readers.
                    item.inert = !matches;
                });

                // Refresh AOS after layout updates to prevent gaps
                requestAnimationFrame(() => {
                    // Measure when the cards first load. Later, greyed cards keep their size
                    // and measuring them again would interrupt the scroll.
                    if ((filterMode !== 'soft' || !shouldScroll) && scope.classList.contains('carousel-track')) window._equalizeCarouselCards?.();
                    refreshAosVisibility();
                });

                if (shouldScroll || shouldFlip) {
                    const target = filter === 'all' ? items[0] : firstMatch;
                    items.forEach((item) => {
                        item.classList.toggle('is-active', item === target);
                    });

                    if (shouldScroll && scope.classList.contains('carousel-track') && target) {
                        window.selectCarouselCard?.(target);
                    }

                    // Scroll to top of list if needed (only for list view)
                    if (shouldScroll && !scope.classList.contains('carousel-track')) {
                        const stickyOffset = 220;
                        const listTop = scope.getBoundingClientRect().top + window.scrollY - stickyOffset;
                        window.scrollTo({
                            top: Math.max(0, listTop),
                            behavior: scrollBehavior()
                        });
                    }

                    requestAnimationFrame(() => {
                        if (shouldFlip && firstRects) {
                            items.forEach((item) => {
                                if (item.classList.contains('fun-filter-hidden')) return;
                                const firstRect = firstRects.get(item);
                                if (!firstRect) return;
                                const lastRect = item.getBoundingClientRect();
                                const deltaX = firstRect.left - lastRect.left;
                                const deltaY = firstRect.top - lastRect.top;

                                if (Math.abs(deltaX) > 0 || Math.abs(deltaY) > 0) {
                                    item.style.transition = 'none';
                                    item.style.transform = `translate(${deltaX}px, ${deltaY}px)`;

                                    requestAnimationFrame(() => {
                                        item.style.transition = 'transform 0.5s cubic-bezier(0.2, 0, 0.2, 1)';
                                        item.style.transform = '';
                                    });
                                }
                            });
                        }
                    });
                }
            };

            // Attach listeners using cloning to prevent duplicates on re-init
            group.querySelectorAll('.fun-filter-btn').forEach((btn) => {
                const newBtn = btn.cloneNode(true);
                btn.parentNode.replaceChild(newBtn, btn);
                newBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    applyFilter(newBtn, true);
                });
            });

            // Re-apply current filter if one is active, otherwise default
            const currentActive = group.querySelector('.fun-filter-btn.is-active');
            if (currentActive) {
                // Don't scroll on re-init
                applyFilter(currentActive, false);
            } else {
                const defaultButton = group.querySelector('.fun-filter-btn');
                if (defaultButton) {
                    applyFilter(defaultButton, false);
                }
            }
        });
    };

    const ensureViewLinkText = (link) => {
        let textSpan = link.querySelector('.view-link-text');
        if (textSpan) return textSpan;
        const textNodes = Array.from(link.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE);
        const textContent = textNodes.map((node) => node.textContent).join(' ').trim() || 'View Project';
        textNodes.forEach((node) => node.remove());
        textSpan = document.createElement('span');
        textSpan.className = 'view-link-text';
        textSpan.textContent = textContent;
        link.insertBefore(textSpan, link.firstChild);
        return textSpan;
    };

    const setViewLinkHint = (link) => {
        const textSpan = ensureViewLinkText(link);
        if (!textSpan.dataset.originalText) {
            textSpan.dataset.originalText = textSpan.textContent.trim();
        }

        link.setAttribute('data-reveal-text', 'Read project details');
    };

    const pageTitle = document.title;
    const modalState = {
        returnScroll: null,
        overlay: null,
        activeTrigger: null,
        closeTimer: null,
        transition: 0,
        sourceCard: null,
        sequence: [],
        position: -1,
        backgroundInert: new Map()
    };

    const getSourceCard = (trigger) => {
        if (!trigger) return null;
        return trigger.closest('.project-card') || trigger.closest('.project-list-card') || trigger.closest('#projectsList > div');
    };

    const applyModalMorph = (modalCard, sourceCard) => {
        if (!modalCard || !sourceCard) return false;
        const cardRect = sourceCard.getBoundingClientRect();
        const modalRect = modalCard.getBoundingClientRect();
        if (!modalRect.width || !modalRect.height) return false;
        const cardCenterX = cardRect.left + cardRect.width / 2;
        const cardCenterY = cardRect.top + cardRect.height / 2;
        const modalCenterX = modalRect.left + modalRect.width / 2;
        const modalCenterY = modalRect.top + modalRect.height / 2;
        const translateX = cardCenterX - modalCenterX;
        const translateY = cardCenterY - modalCenterY;
        const scaleX = Math.max(cardRect.width / modalRect.width, 0.1);
        const scaleY = Math.max(cardRect.height / modalRect.height, 0.1);
        const sourceRadius = window.getComputedStyle(sourceCard).borderRadius || '1rem';
        modalCard.style.setProperty('--modal-translate-x', `${translateX}px`);
        modalCard.style.setProperty('--modal-translate-y', `${translateY}px`);
        modalCard.style.setProperty('--modal-scale-x', scaleX.toFixed(3));
        modalCard.style.setProperty('--modal-scale-y', scaleY.toFixed(3));
        modalCard.style.setProperty('--modal-radius', sourceRadius);
        return true;
    };

    const resetModalMorph = (modalCard) => {
        if (!modalCard) return;
        modalCard.style.removeProperty('--modal-translate-x');
        modalCard.style.removeProperty('--modal-translate-y');
        modalCard.style.removeProperty('--modal-scale-x');
        modalCard.style.removeProperty('--modal-scale-y');
        modalCard.style.removeProperty('--modal-radius');
    };

    const applyModalMorphInstant = (modalCard, sourceCard) => {
        if (!modalCard || !sourceCard) return false;
        const prevTransition = modalCard.style.transition;
        modalCard.style.transition = 'none';
        const didApply = applyModalMorph(modalCard, sourceCard);
        modalCard.offsetHeight; // force reflow
        modalCard.style.transition = prevTransition;
        return didApply;
    };

    const resetModalMorphInstant = (modalCard) => {
        if (!modalCard) return;
        const prevTransition = modalCard.style.transition;
        modalCard.style.transition = 'none';
        resetModalMorph(modalCard);
        modalCard.offsetHeight; // force reflow
        modalCard.style.transition = prevTransition;
    };

    const setModalScrollbarCompensation = (enabled) => {
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        const value = enabled && scrollbarWidth > 0 ? `${scrollbarWidth}px` : '0px';
        document.documentElement.style.setProperty('--modal-scrollbar-width', value);
    };

    const formatImpactValueDisplay = (value) => {
        const raw = String(value || '').trim();
        if (!raw) return '';

        if (/^\d+(?:\.\d+)?%$/.test(raw)) return `About ${raw}`;

        const expandCompactThousands = (input) => {
            const compactMatch = String(input || '').trim().match(/^(\d+(?:\.\d+)?)\s*[Kk]$/);
            if (!compactMatch) return String(input || '').trim();
            const baseNumber = Number(compactMatch[1]);
            if (!Number.isFinite(baseNumber)) return String(input || '').trim();
            const expanded = Math.round(baseNumber * 1000);
            return expanded.toLocaleString('en-US');
        };

        const trailingPlusMatch = raw.match(/^(\d[\d,]*(?:\.\d+)?(?:\s*[Kk])?)\+$/);
        if (trailingPlusMatch) {
            const normalized = expandCompactThousands(trailingPlusMatch[1]);
            return `${normalized}+`;
        }

        if (/^\d+(?:\.\d+)?\s*[Kk]$/.test(raw)) {
            return expandCompactThousands(raw);
        }

        if (/^\d[\d,]*(?:\.\d+)?$/.test(raw)) {
            const integerLike = /^\d[\d,]*$/.test(raw);
            if (integerLike) {
                const plainDigits = raw.replace(/,/g, '');
                return Number(plainDigits).toLocaleString('en-US');
            }
        }

        return raw;
    };

    const PROJECT_DETAIL_REPO_BASES = [
        { prefix: 'scripts/', base: 'https://github.com/toughdave/scripting/blob/main/' },
        { prefix: 'data/', base: 'https://github.com/toughdave/scripting/blob/main/' },
        { prefix: 'powerbi/', base: 'https://github.com/toughdave/scripting/blob/main/' }
    ];

    const buildProjectDetailRepoUrl = (reference) => {
        const normalizedRef = String(reference || '').trim().replace(/^\.\//, '');
        if (!normalizedRef) return '';

        const baseEntry = PROJECT_DETAIL_REPO_BASES.find((entry) => normalizedRef.toLowerCase().startsWith(entry.prefix));
        if (!baseEntry) return '';

        const encodedPath = normalizedRef
            .split('/')
            .map((segment) => encodeURIComponent(segment))
            .join('/');

        return `${baseEntry.base}${encodedPath}`;
    };

    // Build the dialog with text nodes. Only fixed tag, icon and class names
    // come from the template. CMS copy never becomes a fragment of HTML.
    const addElement = (parent, tag, className, text) => {
        const child = document.createElement(tag);
        if (className) child.className = className;
        if (text != null) child.textContent = text;
        parent.append(child);
        return child;
    };

    const appendProjectParagraph = (parent, text) => {
        const paragraph = addElement(parent, 'p');
        const heading = text.match(/^([A-Z][A-Za-z ,&’-]{2,48}): /);
        if (heading) {
            addElement(paragraph, 'strong', '', heading[1]);
            text = ' ' + text.slice(heading[0].length);
        }
        let end = 0;
        for (const match of text.matchAll(/`([^`]+)`|https?:\/\/[^\s<>"']+/g)) {
            paragraph.append(text.slice(end, match.index));
            const reference = match[1];
            const label = reference || match[0].replace(/[.,;:)]+$/, '');
            const href = sanitizeUrl(reference ? buildProjectDetailRepoUrl(label) : label,
                { allowHash: false, allowMailto: false, allowRelative: false, fallback: '' });
            if (href) externalLink(addElement(paragraph, 'a', 'project-detail-inline-link', label), href);
            else if (reference) addElement(paragraph, 'code', '', label);
            else paragraph.append(label);
            end = match.index + (reference ? match[0].length : label.length);
        }
        paragraph.append(text.slice(end));
    };

    const splitProjectDetailParagraphs = (detail) => {
        const raw = String(detail || '').trim();
        if (!raw) return [];

        const marker = /\bCurrent Implementation:/i;
        const match = marker.exec(raw);
        if (!match) return [raw];

        const workContextPart = raw.slice(0, match.index).trim();
        const currentImplementationPart = raw.slice(match.index).trim();

        return [workContextPart, currentImplementationPart].filter(Boolean);
    };

    const appendProjectBody = (body, project) => {
        const section = addElement(body, 'div', 'project-modal-section');
        addElement(section, 'h4', '', 'Project details');
        const details = addElement(section, 'div', 'project-modal-details');
        const dark = document.documentElement.getAttribute('data-theme') === 'dark';
        const imagePath = value => {
            const path = String(value || '').trim();
            return /^\/?img\/[\w .+/-]+$/i.test(path) && !path.split('/').includes('..') ? path : '';
        };
        if (!project.details?.length) addElement(details, 'p', '', 'No additional details yet.');
        (project.details || []).forEach((detail, index) => {
            for (const text of splitProjectDetailParagraphs(detail)) appendProjectParagraph(details, text);
            for (const image of project.images || []) {
                if (image.afterDetail !== index) continue;
                const src = (dark && imagePath(image.srcDark)) || imagePath(image.src);
                if (!src) continue;
                const figure = addElement(details, 'figure', 'project-detail-figure');
                const img = addElement(figure, 'img', 'project-detail-img');
                Object.assign(img, {alt: image.alt || '', loading: 'lazy', decoding: 'async', src});
                if (image.caption) addElement(figure, 'figcaption', 'project-detail-img-caption', image.caption);
            }
        });
        if (!project.impact?.length) return;
        const impact = addElement(body, 'div', 'project-modal-section');
        const numbered = project.impact.some(item => /^\d[\d,]*\+$/.test(item.value));
        addElement(impact, 'h4', '', numbered ? 'Impact' : 'At a glance');
        const grid = addElement(impact, 'div', 'project-modal-impact-grid');
        for (const item of project.impact) {
            const card = addElement(grid, 'div', 'project-modal-impact-card');
            addElement(card, 'span', 'impact-value', formatImpactValueDisplay(item.value));
            addElement(card, 'span', 'impact-label', item.label);
            if (item.detail) addElement(card, 'span', 'impact-detail', item.detail);
        }
    };

    const appendProjectLinks = (header, project, link, readsInPage) => {
        const pdf = sanitizeUrl(project.pdf, { allowHash: false, allowMailto: false, fallback: '' });
        const source = sanitizeUrl(project.sourceUrl, {
            allowHash: false, allowMailto: false, allowRelative: false, fallback: ''
        });
        const hasPage = /^[a-z0-9][a-z0-9-]*$/.test(project.id || '');
        if (!link && !pdf && !source && !hasPage) return;
        const links = addElement(header, 'div', 'project-modal-links');
        const action = (icon, label, suffix = '', button = false) => {
            const control = addElement(links, button ? 'button' : 'a', 'project-modal-link' + suffix);
            addElement(control, 'i', 'w-4 h-4').dataset.feather = icon;
            control.append(' ');
            if (button) addElement(control, 'span', 'case-study-label', label);
            else control.append(label);
            return control;
        };
        if (hasPage && project.demo) {
            const demo = action('play', 'Try the demo', ' project-modal-link--demo');
            demo.href = '/projects/' + project.id + '.html#try-it';
            demo.dataset.umamiEvent = 'project-demo';
            demo.dataset.umamiEventProject = project.id;
        }
        if (readsInPage) {
            const toggle = action('book-open', 'Read case notes', ' project-modal-link--casestudy', true);
            toggle.type = 'button';
            toggle.dataset.caseStudy = link;
            toggle.setAttribute('aria-expanded', 'false');
        } else if (link) {
            externalLink(action('external-link', project.linkText || 'View Publication'), link);
        }
        if (hasPage) {
            const page = action('link', 'Open full page', ' project-modal-link--page');
            page.href = '/projects/' + project.id + '.html';
            page.dataset.umamiEvent = 'project-full-page';
            page.dataset.umamiEventProject = project.id;
        }
        if (source) externalLink(action('globe', project.sourceText || 'View Live Source', ' project-modal-link--source'), source);
        if (pdf) externalLink(action('file-text', 'Download PDF', ' project-modal-link--pdf'), pdf);
    };

    const syncModalDateSpacing = () => {};

    const ensureProjectModal = () => {
        if (modalState.overlay) return modalState.overlay;
        const overlay = document.createElement('div');
        overlay.className = 'project-modal-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.innerHTML = `
            <div class="project-modal-card" role="dialog" aria-modal="true" aria-labelledby="project-modal-title" tabindex="-1">
                <button type="button" class="project-modal-close close-control" aria-label="Close project details">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
                <div class="case-toolbar">
                    <div class="case-pager" role="group" aria-label="Browse projects">
                        <button type="button" data-step="-1" aria-label="Previous project" aria-keyshortcuts="ArrowLeft">
                            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
                        </button>
                        <span class="case-position"><span class="case-number"></span> <span aria-hidden="true">/</span> <span class="case-count"></span></span>
                        <button type="button" data-step="1" aria-label="Next project" aria-keyshortcuts="ArrowRight">
                            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
                        </button>
                        <span class="case-collection"></span>
                    </div>
                    <span class="sr-only" role="status" aria-atomic="true"></span>
                </div>
                <div class="project-modal-content"></div>
            </div>
        `;
        document.body.appendChild(overlay);
        const closeBtn = overlay.querySelector('.project-modal-close');

        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) {
                closeProjectModal();
            }
        });

        closeBtn.addEventListener('click', () => closeProjectModal());
        overlay.querySelectorAll('[data-step]').forEach(button => {
            button.addEventListener('click', () => stepProject(Number(button.dataset.step)));
        });

        // The close button and pager sit outside both responsive scroll regions.
        // Forward scroll keys only when the focused element cannot scroll natively.
        overlay.addEventListener('keydown', event => {
            const { key, target } = event;
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
                !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(key) ||
                target.closest('input, textarea, select, [contenteditable], [role="slider"], pre') ||
                (key === ' ' && target.closest('button, a'))) return;

            const content = overlay.querySelector('.project-modal-content');
            const scroller = getComputedStyle(content).overflowY === 'auto'
                ? content : content.querySelector('.project-modal-body');
            if (scroller.contains(target) || scroller.scrollHeight <= scroller.clientHeight) return;

            const page = Math.round(scroller.clientHeight * 0.9);
            const top = {
                ArrowDown: 40, ArrowUp: -40, PageDown: page, PageUp: -page,
                Home: -scroller.scrollHeight, End: scroller.scrollHeight, ' ': page
            }[key];
            event.preventDefault();
            scroller.scrollBy({ top, behavior: 'instant' });
        });

        document.addEventListener('keydown', (event) => {
            if (!document.body.classList.contains('project-modal-open')) return;
            if (['ArrowLeft','ArrowRight'].includes(event.key) && !event.altKey && !event.ctrlKey &&
                !event.metaKey && !event.shiftKey && !event.defaultPrevented && modalState.sequence.length > 1 &&
                !event.target.closest('input, textarea, select, [contenteditable], [role="slider"], pre')) {
                event.preventDefault();
                stepProject(event.key === 'ArrowLeft' ? -1 : 1);
                return;
            }
            if (event.key === 'Escape') {
                event.preventDefault();
                closeProjectModal();
            }
            if (event.key === 'Tab') {
                const card = overlay.querySelector('.project-modal-card');
                const controls = Array.from(card.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')).filter(element => element.getClientRects().length);
                const first = controls[0];
                const last = controls[controls.length - 1];
                if (!first) { event.preventDefault(); card.focus(); return; }
                if (event.shiftKey && (document.activeElement === first || document.activeElement === card)) {
                    event.preventDefault(); last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault(); first.focus();
                }
            }
        });

        modalState.overlay = overlay;
        return overlay;
    };

    // Read the ordered cards once, after the gallery or featured carousel is filtered.
    // Keep the original opener for the return animation and focus restoration.
    const captureProjectSequence = project => {
        const scope = document.querySelector('#projectsList, #projectsCarousel');
        const cards = scope?.querySelectorAll('.project-card:not(.fun-filter-dim,.fun-filter-hidden,[hidden])') || [];
        const sequence = Array.from(cards, projectForCard).filter(Boolean);
        const index = sequence.findIndex(item => item.id === project.id);
        modalState.sequence = index === -1 ? [project] : sequence;
        modalState.position = Math.max(0, index);
        const active = document.querySelector('#projects .fun-filter-btn.is-active');
        const collection = active && active.dataset.filter !== 'all' ? active.textContent.trim()
            : scope?.id === 'projectsCarousel' ? 'Featured projects' : 'All projects';
        const pager = modalState.overlay.querySelector('.case-pager');
        pager.hidden = modalState.sequence.length < 2;
        pager.querySelector('.case-collection').textContent = collection;
        pager.querySelector('.case-count').textContent = modalState.sequence.length;
    };

    const stepProject = direction => {
        const { overlay, sequence, position } = modalState;
        if (sequence.length < 2 || overlay.dataset.closing || !overlay.classList.contains('is-active')) return;
        modalState.position = (position + direction + sequence.length) % sequence.length;
        const project = sequence[modalState.position];
        const content = overlay.querySelector('.project-modal-content');
        const focusInContent = content.contains(document.activeElement);
        // All steps belong to a single history entry. Direct links have no
        // preceding gallery entry of their own and must keep that distinction.
        const url = new URL(window.location.href);
        const ownsEntry = history.state?.projectModal === url.searchParams.get('project');
        url.searchParams.set('project', project.id);
        if (location.protocol !== 'file:') {
            history.replaceState(ownsEntry ? { ...history.state, projectModal: project.id } : history.state, '', url);
        }
        renderProjectModal(project);
        bindModalScroll(overlay);
        if (focusInContent) overlay.querySelector('.project-modal-card').focus({ preventScroll: true });
        const status = overlay.querySelector('.case-toolbar [role="status"]');
        status.textContent = `${project.title}, project ${modalState.position + 1} of ${sequence.length}`;
        if (!reducedMotionQuery.matches && content.animate) {
            content.getAnimations().forEach(animation => animation.cancel());
            content.animate([{ opacity: .55, transform: `translateX(${direction * 22}px)` },
                { opacity: 1, transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.22,.8,.24,1)' });
        }
        trackEvent('project-view', { project: project.id });
    };

    const renderProjectModal = (project) => {
        const overlay = ensureProjectModal();
        const content = overlay.querySelector('.project-modal-content');
        overlay.querySelector('.case-number').textContent = modalState.position + 1;
        content.scrollTop = 0;
        const title = project.title || 'Project details';
        document.title = title + ' | ' + pageTitle;
        const safeLinkHref = sanitizeUrl(project.link, { allowHash: false, allowMailto: false, fallback: '' });
        const readsInPage = isLocalMarkdown(safeLinkHref);

        // Fetch the markdown on first open, render it in place, and keep a
        // download link for anyone who wants the file itself.
        const wireCaseStudyToggle = (scope, href) => {
            const button = scope.querySelector('.project-modal-link--casestudy');
            const section = scope.querySelector('.project-modal-section--casestudy');
            if (!button || !section) return;
            const body = section.querySelector('.project-modal-casestudy-body');
            let loaded = false;

            button.addEventListener('click', async () => {
                const opening = section.hidden;
                section.hidden = !opening;
                button.setAttribute('aria-expanded', String(opening));
                const label = button.querySelector('.case-study-label');
                if (label) label.textContent = opening ? 'Hide case notes' : 'Read case notes';
                if (!opening || loaded) {
                    if (opening) section.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
                    return;
                }
                body.innerHTML = '<p class="project-modal-casestudy-status">Loading case study...</p>';
                try {
                    const response = await fetch(href, { credentials: 'same-origin' });
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    const markdown = await response.text();
                    if (!section.isConnected) return;
                    const example = markdown.split(/^## A closer look\s*$/m)[1]?.split(/^## Related material\s*$/m)[0];
                    body.innerHTML = renderCaseStudyMarkdown(example?.trim() || markdown)
                        + `<p class="project-modal-casestudy-download"><a href="${escapeHTML(href)}" download>Download this case study (Markdown)</a></p>`;
                    loaded = true;
                    trackEvent('case-study-read', { project: project.id || '' });
                    if (!section.hidden) section.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
                } catch (error) {
                    body.innerHTML = `<p class="project-modal-casestudy-status">Could not load the case study here. <a href="${escapeHTML(href)}" download>Download it instead</a>.</p>`;
                }
            });
        };

        const fragment = document.createDocumentFragment();
        const modalHeader = addElement(fragment, 'div', 'project-modal-header');
        const workContext = addElement(modalHeader, 'p', 'project-work-context', projectContext(project));
        appendJournal(workContext, project);
        const hero = addElement(modalHeader, 'div', 'project-modal-hero');
        const cover = addElement(hero, 'div', 'project-modal-image');
        const img = document.createElement('img');
        Object.assign(img, coverData(project, '(max-width: 768px) 32vw, 390px', true));
        cover.append(img);
        const intro = addElement(hero, 'div', 'project-modal-intro');
        addElement(intro, 'h3', '', title).id = 'project-modal-title';
        addElement(modalHeader, 'p', 'project-modal-summary', project.summary || project.description || '');
        const tags = addElement(modalHeader, 'div', 'project-modal-tags');
        for (const tag of project.tags || []) addElement(tags, 'span', 'project-modal-tag', tag);
        appendProjectLinks(modalHeader, project, safeLinkHref, readsInPage);
        const body = addElement(fragment, 'div', 'project-modal-body');
        body.setAttribute('role', 'region');
        body.setAttribute('aria-labelledby', 'project-modal-title');
        body.tabIndex = 0;
        appendProjectBody(body, project);
        if (readsInPage) {
            const notes = addElement(body, 'div', 'project-modal-section project-modal-section--casestudy');
            notes.hidden = true;
            addElement(notes, 'h4', '', 'A closer look');
            addElement(notes, 'div', 'project-modal-casestudy-body').setAttribute('aria-live', 'polite');
            wireCaseStudyToggle(fragment, safeLinkHref);
        }
        content.replaceChildren(fragment);
        if (typeof feather !== 'undefined') feather.replace();
        syncModalDateSpacing(modalHeader);
    };

    const openProjectModal = (project, trigger) => {
        if (!project) return;
        if (modalState.closeTimer) {
            clearTimeout(modalState.closeTimer);
            modalState.closeTimer = null;
        }
        const overlay = ensureProjectModal();
        const transition = ++modalState.transition;
        // Back and Forward can switch projects before the return animation ends.
        if (modalState.sourceCard) {
            modalState.sourceCard.classList.remove('project-card--morphing');
            modalState.sourceCard.style.removeProperty('opacity');
            modalState.activeTrigger?.setAttribute('aria-expanded', 'false');
        }
        trigger?.setAttribute('aria-expanded', 'true');
        modalState.activeTrigger = trigger || null;
        const modalCard = overlay.querySelector('.project-modal-card');
        const sourceCard = getSourceCard(trigger);
        modalState.sourceCard = sourceCard || null;

        captureProjectSequence(project);
        overlay.querySelector('.case-toolbar [role="status"]').textContent = '';
        modalState.returnScroll = null;
        if (project.id) {
            const url = new URL(window.location.href);
            if (location.protocol !== 'file:' && url.searchParams.get('project') !== project.id) {
                url.searchParams.set('project', project.id);
                modalState.returnScroll = { top: window.scrollY, left: window.scrollX };
                history.pushState({ projectModal: project.id }, '', url);
            }
        }
        renderProjectModal(project);
        trackEvent('project-view', { project: project.id || '' });
        Array.from(document.body.children).forEach(element => {
            if (element === overlay || element.tagName === 'SCRIPT' || modalState.backgroundInert.has(element)) return;
            modalState.backgroundInert.set(element, element.inert);
            element.inert = true;
        });
        overlay.classList.remove('is-closing');
        delete overlay.dataset.closing;

        bindModalScroll(overlay);

        // Position modal at source card, start invisible
        modalCard.style.setProperty('--modal-card-opacity', '0');
        if (sourceCard && !reducedMotionQuery.matches) {
            applyModalMorphInstant(modalCard, sourceCard);
            sourceCard.classList.add('project-card--morphing');
        }

        setModalScrollbarCompensation(true);
        document.body.classList.add('project-modal-open');
        document.documentElement.classList.add('project-modal-open');
        overlay.classList.add('is-active');
        overlay.setAttribute('aria-hidden', 'false');

        modalCard.focus({ preventScroll: true });

        // Never wait for animation frames when motion is disabled. Ignore frames
        // belonging to a previous dialog when opening or closing in quick succession.
        const reveal = () => {
            if (transition !== modalState.transition) return;
            if (sourceCard) sourceCard.style.opacity = '0';
            modalCard.style.setProperty('--modal-card-opacity', '1');
            modalCard.style.setProperty('--modal-translate-x', '0px');
            modalCard.style.setProperty('--modal-translate-y', '0px');
            modalCard.style.setProperty('--modal-scale-x', '1');
            modalCard.style.setProperty('--modal-scale-y', '1');
            modalCard.style.setProperty('--modal-radius', '1.5rem');
        };
        if (reducedMotionQuery.matches) reveal();
        else requestAnimationFrame(() => requestAnimationFrame(reveal));

        // Clean up morphing class after animation completes
        const morphDuration = reducedMotionQuery.matches ? 0 : 420;
        setTimeout(() => {
            if (transition !== modalState.transition) return;
            if (sourceCard) sourceCard.classList.remove('project-card--morphing');
        }, morphDuration);

    };

    const bindModalScroll = overlay => {
        // Scroll listener: toggle compact header with hysteresis to prevent jitter
        const modalBody = overlay.querySelector('.project-modal-body');
        const modalHeader = overlay.querySelector('.project-modal-header');
        let headerShrinkEnabled = false;
        const shrinkActivateThreshold = 130;
        const shrinkDeactivateThreshold = 32;

        // Determine if body content is long enough for header shrink to fully complete.
        const checkHeaderShrinkEligibility = () => {
            if (!modalBody || !modalHeader) return false;
            const scrollable = modalBody.scrollHeight - modalBody.clientHeight;
            const headerH = modalHeader.offsetHeight;
            const estimatedGain = headerH * 0.45;
            return scrollable > (shrinkActivateThreshold + estimatedGain);
        };

        if (modalBody && modalHeader) {
            modalBody.onscroll = () => {
                if (!headerShrinkEnabled) return;
                const st = modalBody.scrollTop;
                let headerStateChanged = false;
                if (st > shrinkActivateThreshold && !modalHeader.classList.contains('is-scrolled')) {
                    modalHeader.classList.add('is-scrolled');
                    headerStateChanged = true;
                } else if (st <= shrinkDeactivateThreshold && modalHeader.classList.contains('is-scrolled')) {
                    modalHeader.classList.remove('is-scrolled');
                    headerStateChanged = true;
                }
                if (headerStateChanged) {
                    requestAnimationFrame(() => syncModalDateSpacing(modalHeader));
                }
            };
        }

        // A replaced project leaves detached elements behind while images load.
        requestAnimationFrame(() => {
            if (modalBody?.isConnected) headerShrinkEnabled = checkHeaderShrinkEligibility();
        });
    };

    const closeProjectModal = () => {
        if (!modalState.overlay) return;
        const overlay = modalState.overlay;
        if (!overlay.classList.contains('is-active')) {
            modalState.activeTrigger = null;
            return;
        }
        if (overlay.dataset.closing === 'true') return;

        if (modalState.closeTimer) {
            clearTimeout(modalState.closeTimer);
            modalState.closeTimer = null;
        }

        const transition = ++modalState.transition;
        overlay.dataset.closing = 'true';
        document.title = pageTitle;
        const opener = modalState.activeTrigger;
        const scroll = modalState.returnScroll;
        modalState.returnScroll = null;
        // Fragment traversal can move the viewport after popstate. Restore only
        // the position saved by a card click, leaving other history entries alone.
        const restoreCardScroll = () => {
            if (!scroll || transition !== modalState.transition || !opener?.isConnected) return;
            window.scrollTo({ ...scroll, behavior: 'instant' });
        };
        const restoreAfterTraversal = () => {
            if (transition !== modalState.transition || !opener?.isConnected) return;
            if (scroll) requestAnimationFrame(restoreCardScroll);
            // Firefox can clear focus after a reduced-motion close.
            if (!overlay.classList.contains('is-active') && document.activeElement === document.body) {
                opener.focus({ preventScroll: true });
            }
        };
        const url = new URL(window.location.href);
        if (location.protocol !== 'file:' && url.searchParams.has('project')) {
            if (history.state?.projectModal === url.searchParams.get('project')) {
                window.addEventListener('popstate', restoreAfterTraversal, { once: true });
                history.back();
            } else {
                // A direct link has no gallery entry behind it.
                url.searchParams.delete('project');
                history.replaceState(history.state, '', url);
            }
        } else if (scroll) {
            // Browser Back has already removed the query.
            restoreAfterTraversal();
        }
        const modalCard = overlay.querySelector('.project-modal-card');
        const sourceCard = modalState.sourceCard || getSourceCard(modalState.activeTrigger);

        // Prepare source card for crossfade back in
        if (sourceCard) {
            sourceCard.classList.add('project-card--morphing');
            sourceCard.style.opacity = '0';
            sourceCard.offsetHeight; // force reflow so transition starts from 0
        }

        // Add is-closing (switches to close easing, starts backdrop fade)
        overlay.classList.add('is-closing');

        // Morph modal to card position + fade out, fade source card back in
        if (!reducedMotionQuery.matches) requestAnimationFrame(() => {
            if (transition !== modalState.transition || !overlay.dataset.closing) return;
            if (sourceCard) {
                applyModalMorph(modalCard, sourceCard);
                sourceCard.style.opacity = '1';
            }
            modalCard.style.setProperty('--modal-card-opacity', '0');
        });

        const closeDuration = reducedMotionQuery.matches ? 0 : 420;

        modalState.closeTimer = setTimeout(() => {
            // Full cleanup after animation completes
            overlay.classList.remove('is-active', 'is-closing');
            document.body.classList.remove('project-modal-open');
            document.documentElement.classList.remove('project-modal-open');
            setModalScrollbarCompensation(false);
            resetModalMorphInstant(modalCard);
            modalCard.style.setProperty('--modal-card-opacity', '0');

            if (sourceCard) {
                sourceCard.classList.remove('project-card--morphing');
                sourceCard.style.removeProperty('opacity');
            }
            modalState.backgroundInert.forEach((wasInert, element) => { element.inert = wasInert; });
            modalState.backgroundInert.clear();
            // A late fragment scroll can undo the first frame during the morph.
            // Restore the card once the page is unlocked, before focus returns.
            restoreCardScroll();
            if (modalState.activeTrigger) {
                modalState.activeTrigger.setAttribute('aria-expanded', 'false');
                modalState.activeTrigger.focus({ preventScroll: true });
            }
            overlay.setAttribute('aria-hidden', 'true');
            // A deep link or reload has no saved gallery position. Wait for the
            // scroll lock to lift, then account for partial clipping and sticky UI.
            if (!scroll && opener) requestAnimationFrame(() => {
                if (transition !== modalState.transition || document.activeElement !== opener) return;
                const rect = opener.getBoundingClientRect();
                const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
                if (rect.top < 0 || rect.bottom > innerHeight || !opener.contains(hit)) {
                    opener.scrollIntoView({ block: 'center', behavior: 'instant' });
                }
            });
            modalState.activeTrigger = null;
            modalState.sourceCard = null;
            modalState.sequence = [];
            modalState.position = -1;
            delete overlay.dataset.closing;
            modalState.closeTimer = null;
        }, closeDuration);
    };

    window.closeProjectModal = closeProjectModal;

    window.addEventListener('resize', () => {
        if (!modalState.overlay || !modalState.overlay.classList.contains('is-active')) return;
        const openHeader = modalState.overlay.querySelector('.project-modal-header');
        syncModalDateSpacing(openHeader);
    });

    const setupProjectCardReveal = () => {
        ensureProjectModal();
        document.querySelectorAll('.view-link').forEach((link) => {
            if (link.dataset.funRevealBound) return;
            link.dataset.funRevealBound = 'true';
            const data = projectForCard(link.closest('.project-card'));
            if (data?.id) link.href = 'projects.html?project=' + encodeURIComponent(data.id);
            link.addEventListener('click', (event) => {
                if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                const card = link.closest('.project-card') || link.closest('.project-list-card') || link.closest('#projectsList > div');
                if (!card) return;
                const project = projectForCard(card);
                if (!project) return;
                openProjectModal(project, link);
            });
        });

        // Mobile: make entire carousel card surface clickable
        const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches
            || ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
        if (isTouchDevice) {
            document.querySelectorAll('#projectsCarousel .project-card').forEach((card) => {
                if (card.dataset.cardTapBound) return;
                card.dataset.cardTapBound = 'true';
                card.style.cursor = 'pointer';
                card.addEventListener('click', (event) => {
                    // Don't intercept if user tapped a link/button directly
                    if (event.target.closest('a, button')) return;
                    // Don't open modal for greyed-out or hidden filtered cards
                    if (card.classList.contains('fun-filter-dim') || card.classList.contains('fun-filter-hidden')) return;
                    const project = projectForCard(card);
                    if (!project) return;
                    const link = card.querySelector('.view-link');
                    openProjectModal(project, link || card);
                });
            });
        }
    };

    const updateViewLinks = () => {
        document.querySelectorAll('.view-link').forEach((link) => {
            link.classList.add('fun-view-link');
            setViewLinkHint(link);
            if (!link.hasAttribute('aria-expanded')) {
                link.setAttribute('aria-expanded', 'false');
            }
        });
    };

    window.openRequestedProject = () => {
        const id = new URL(window.location.href).searchParams.get('project');
        if (!id) {
            if (modalState.overlay?.classList.contains('is-active')) closeProjectModal();
            return;
        }
        const project = window.portfolioProjects?.find(item => item.id === id);
        if (project) {
            const card = Array.from(document.querySelectorAll('.project-card')).find(element => projectForCard(element)?.id === id);
            openProjectModal(project, card?.querySelector('.view-link'));
        }
    };
    window.addEventListener('popstate', window.openRequestedProject);
    window.setupProjectCardReveal = setupProjectCardReveal;
    window.setupProjectFilters = setupProjectFilters;
    window.updateViewLinks = updateViewLinks;

    // Initialize Feather icons
    if (typeof feather !== 'undefined') feather.replace();
    
    // Global setup
    setupStickySectionTitles();
    loadProjects(); // Load dynamic projects
    setupProjectFilters();
    setupProjectCardReveal();
    updateViewLinks();

    // Update active nav states
    updateActiveNavStates();
    setupScrollSpy();
    
    // Load version
    loadVersion();

    // Update footer year
    updateFooterYear();

    // Keep the primary heading readable while CMS content loads.
    const typingElement = document.getElementById('typing-text');
    if (typingElement) {
        const heading = typingElement.dataset.text || typingElement.textContent.trim();
        if (typingElement.textContent !== heading) typingElement.textContent = heading;
    }

    // Back to Top Button
    const backToTopButton = document.getElementById('backToTop');
    if (backToTopButton) {
        // A direct role link can restore scroll before the listener is ready.
        const syncBackToTop = () => backToTopButton.classList.toggle('show', window.scrollY > 300);
        window.addEventListener('scroll', syncBackToTop, { passive: true });
        syncBackToTop();

        backToTopButton.addEventListener('click', function() {
            window.scrollTo({
                top: 0,
                behavior: scrollBehavior()
            });
        });
    }
    
    // Fix mailto: links on mobile — prevent email clients from using anchor text as display name
    document.addEventListener('click', (e) => {
        const mailLink = e.target.closest('a[href^="mailto:"]');
        if (!mailLink) return;
        e.preventDefault();
        const email = mailLink.getAttribute('href').replace('mailto:', '').split('?')[0];
        window.location.href = 'mailto:' + encodeURIComponent(email).replace(/%40/g, '@');
    });

    // Carousel loading animation fix
    const carousel = document.getElementById('projectsCarousel');
    if (carousel) {
        requestAnimationFrame(() => {
            setTimeout(() => {
                carousel.classList.add('loaded');
            }, 150);
        });
    }

});

// Navigation state updates
window.addEventListener('hashchange', updateActiveNavStates);
window.addEventListener('load', updateActiveNavStates);
document.addEventListener('site-settings-applied', () => {
    updateActiveNavStates();
    setupScrollSpy();
});