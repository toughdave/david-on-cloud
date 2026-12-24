// Small demonstrations on project pages. All names, emails and marks are made up.
// The page hides each section until this script fills it, so nothing breaks without it.
(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const wait = ms => new Promise(done => setTimeout(done, reduced.matches ? 0 : ms));

    function booking(box) {
        const times = { 600: '10:00 to 11:00', 630: '10:30 to 11:30', 660: '11:00 to 12:00' };
        box.innerHTML = `
            <p>Two clients want the same coach. Each request checks that the coach is free before either booking is saved. Send them together and see what happens.</p>
            <fieldset class="demo-switch"><legend>Booking system</legend>
                <label><input type="radio" name="fix" value="before" checked><span>Before the fix</span></label>
                <label><input type="radio" name="fix" value="after"><span>After the fix</span></label>
            </fieldset>
            <div class="clients">
                <div class="client"><b>Client A</b><span class="fixed">10:00 to 11:00</span><ol data-log="a"></ol></div>
                <div class="client"><b><label for="demo-time">Client B</label></b>
                    <select id="demo-time">${Object.entries(times).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>
                    <ol data-log="b"></ol></div>
            </div>
            <div class="day" aria-hidden="true"><i style="left:0">10:00</i><i style="left:25%">10:30</i><i style="left:50%">11:00</i><i style="left:75%">11:30</i></div>
            <div class="demo-row"><button class="go" type="button">Send both requests</button></div>
            <p class="demo-status" role="status"></p>`;
        const day = box.querySelector('.day');
        const time = box.querySelector('select');
        const send = box.querySelector('.go');
        const status = box.querySelector('.demo-status');
        const logs = { a: box.querySelector('[data-log="a"]'), b: box.querySelector('[data-log="b"]') };
        const fixed = () => box.querySelector('[name="fix"]:checked').value === 'after';
        let run = 0;

        function clear() {
            run++;
            day.style.setProperty('--request-b', `${(time.value - 600) / 120 * 100}%`);
            day.classList.remove('clash');
            day.querySelectorAll('.slot').forEach(el => el.remove());
            logs.a.textContent = logs.b.textContent = status.textContent = '';
            send.ariaDisabled = 'false';
        }
        function log(who, text, refused) {
            const li = document.createElement('li');
            li.textContent = text;
            li.classList.toggle('no', Boolean(refused));
            logs[who].append(li);
        }
        function place(who, refused) {
            const slot = document.createElement('span');
            slot.className = `slot ${who}${refused ? ' refused' : ''}`;
            slot.textContent = refused ? 'B refused' : `Client ${who.toUpperCase()}`;
            day.append(slot);
        }
        send.addEventListener('click', async () => {
            // Keep keyboard focus on the button while the checks run.
            if (send.ariaDisabled === 'true') return;
            clear();
            const mine = run;
            const overlaps = Number(time.value) < 660;
            const refused = fixed() && overlaps;
            send.ariaDisabled = 'true';
            const steps = [
                () => { log('a', 'Checked: coach is free'); log('b', 'Checked: coach is free'); },
                () => { log('a', 'Booking saved'); place('a'); },
                () => { log('b', refused ? 'Refused by the database' : 'Booking saved', refused); place('b', refused); }
            ];
            for (const step of steps) {
                await wait(550);
                if (mine !== run) return;
                step();
            }
            send.ariaDisabled = 'false';
            if (!overlaps) status.textContent = 'Both bookings are fine. Client B starts as Client A finishes, so nothing overlaps.';
            else if (refused) status.textContent = 'Only one booking is saved. PostgreSQL compares the times as it writes, so Client B is refused and can choose another time.';
            else {
                day.classList.add('clash');
                status.textContent = 'Double-booked. Both checks passed because neither booking had been saved yet. Now try it after the fix.';
            }
        });
        box.addEventListener('change', clear);
        clear();
    }

    function tickets(box) {
        const levels = ['Urgent', 'Today', 'Can wait'];
        const mails = [
            { subject: 'I can’t sign in', text: 'My session starts in 20 minutes and the page rejects my code.', level: 0, why: 'the session starts in 20 minutes' },
            { subject: 'Charged twice?', text: 'I see two payments for the same session on my card.', level: 1, why: 'money is involved, but there is time to check the payment records first' },
            { subject: 'Wrong time on my invite', text: 'My session next week shows 3 a.m. in my calendar.', level: 1, why: 'the session is next week, but the client could miss it' },
            { subject: 'An idea for the calendar', text: 'Could coaches choose their own colours?', level: 2, why: 'nothing is broken, so it can join the list of ideas' }
        ];
        let at, matches;
        box.innerHTML = `
            <p>Four emails have arrived. Decide how soon each one needs an answer and it becomes a ticket on the board.</p>
            <div class="mail" tabindex="-1"></div>
            <div class="demo-row" style="margin-top:14px">${levels.map((l, i) => `<button type="button" data-level="${i}">${l}</button>`).join('')}<button class="go" type="button" hidden>Start again</button></div>
            <p class="demo-status" role="status" aria-atomic="true"></p>
            <div class="board">${levels.map(l => `<section aria-label="${l}"><h3>${l}</h3><ul></ul></section>`).join('')}</div>`;
        const mail = box.querySelector('.mail');
        const status = box.querySelector('.demo-status');
        const again = box.querySelector('.go');
        const choices = [...box.querySelectorAll('[data-level]')];

        function show() {
            const m = mails[at];
            mail.innerHTML = m
                ? `<small>Email ${at + 1} of ${mails.length}</small><b>${m.subject}</b><p>${m.text}</p>`
                : `<b>The inbox is empty</b><p>You matched the suggested order on ${matches} of ${mails.length}. Every request now has a place on the board.</p>`;
            choices.forEach(b => { b.hidden = !m; });
            again.hidden = Boolean(m);
        }
        function reset() {
            at = matches = 0;
            status.textContent = '';
            box.querySelectorAll('.board ul').forEach(ul => { ul.textContent = ''; });
            show();
        }
        choices.forEach(button => button.addEventListener('click', () => {
            const m = mails[at];
            const same = Number(button.dataset.level) === m.level;
            const li = document.createElement('li');
            li.textContent = m.subject;
            box.querySelectorAll('.board ul')[button.dataset.level].append(li);
            matches += same;
            at++;
            show();
            // Use one atomic status update so two competing live regions
            // cannot interrupt the explanation or the next message.
            status.textContent = `${same ? 'That matches the suggestion' : `Consider “${levels[m.level]}”`} because ${m.why}.`;
            const next = mails[at];
            if (next) {
                const prompt = document.createElement('span');
                prompt.className = 'ticket-prompt';
                prompt.textContent = ` Email ${at + 1} of ${mails.length}. ${next.subject}${next.subject.endsWith('?') ? '' : '.'} ${next.text}`;
                status.append(prompt);
            } else {
                mail.focus();
            }
        }));
        again.addEventListener('click', () => { reset(); choices[0].focus(); });
        reset();
    }

    function results(box) {
        const rows = [
            { id: 'S-101', registered: true, mark: 72, hold: false, why: 'Ready to publish.' },
            { id: 'S-102', registered: true, mark: null, hold: true, why: 'Hold. A blank means nobody has recorded a mark yet.' },
            { id: 'S-103', registered: true, mark: 0, hold: false, why: 'Ready. A recorded zero is a real mark.' },
            { id: 'S-104', registered: true, mark: 105, hold: true, why: 'Hold. The mark is above 100.' },
            { id: 'S-105', registered: false, mark: 58, hold: true, why: 'Hold. There is a mark but no registration.' },
            { id: 'S-106', registered: true, mark: 64, hold: false, why: 'Ready to publish.' }
        ];
        box.innerHTML = `
            <p>These results are due out today. Tick every record you would hold back and check first.</p>
            <table><thead><tr><th scope="col">Student</th><th scope="col">Registered</th><th scope="col">Mark</th></tr></thead><tbody>
            ${rows.map(r => `<tr><td><label><input type="checkbox" id="hold-${r.id}">${r.id}</label><small></small></td><td>${r.registered ? 'Yes' : 'No'}</td><td>${r.mark ?? '<span class="blank" role="img" aria-label="Blank"></span>'}</td></tr>`).join('')}
            </tbody></table>
            <div class="demo-row" style="margin-top:16px"><button class="go" type="button">Check my answers</button><button type="button" data-reset>Clear</button></div>
            <p class="demo-status" role="status"></p>
            <div class="averages" hidden><div><strong>45.3</strong><small>Average of the three marks that are ready: 72, 0 and 64</small></div><div><strong>34.0</strong><small>Average if the blank is counted as another zero</small></div></div>`;
        const trs = [...box.querySelectorAll('tbody tr')];
        const status = box.querySelector('.demo-status');
        const averages = box.querySelector('.averages');
        function clear() {
            trs.forEach(tr => { tr.className = ''; tr.querySelector('small').textContent = ''; });
            status.textContent = '';
            averages.hidden = true;
        }
        box.querySelector('.go').addEventListener('click', () => {
            const missed = [];
            trs.forEach((tr, i) => {
                const ok = tr.querySelector('input').checked === rows[i].hold;
                if (!ok) missed.push(rows[i].id);
                tr.className = ok ? 'hit' : 'miss';
                tr.querySelector('small').textContent = `${ok ? 'Correct' : 'Look again'}. ${rows[i].why}`;
            });
            status.textContent = missed.length === 0
                ? 'All six are right. Three records need checking and three can go out.'
                : `${rows.length - missed.length} of 6 are right. Recheck ${missed.join(', ')}.`;
            averages.hidden = false;
            // Expanding the rows can push the focused button below a phone viewport.
            status.scrollIntoView({ block: 'nearest' });
        });
        box.querySelector('[data-reset]').addEventListener('click', () => {
            trs.forEach(tr => { tr.querySelector('input').checked = false; });
            clear();
        });
        box.addEventListener('change', clear);
    }

    function landOnDemo(section) {
        const target = `#${section.id}`;
        if (location.hash !== target) return;
        const align = () => section.scrollIntoView({ behavior: 'instant' });
        align();
        // A font swap or late lead image can move the target after Firefox
        // resolves the fragment. Yield to the visitor as soon as they interact.
        const guard = new AbortController();
        for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'hashchange', 'pagehide']) {
            window.addEventListener(event, () => guard.abort(), { passive: true, signal: guard.signal });
        }
        window.addEventListener('load', async () => {
            await document.fonts.ready;
            requestAnimationFrame(() => {
                if (!guard.signal.aborted && location.hash === target) align();
                guard.abort();
            });
        }, { once: true, signal: guard.signal });
    }

    const demos = { booking, tickets, results };
    document.querySelectorAll('[data-demo]').forEach(section => {
        const make = demos[section.dataset.demo];
        if (!make) return;
        make(section.querySelector('.demo-body'));
        section.hidden = false;
        document.querySelectorAll('[data-demo-link]').forEach(link => { link.hidden = false; });
        landOnDemo(section);
    });
})();
