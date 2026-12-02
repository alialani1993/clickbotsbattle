/* ClickBots PvP — tutorial slideshow for new players.
 * Opens automatically on a player's first visit, and from "How to play" on the menu.
 * Navigation: Next/Back buttons, dots, ← → keys, swipe on touch, Esc or Skip to close. */
(function (root) {
  const MECH_ME = () => root.CONFIG.MECH_ART.me, MECH_OP = () => root.CONFIG.MECH_ART.op;
  const crystal = () => (root.UI && root.UI.crystalSVG ? root.UI.crystalSVG() : '◆');
  const STORE_KEY = 'cb_tutorial_seen';
  const PLATES = () => root.CONFIG.CRIT_ZONE.plates;   // tutorial text follows config.js

  const SLIDES = [
    {
      title: 'Welcome, pilot',
      art: () => `<div class="tv tv-duel">
          <img src="${MECH_ME()}" alt=""><span class="tv-vs">VS</span><img class="flip" src="${MECH_OP()}" alt=""></div>`,
      body: `Two mechs, one arena. <b>Destroy the enemy mech</b>, or have <b>more HP when the timer runs out</b>.
             Matches are fast: 1, 2 or 5 minutes.`,
    },
    {
      title: 'Click to fight',
      art: () => `<div class="tv tv-arena">
          <div class="tv-lane"><img src="${MECH_ME()}" alt=""><span class="tv-tap"></span><em class="me">${BRAND.mini('rep')} REPAIR</em></div>
          <div class="tv-lane mid"><div class="tv-gem">${crystal()}</div><span class="tv-tap d2"></span><em class="gold">${BRAND.mini('gat')} MINE</em></div>
          <div class="tv-lane"><img class="flip" src="${MECH_OP()}" alt=""><span class="tv-tap d3"></span><em class="op">${BRAND.mini('atk')} ATTACK</em></div></div>`,
      body: `<b>Your mech (left):</b> click to repair. <b>Crystal (middle):</b> click to mine resources.
             <b>Enemy mech (right):</b> click to attack. Split your clicks wisely.`,
    },
    {
      title: 'Race for upgrades',
      art: () => `<div class="tv tv-shop">
          <div class="tv-tier bronze"><i>BRONZE ◆40</i><span>${BRAND.upg('fists')} +1 attack</span><span>${BRAND.upg('pickaxe')} +1 mining</span></div>
          <div class="tv-tier silver"><i>SILVER ◆100</i><span class="taken">${BRAND.upg('turret')} Auto-Turret</span><span>${BRAND.upg('drone')} Repair Drone</span></div>
          <div class="tv-tier gold"><i>GOLD ◆200</i><span>${BRAND.upg('matrix')} Matrix</span><span>${BRAND.upg('laser')} Laser</span></div>
          <div class="tv-note">Enemy took ${BRAND.upg('turret')} Auto-Turret!</div></div>`,
      body: `Spend resources in the shop. <b>Both players share the same cards</b>: when anyone buys one, a new card replaces it
             for both. Grab the good ones first! Each tier has a fixed price, and the shop cools down for a few seconds after each purchase. Auto-clickers keep working while you click.`,
    },
    {
      title: 'Break plates, land crits',
      art: () => `<div class="tv tv-crit">
          <div class="tv-hp"><b style="width:${Math.round((1 - 1.4 / PLATES()) * 100)}%"></b>${'<s></s>'.repeat(PLATES())}</div>
          <div class="tv-critmech"><img class="flip" src="${MECH_OP()}" alt=""><span class="tv-zone"></span><span class="tv-pop">CRIT −15</span></div></div>`,
      body: () => `Every mech's HP is split into <b>${PLATES()} armor plates</b>. Each plate you break opens a <b>yellow crit zone</b> on the
             enemy for a few seconds. <b>Click it for triple damage</b> before it closes.`,
    },
    {
      title: 'Save abilities',
      art: () => `<div class="tv tv-abil">
          <div class="tv-slot shield">${BRAND.upg('shield')}<kbd>1</kbd></div><div class="tv-slot overclock">${BRAND.upg('overclock')}<kbd>2</kbd></div>
          <div class="tv-abil-list"><span>${BRAND.upg('shield')} <b>Shield</b>: block 80% of damage</span><span>${BRAND.upg('overclock')} <b>Overclock</b>: 3s of double clicks</span><span>${BRAND.upg('emp')} <b>EMP</b>: enemy autos offline</span></div></div>`,
      body: `Gold <b>abilities</b> don't fire when bought; they go into your <b>2 ability slots</b> under your mech.
             Fire them at the right moment (button or keys <b>1</b>/<b>2</b>), like a Shield when the enemy Overclocks.
             With both slots full, use one before buying another.`,
    },
    {
      title: 'Read your opponent',
      art: () => `<div class="tv tv-read">
          <div class="tv-bars">${[[80, 35], [20, 70], [55, 50]].map(([a, b], i) =>
            `<div><span class="me" style="height:${a}%"></span><span class="op" style="height:${b}%"></span><em>${[BRAND.mini('atk'), BRAND.mini('rep'), BRAND.mini('gat')][i]}</em></div>`).join('')}</div>
          <div class="tv-read-side"><span class="tv-cps">⚡<b>7.4</b> CPS</span><span class="tv-held">Enemy holds: <b>${BRAND.upg('shield')}</b></span></div></div>`,
      body: `The bars show what each player is doing <b>right now</b>: damage, repair and mining, auto-clickers included.
             Watch the enemy's <b>clicks per second</b> and their <b>held abilities</b> to plan your next move.`,
    },
    {
      title: 'Ready to launch',
      art: () => `<div class="tv tv-modes">
          <div><b>BLITZ</b><small>1:00</small></div><div class="on"><b>STANDARD</b><small>2:00</small></div><div><b>MARATHON</b><small>5:00</small></div>
          <p>${BRAND.icon('cpu')} vs CPU · ${BRAND.icon('mark')} Host or Join online · 👁 Spectate</p></div>`,
      body: `Pick a match length, then practice against the CPU or challenge a friend: <b>Host</b> a match and share the room code.
             You can reopen this guide anytime from <b>How to play</b>.`,
      last: true,
    },
  ];

  const Tutorial = {
    i: 0,
    el: null,

    build() {
      const el = document.createElement('div');
      el.id = 'tutorial';
      el.className = 'tut hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'How to play');
      el.innerHTML = `
        <div class="tut-card">
          <button class="tut-skip" type="button">Skip</button>
          <div class="tut-step"></div>
          <div class="tut-art"></div>
          <h2 class="tut-title"></h2>
          <p class="tut-body"></p>
          <div class="tut-dots">${SLIDES.map((_, i) => `<button type="button" data-i="${i}" aria-label="Slide ${i + 1}"></button>`).join('')}</div>
          <div class="tut-nav">
            <button class="btn ghost tut-back" type="button">Back</button>
            <button class="btn primary tut-next" type="button">Next</button>
          </div>
          <button class="btn tut-play" type="button" hidden>Play vs CPU</button>
        </div>`;
      document.body.appendChild(el);
      this.el = el;
      el.querySelector('.tut-skip').onclick = () => this.close();
      el.querySelector('.tut-back').onclick = () => this.go(this.i - 1);
      el.querySelector('.tut-next').onclick = () => (SLIDES[this.i].last ? this.close() : this.go(this.i + 1));
      el.querySelector('.tut-play').onclick = () => { this.close(); document.getElementById('btnCpu').click(); };
      el.querySelector('.tut-dots').onclick = e => { const b = e.target.closest('[data-i]'); if (b) this.go(+b.dataset.i); };
      el.addEventListener('click', e => { if (e.target === el) this.close(); });
      document.addEventListener('keydown', e => {
        if (el.classList.contains('hidden')) return;
        if (e.key === 'ArrowRight') this.go(this.i + 1);
        else if (e.key === 'ArrowLeft') this.go(this.i - 1);
        else if (e.key === 'Escape') this.close();
      });
      let x0 = null;                       // swipe on touch screens
      el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
      el.addEventListener('touchend', e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) this.go(this.i + (dx < 0 ? 1 : -1));
      });
    },

    go(i) {
      i = Math.max(0, Math.min(SLIDES.length - 1, i));
      const s = SLIDES[i], el = this.el, dir = i >= this.i ? 'fwd' : 'back';
      this.i = i;
      el.querySelector('.tut-step').textContent = `${i + 1} / ${SLIDES.length}`;
      el.querySelector('.tut-art').innerHTML = s.art();
      el.querySelector('.tut-title').textContent = s.title;
      el.querySelector('.tut-body').innerHTML = typeof s.body === 'function' ? s.body() : s.body;
      el.querySelectorAll('.tut-dots button').forEach((b, j) => b.classList.toggle('on', j === i));
      el.querySelector('.tut-back').style.visibility = i ? '' : 'hidden';
      el.querySelector('.tut-next').textContent = s.last ? "Let's go" : 'Next';
      el.querySelector('.tut-play').hidden = !s.last;
      const card = el.querySelector('.tut-card');
      card.classList.remove('fwd', 'back'); void card.offsetWidth; card.classList.add(dir);
    },

    open(start = 0) {
      if (!this.el) this.build();
      this.el.classList.remove('hidden');
      this.go(start);
      this.el.querySelector('.tut-next').focus({ preventScroll: true });
    },

    close() {
      if (!this.el) return;
      this.el.classList.add('hidden');
      try { localStorage.setItem(STORE_KEY, '1'); } catch (_) {}
    },

    // First visit: show automatically (not for people arriving on an invite/watch link).
    maybeAutoOpen() {
      let seen = false;
      try { seen = localStorage.getItem(STORE_KEY) === '1'; } catch (_) {}
      if (seen || /join=|watch=/.test(location.hash) || /[?&]notut\b/.test(location.search)) return;
      this.open();
    },
  };

  root.Tutorial = Tutorial;
})(window);
