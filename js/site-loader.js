/* ===== SITE LOADER — CMS-driven dynamic content & section visibility ===== */
(function () {
    'use strict';

    const SECTION_MAP = {
        hero:         '#intro',
        about:        '#about',
        skills:       '#skills',
        scriptLibrary:'#script-library',
        experience:   '#experience',
        projects:     '#projects',
        process:      '#process',
        testimonials: '#testimonials',
        contact:      '#contact'
    };

    const DEFAULT_SECTION_ORDER = [
        'hero',
        'about',
        'experience',
        'projects',
        'skills',
        'scriptLibrary',
        'process',
        'testimonials',
        'contact'
    ];

    const DEFAULT_NAV_ORDER = [
        'hero',
        'about',
        'experience',
        'projects',
        'skills',
        'scriptLibrary',
        'process',
        'testimonials',
        'contact'
    ];

    const DEFAULT_PRIMARY_NAV_ORDER = ['hero', 'about', 'experience', 'projects'];
    const DEFAULT_SECONDARY_NAV_ORDER = ['skills', 'scriptLibrary', 'process', 'testimonials'];
    const SCROLL_RESTORE_STORAGE_KEY = 'site-scroll-positions-v1';

    const BUILTIN_NAV_ITEMS = {
        hero: {
            key: 'hero',
            label: 'Home',
            group: 'primary',
            sectionKey: 'hero',
            indexHref: 'index.html',
            projectsHref: 'index.html'
        },
        about: {
            key: 'about',
            label: 'About',
            group: 'primary',
            sectionKey: 'about',
            indexHref: 'index.html#about',
            projectsHref: 'index.html#about'
        },
        experience: {
            key: 'experience',
            label: 'Experience',
            group: 'primary',
            sectionKey: 'experience',
            indexHref: 'index.html#experience',
            projectsHref: 'index.html#experience'
        },
        projects: {
            key: 'projects',
            label: 'Projects',
            group: 'primary',
            sectionKey: 'projects',
            indexHref: 'projects.html',
            projectsHref: 'projects.html'
        },
        skills: {
            key: 'skills',
            label: 'Skills',
            group: 'secondary',
            sectionKey: 'skills',
            indexHref: 'index.html#skills',
            projectsHref: 'index.html#skills'
        },
        scriptLibrary: {
            key: 'scriptLibrary',
            label: 'Scripts',
            group: 'secondary',
            sectionKey: 'scriptLibrary',
            indexHref: 'index.html#script-library',
            projectsHref: 'index.html#script-library'
        },
        process: {
            key: 'process',
            label: 'Services',
            group: 'secondary',
            sectionKey: 'process',
            indexHref: 'index.html#process',
            projectsHref: 'index.html#process'
        },
        testimonials: {
            key: 'testimonials',
            label: 'Testimonials',
            group: 'secondary',
            sectionKey: 'testimonials',
            indexHref: 'index.html#testimonials',
            projectsHref: 'index.html#testimonials'
        }
    };

    /* ── Helpers ── */
    function fetchJSON(path) {
        return fetch(path).then(r => r.ok ? r.json() : null).catch(() => null);
    }

    function escapeHTML(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    }

    function sanitizeUrl(value, options = {}) {
        const {
            allowHash = true,
            allowMailto = true,
            allowRelative = true,
            fallback = '#'
        } = options;
        const raw = String(value || '').trim();
        if (!raw) return fallback;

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
    }

    function buildMailtoHref(email) {
        const normalized = String(email || '').trim();
        if (!normalized) return '';
        const encoded = encodeURIComponent(normalized).replace(/%40/g, '@');
        return sanitizeUrl(`mailto:${encoded}`, {
            allowHash: false,
            allowMailto: true,
            allowRelative: false,
            fallback: ''
        });
    }

    function buildEmailLink(email) {
        const emailText = String(email || '').trim();
        const safeLabel = escapeHTML(emailText);
        const safeHref = buildMailtoHref(emailText);
        if (!safeHref) {
            return `<span class="contact-email-text">${safeLabel}</span>`;
        }
        return `<a href="${escapeHTML(safeHref)}" class="contact-email-text">${safeLabel}</a>`;
    }

    function normalizeOrderEntry(entry) {
        if (typeof entry === 'string') return entry.trim();
        if (!entry || typeof entry !== 'object') return '';
        if (typeof entry.section === 'string') return entry.section.trim();
        if (typeof entry.item === 'string') return entry.item.trim();
        const firstString = Object.values(entry).find(value => typeof value === 'string');
        return firstString ? firstString.trim() : '';
    }

    function resolveOrder(rawOrder, fallback) {
        const allowedKeys = new Set(Object.keys(SECTION_MAP));
        const normalized = Array.isArray(rawOrder)
            ? rawOrder.map(normalizeOrderEntry).filter(Boolean)
            : [];
        const resolved = [];

        normalized.forEach((key) => {
            if (allowedKeys.has(key) && !resolved.includes(key)) {
                resolved.push(key);
            }
        });

        (Array.isArray(fallback) ? fallback : []).forEach((key) => {
            if (allowedKeys.has(key) && !resolved.includes(key)) {
                resolved.push(key);
            }
        });

        return resolved;
    }

    function normalizeNavKey(entry) {
        if (typeof entry === 'string') return entry.trim();
        if (!entry || typeof entry !== 'object') return '';
        if (typeof entry.key === 'string') return entry.key.trim();
        return normalizeOrderEntry(entry);
    }

    function resolveNavOrder(rawOrder, fallback, allowedKeys) {
        const normalized = Array.isArray(rawOrder)
            ? rawOrder.map(normalizeNavKey).filter(Boolean)
            : [];
        const resolved = [];

        normalized.forEach((key) => {
            if (allowedKeys.has(key) && !resolved.includes(key)) {
                resolved.push(key);
            }
        });

        (Array.isArray(fallback) ? fallback : []).forEach((key) => {
            if (allowedKeys.has(key) && !resolved.includes(key)) {
                resolved.push(key);
            }
        });

        return resolved;
    }

    function normalizeCustomNavItems(rawItems) {
        if (!Array.isArray(rawItems)) return [];
        return rawItems
            .map((item) => {
                if (!item || typeof item !== 'object') return null;
                const key = typeof item.key === 'string' ? item.key.trim() : '';
                if (!key) return null;
                const label = typeof item.label === 'string' && item.label.trim() ? item.label.trim() : key;
                const indexHref = typeof item.indexHref === 'string' ? item.indexHref.trim() : '';
                if (!indexHref) return null;
                const projectsHref = typeof item.projectsHref === 'string' ? item.projectsHref.trim() : '';
                const group = item.group === 'primary' ? 'primary' : 'secondary';
                return {
                    key,
                    label,
                    group,
                    sectionKey: '',
                    indexHref,
                    projectsHref,
                    openInNewTab: !!item.openInNewTab,
                    isCustom: true
                };
            })
            .filter(Boolean);
    }

    function getNavItemLabel(item, fallbackKey) {
        if (item && typeof item.label === 'string' && item.label.trim()) {
            return item.label.trim();
        }
        return fallbackKey || '';
    }

    function getNavItemHref(item, isProjectsPage) {
        if (!item) return '#';
        const indexHref = typeof item.indexHref === 'string' ? item.indexHref.trim() : '';
        const projectsHref = typeof item.projectsHref === 'string' ? item.projectsHref.trim() : '';

        if (isProjectsPage) {
            const projectsTarget = projectsHref || indexHref;
            if (projectsTarget.startsWith('#')) {
                return sanitizeUrl(`index.html${projectsTarget}`, { allowMailto: false });
            }
            return sanitizeUrl(projectsTarget || '#', { allowMailto: false });
        }

        // A fragment on this page should not reload it when served at '/'.
        const local = indexHref === 'index.html' ? '#intro' : indexHref.replace(/^index\.html#/, '#');
        return sanitizeUrl(local || projectsHref || '#', { allowMailto: false });
    }

    function buildNavigationCatalog(settings) {
        const catalog = new Map();
        Object.keys(BUILTIN_NAV_ITEMS).forEach((key) => {
            catalog.set(key, { ...BUILTIN_NAV_ITEMS[key], key, isCustom: false, openInNewTab: false });
        });
        normalizeCustomNavItems(settings && settings.customNavItems).forEach((item) => {
            catalog.set(item.key, item);
        });
        return catalog;
    }

    function isSectionVisibleForNav(sectionKey) {
        if (!sectionKey || sectionKey === 'projects') return true;
        const visibility = window.__siteSectionVisibility;
        if (!visibility || typeof visibility !== 'object') return true;
        if (!Object.prototype.hasOwnProperty.call(visibility, sectionKey)) return true;
        return visibility[sectionKey] !== false;
    }

    function applyNavAnchorState(anchor, item, isProjectsPage, options = {}) {
        if (!anchor || !item) return;
        const label = getNavItemLabel(item, item.key);
        const href = getNavItemHref(item, isProjectsPage);
        anchor.setAttribute('href', href);
        anchor.setAttribute('data-nav-key', item.key);

        if (item.openInNewTab) {
            anchor.setAttribute('target', '_blank');
            anchor.setAttribute('rel', 'noopener noreferrer');
        } else {
            anchor.removeAttribute('target');
            anchor.removeAttribute('rel');
        }

        if (!options.preserveText) {
            const textSpan = anchor.querySelector('.nav-link-text');
            if (textSpan) {
                textSpan.textContent = label;
            } else {
                anchor.textContent = label;
            }
        }
    }

    function createPrimaryNavLink(item, isMobile) {
        const link = document.createElement('a');
        link.className = isMobile
            ? 'nav-link text-gray-700 transition relative nav-item-generated'
            : 'nav-link text-gray-700 transition relative nav-item-generated';
        link.setAttribute('data-nav-key', item.key);
        return link;
    }

    function updatePrimaryNavNode(node, item, isProjectsPage) {
        if (!node || !item) return;
        node.style.display = '';

        if (node.matches('a')) {
            applyNavAnchorState(node, item, isProjectsPage);
            return;
        }

        const nestedProjectsLink = node.querySelector('#nav-projects-link');
        if (nestedProjectsLink) {
            applyNavAnchorState(nestedProjectsLink, item, isProjectsPage);
            return;
        }

        const nestedAnchor = node.querySelector('a[href]');
        if (nestedAnchor) {
            applyNavAnchorState(nestedAnchor, item, isProjectsPage);
        }
    }

    function syncPrimaryNavContainer(container, primaryKeys, catalog, isProjectsPage, isMobile) {
        if (!container) return;

        const hasMobileBackHomeLink = isMobile
            && isProjectsPage
            && !!document.getElementById('mobile-back-home-link');

        const initialChildren = Array.from(container.children);
        const existingByKey = new Map();

        initialChildren.forEach((child) => {
            const key = child.getAttribute('data-nav-key');
            if (key && !existingByKey.has(key)) {
                existingByKey.set(key, child);
            }
        });

        const usedNodes = new Set();

        primaryKeys.forEach((key) => {
            const item = catalog.get(key);
            if (!item) return;
            if (hasMobileBackHomeLink && key === 'hero') return;
            if (item.sectionKey && !isSectionVisibleForNav(item.sectionKey)) return;

            let node = existingByKey.get(key);
            if (!node) {
                if (!isMobile && key === 'projects') return;
                node = createPrimaryNavLink(item, isMobile);
            }

            updatePrimaryNavNode(node, item, isProjectsPage);
            container.appendChild(node);
            usedNodes.add(node);
        });

        Array.from(container.children).forEach((child) => {
            if (usedNodes.has(child)) return;
            if (child.classList.contains('nav-item-generated')) {
                child.remove();
            } else {
                child.style.display = 'none';
            }
        });
    }

    function getFixedNavOffset() {
        const nav = document.querySelector('nav[aria-label="Main navigation"]');
        if (!nav) return 0;
        const height = nav.getBoundingClientRect().height;
        return Number.isFinite(height) ? height + 12 : 0;
    }

    function getNavigationType() {
        if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
            return '';
        }
        const entry = performance.getEntriesByType('navigation')[0];
        return entry && typeof entry.type === 'string' ? entry.type : '';
    }

    function getScrollRestorePageKey() {
        const path = window.location.pathname || '/';
        const query = window.location.search || '';
        return `${path}${query}`;
    }

    function readScrollRestoreMap() {
        try {
            const raw = sessionStorage.getItem(SCROLL_RESTORE_STORAGE_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (_) {
            return {};
        }
    }

    function writeScrollRestoreMap(store) {
        try {
            sessionStorage.setItem(SCROLL_RESTORE_STORAGE_KEY, JSON.stringify(store));
        } catch (_) {
            // Ignore storage quota/privacy-mode failures.
        }
    }

    function saveCurrentScrollPosition() {
        const pageKey = getScrollRestorePageKey();
        if (!pageKey) return;
        const top = Math.max(0, Math.round(window.scrollY || window.pageYOffset || 0));
        const store = readScrollRestoreMap();
        store[pageKey] = top;
        writeScrollRestoreMap(store);
    }

    function shouldRestoreSavedScrollPosition() {
        if (window.location.hash) return false;
        const navigationType = getNavigationType();
        return navigationType === 'reload' || navigationType === 'back_forward';
    }

    function getSavedScrollPosition() {
        const pageKey = getScrollRestorePageKey();
        if (!pageKey) return null;
        const store = readScrollRestoreMap();
        const value = store[pageKey];
        return Number.isFinite(value) ? value : null;
    }

    function scheduleSavedScrollRestore(top) {
        if (!Number.isFinite(top)) return;
        const attempts = [0, 120, 300, 650];
        attempts.forEach((delay) => {
            window.setTimeout(() => {
                window.scrollTo(0, Math.max(0, top));
            }, delay);
        });
    }

    function realignHashTargetForFixedNav() {
        const hash = window.location.hash || '';
        if (!hash || hash === '#') return;

        let targetId;
        try {
            targetId = hash === '#tools-platforms' ? 'skills' : decodeURIComponent(hash.slice(1));
        } catch {
            return; // A malformed fragment should not interrupt the rest of the page.
        }
        if (!targetId) return;

        const target = document.getElementById(targetId);
        if (!target || target.getAttribute('data-section-visible') === 'false') return;

        const offset = Math.max(getFixedNavOffset(), parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
        const targetTop = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({
            top: Math.max(0, targetTop),
            // Initial deep links should not inherit smooth in-page navigation.
            behavior: 'instant'
        });
    }

    function scheduleHashRealign() {
        const hash = window.location.hash;
        if (!hash) return;
        // Card images and fonts may settle after a deep link first lands.
        // Stop following the target as soon as a visitor takes control.
        const controller = new AbortController();
        const main = document.querySelector('main');
        const align = () => {
            if (!controller.signal.aborted && window.location.hash === hash) realignHashTargetForFixedNav();
        };
        const observer = main && 'ResizeObserver' in window ? new ResizeObserver(align) : null;
        const done = () => {
            observer?.disconnect();
            controller.abort();
        };
        for (const name of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'hashchange', 'pagehide']) {
            window.addEventListener(name, done, { passive: true, signal: controller.signal });
        }
        observer?.observe(main);
        align();
        document.fonts?.ready.then(align);
        window.setTimeout(done, 2200);
    }

    window.addEventListener('pagehide', saveCurrentScrollPosition, { capture: true });
    window.addEventListener('beforeunload', saveCurrentScrollPosition, { capture: true });

    function buildSecondaryDropdownLink(item, isProjectsPage, isMobile) {
        const link = document.createElement('a');
        link.setAttribute('data-nav-key', item.key);

        if (isMobile) {
            link.className = 'nav-link text-gray-700 transition relative mobile-secondary-item';
        } else {
            link.className = 'secondary-dropdown-link flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 font-medium transition-colors rounded-lg mx-2';
        }

        applyNavAnchorState(link, item, isProjectsPage);
        return link;
    }

    function animateNavTextSwap(node, nextText, animate) {
        if (!node) return;
        if (!animate || node.textContent === nextText) {
            node.textContent = nextText;
            return;
        }

        const activeTimer = Number(node.dataset.morphTimer || '0');
        if (activeTimer) {
            window.clearTimeout(activeTimer);
        }

        node.classList.add('morphing');
        const timer = window.setTimeout(() => {
            node.textContent = nextText;
            node.classList.remove('morphing');
            node.dataset.morphTimer = '';
        }, 130);
        node.dataset.morphTimer = String(timer);
    }

    function renderSecondaryDropdownList(listNode, keys, currentKey, catalog, isProjectsPage, isMobile) {
        if (!listNode) return;
        listNode.innerHTML = '';

        let rendered = 0;
        keys
            .filter((key) => key !== currentKey)
            .forEach((key) => {
                const item = catalog.get(key);
                if (!item) return;
                const link = buildSecondaryDropdownLink(item, isProjectsPage, isMobile);
                listNode.appendChild(link);
                rendered += 1;
            });

        if (!isMobile && keys.includes('skills') && rendered === 1) {
            const search = buildSecondaryDropdownLink({
                key: 'skillSearch', label: 'Search skills & tools',
                indexHref: '#skill-search', projectsHref: 'index.html#skill-search'
            }, isProjectsPage, false);
            listNode.appendChild(search);
            rendered++;
        }
        return rendered;
    }

    function setSecondaryNavCurrentKey(nextKey, options = {}) {
        const state = window.__siteSecondaryNavState;
        if (!state || !Array.isArray(state.keys) || !state.keys.length) return false;
        if (!state.keys.includes(nextKey)) return false;
        if (!options.force && state.currentKey === nextKey) return true;

        const item = state.catalog.get(nextKey);
        if (!item) return false;

        const animate = options.animate === true;
        state.currentKey = nextKey;
        window.__siteSecondaryNavCurrentKey = nextKey;

        const desktopLink = document.getElementById('nav-secondary-primary-link');
        const desktopText = document.getElementById('nav-secondary-primary-text');
        const mobileLink = document.getElementById('mobile-secondary-primary-link');
        const mobileText = document.getElementById('mobile-secondary-primary-text');

        if (desktopLink) {
            const desktopLabel = getNavItemLabel(item, item.key);
            applyNavAnchorState(desktopLink, item, state.isProjectsPage, { preserveText: true });
            desktopLink.setAttribute('data-secondary-current-key', nextKey);
            if (desktopText) animateNavTextSwap(desktopText, desktopLabel, animate);
        }

        // Keep two phone links in a stable order without a one-item submenu.
        const mobileKey = state.keys.length === 2 ? state.keys[0] : nextKey;
        if (mobileLink) {
            const mobileItem = state.catalog.get(mobileKey);
            const mobileLabel = getNavItemLabel(mobileItem, mobileKey);
            applyNavAnchorState(mobileLink, mobileItem, state.isProjectsPage, { preserveText: true });
            mobileLink.setAttribute('data-secondary-current-key', mobileKey);
            if (mobileText) animateNavTextSwap(mobileText, mobileLabel, animate);
        }

        const desktopCount = renderSecondaryDropdownList(
            document.getElementById('nav-secondary-dropdown-list'),
            state.keys,
            nextKey,
            state.catalog,
            state.isProjectsPage,
            false
        );
        const mobileList = document.getElementById('mobile-secondary-dropdown-list');
        const mobileCount = renderSecondaryDropdownList(
            mobileList,
            state.keys,
            mobileKey,
            state.catalog,
            state.isProjectsPage,
            true
        );

        const desktopDropdown = document.getElementById('nav-secondary-dropdown');
        if (desktopDropdown) {
            desktopDropdown.style.display = desktopCount > 0 ? '' : 'none';
        }

        const mobileDetails = document.getElementById('mobile-secondary-details');
        if (mobileDetails && mobileList) {
            if (mobileCount === 1) mobileDetails.after(mobileList);
            else if (!mobileDetails.contains(mobileList)) mobileDetails.append(mobileList);
            mobileDetails.style.display = mobileCount > 1 ? '' : 'none';
            if (mobileCount <= 1) mobileDetails.open = false;
        }

        return true;
    }

    function applySecondaryNavigation(secondaryKeys, catalog, isProjectsPage) {
        const desktopShell = document.getElementById('desktop-secondary-nav');
        const mobileShell = document.getElementById('mobile-secondary-nav');
        const hasSecondary = secondaryKeys.length > 0;

        if (desktopShell) desktopShell.style.display = hasSecondary ? '' : 'none';
        if (mobileShell) mobileShell.style.display = hasSecondary ? '' : 'none';

        if (!hasSecondary) {
            window.__siteSecondaryNavState = { keys: [], currentKey: '', catalog: new Map(), isProjectsPage };
            window.__siteSecondaryNavOrder = [];
            window.__siteSecondaryNavDefaultKey = '';
            window.__siteSecondaryNavCurrentKey = '';
            window.__setSecondaryNavCurrentKey = () => false;
            return;
        }

        const current = window.__siteSecondaryNavCurrentKey;
        const initialKey = secondaryKeys.includes(current) ? current : secondaryKeys[0];
        window.__siteSecondaryNavOrder = secondaryKeys.slice();
        window.__siteSecondaryNavDefaultKey = secondaryKeys[0];
        window.__siteSecondaryNavState = {
            keys: secondaryKeys.slice(),
            currentKey: initialKey,
            catalog,
            isProjectsPage
        };
        window.__setSecondaryNavCurrentKey = (key, opts = {}) => setSecondaryNavCurrentKey(key, opts);

        setSecondaryNavCurrentKey(initialKey, { force: true, animate: false });
    }

    function applyGroupedNavigation(settings) {
        const isProjectsPage = window.location.pathname.includes('projects.html');
        const catalog = buildNavigationCatalog(settings);
        const allowedKeys = new Set(Array.from(catalog.keys()));

        const customPrimaryDefaults = Array.from(catalog.values())
            .filter((item) => item.group === 'primary' && !DEFAULT_PRIMARY_NAV_ORDER.includes(item.key))
            .map((item) => item.key);
        const customSecondaryDefaults = Array.from(catalog.values())
            .filter((item) => item.group === 'secondary' && !DEFAULT_SECONDARY_NAV_ORDER.includes(item.key))
            .map((item) => item.key);

        const primaryFallback = [...DEFAULT_PRIMARY_NAV_ORDER, ...customPrimaryDefaults];
        const secondaryFallback = [...DEFAULT_SECONDARY_NAV_ORDER, ...customSecondaryDefaults];

        const primaryRaw = settings && settings.primaryNavOrder ? settings.primaryNavOrder : null;
        const secondaryRaw = settings && settings.secondaryNavOrder ? settings.secondaryNavOrder : null;

        const primaryKeys = resolveNavOrder(primaryRaw, primaryFallback, allowedKeys)
            .filter((key) => {
                const item = catalog.get(key);
                if (!item) return false;
                if (item.sectionKey && !isSectionVisibleForNav(item.sectionKey)) return false;
                return true;
            });

        const primaryKeySet = new Set(primaryKeys);
        const secondaryKeys = resolveNavOrder(secondaryRaw, secondaryFallback, allowedKeys)
            .filter((key) => {
                if (primaryKeySet.has(key)) return false;
                const item = catalog.get(key);
                if (!item) return false;
                if (item.sectionKey && !isSectionVisibleForNav(item.sectionKey)) return false;
                return true;
            });

        window.__siteNavOrder = resolveOrder(settings && settings.navOrder, DEFAULT_NAV_ORDER);
        window.__sitePrimaryNavOrder = primaryKeys.slice();
        window.__siteSecondaryNavOrder = secondaryKeys.slice();
        window.__siteNavCatalog = Array.from(catalog.entries()).reduce((acc, [key, item]) => {
            acc[key] = {
                label: item.label,
                group: item.group,
                sectionKey: item.sectionKey || '',
                indexHref: item.indexHref || '',
                projectsHref: item.projectsHref || '',
                openInNewTab: !!item.openInNewTab
            };
            return acc;
        }, {});

        syncPrimaryNavContainer(document.getElementById('desktop-primary-nav'), primaryKeys, catalog, isProjectsPage, false);
        syncPrimaryNavContainer(document.getElementById('mobile-primary-nav'), primaryKeys, catalog, isProjectsPage, true);
        applySecondaryNavigation(secondaryKeys, catalog, isProjectsPage);

        const contactBtn = document.getElementById('nav-contact-btn');
        if (contactBtn) {
            contactBtn.classList.add('ml-4');
        }
    }

    function applySectionOrder(rawOrder) {
        const main = document.querySelector('#main-content');
        if (!main) return;

        const sectionOrder = resolveOrder(rawOrder, DEFAULT_SECTION_ORDER);
        window.__siteSectionOrder = sectionOrder.slice();

        sectionOrder.forEach((key) => {
            const selector = SECTION_MAP[key];
            if (!selector) return;
            const section = main.querySelector(selector);
            if (section && section.parentElement === main) {
                main.appendChild(section);
            }
        });
    }

    /* ── Section Visibility ── */
    function applySectionVisibility(sections) {
        if (!sections) return;
        window.__siteSectionVisibility = sections;
        Object.keys(sections).forEach(key => {
            const visible = sections[key];
            const sel = SECTION_MAP[key];
            if (!sel) return;
            const el = document.querySelector(sel);
            if (el) {
                el.style.display = visible ? '' : 'none';
                el.setAttribute('data-section-visible', visible ? 'true' : 'false');
            }

            if (!visible && key === 'projects') {
                const projectsContainer = document.querySelector('.nav-item-projects');
                const projectsLink = document.getElementById('nav-projects-link');
                if (projectsContainer) {
                    projectsContainer.classList.remove('mode-featured');
                }
                if (projectsLink) {
                    const textSpan = projectsLink.querySelector('.nav-link-text');
                    projectsLink.setAttribute('href', 'projects.html');
                    if (textSpan) {
                        textSpan.classList.remove('morphing');
                        textSpan.textContent = 'Projects';
                    } else {
                        projectsLink.textContent = 'Projects';
                    }
                }
            }
        });
    }

    /* ── Vanta Settings ── */

    /* ── Hero Renderer ── */
    function renderHero(data) {
        if (!data) return;
        document.querySelectorAll('.availability-text').forEach(element => { element.textContent = data.availabilityText || ''; });
        const section = document.querySelector('#intro');
        if (!section) return;

        // Rewriting text that is already on the page counts as a fresh paint,
        // which pushed the hero's largest contentful paint back to whenever the
        // JSON arrived. Only touch text that actually differs.
        const setText = (el, value) => {
            if (el && typeof value === 'string' && el.textContent !== value) el.textContent = value;
        };

        const typingEl = section.querySelector('#typing-text');
        if (typingEl && data.title) {
            typingEl.setAttribute('data-text', data.title);
            setText(typingEl, data.title);
        }

        const fullNameEl = section.querySelector('.hero-fullname');
        setText(fullNameEl, data.fullName);

        const subtitleEl = section.querySelector('h2');
        setText(subtitleEl, data.subtitle);

        const badge = section.querySelector('.availability-badge');
        if (badge) {
            const dot = badge.querySelector('.availability-dot');
            badge.textContent = '';
            if (dot) badge.appendChild(dot);
            const badgeText = document.createElement('span');
            badgeText.className = 'availability-text';
            badgeText.textContent = data.availabilityText || '';
            badge.appendChild(badgeText);
        }

        const resumeLink = section.querySelector('.resume-link');
        if (resumeLink && data.resumePath) {
            const safeResumeHref = sanitizeUrl(data.resumePath, { allowHash: false, allowMailto: false, fallback: '' });
            if (safeResumeHref) {
                resumeLink.setAttribute('href', safeResumeHref);
            }
        }

        const portrait = section.querySelector('.hero-portrait-img');
        if (portrait && data.profileImage) {
            const safeProfileImage = sanitizeUrl(data.profileImage, { allowHash: false, allowMailto: false, fallback: '' });
            if (safeProfileImage && portrait.src !== new URL(safeProfileImage, document.baseURI).href) {
                portrait.setAttribute('src', safeProfileImage);
            }
        }

        const intro = section.querySelector('.hero-content > div > div > p.text-lg');
        if (!intro) {
            const ps = section.querySelectorAll('.hero-content p');
            ps.forEach(p => {
                if (p.classList.contains('text-lg')) setText(p, data.introText);
            });
        } else {
            setText(intro, data.introText);
        }

        // The three CMS labels provide hover and keyboard hints on the portrait.
        ['.sat-c', '.sat-b', '.sat-a'].forEach((selector, index) => {
            const label = section.querySelector(selector + ' span');
            const tag = data.heroTags?.[index];
            if (label && tag) label.textContent = tag;
        });
        const tagsContainer = section.querySelector('.hero-tags');
        if (tagsContainer && data.heroTags) {
            tagsContainer.innerHTML = data.heroTags.map(t =>
                `<span>${escapeHTML(t)}</span>`
            ).join('');
        }

        const btns = section.querySelectorAll('.hero-actions a');
        if (btns.length >= 1 && data.primaryCTA) {
            btns[0].textContent = data.primaryCTA.text;
            btns[0].setAttribute('href', sanitizeUrl(data.primaryCTA.href || '#', { allowMailto: false }));
        }
        if (btns.length >= 2 && data.secondaryCTA) {
            btns[1].textContent = data.secondaryCTA.text;
            btns[1].setAttribute('href', sanitizeUrl(data.secondaryCTA.href || '#', { allowMailto: false }));
        }
    }

    /* ── About Renderer ── */
    function renderAbout(data) {
        if (!data) return;
        const section = document.querySelector('#about');
        if (!section) return;

        const title = section.querySelector('.section-title-container h2');
        if (title) title.textContent = data.sectionTitle || 'About Me';

        const summaryContainer = section.querySelector('[data-aos="fade-right"]');
        if (summaryContainer && data.professionalSummary) {
            const ps = summaryContainer.querySelectorAll('p.text-gray-600');
            data.professionalSummary.forEach((text, i) => {
                if (ps[i]) ps[i].textContent = text;
            });
        }

        if (summaryContainer && data.location) {
            const locationLink = summaryContainer.querySelector('.contact-location-text');
            if (locationLink) {
                const locationLabel = String(data.location).trim();
                const mapQueryLabel = locationLabel.replace(/\s*\(.*\)\s*/g, '').trim();
                const q = encodeURIComponent((mapQueryLabel || locationLabel) + ', Canada');
                locationLink.href = 'https://www.google.com/maps/search/' + q;
                locationLink.textContent = locationLabel;
            }
        }

        if (summaryContainer && data.email) {
            const emailLink = summaryContainer.querySelector('.contact-email-text');
            if (emailLink) {
                const emailLabel = String(data.email).trim();
                const safeMailto = buildMailtoHref(emailLabel);
                if (safeMailto) {
                    emailLink.href = safeMailto;
                } else {
                    emailLink.removeAttribute('href');
                }
                emailLink.textContent = emailLabel;
            }
        }

        const eduContainer = section.querySelector('.space-y-6');
        if (eduContainer && data.education) {
            eduContainer.innerHTML = data.education.map(e => `
                <div>
                    <h4 class="font-medium">${escapeHTML(e.degree)}</h4>
                    <p class="text-gray-600">${escapeHTML(e.institution)} &bull; ${escapeHTML(e.year)}</p>
                </div>
            `).join('');
        }

        if (data.additionalExperience) {
            const addExp = section.querySelector('.border-t.border-gray-200 p');
            if (addExp) addExp.textContent = data.additionalExperience;
        }
    }

    /* ── Experience Renderer ── */
    function experienceImage(path) {
        if (!/^\/?img\/[\w .+/-]+$/.test(path) || path.split('/').includes('..')) return 'none';
        // Resolve portable preview paths here before an external stylesheet consumes them.
        const url = new URL(path, document.baseURI).href.replaceAll('\'', '%27');
        return `url('${url}')`;
    }

    function renderExperience(data) {
        if (!data) return;
        const section = document.querySelector('#experience');
        if (!section) return;

        const EXPERIENCE_PREVIEW_COUNT = 3;

        const title = section.querySelector('.section-title-container h2');
        if (title) title.textContent = data.sectionTitle || 'Work Experience';

        const container = section.querySelector('.space-y-8');
        if (container && data.entries) {
            container.innerHTML = data.entries.map((exp, i) => {
                const outcomes = Array.isArray(exp.outcomes) ? exp.outcomes : [];
                const visibleOutcomes = outcomes.slice(0, EXPERIENCE_PREVIEW_COUNT);
                const hiddenOutcomes = outcomes.slice(EXPERIENCE_PREVIEW_COUNT);
                const listId = `experience-outcomes-${i}`;
                const background = experienceImage(exp.backgroundImage);
                const inset = experienceImage(exp.insetImage);
                return `
                <div data-aos="fade-up" ${i > 0 ? `data-aos-delay="${i * 100}"` : ''} class="experience-item relative">
                    <div class="experience-card" style="--experience-image: ${background}; --experience-inset-image: ${inset};">
                        <div class="experience-card-content">
                            <div>
                                <h3 class="experience-title">${escapeHTML(exp.title)}</h3>
                                <p class="experience-meta">${escapeHTML(exp.company)} - ${escapeHTML(exp.location)} &bull; ${escapeHTML(exp.period)}</p>
                                <p class="experience-summary"><span class="experience-summary-title">Focus:</span> ${escapeHTML(exp.focus)}</p>
                                <p class="experience-bullet-title">Key outcomes</p>
                                <ul class="experience-list" id="${listId}">
                                    ${visibleOutcomes.map(o => `<li>${escapeHTML(o)}</li>`).join('')}
                                    ${hiddenOutcomes.map(o => `<li class="experience-list-item-extra">${escapeHTML(o)}</li>`).join('')}
                                </ul>
                                ${hiddenOutcomes.length ? `<button type="button" class="more-link experience-more-link" data-target="${listId}" aria-controls="${listId}" aria-expanded="false" data-collapsed-label="Read more..." data-expanded-label="Show less">
                                    <span class="more-link-text">Read more...</span>
                                    <span class="more-link-icon" aria-hidden="true"></span>
                                </button>` : ''}

                            </div>
                        </div>
                        <div class="experience-inset" aria-hidden="true" style="background-image: ${inset};"></div>
                    </div>
                </div>
            `;
            }).join('');
        }
    }

    /* ── Contact Renderer ── */
    function renderContact(data) {
        if (!data) return;
        const section = document.querySelector('#contact');
        if (!section) return;

        const title = section.querySelector('.section-title-container h2');
        if (title) title.textContent = data.sectionTitle || 'Get In Touch';

        const heading = section.querySelector('h3.text-2xl');
        if (heading && data.heading) heading.textContent = data.heading;

        const subtitle = section.querySelector('p.text-gray-600.mb-8');
        if (subtitle && data.subtitle) subtitle.textContent = data.subtitle;

        if (data.emails) {
            const emailBlock = section.querySelector('.contact-email-block');
            if (emailBlock) {
                emailBlock.innerHTML = data.emails.map((em, i) => `
                    <div class="contact-email-line ${i > 0 ? 'contact-email-line--secondary' : ''}">
                        <span class="contact-email-label">${escapeHTML(em.label)}</span>
                        ${buildEmailLink(em.address)}
                    </div>
                `).join('');
            }
        }

        if (data.location) {
            const locEl = section.querySelector('.flex.items-center:last-of-type .contact-location-text');
            if (locEl) {
                const locationLabel = String(data.location).trim();
                const mapQueryLabel = locationLabel.replace(/\s*\(.*\)\s*/g, '').trim();
                const q = encodeURIComponent((mapQueryLabel || locationLabel) + ', Canada');
                locEl.href = 'https://www.google.com/maps/search/' + q;
                locEl.textContent = locationLabel;
            }
        }

        if (data.socialLinks) {
            const socials = section.querySelector('.contact-socials');
            if (socials) {
                socials.innerHTML = data.socialLinks.map(s => {
                    const safeHref = sanitizeUrl(s.url || '', { allowHash: false, allowMailto: false, fallback: '' });
                    if (!safeHref) return '';
                    return `<a href="${escapeHTML(safeHref)}" class="contact-social-btn" data-umami-event="outbound-${escapeHTML(s.platform)}" data-umami-event-from="contact" aria-label="${escapeHTML(s.label)}" target="_blank" rel="noopener noreferrer">
                        <i data-feather="${escapeHTML(s.platform)}" class="text-gray-700"></i>
                    </a>`;
                }).join('');
                if (typeof feather !== 'undefined') feather.replace();
            }
        }

        if (data.formAction) {
            const form = section.querySelector('#contactForm');
            if (form) {
                const safeFormAction = sanitizeUrl(data.formAction, {
                    allowHash: false,
                    allowMailto: false,
                    allowRelative: false,
                    fallback: ''
                });
                if (safeFormAction) {
                    form.setAttribute('action', safeFormAction);
                }
            }
        }
    }

    /* ── Footer Renderer ── */
    function renderFooter(data) {
        if (!data) return;
        const footer = document.querySelector('footer');
        if (!footer) return;

        const titleEl = footer.querySelector('h2');
        if (titleEl && data.title) titleEl.textContent = data.title;

        const tagline = footer.querySelector('p.text-gray-400');
        if (tagline && data.tagline) tagline.textContent = data.tagline;

        if (data.socialLinks) {
            const socialsContainer = footer.querySelector('.flex.justify-center.space-x-6');
            if (socialsContainer) {
                socialsContainer.innerHTML = data.socialLinks.map(s => {
                    const safeHref = sanitizeUrl(s.url || '', { allowHash: false, allowMailto: false, fallback: '' });
                    if (!safeHref) return '';
                    return `<a href="${escapeHTML(safeHref)}" class="text-gray-400 hover:text-white transition" data-umami-event="outbound-${escapeHTML(s.platform)}" data-umami-event-from="footer" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(s.label)}">
                        <i data-feather="${escapeHTML(s.platform)}"></i>
                    </a>`;
                }).join('');
                if (typeof feather !== 'undefined') feather.replace();
            }
        }

        if (data.copyrightText) {
            const copy = footer.querySelector('.text-gray-500.text-sm');
            if (copy) {
                const year = new Date().getFullYear();
                copy.innerHTML = `&copy; ${year} ${escapeHTML(data.copyrightText)}`;
            }
        }
    }

    /* ── Main Loader ── */
    async function loadSiteContent() {
        const isIndex = !window.location.pathname.includes('projects.html');
        const shouldRestoreScroll = shouldRestoreSavedScrollPosition();
        const savedScrollTop = shouldRestoreScroll ? getSavedScrollPosition() : null;
        // The navigation and effects share one config request, in either load order.
        const config = await (window.__portfolioConfigRequest ??= fetchJSON('js/config.json'));

        if (config && config.settings) {
            if (isIndex) {
                applySectionOrder(config.settings.sectionOrder);
            }
            const sections = config.settings.sections || {};
            applySectionVisibility({
                ...sections,
                process: sections.process === true && (!isIndex || !!document.getElementById('process')),
                testimonials: sections.testimonials === true && (!isIndex || !!document.getElementById('testimonials'))
            });
            applyGroupedNavigation(config.settings);
        } else {
            if (isIndex) {
                applySectionOrder(DEFAULT_SECTION_ORDER);
            }
            applySectionVisibility({
                process: !!document.getElementById('process'),
                testimonials: !!document.getElementById('testimonials')
            });
            applyGroupedNavigation({
                navOrder: DEFAULT_NAV_ORDER,
                primaryNavOrder: DEFAULT_PRIMARY_NAV_ORDER,
                secondaryNavOrder: DEFAULT_SECONDARY_NAV_ORDER,
                customNavItems: []
            });
        }

        if (typeof document !== 'undefined') {
            document.dispatchEvent(new CustomEvent('site-settings-applied', {
                detail: {
                    settings: config && config.settings ? config.settings : null
                }
            }));
        }

        if (!isIndex) {
            if (typeof feather !== 'undefined') feather.replace();
            scheduleHashRealign();
            scheduleSavedScrollRestore(savedScrollTop);
            return;
        }

        const [hero, about, skills, toolsPlatforms, scriptLibrary, experience, contact, footerData] = await Promise.all([
            fetchJSON('js/hero.json'),
            fetchJSON('js/about.json'),
            fetchJSON('js/skills.json'),
            fetchJSON('js/tools-platforms.json'),
            fetchJSON('js/script-library.json'),
            fetchJSON('js/experience.json'),
            fetchJSON('js/contact.json'),
            fetchJSON('js/footer.json')
        ]);

        renderHero(hero);
        renderAbout(about);
        renderExperience(experience);
        renderContact(contact);
        window.portfolioShowcase?.({ skills, toolsPlatforms, scriptLibrary, impact: about?.impact, sanitizeUrl });
        renderFooter(footerData);

        if (typeof feather !== 'undefined') feather.replace();
        if (typeof AOS !== 'undefined') setTimeout(() => AOS.refresh(), 150);
        scheduleHashRealign();
        scheduleSavedScrollRestore(savedScrollTop);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadSiteContent);
    } else {
        loadSiteContent();
    }
})();
