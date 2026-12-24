// Enhance the original gallery as it hydrates. The original script retains
// control of card activation, modal, links, filters and carousel navigation.
(() => {
    'use strict';
    const group = document.querySelector('#projects .fun-project-filters');
    const scope = document.querySelector('#projectsList, #projectsCarousel');
    if (!group || !scope) return;

    const labels = new Map();
    group.querySelectorAll('[data-filter]').forEach(button => {
        labels.set(button.dataset.filter, button.textContent.trim());
        // Every case in the collection has an explicit category. A substring
        // such as "lan" in "plan" used to return unrelated networking results.
        button.removeAttribute('data-keywords');
    });

    const indicator = document.createElement('span');
    indicator.className = 'gallery-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    group.prepend(indicator);
    const status = document.createElement('span');
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    group.after(status);

    // Position markers belong to the phone carousel, outside the cards' reading area.
    if (scope.id === 'projectsCarousel') {
        const markers = document.createElement('span');
        markers.className = 'carousel-position';
        markers.setAttribute('aria-hidden', 'true');
        scope.before(markers);
        const markPosition = () => {
            const visible = [...scope.querySelectorAll('.project-card:not(.fun-filter-dim,.fun-filter-hidden)')];
            if (markers.childElementCount !== visible.length) {
                markers.replaceChildren(...visible.map(() => document.createElement('i')));
            }
            const index = Math.max(0, visible.findIndex(card => card.classList.contains('is-active')));
            Array.from(markers.children).forEach((mark, i) => mark.classList.toggle('current', i === index));
        };
        new MutationObserver(markPosition).observe(scope, {
            subtree: true, attributeFilter: ['class'], childList: true
        });
        markPosition();
    }

    function updateSelection() {
        const active = group.querySelector('.fun-filter-btn.is-active');
        if (!active || !active.offsetWidth) {
            group.classList.remove('has-indicator');
            return;
        }
        // Offset coordinates remain stable while the parent scrolls or sticks.
        indicator.style.width = active.offsetWidth + 'px';
        indicator.style.height = active.offsetHeight + 'px';
        group.style.setProperty('--beam', (active.offsetLeft + active.offsetWidth / 2) + 'px');
        indicator.style.transform = 'translate3d(' + active.offsetLeft + 'px,' + active.offsetTop + 'px,0)';
        group.classList.add('has-indicator');
        scope.classList.toggle('filtered', active.dataset.filter !== 'all');
        const total = scope.querySelectorAll('.project-card:not(.fun-filter-dim,.fun-filter-hidden)').length;
        if (scope.id === 'projectsCarousel') {
            const single = total === 1 && scope.children.length === 1;
            scope.classList.toggle('single-result', single);
            const canScroll = total > 1 && scope.scrollWidth > scope.clientWidth + 1;
            for (const control of scope.parentElement.querySelectorAll('.carousel-nav')) {
                control.hidden = !canScroll;
            }
            scope.tabIndex = canScroll ? 0 : -1;
        }
        const message = active.textContent.trim() + ', ' + total + (total === 1 ? ' project' : ' projects');
        if (message !== status.textContent) status.textContent = message;
    }
    function annotateCards() {
        for (const card of scope.querySelectorAll('.project-card')) {
            const row = card.querySelector('.project-times-row');
            const label = labels.get(card.dataset.category);
            if (!label || !row || row.querySelector('.gallery-category')) continue;
            const category = document.createElement('span');
            category.className = 'gallery-category';
            category.textContent = label;
            row.prepend(category);
        }
        updateSelection();
    }

    // Existing initialization replaces buttons and sorts cards after fetch.
    // Watch just those containers and avoid observing our own style writes.
    new MutationObserver(annotateCards).observe(scope, { childList: true });
    new MutationObserver(updateSelection).observe(group, {
        childList: true, subtree: true, attributeFilter: ['aria-pressed']
    });
    if ('ResizeObserver' in window) {
        const resize = new ResizeObserver(updateSelection);
        resize.observe(group);
        resize.observe(scope);
    } else {
        window.addEventListener('resize', updateSelection);
    }
    document.fonts?.ready.then(updateSelection);
    annotateCards();

    const pointerEffects = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const surfaces = '.project-card, .script-library-card, .skill-card, .tools-platform-card, .process-card, .testimonial-card, .contact-form';
    let frame = 0;
    document.getElementById('main-content')?.addEventListener('pointermove', event => {
        if (!pointerEffects.matches || frame) return;
        const surface = event.target.closest(surfaces);
        if (!surface) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            const box = surface.getBoundingClientRect();
            surface.style.setProperty('--light-x', Math.round(event.clientX - box.left) + 'px');
            surface.style.setProperty('--light-y', Math.round(event.clientY - box.top) + 'px');
        });
    }, { passive: true });
})();
