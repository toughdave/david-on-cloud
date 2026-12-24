// Hide the dated "Now" line once it is two months old, so it never looks stale.
(() => {
    const line = document.querySelector('.about-now[data-now]');
    if (!line) return;
    const [year, month] = line.dataset.now.split('-').map(Number);
    const today = new Date();
    const age = (today.getFullYear() - year) * 12 + today.getMonth() + 1 - month;
    line.hidden = !(age >= 0 && age < 2);
})();
