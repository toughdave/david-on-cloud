// An optional CSS loop, active only while the illustration is in view.
(() => {
    'use strict';
    const panel = document.getElementById('funLabPanel');
    const settings = document.querySelector('[data-fun-lab-toggle]');
    const close = panel.querySelector('[data-fun-lab-close]');
    const scene = document.querySelector('.night-shift');
    const toggles = document.querySelectorAll('[data-fun-toggle]');
    const pause = document.getElementById('pause-hero');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    // Share a single set of controls. Keep keyboard order aligned with the
    // mobile header, then restore the desktop positions on wider screens.
    const links = document.getElementById('desktop-nav-links');
    const lab = document.querySelector('.fun-lab-button-wrap');
    const back = document.getElementById('backToTop');
    const compact = matchMedia('(width < 970px)');
    const dock = () => {
        const focused = document.activeElement;
        if (compact.matches) links.before(back, lab);
        else {
            panel.before(lab);
            panel.after(back);
        }
        if (focused === back || lab.contains(focused)) focused.focus({preventScroll:true});
    };
    if (links && lab && back) {
        if (compact.matches) dock();
        compact.addEventListener('change', dock);
        back.addEventListener('click', () => {
            if (compact.matches) document.getElementById('main-content').focus({preventScroll:true});
        });
    }

    function openPanel(open, restore = false) {
        if (!open && restore) settings.focus({preventScroll:true});
        panel.inert = !open;
        panel.setAttribute('aria-hidden', String(!open));
        settings.setAttribute('aria-expanded', String(open));
        panel.classList.toggle('is-open', open);
        if (open) close.focus({preventScroll:true});
    }
    settings.addEventListener('click', () => openPanel(panel.inert));
    close.addEventListener('click', () => openPanel(false,true));
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !panel.inert) openPanel(false,true);
    });
    for (const event of ['pointerdown','focusin']) {
        document.addEventListener(event, e => {
            if (!panel.inert && !panel.contains(e.target) && !settings.contains(e.target)) openPanel(false);
        });
    }
    const wheel = x => `<g transform="translate(${x} 97)"><circle r="11" fill="#101531" stroke="#717bd1" stroke-width="2"/>
        <circle class="tire" r="8" fill="none" stroke="#91b4ff" stroke-dasharray="3 4" stroke-width="2.5"/>
        <circle r="4" fill="#d8eeff"/></g>`;
    const gatePost = x => `<g transform="translate(${x} 0)">
        <path d="M-8 34H8V105H-8Z" fill="url(#gate-alloy)" stroke="#182142" stroke-width="2"/>
        <path d="M-3 39H3V104H-3Z" fill="#131e40"/>
        <path d="M0 50V86" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M-9 93H9L13 102V109H-13V102Z" fill="#405084" stroke="#11193c" stroke-width="2"/>
        <path d="M-6 98H6M-8 102H8" stroke="#a7bffe" stroke-width="1.5"/>
        <path d="M-12 108H12" stroke="currentColor" stroke-width="2"/>
        <circle cy="65" r="11" fill="#111c40" stroke="#bacdff" stroke-width="2"/>
        <circle cy="65" r="7" fill="currentColor" opacity=".25"/>
        <circle cy="65" r="4" fill="currentColor"/>
    </g>`;
    function draw() {
        scene.innerHTML = `<svg aria-hidden="true" viewBox="0 0 414 136" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="shell24" x2=".3" y2="1"><stop stop-color="white"/><stop offset=".6" stop-color="#c6d5ff"/><stop offset="1" stop-color="#727bd2"/></linearGradient>
          <linearGradient id="beam24"><stop stop-color="#45ecff" stop-opacity=".98"/><stop offset="1" stop-color="#4effde" stop-opacity=".16"/></linearGradient>
          <linearGradient id="pluto24" x2=".6" y2="1"><stop stop-color="#ffdf95"/><stop offset=".54" stop-color="#fc8bc7"/><stop offset="1" stop-color="#9760ff"/></linearGradient>
          <linearGradient id="gate-alloy">
            <stop stop-color="#dde7ff"/><stop offset=".24" stop-color="#b6caff"/>
            <stop offset=".72" stop-color="#879bda"/><stop offset="1" stop-color="#464e91"/>
          </linearGradient>
          <pattern id="gate-bars" width="22" height="14" patternUnits="userSpaceOnUse" patternTransform="skewX(-30)">
            <rect width="10" height="14" fill="#141e42"/>
          </pattern>
          <clipPath id="gate-opening"><path d="M222 40H353V109H222Z"/></clipPath>
        </defs>
        <g class="planet"><g transform="translate(0 -15) rotate(-14 55 40)">
          <circle cx="55" cy="40" r="17" fill="url(#pluto24)"/>
          <path d="M39 36C11 39 13 45 55 45S99 39 71 36" stroke="#ffccf0" stroke-width="2.7"/>
        </g></g>
        <path d="M0 105Q58 64 120 101Q185 113 269 87Q336 63 414 98V112H0Z" fill="#434097" opacity=".54"/>
        <path d="M0 99Q39 84 97 102T205 103T305 101T414 91V118H0Z" fill="#282965"/>
        <rect y="110" width="414" height="26" fill="#131c3e"/>
        <path d="M2 109H412" stroke="#8e9bff" stroke-opacity=".7" stroke-width="2"/>
        <path d="M2 126H412" stroke="#91a6fe" stroke-opacity=".54" stroke-width="1.5"/>
        <path d="M42 117H89M99 117H123M197 116H221M303 119H357M375 116H393" stroke="#6c7ac6" stroke-linecap="round"/>
        <g fill="#fbfbff"><path d="M111 12l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM376 35l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
        <circle cx="19" cy="70" r="1.5"/><circle cx="205" cy="29" r="2"/><circle cx="287" cy="61" r="1.5"/></g>
        <g class="ticket" transform="translate(-80 0)">
          <ellipse cx="287" cy="111" rx="86" ry="5" fill="#080b27" opacity=".6"/>
          <path d="M222 39H353V107H222Z" fill="#0c132e"/>
          <path d="M225 100L249 86H325L349 100M239 104L254 95M335 104L320 95" stroke="#303f72" stroke-width="2"/>
          <g clip-path="url(#gate-opening)">
            <g class="barrier">
              <path d="M222 30H353V96H222Z" fill="#1b2852"/>
              <path d="M222 55H353M222 67H353M222 79H353" stroke="#364579" stroke-width="3"/>
              <path d="M222 57H353M222 69H353M222 81H353" stroke="#111d3c" stroke-width="2"/>
              <rect x="222" y="89" width="131" height="19" fill="#ffbf68" stroke="#101936" stroke-width="3"/>
              <rect x="222" y="92" width="131" height="13" fill="url(#gate-bars)"/>
              <g class="latch" transform="translate(287 66)">
                <circle r="17" fill="#101c3c" stroke="currentColor" stroke-width="1.5"/>
                <path d="M-5-1V-5a5 5 0 0 1 10 0V-1" stroke="currentColor" stroke-width="2.6"/>
                <rect x="-8" y="-2" width="16" height="12" rx="3" fill="currentColor"/>
                <path d="M0 2v4" stroke="#101c3c" stroke-width="2.4" stroke-linecap="round"/>
              </g>
            </g>
          </g>
          ${gatePost(220)}${gatePost(354)}
          <circle class="verified" cx="354" cy="65" r="13" stroke="#71ffe1" stroke-width="2"/>
          <path d="M210 15L220 5H354L364 15V34L354 44H220L210 34Z" fill="url(#shell24)" stroke="#131b3e" stroke-width="2"/>
          <path d="M215 17L222 10H352L359 17V32L352 39H222L215 32Z" fill="#101c3c" stroke="currentColor" stroke-width="1.5"/>
          <g class="gate-motion" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">
            <path d="M251 27l8-7 8 7M279 27l8-7 8 7M307 27l8-7 8 7"/>
          </g>
          <g class="gate-open">
            <circle cx="252" cy="24.5" r="6" fill="currentColor"/>
            <text x="269" y="31" fill="#dbfff8">Open</text>
          </g>
          <g class="resolved">
            <g stroke="#80ffdb" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="238" cy="24.5" r="10"/><path d="M233 24l4 4 6-8"/></g>
            <text x="257" y="31" fill="#dbfff8">Resolved</text>
          </g>
        </g>
        <g class="buggy">
          <ellipse cx="146" cy="109" rx="55" ry="4" fill="#080b27" opacity=".6"/>
          <g class="cab">
            <g class="scanner">
              <path d="M123 59l-7-20" stroke="#cddaff" stroke-width="3"/>
              <circle class="beacon" cx="115" cy="39" r="4" stroke="#ff89bf" stroke-width="1"/>
              <circle cx="115" cy="39" r="5" fill="#ff89bf"/>
              <rect x="116" y="46" width="61" height="37" rx="16" fill="url(#shell24)"/>
              <rect x="126" y="51" width="47" height="24" rx="11" fill="#101c42"/>
              <path d="M132 57q11-5 25-2" stroke="#525695" stroke-width="2"/>
              <path class="visor" d="M146 61v5m15-5v5" stroke="#70fff8" stroke-width="5" stroke-linecap="round"/>
              <path class="scan" d="M171 64L214 35V61L171 68Z" fill="url(#beam24)" stroke="#58efff" stroke-width=".9"/>
            </g>
            <rect x="104" y="79" width="85" height="18" rx="9" fill="url(#shell24)"/>
            <path d="M123 85h24" stroke="#4c53ab" stroke-width="4" stroke-linecap="round"/>
            <circle cx="181" cy="87" r="4" fill="#ffde73"/>
          </g>
          ${wheel(119)}${wheel(148)}${wheel(176)}
        </g>
        </svg>
        <svg aria-hidden="true" class="replay" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 4v6h6M3.5 10a8.5 8.5 0 1 1 1.8 8"/>
        </svg>`;
    }
    let visible = false;
    function play() {
        const still = reduced.matches || pause.checked;
        scene.disabled = still;
        // Preserve the current ticket when the tab or footer leaves view.
        const running = !(scene.hidden || !visible || still || document.hidden);
        if (scene.hidden || reduced.matches) scene.classList.remove('patrol');
        if (running) scene.classList.add('patrol');
        scene.classList.toggle('playing', running);
    }
    function setLab(enabled) {
        document.body.classList.toggle('lab-on', enabled);
        for (const el of toggles) {
            if (el.type === 'checkbox') el.checked = enabled;
            else el.setAttribute('aria-pressed', String(enabled));
        }
        if (enabled && !scene.firstChild) draw();
        scene.hidden = !enabled;
        play();
    }
    let saved;
    try { saved = localStorage.getItem('fun-mode'); } catch { /* Storage is optional. Keep the current page usable. */ }
    for (const toggle of toggles) {
        toggle.addEventListener(toggle.type === 'checkbox' ? 'change' : 'click', () => {
            const nearEnd = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 3;
            saved = scene.hidden ? 'on' : 'off';
            setLab(saved === 'on');
            if (!scene.hidden && !reduced.matches && !pause.checked) {
                document.body.classList.add('lab-arrival');
            } else {
                document.body.classList.remove('lab-arrival');
            }
            try { localStorage.setItem('fun-mode', saved); } catch { /* Storage is optional. Keep the current page usable. */ }
            if (nearEnd && !scene.hidden) scene.scrollIntoView({block:'center', behavior:'instant'});
        });
    }
    document.body.addEventListener('animationend', event => {
        if (event.animationName === 'lab-sweep') document.body.classList.remove('lab-arrival');
    });
    function init() { setLab(saved == null ? !!window.siteConfig?.settings?.defaultFunMode : saved === 'on'); }
    init();
    document.addEventListener('siteconfig:loaded', init);
    scene.addEventListener('click', () => {
        if (!scene.classList.contains('playing')) return;
        scene.classList.remove('patrol');
        void scene.offsetWidth;
        play();
    });
    pause.addEventListener('change', play);
    reduced.addEventListener('change', play);
    document.addEventListener('visibilitychange', play);
    // A resize or fast scroll can queue both exit and entry for this one target.
    new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].intersectionRatio >= .55;
        play();
    }, {threshold:.55}).observe(scene);
})();
