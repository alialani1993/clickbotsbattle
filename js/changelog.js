/* ClickBots PvP — version history shown from the "Changelog" button next to the build number.
 * Add a new entry at the TOP of CHANGELOG with every build you publish. */
(function (root) {
  // tags: new | balance | fix | visual | online
  const CHANGELOG = [
    { build: 52, date: '2026-12-06', changes: [
      ['new', 'Controls: a gear button on the menus lets you bind any key to replace clicking (1 and 2 stay reserved for abilities)'],
      ['new', 'Optional switch to make your bound key buy from the shop too'],
      ['balance', 'Only left click works now; right click no longer attacks, repairs or gathers'],
      ['visual', 'Animated background: a warp starfield behind every screen'],
      ['visual', 'Menus: a blue and a red beam fight over a gold crystal below the menu card'],
      ['fix', 'Phones: the room code box and Join/Spectate buttons no longer get squeezed on the Online screen'],
    ] },
    { build: 51, date: '2026-12-03', changes: [
      ['fix', 'Hover sound only plays on the key buttons: vs CPU, Online, Host, Join, Play vs CPU and Back'],
      ['new', 'Crit hits use the crunchy break sound; plate breaks no longer play a sound'],
      ['fix', 'Blue buttons no longer lose their text when selected with the keyboard or focused (tutorial Next button)'],
    ] },
    { build: 50, date: '2026-12-03', changes: [
      ['new', 'UI sounds: a crisp tech hover tick, plus click, back, tab, open and close sounds on every button'],
      ['new', 'New game sounds: glassy purchase and ability chimes, a crunchy plate break, a punchy crit and a new countdown'],
      ['new', 'Denied sound when the shop is cooling down, ability slots are full or someone beats you to a card'],
      ['visual', 'Every button now has a hover effect: a light sweep, a glowing edge and a press-in when clicked'],
    ] },
    { build: 49, date: '2026-12-02', changes: [
      ['visual', 'New brand: hexagon logo of two facing cursors, Orbitron titles and buttons, new browser-tab icon'],
      ['visual', 'New icons for every upgrade, built from the arrowhead: color = stat, more shapes = stronger, clock = automatic'],
      ['visual', 'HP bars are drawn as armor plates; a broken plate shows an outlined, striped box'],
      ['visual', 'Shop sections framed in their tier color, with stacked arrows: 1 Bronze, 2 Silver, 3 Gold'],
      ['visual', 'Crit always shown as a yellow circle with a red arrowhead; vs CPU tile shows a CPU chip'],
      ['visual', 'Removed the owned-upgrade icon rows under the mechs (stats lines show their effect)'],
      ['fix', 'Enemy HP bar shows true red instead of pink'],
    ] },
    { build: 48, date: '2026-12-02', changes: [
      ['visual', 'Removed the PVP sticker from the title'],
    ] },
    { build: 47, date: '2026-12-02', changes: [
      ['visual', 'Back button on the vs CPU and Online screens is now red with a bigger arrow'],
    ] },
    { build: 46, date: '2026-12-02', changes: [
      ['new', 'Changelog filters: tick which categories to show (New and Balance by default)'],
      ['visual', 'Removed the "Applies to vs CPU…" note from the menu'],
      ['visual', 'Larger ROOM CODE hint text'],
    ] },
    { build: 45, date: '2026-12-02', changes: [
      ['new', 'Targeting Matrix reworked: adds a permanent armor plate to the enemy and opens a crit zone right away'],
      ['balance', 'Removed Overdrive Core'],
      ['visual', 'Host match and Join buttons are now blue like Play vs CPU'],
    ] },
    { build: 44, date: '2026-12-02', changes: [
      ['visual', 'New main menu: pick vs CPU or Online from two big tiles, each opening its own screen'],
      ['fix', 'Removed the Test connection button'],
      ['fix', 'Room code field shows its full "ROOM CODE" hint'],
      ['fix', 'Menu tagline no longer has a gold highlight behind it'],
    ] },
    { build: 43, date: '2026-12-02', changes: [
      ['new', 'Changelog: this version history, opened from the Changelog button at the bottom of the menu'],
    ] },
    { build: 42, date: '2026-12-01', changes: [
      ['balance', 'Scrap Plating now gives +8% of starting max HP (was a flat +150 scaled by mode), so it stays useful at any HP setting'],
    ] },
    { build: 41, date: '2026-12-01', changes: [
      ['fix', 'All on-screen numbers rounded to at most 1 decimal (no more 13.000000001/s)'],
    ] },
    { build: 40, date: '2026-12-01', changes: [
      ['balance', 'Shop cooldown raised from 3s to 5s'],
    ] },
    { build: 39, date: '2026-12-01', changes: [
      ['new', 'Shop cooldown after every purchase, with a countdown bar over the shop'],
      ['new', 'Quick Checkout (Bronze, −0.5s cooldown) and Express Logistics (Silver, −1s)'],
      ['new', 'Supply Crate (Silver): free random Bronze upgrade every 10s'],
      ['new', 'Supply Drop (Gold): free random Silver upgrade every 10s'],
    ] },
    { build: 38, date: '2026-12-01', changes: [
      ['balance', 'Auto-clickers buffed to 50% of click upgrades at 8 CPS: Bronze 5 → 12/s, Silver 15 → 40/s, Gold 50 → 80/s'],
    ] },
    { build: 37, date: '2026-12-01', changes: [
      ['new', 'Upgrades list on the main menu: every upgrade, effect and price, with tabs per match mode'],
    ] },
    { build: 36, date: '2026-12-01', changes: [
      ['balance', 'Overclock lasts 3s and doubles only your manual clicks (no longer boosts auto-clickers)'],
    ] },
    { build: 35, date: '2026-12-01', changes: [
      ['balance', 'Removed per-purchase price increases: each tier has a fixed price'],
    ] },
    { build: 34, date: '2026-12-01', changes: [
      ['balance', 'Base repair raised from 4 to 7 HP per click'],
    ] },
    { build: 33, date: '2026-11-30', changes: [
      ['balance', 'Armor plates reduced from 10 to 5 per mech'],
      ['fix', 'Tutorial reads the plate count from config.js'],
    ] },
    { build: 32, date: '2026-11-30', changes: [
      ['new', 'Tutorial: a 7-slide illustrated guide on the first visit, reopen from "How to play"'],
    ] },
    { build: 31, date: '2026-11-29', changes: [
      ['online', 'Spectating: watch live matches with a room code or watch link (up to 8 viewers, Swap sides)'],
    ] },
    { build: 30, date: '2026-11-27', changes: [
      ['visual', 'Battlefield background raised so the mechs stand on the planet surface'],
    ] },
    { build: 28, date: '2026-11-27', changes: [
      ['visual', 'Tactical HUD is now the only look (theme picker and other themes removed)'],
    ] },
    { build: 27, date: '2026-11-27', changes: [
      ['visual', 'Planet-surface battlefield background'],
    ] },
    { build: 26, date: '2026-11-27', changes: [
      ['visual', 'New mech artwork (blue and red mechs), with sparks and smoke as damage builds'],
    ] },
    { build: 25, date: '2026-11-27', changes: [
      ['visual', 'Bipedal mechs and the Tactical HUD look'],
    ] },
    { build: 24, date: '2026-11-27', changes: [
      ['visual', 'Theme picker with space pirate themes; fonts bundled for offline play'],
    ] },
    { build: 23, date: '2026-11-19', changes: [
      ['new', 'Armor plates: breaking a plate opens a crit zone on the enemy'],
      ['visual', 'Crits hit harder on screen: big number, white flash, screen shake'],
    ] },
    { build: 22, date: '2026-11-19', changes: [
      ['balance', 'Crit zones only appear after a run of attacks and are used up when hit'],
    ] },
    { build: 21, date: '2026-11-19', changes: [
      ['visual', 'Larger ability buttons under your mech'],
    ] },
    { build: 19, date: '2026-11-19', changes: [
      ['new', 'Held abilities: Shield, Overclock and the new EMP go into 2 ability slots and fire on demand (keys 1–2)'],
      ['new', 'Crit zone on the enemy mech: clicks inside it crit'],
      ['balance', 'Re-tuned per-mode power for crits and abilities'],
    ] },
    { build: 17, date: '2026-11-18', changes: [
      ['new', 'Extreme CPU difficulty (about 18 clicks per second)'],
      ['new', 'CPU difficulty settings (clicks per second and more) in config.js'],
    ] },
    { build: 15, date: '2026-11-18', changes: [
      ['new', 'Smarter CPU that weighs the cost against the benefit of every shop card and saves up for Gold'],
      ['balance', 'Re-tuned per-mode power for the smarter CPU'],
    ] },
    { build: 14, date: '2026-11-18', changes: [
      ['new', 'HP lead graph on the results screen, with Gold upgrades marked on the timeline'],
    ] },
    { build: 13, date: '2026-11-18', changes: [
      ['balance', 'Each mode has its own price and power multipliers, targeting ~75% knockouts'],
    ] },
    { build: 12, date: '2026-11-18', changes: [
      ['balance', 'Max HP fixed at 1,000 in every mode'],
    ] },
    { build: 11, date: '2026-11-18', changes: [
      ['new', 'Max HP setting on the menu (mode default, presets or custom)'],
    ] },
    { build: 10, date: '2026-11-18', changes: [
      ['new', 'Shared shop: both players see the same cards, and buying one replaces it for both'],
      ['new', 'Mini Laser, Auto Repair and Terraforming upgrades'],
    ] },
    { build: 9, date: '2026-11-18', changes: [
      ['visual', 'Compact phone shop layout for 3 offers per tier'],
    ] },
    { build: 8, date: '2026-11-18', changes: [
      ['online', 'TURN relay support, a "Test connection" button and better connection error messages'],
      ['online', 'Lobby survives switching apps; joining retries while the host is away'],
    ] },
    { build: 7, date: '2026-11-18', label: '1–7', changes: [
      ['new', 'First playable prototype: attack, repair, mine, Bronze/Silver/Gold upgrades, vs CPU and online 1v1'],
      ['new', 'Match lengths (Blitz, Standard, Marathon), live CPS, activity bars and end-of-match stats'],
      ['fix', 'Fixed-size game area on desktop so every monitor plays the same'],
    ] },
  ];

  const TAGS = { new: 'NEW', balance: 'BALANCE', fix: 'FIX', visual: 'VISUAL', online: 'ONLINE' };
  const DEFAULT_SHOWN = ['new', 'balance'];   // player-facing categories; the rest are opt-in
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const Changelog = {
    el: null,
    latest: CHANGELOG[0].build,

    build() {
      const el = document.createElement('div');
      el.id = 'changelog';
      el.className = 'tut cl-modal hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Changelog');
      el.innerHTML = `
        <div class="tut-card cl-card">
          <button class="tut-skip" type="button">Close</button>
          <h2 class="tut-title">Changelog</h2>
          <p class="upg-hint">You're on <b>build ${this.latest}</b>. Newest changes first.</p>
          <div class="cl-filters" role="group" aria-label="Show categories">${Object.entries(TAGS).map(([k, n]) =>
            `<label class="cl-filter ${k}"><input type="checkbox" value="${k}"><span>${n}</span></label>`).join('')}</div>
          <div class="cl-wrap"><table class="cl-table">
            <thead><tr><th>Build</th><th>Date</th><th>Changes</th></tr></thead>
            <tbody>${CHANGELOG.map((v, i) => `
              <tr class="${i === 0 ? 'current' : ''}">
                <td class="cl-build">${v.label || v.build}${i === 0 ? '<span class="cl-now">LATEST</span>' : ''}</td>
                <td class="cl-date">${fmtDate(v.date)}</td>
                <td><ul>${v.changes.map(([tag, text]) => `<li data-tag="${tag}"><span class="cl-tag ${tag}">${TAGS[tag] || tag}</span>${esc(text)}</li>`).join('')}</ul></td>
              </tr>`).join('')}</tbody>
          </table><p class="cl-empty" hidden>No changes in the selected categories.</p></div>
        </div>`;
      document.body.appendChild(el);
      this.el = el;
      el.querySelector('.tut-skip').onclick = () => this.close();
      el.addEventListener('click', e => { if (e.target === el) this.close(); });
      let shown = DEFAULT_SHOWN;
      try { const saved = JSON.parse(localStorage.getItem('cb_cl_filter')); if (Array.isArray(saved)) shown = saved; } catch (_) {}
      el.querySelectorAll('.cl-filter input').forEach(cb => { cb.checked = shown.includes(cb.value); });
      el.querySelector('.cl-filters').addEventListener('change', () => this.filter());
      this.filter();
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !el.classList.contains('hidden')) this.close(); });
    },

    // Show only changes whose category box is ticked; hide builds left empty.
    filter() {
      const el = this.el;
      const on = [...el.querySelectorAll('.cl-filter input')].filter(c => c.checked).map(c => c.value);
      try { localStorage.setItem('cb_cl_filter', JSON.stringify(on)); } catch (_) {}
      let any = false;
      el.querySelectorAll('.cl-table tbody tr').forEach(tr => {
        let n = 0;
        tr.querySelectorAll('li').forEach(li => { const v = on.includes(li.dataset.tag); li.hidden = !v; if (v) n++; });
        tr.hidden = !n; if (n) any = true;
      });
      el.querySelector('.cl-table').hidden = !any;
      el.querySelector('.cl-empty').hidden = any;
    },

    open() { if (!this.el) this.build(); this.el.classList.remove('hidden'); this.el.querySelector('.cl-wrap').scrollTop = 0; },
    close() { if (this.el) this.el.classList.add('hidden'); },
  };

  root.CHANGELOG = CHANGELOG;
  root.Changelog = Changelog;
})(window);
