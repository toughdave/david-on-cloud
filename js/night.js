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
    function draw() {
        scene.innerHTML = `<svg aria-hidden="true" viewBox="0 0 414 136" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="shell24" x2=".3" y2="1"><stop stop-color="white"/><stop offset=".6" stop-color="#c6d5ff"/><stop offset="1" stop-color="#727bd2"/></linearGradient>
          <linearGradient id="beam24"><stop stop-color="#45ecff" stop-opacity=".8"/><stop offset="1" stop-color="#4effde" stop-opacity="0"/></linearGradient>
          <linearGradient id="pluto24" x2=".6" y2="1"><stop stop-color="#ffdf95"/><stop offset=".54" stop-color="#fc8bc7"/><stop offset="1" stop-color="#9760ff"/></linearGradient>
        </defs>
        <g class="planet"><g transform="translate(0 -15) rotate(-14 55 40)">
          <circle cx="55" cy="40" r="17" fill="url(#pluto24)"/>
          <path d="M39 36C11 39 13 45 55 45S99 39 71 36" stroke="#ffccf0" stroke-width="2.7"/>
        </g></g>
        <path d="M0 105Q58 64 120 101Q185 113 269 87Q336 63 414 98V112H0Z" fill="#434097" opacity=".54"/>
        <path d="M0 99Q39 84 97 102T205 103T305 101T414 91V118H0Z" fill="#282965"/>
        <path d="M2 109H412" stroke="#8e9bff" stroke-opacity=".7" stroke-width="2"/>
        <path d="M2 126H412" stroke="#91a6fe" stroke-opacity=".54" stroke-width="1.5"/>
        <path d="M42 117H89M99 117H123M197 116H221M303 119H357M375 116H393" stroke="#6c7ac6" stroke-linecap="round"/>
        <g fill="#fbfbff"><path d="M111 12l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM335 22l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
        <circle cx="19" cy="70" r="1.5"/><circle cx="205" cy="29" r="2"/><circle cx="300" cy="15" r="1.5"/></g>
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
              <path class="scan" d="M171 65L290 35V94L171 67Z" fill="url(#beam24)"/>
            </g>
            <rect x="104" y="79" width="85" height="18" rx="9" fill="url(#shell24)"/>
            <path d="M123 85h24" stroke="#4c53ab" stroke-width="4" stroke-linecap="round"/>
            <circle cx="181" cy="87" r="4" fill="#ffde73"/>
          </g>
          ${wheel(119)}${wheel(148)}${wheel(176)}
        </g>
        <g class="ticket">
            <rect x="218" y="40" width="127" height="45" rx="13" fill="#121f42" stroke="#ffc081" stroke-width="1.8"/>
            <circle cx="238" cy="62" r="6" fill="#ffd081"/>
            <text x="257" y="68" fill="#fff">Open</text>
          <g class="resolved">
            <rect x="218" y="40" width="127" height="45" rx="13" fill="#121f42" stroke="currentColor" stroke-width="1.6"/>
            <g stroke="#80ffdb" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="239" cy="62" r="10"/><path d="M234 62l4 4 6-8"/></g>
            <text x="257" y="68" fill="#dbfff8">Resolved</text>
          </g>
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
        scene.classList.remove('playing');
        if (scene.hidden || !visible || still || document.hidden) return;
        void scene.offsetWidth;
        scene.classList.add('playing');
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
    scene.addEventListener('click', play);
    pause.addEventListener('change', play);
    reduced.addEventListener('change', play);
    document.addEventListener('visibilitychange', play);
    // A resize or fast scroll can queue both exit and entry for this one target.
    new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].intersectionRatio >= .55;
        play();
    }, {threshold:.55}).observe(scene);
})();
