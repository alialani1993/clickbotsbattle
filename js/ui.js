/* ClickBots PvP — client renderer.
 * Pure view: takes server snapshots and draws them. Inputs are forwarded
 * through ui.onAction(msg); the UI never changes game state itself. */
(function (root) {
  const escHtml = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const { CONFIG, UPGRADE_BY_ID, describeUpgrade, fmt1 } = root;
  const $ = id => document.getElementById(id);

  // ---------- art ----------
  // Bipedal combat mech, facing right (the enemy's is mirrored). Classes let themes restyle it:
  // .hull / .hull-dark = armor, .pl = panel lines, .glow = emissive parts.
  function robotSVG(main, dark, uid) {
    return `
<svg class="mech" viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="body${uid}" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="${main}"/><stop offset="1" stop-color="${dark}"/>
    </linearGradient>
    <radialGradient id="core${uid}"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${main}"/><stop offset="1" stop-color="${dark}" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse class="shadow" cx="104" cy="202" rx="62" ry="6" fill="#000" opacity=".35"/>
  <g stroke="#0b0f1e" stroke-width="3" stroke-linejoin="round">
    <!-- back leg -->
    <polygon class="hull-dark" points="86,112 100,118 88,154 74,148" fill="${dark}"/>
    <polygon class="hull-dark" points="74,148 88,154 96,186 84,190" fill="${dark}"/>
    <polygon class="hull-dark" points="70,190 104,190 108,198 66,198" fill="${dark}"/>
    <circle class="joint" cx="81" cy="151" r="6" fill="#2c3550"/>
    <!-- shoulder missile pod (behind torso) -->
    <rect class="hull-dark" x="56" y="46" width="32" height="24" rx="3" fill="${dark}"/>
    <g class="glow" fill="${main}" stroke="none" opacity=".85"><circle cx="64" cy="54" r="3"/><circle cx="72" cy="54" r="3"/><circle cx="80" cy="54" r="3"/><circle cx="64" cy="62" r="3"/><circle cx="72" cy="62" r="3"/><circle cx="80" cy="62" r="3"/></g>
    <!-- pelvis -->
    <polygon class="hull-dark" points="82,104 128,104 124,124 86,124" fill="#2c3550"/>
    <!-- front leg -->
    <polygon class="hull" points="106,112 122,116 134,150 118,156" fill="url(#body${uid})"/>
    <polygon class="hull" points="118,156 134,150 126,188 110,190" fill="url(#body${uid})"/>
    <polygon class="hull" points="100,190 138,190 144,198 96,198" fill="url(#body${uid})"/>
    <circle class="joint" cx="126" cy="153" r="7" fill="#2c3550"/>
    <!-- torso -->
    <polygon class="hull" points="62,64 128,56 150,72 146,104 124,112 80,112 60,96" fill="url(#body${uid})"/>
    <g class="pl" fill="none" stroke="#0b0f1e" stroke-width="2" opacity=".55"><path d="M70 70 L116 64"/><path d="M68 98 L120 104"/><path d="M104 66 L106 106"/></g>
    <polygon class="glow visor" points="118,64 146,72 143,86 116,82" fill="${main}" opacity=".9"/>
    <circle class="core" cx="88" cy="86" r="10" fill="url(#core${uid})" stroke="none"/>
    <!-- head -->
    <polygon class="hull" points="90,38 122,35 132,46 126,56 90,56 84,47" fill="url(#body${uid})"/>
    <g class="eyes"><rect class="glow" x="108" y="43" width="18" height="5" rx="2" fill="#fff" stroke="none"/></g>
    <!-- arm cannon -->
    <polygon class="hull" points="116,74 140,68 152,82 142,96 120,94" fill="url(#body${uid})"/>
    <polygon class="hull-dark" points="136,90 176,86 178,100 136,106" fill="${dark}"/>
    <g class="fist"><rect class="hull" x="174" y="84" width="12" height="18" rx="2" fill="#d9deef"/>
      <circle class="glow" cx="188" cy="93" r="4" fill="${main}" stroke="none"/></g>
  </g>
  <!-- antenna -->
  <line x1="94" y1="38" x2="88" y2="20" stroke="#0b0f1e" stroke-width="3"/>
  <circle class="antenna glow" cx="88" cy="18" r="4.5" fill="${main}" stroke="#0b0f1e" stroke-width="2"/>
  <!-- damage -->
  <g class="dmg dmg1" stroke="#0b0f1e" stroke-width="3" fill="none" stroke-linecap="round">
    <path d="M70 72 l10 8 l-4 8 l8 6"/><path d="M118 40 l-6 8 l5 5"/>
  </g>
  <g class="dmg dmg2" stroke="#0b0f1e" stroke-width="3" fill="none" stroke-linecap="round">
    <path d="M136 80 l-10 6 l4 10 l-10 8"/><path d="M120 120 l8 10 l-4 8"/>
    <circle cx="70" cy="40" r="9" fill="#5a607a" stroke="none" opacity=".7"><animate attributeName="cy" values="44;6" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="1.4s" repeatCount="indefinite"/></circle>
    <circle cx="62" cy="44" r="6" fill="#5a607a" stroke="none" opacity=".6"><animate attributeName="cy" values="48;14" dur="1.1s" begin=".5s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0" dur="1.1s" begin=".5s" repeatCount="indefinite"/></circle>
  </g>
</svg>`;
  }

  function crystalSVG() {
    return `
<svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gemA" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffcc4d"/><stop offset="1" stop-color="#d48a00"/></linearGradient>
    <radialGradient id="gemGlow"><stop offset="0" stop-color="#ffcc4d" stop-opacity=".55"/><stop offset="1" stop-color="#ffcc4d" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="80" cy="80" r="78" fill="url(#gemGlow)"><animate attributeName="r" values="70;78;70" dur="2.4s" repeatCount="indefinite"/></circle>
  <ellipse cx="80" cy="146" rx="44" ry="8" fill="#000" opacity=".35"/>
  <path d="M40 132 h80 l-8 -14 h-64z" fill="#3a4466" stroke="#0b0f1e" stroke-width="3"/>
  <polygon points="80,14 118,58 100,122 60,122 42,58" fill="url(#gemA)" stroke="#0b0f1e" stroke-width="4" stroke-linejoin="round"/>
  <polygon points="80,14 92,58 80,122 68,58" fill="#fff" opacity=".35"/>
  <polyline points="42,58 118,58" stroke="#0b0f1e" stroke-width="3" fill="none" opacity=".5"/>
  <polygon points="80,14 68,58 42,58" fill="#fff" opacity=".25"/>
</svg>`;
  }

  // ---------- helpers ----------
  const fmtTime = s => { s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // Element centre in fx-layer coordinates (handles the desktop stage being offset/scaled).
  const centerOf = el => {
    const fx = document.getElementById('fxLayer');
    const f = fx.getBoundingClientRect(), k = f.width / (fx.offsetWidth || 1);
    const r = el.getBoundingClientRect();
    return { x: (r.left - f.left + r.width / 2) / k, y: (r.top - f.top + r.height / 2) / k, w: r.width / k, h: r.height / k };
  };
  const restart = (el, cls, ms) => {
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    clearTimeout(el['_t' + cls]); el['_t' + cls] = setTimeout(() => el.classList.remove(cls), ms);
  };

  const UI = {
    onAction: null,      // set by main.js
    myId: 'p1',
    _keys: {},
    _lastCount: null,
    _round: -1,
    _phase: null,

    init() {
      this.el = {
        meBot: $('meBot'), opBot: $('opBot'), node: $('node'),
        shop: $('shop'), fx: $('fxLayer'), overlay: $('overlay'),
      };
      this.el.meBot.innerHTML = '<span class="mech"></span><div class="smoke"><i></i><i></i><i></i></div><div class="effect-tags"></div>';
      this.el.opBot.innerHTML = '<span class="mech"></span><div class="smoke"><i></i><i></i><i></i></div><div class="effect-tags"></div>';
      this.paintBots();
      this.el.node.innerHTML = crystalSVG();
      this.initActivity();
      document.getElementById('specBadge').addEventListener('click', e => {
        if (!e.target.closest('.swap')) return;
        this.myId = this.myId === 'p1' ? 'p2' : 'p1';
        this._keys = {}; this._phase = null;            // force a full redraw from the new side
        document.querySelectorAll('.abil, #ovStats, .stats').forEach(el => { el._k = null; });
        if (this.abilMe) { this.abilMe._k = null; this.abilOp._k = null; }
        this.el.meBot.classList.remove('dead'); this.el.opBot.classList.remove('dead');
        if (this._last) this.render(Object.assign({}, this._last, { events: [] }));
      });
      this.initAbilities();
      this.zoneEl = document.createElement('div');
      this.zoneEl.className = 'crit-zone';
      this.zoneEl.innerHTML = '<i></i>';
      this.el.opBot.appendChild(this.zoneEl);


      // ---- input: ONE "click" input does every action. Default = left mouse button; players can
      // bind any keyboard key instead (pressed with the pointer over a target). Touch always taps.
      const act = (el, a, cx, cy) => {
        SFX.unlock(); restart(el, 'press', 90);
        if (a === 'attack') {            // send where on the enemy bot we clicked (crit zone check)
          const r = el.getBoundingClientRect();
          this.onAction && this.onAction({ a, x: +((cx - r.left) / r.width).toFixed(3), y: +((cy - r.top) / r.height).toFixed(3) });
        } else this.onAction && this.onAction({ a });
      };
      const buy = card => { if (card && !card.disabled) this.onAction && this.onAction({ a: 'buy', tier: card.dataset.tier, idx: +card.dataset.idx, id: card.dataset.id }); };
      const TARGETS = [[this.el.meBot, 'repair'], [this.el.opBot, 'attack'], [this.el.node, 'gather']];
      // a mouse press counts only if it's the left button and no key is bound (touch/pen always count)
      const mouseOk = e => e.pointerType === 'touch' || e.pointerType === 'pen' || (e.button === 0 && !Input.key);
      TARGETS.forEach(([el, a]) => el.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (mouseOk(e)) act(el, a, e.clientX, e.clientY);
      }));
      document.addEventListener('contextmenu', e => { if (e.target.closest('#game')) e.preventDefault(); });
      this.el.shop.addEventListener('pointerdown', e => {
        const card = e.target.closest('.card');
        if (!card || card.disabled) return;
        e.preventDefault();
        // with a bound key, the mouse still buys unless "use key in the shop too" is on
        if (e.pointerType === 'touch' || e.pointerType === 'pen' || (e.button === 0 && !(Input.key && Input.shop))) buy(card);
      });
      // bound key: acts on whatever the pointer is over
      let px = -1, py = -1;
      document.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });
      document.addEventListener('keydown', e => {
        if (!Input.key || e.code !== Input.key || e.repeat) return;
        if (!document.getElementById('game').classList.contains('active') || document.querySelector('.overlay:not(.hidden)')) return;
        e.preventDefault();
        const hit = px >= 0 && document.elementFromPoint(px, py); if (!hit) return;
        const t = TARGETS.find(([el]) => el.contains(hit));
        if (t) return act(t[0], t[1], px, py);
        if (Input.shop) buy(hit.closest('#shop .card'));
      });
    },

    // ---------- activity bars (what each player is spending effort on) ----------
    initActivity() {
      const ACTS = [['dmg', BRAND.icon('attack'), 'Damage'], ['rep', BRAND.icon('repair'), 'Repair'], ['res', BRAND.icon('mine'), 'Mine']];
      const side = who => `<div class="act-side ${who}"><div class="act-bar"><i class="m"></i><i class="a"></i></div><span class="v">0</span></div>`;
      const el = document.createElement('div');
      el.id = 'activity';
      el.className = 'act act-columns';
      el.innerHTML = ACTS.map(([k, ico, lbl]) => `
        <div class="act-row" data-k="${k}">
          ${side('me')}
          <div class="act-lbl"><span class="act-ico">${ico}</span><span class="act-txt">${lbl}</span></div>
          ${side('op')}
        </div>`).join('') +
        `<div class="act-legend"><span><i class="sw me"></i><b class="lg-me">You</b></span><span><i class="sw op"></i><b class="lg-op">Enemy</b></span><span><i class="sw auto"></i>Auto</span><span class="act-win">per sec · last ${CONFIG.ACTIVITY_WINDOW}s</span></div>`;
      document.querySelector('.lane.mid').appendChild(el);   // paired columns under the crystal
      this.act = {};
      el.querySelectorAll('.act-row').forEach(r => {
        const g = s => ({ m: r.querySelector(`.${s} .m`), a: r.querySelector(`.${s} .a`), v: r.querySelector(`.${s} .v`) });
        this.act[r.dataset.k] = { me: g('me'), op: g('op') };
      });
    },

    activity(me, op) {
      if (!this.act) return;
      for (const k of ['dmg', 'rep', 'res']) {
        const [mm, ma] = me.activity[k], [om, oa] = op.activity[k];
        const scale = Math.max(mm + ma, om + oa, CONFIG.ACTIVITY_FLOOR[k]);
        const set = (d, m, a) => {
          d.m.style.setProperty('--p', (m / scale * 100) + '%');
          d.a.style.setProperty('--p', (a / scale * 100) + '%');
          const t = m + a, txt = fmt1(t);
          if (d.v.textContent !== txt) d.v.textContent = txt;
        };
        set(this.act[k].me, mm, ma);
        set(this.act[k].op, om, oa);
      }
    },

    // Robot colors come from the active theme's CSS variables (--me, --op, …).
    // Mech art: assets/mech-blue.png (you) and assets/mech-red.png (enemy, mirrored by CSS).
    // If an image is missing, the drawn SVG mech (in the theme's colors) is used instead.
    paintBots() {
      const cs = getComputedStyle(document.documentElement);
      const v = (n, d) => (cs.getPropertyValue(n) || '').trim() || d;
      const put = (bot, src, svg) => {
        const old = bot.querySelector('.mech');
        if (old.tagName === 'IMG' && old.getAttribute('src') === src) return;
        const img = document.createElement('img');
        img.className = 'mech'; img.alt = ''; img.draggable = false; img.src = src;
        img.onerror = () => { img.outerHTML = svg(); };
        old.replaceWith(img);
      };
      put(this.el.meBot, CONFIG.MECH_ART.me, () => robotSVG(v('--me', '#33e6b0'), v('--me-dark', '#127a5e'), 'me'));
      put(this.el.opBot, CONFIG.MECH_ART.op, () => robotSVG(v('--op', '#ff4f6d'), v('--op-dark', '#8f1d33'), 'op'));
    },

    resetRound() {
      this.el.meBot.classList.remove('dead');
      this.el.opBot.classList.remove('dead');
      this._keys = {};
      this.el.fx.innerHTML = '';
      document.querySelectorAll('.click-pip').forEach(n => n.remove());
    },

    render(s) {
      this._last = s;
      const myId = this.myId, opId = myId === 'p1' ? 'p2' : 'p1';
      const me = s.players[myId], op = s.players[opId];

      this._mode = s.mode;
      if (s.round !== this._round) { this._round = s.round; this.resetRound(); }

      // HUD
      $('meName').textContent = me.name; $('opName').textContent = op.name;
      this.spectatorHud(s, me, op);
      this.hp('me', me); this.hp('op', op);
      const t = $('timer');
      t.textContent = fmtTime(s.phase === 'waiting' || s.phase === 'countdown' ? s.matchSeconds : s.timeLeft);
      const ml = $('modeLabel'), modeTxt = CONFIG.MATCH_MODES[s.mode].label;
      if (ml.textContent !== modeTxt) ml.textContent = modeTxt;
      this.cps($('meCps'), me.cps); this.cps($('opCps'), op.cps);
      t.classList.toggle('low', s.phase === 'playing' && s.timeLeft <= 15);

      $('resCount').textContent = me.res;
      this.statsLine($('meStats'), me);
      this.statsLine($('opStats'), op);
      this.upgIcons('meUpg', me.upgrades);
      this.upgIcons('opUpg', op.upgrades);
      this.botState(this.el.meBot, me);
      this.botState(this.el.opBot, op);
      if (s.abilitySlots) CONFIG.ABILITY_SLOTS = s.abilitySlots;   // host's setting wins online
      this.abilities(me, op);
      this.critZone(me.critZone, s.phase === 'playing');
      this.shop(me, s.phase === 'playing', s.offers);
      this.activity(me, op);

      // If I lost a buy race this tick, the "Too slow!" message replaces "Enemy took…" for that card.
      this._missed = new Set((s.events || []).filter(e => e.k === 'miss' && e.pid === myId).map(e => e.tier + e.idx));
      for (const ev of s.events || []) this.event(ev, myId);
      this.phase(s, myId);
    },

    cps(el, v) {
      const k = v.toFixed(1);
      if (el._k === k) return; el._k = k;
      el.innerHTML = `⚡<b>${k}</b><span class="cps-unit"> CPS</span>`;
      el.classList.toggle('hot', v >= 8);
    },

    // Spectating: neutral labels, "Swap sides" toggle, viewer count for everyone.
    spectatorHud(s, me, op) {
      const n = s.spectators || 0, badge = $('specBadge');
      const txt = this.spectator ? `👁 SPECTATING${n > 1 ? ' · ' + n + ' watching' : ''}` : (n ? `👁 ${n} watching` : '');
      if (badge._t !== txt) { badge._t = txt; badge.innerHTML = this.spectator ? `${txt} <button class="swap" type="button">⇄ Swap sides</button>` : txt; }
      badge.hidden = !txt;
      $('meTag').textContent = this.spectator ? (this.myId === 'p1' ? 'HOST' : 'GUEST') : 'YOU';
      $('opTag').textContent = this.spectator ? (this.myId === 'p1' ? 'GUEST' : 'HOST') : 'ENEMY';
      this._opName = op.name;
      const lm = document.querySelector('.lg-me'), lo = document.querySelector('.lg-op');
      if (lm) { lm.textContent = this.spectator ? me.name : 'You'; lo.textContent = this.spectator ? op.name : 'Enemy'; }
    },

    setSpectator(on) {
      this.spectator = !!on;
      document.body.classList.toggle('spectating', this.spectator);
      $('specBadge')._t = null;
    },

    hp(side, p) {
      const bar = $(side + 'HpFill').parentNode, n = p.plates ? p.plates.length : 0;
      if (n && bar._n !== n) {               // HP bar drawn as armor plates (one box per plate)
        bar._n = n;
        bar.classList.add('plated');
        bar.querySelectorAll('.plate-tick, .plate-seg').forEach(t => t.remove());
        bar._segs = [];
        const edge = side === 'op' ? 'right' : 'left';
        for (let i = 0; i < n; i++) {
          const s = document.createElement('i');
          s.className = 'plate-seg';
          s.style[edge] = (i / n * 100) + '%';
          s.style.width = (100 / n) + '%';
          bar.appendChild(s); bar._segs.push(s);
          if (i) { const t = document.createElement('i'); t.className = 'plate-tick'; t.style[edge] = (i / n * 100) + '%'; bar.appendChild(t); }
        }
      }
      if (bar._segs) bar._segs.forEach((s, i) => s.classList.toggle('broken', !p.plates[i]));
      const pct = Math.max(0, p.hp / p.maxHp * 100);
      $(side + 'HpFill').style.width = pct + '%';
      $(side + 'HpGhost').style.width = pct + '%';
      $(side + 'HpText').textContent = `${fmt1(p.hp)} / ${fmt1(p.maxHp)}`;
    },

    statsLine(el, p) {
      const key = [p.atk, p.rep, p.gat, p.autoAtk, p.autoRep, p.autoGat].join();
      if (el._k === key) return; el._k = key;
      const autos = [];
      if (p.autoAtk) autos.push(`${BRAND.mini('atk')}${fmt1(p.autoAtk)}/s`);
      if (p.autoRep) autos.push(`${BRAND.mini('rep')}${fmt1(p.autoRep)}/s`);
      if (p.autoGat) autos.push(`${BRAND.mini('gat')}${fmt1(p.autoGat)}/s`);
      el.innerHTML = `ATK <b>${fmt1(p.atk)}</b> · REP <b>${fmt1(p.rep)}</b> · MINE <b>${fmt1(p.gat)}</b>`
        + (autos.length ? `<br>${BRAND.mini('clock')} ${autos.join(' ')}` : '');
    },

    upgIcons(id, upgrades) {
      const key = JSON.stringify(upgrades);
      if (this._keys[id] === key) return; this._keys[id] = key;
      $(id).innerHTML = Object.entries(upgrades).map(([uid, n]) => {
        const u = UPGRADE_BY_ID[uid];
        return `<span class="upg-icon" title="${u.name}: ${describeUpgrade(u, this._mode)}">${u.icon}${n > 1 ? `<sup>×${n}</sup>` : ''}</span>`;
      }).join('');
    },

    botState(el, p) {
      const pct = p.hp / p.maxHp;
      const d1 = el.querySelector('.dmg1'), d2 = el.querySelector('.dmg2');   // drawn-mech fallback
      if (d1) d1.style.display = pct < 0.6 ? '' : 'none';
      if (d2) d2.style.display = pct < 0.3 ? '' : 'none';
      el.classList.toggle('dmg-1', pct < 0.6 && pct >= 0.3);           // sparks
      el.classList.toggle('dmg-2', pct < 0.3);                         // smoke
      let bubble = el.querySelector('.shield-bubble');
      if (p.effects.shield > 0 && !bubble) { bubble = document.createElement('div'); bubble.className = 'shield-bubble'; el.appendChild(bubble); }
      if (p.effects.shield <= 0 && bubble) bubble.remove();
      el.classList.toggle('overclock', p.effects.overclock > 0);
      const tags = [];
      if (p.effects.shield > 0) tags.push(`${BRAND.upg('shield')} ${Math.ceil(p.effects.shield)}s`);
      if (p.effects.overclock > 0) tags.push(`${BRAND.upg('overclock')} ${Math.ceil(p.effects.overclock)}s`);
      if (p.effects.emp > 0) tags.push(`${BRAND.upg('emp')} EMP ${Math.ceil(p.effects.emp)}s`);
      if (p.giftNext > 0) tags.push(`${BRAND.upg('crate')} ${Math.ceil(p.giftNext)}s`);
      el.classList.toggle('emped', p.effects.emp > 0);
      const tagEl = el.querySelector('.effect-tags');
      const k = tags.join('|');
      if (tagEl._k !== k) { tagEl._k = k; tagEl.innerHTML = tags.map(x => `<span class="effect-tag">${x}</span>`).join(''); }
    },

    shop(me, active, offers) {
      const key = JSON.stringify([offers, me.costs, this._mode]);
      if (this._keys.shop !== key) {
        this._keys.shop = key;
        this.el.shop.style.setProperty('--offers', CONFIG.OFFERS_PER_TIER);
        this.el.shop.classList.toggle('many', CONFIG.OFFERS_PER_TIER >= 3);
        this.el.shop.innerHTML = Object.entries(CONFIG.TIERS).map(([tier, info]) => `
          <div class="tier ${tier}">
            <div class="tier-head"><span class="tier-chip">${BRAND.tierArrows(tier)}<span>${info.label}</span></span><span class="tier-cost">◆ ${me.costs[tier]}</span></div>
            <div class="cards">
              ${offers[tier].map((id, idx) => { const u = UPGRADE_BY_ID[id]; return `
                <button class="card" data-tier="${tier}" data-idx="${idx}" data-id="${id}" data-cost="${me.costs[tier]}" title="${describeUpgrade(u, this._mode)}">
                  <span class="card-ico">${u.icon}</span>
                  <span class="card-txt"><div class="card-name">${u.name}</div><div class="card-desc">${describeUpgrade(u, this._mode)}</div></span>
                </button>`; }).join('')}
            </div>
          </div>`).join('');
      }
      const full = me.abilities.length >= CONFIG.ABILITY_SLOTS;
      const cooling = active && me.shopCdLeft > 0;              // store-wide purchase cooldown
      this.el.shop.classList.toggle('cooling', cooling);
      this.el.shop.style.setProperty('--cd', cooling ? (me.shopCdLeft / (me.shopCdMax || 1)).toFixed(3) : 0);
      this.el.shop.dataset.cd = cooling ? `SHOP COOLDOWN ${me.shopCdLeft.toFixed(1)}s` : '';
      this.el.shop.querySelectorAll('.card').forEach(c => {
        const isActive = UPGRADE_BY_ID[c.dataset.id].kind === 'active';
        c.classList.toggle('active-card', isActive);
        c.classList.toggle('slots-full', isActive && full);
        c.disabled = !active || cooling || me.res < +c.dataset.cost || (isActive && full);
      });
    },

    // ---------- events → FX ----------
    event(ev, myId) {
      const botOf = pid => (pid === myId ? this.el.meBot : this.el.opBot);
      if (ev.k === 'hit') {
        const tgt = botOf(ev.to);
        if (!ev.auto) this.pip(tgt, ev.from === myId);
        this.float(tgt, (ev.crit ? 'CRIT -' : '-') + ev.amt, 'dmg' + (ev.crit ? ' crit' : '') + (ev.auto ? ' auto' : ''), ev.auto ? BRAND.mini('clock') + ' ' : '');
        restart(tgt, 'hit', 140);
        if (ev.crit || !ev.auto) this.sparks(tgt, ev.crit ? 16 : 3, ev.crit ? '#ffe14a' : ev.to === myId ? '#33e6b0' : '#ff4f6d');
        if (ev.crit) {                       // make crits feel big: flash, punch, shake
          restart(tgt, 'crit-flash', 260);
          restart(document.getElementById('game'), 'shake', 220);
        }
        ev.to === myId ? SFX.hurt() : SFX.hit(ev.crit);
      } else if (ev.k === 'heal') {
        const tgt = botOf(ev.pid);
        if (!ev.auto) this.pip(tgt, ev.pid === myId);
        if (ev.amt > 0) this.float(tgt, '+' + ev.amt, 'heal' + (ev.auto ? ' auto' : ''), ev.auto ? BRAND.mini('clock') + ' ' : '');
        restart(tgt, 'healed', 160);
        if (ev.pid === myId && !ev.auto) SFX.heal();
      } else if (ev.k === 'gain') {
        if (!ev.auto) this.pip(this.el.node, ev.pid === myId);
        if (ev.pid === myId) {
          this.float(this.el.node, '+' + ev.amt + ' ◆', 'gain' + (ev.auto ? ' auto' : ''), ev.auto ? BRAND.mini('clock') + ' ' : '');
          restart(this.el.node, 'mined', 140);
          if (!ev.auto) SFX.gain();
        }
      } else if (ev.k === 'buy') {
        const u = UPGRADE_BY_ID[ev.id];
        this.float(botOf(ev.pid), `${u.icon} ${u.name}`, 'buy');
        const card = this.card(ev.tier, ev.idx);
        if (ev.pid === myId) { SFX.buy(); card && restart(card, 'fresh', 700); }
        else if (card) {           // the opponent won the race: show what they took
          restart(card, 'taken', 900);
          if (!this._missed.has(ev.tier + ev.idx)) this.float(card, `${this.spectator ? escHtml(this._opName) : 'Enemy'} took ${u.icon} ${u.name}`, 'taken');
        }
      } else if (ev.k === 'ability') {
        const u = UPGRADE_BY_ID[ev.id];
        const target = u.target === 'enemy' ? (ev.pid === myId ? this.el.opBot : this.el.meBot) : botOf(ev.pid);
        this.float(target, `${u.icon} ${u.name}!`, 'buy');
        restart(target, 'zap', 500);
        SFX.ability();
      } else if (ev.k === 'plate') {         // armor plate broke on ev.pid's bot
        const tgt = botOf(ev.pid);
        this.sparks(tgt, 8, '#9aa6c8');
        this.float(tgt, 'PLATE BROKEN', 'plate');
      } else if (ev.k === 'zone' && ev.pid === myId) {
        SFX.tick();
      } else if (ev.k === 'gift') {          // Supply Drop delivered a free Bronze upgrade
        const u = UPGRADE_BY_ID[ev.id];
        this.float(botOf(ev.pid), `${BRAND.upg('crate')} ${u.icon} ${u.name}`, 'buy');
        if (ev.pid === myId) SFX.buy();
      } else if (ev.k === 'cooldown' && ev.pid === myId) {
        if (!this._cdMsg || performance.now() - this._cdMsg > 800) { this._cdMsg = performance.now(); this.float(this.el.shop, 'Shop cooling down', 'miss'); SFX.deny(); }
      } else if (ev.k === 'full' && ev.pid === myId) {
        this.float(this.abilMe, 'Ability slots full: use one first', 'miss'); SFX.deny();
      } else if (ev.k === 'miss' && ev.pid === myId) {
        const u = UPGRADE_BY_ID[ev.id], card = this.card(ev.tier, ev.idx);
        this.float(card || this.el.shop, `Too slow! ${u ? u.icon + ' ' + u.name : ''} was taken`, 'miss');
        SFX.deny();
      }
    },

    // ---------- results: HP-difference graph ----------
    // Above the axis (teal) = you had more HP; below (red) = the enemy did.
    // Gold-tier purchases are pinned on the timeline (yours above, enemy's below) to show the swings.
    hpGraph(s, myId) {
      const el = $('ovGraph'), h = s.history;
      el.closest('.overlay-card').dataset.graph = 'on';
      if (!h || h.hp.length < 2) { el.innerHTML = ''; return; }
      const mine = myId === 'p1' ? 0 : 1;
      const diff = h.hp.map(r => r[mine] - r[1 - mine]);
      const T = h.end || (diff.length - 1) * h.dt;
      const tAt = i => Math.min(T, i * h.dt);
      // Draw at the real on-screen width so text stays legible on phones (no SVG down-scaling).
      const W = Math.round(Math.min(600, Math.max(300, el.clientWidth || 600)));
      const golds = h.buys.filter(([, , uid]) => UPGRADE_BY_ID[uid] && UPGRADE_BY_ID[uid].tier === 'gold');
      const H = 206, L = 40, R = 12, top = 26, bot = 40;
      const midY = top + (H - top - bot) / 2, half = (H - top - bot) / 2;
      const max = Math.ceil(Math.max(50, ...diff.map(Math.abs)) / 50) * 50;
      const x = t => L + (t / T) * (W - L - R), y = d => midY - (d / max) * half;
      const fmtT = t => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
      const id = 'g' + Math.random().toString(36).slice(2, 7);
      const pts = diff.map((d, i) => `${x(tAt(i)).toFixed(1)},${y(d).toFixed(1)}`);
      const area = `M${x(0)},${midY} L${pts.join(' L')} L${x(T)},${midY} Z`;
      const dAt = t => diff[Math.min(diff.length - 1, Math.round(t / h.dt))];

      // Icons bought close together are nudged apart (min 16px); the dashed line keeps the true time.
      const lastX = { me: -1e9, op: -1e9 };
      const marks = golds.map(([t, pid, uid]) => {
        const u = UPGRADE_BY_ID[uid], mineBuy = pid === myId, side = mineBuy ? 'me' : 'op';
        const tx = x(Math.min(t, T));
        const ix = Math.min(W - R - 6, Math.max(tx, lastX[side] + 16)); lastX[side] = ix;
        const iconY = mineBuy ? top - 9 : H - bot + 17, edgeY = mineBuy ? top - 4 : H - bot + 4, lineY = y(dAt(t));
        return `<path d="M${ix.toFixed(1)},${edgeY} L${tx.toFixed(1)},${(edgeY + (mineBuy ? 6 : -6))} L${tx.toFixed(1)},${lineY.toFixed(1)}" fill="none" stroke="${mineBuy ? 'var(--me)' : 'var(--op)'}" stroke-opacity=".4" stroke-dasharray="2 3"/>
          <g><title>${mineBuy ? 'You' : 'Enemy'}: ${u.name} at ${fmtT(t)}</title>${u.icon.replace('<svg ', `<svg x="${(ix - 8).toFixed(1)}" y="${iconY - 12}" width="16" height="16" `)}</g>`;
      }).join('');

      el.innerHTML = `<div class="g-head"><span>HP lead over time</span><span class="g-key"><i class="me"></i>${this.spectator ? s.players[myId].name : 'You'} ahead <i class="op"></i>${this.spectator ? s.players[myId === 'p1' ? 'p2' : 'p1'].name : 'Enemy'} ahead</span></div>
        <svg viewBox="0 0 ${W} ${H}" class="g-svg" role="img" aria-label="HP difference over time">
          <defs>
            <clipPath id="${id}a"><rect x="0" y="0" width="${W}" height="${midY}"/></clipPath>
            <clipPath id="${id}b"><rect x="0" y="${midY}" width="${W}" height="${H}"/></clipPath>
            <linearGradient id="${id}ga" x1="0" x2="0" y1="${top}" y2="${midY}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--me)" stop-opacity=".55"/><stop offset="1" stop-color="var(--me)" stop-opacity=".08"/></linearGradient>
            <linearGradient id="${id}gb" x1="0" x2="0" y1="${midY}" y2="${H - bot}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--op)" stop-opacity=".08"/><stop offset="1" stop-color="var(--op)" stop-opacity=".55"/></linearGradient>
          </defs>
          <line x1="${L}" x2="${W - R}" y1="${top}" y2="${top}" stroke="var(--line)" stroke-dasharray="3 4"/>
          <line x1="${L}" x2="${W - R}" y1="${H - bot}" y2="${H - bot}" stroke="var(--line)" stroke-dasharray="3 4"/>
          ${marks}
          <line x1="${L}" x2="${W - R}" y1="${midY}" y2="${midY}" stroke="var(--muted)" stroke-opacity=".6"/>
          <path d="${area}" fill="url(#${id}ga)" clip-path="url(#${id}a)"/>
          <path d="${area}" fill="url(#${id}gb)" clip-path="url(#${id}b)"/>
          <polyline points="${pts.join(' ')}" fill="none" stroke="var(--me)" stroke-width="2.2" stroke-linejoin="round" clip-path="url(#${id}a)"/>
          <polyline points="${pts.join(' ')}" fill="none" stroke="var(--op)" stroke-width="2.2" stroke-linejoin="round" clip-path="url(#${id}b)"/>
          <circle cx="${x(T)}" cy="${y(diff[diff.length - 1])}" r="4" fill="${diff[diff.length - 1] >= 0 ? 'var(--me)' : 'var(--op)'}" stroke="#0b0f1e" stroke-width="2"/>
          <text x="${L - 6}" y="${top + 9}" font-size="11" fill="var(--me)" text-anchor="end">+${max}</text>
          <text x="${L - 6}" y="${midY + 4}" font-size="11" fill="var(--muted)" text-anchor="end">0</text>
          <text x="${L - 6}" y="${H - bot}" font-size="11" fill="var(--op)" text-anchor="end">−${max}</text>
          ${[0, T / 2, T].map(t => `<text x="${x(t)}" y="${H - 6}" font-size="11" fill="var(--muted)" text-anchor="${t === 0 ? 'start' : t === T ? 'end' : 'middle'}">${fmtT(t)}</text>`).join('')}
        </svg>
        ${golds.length ? '<div class="g-foot">Gold upgrades: yours above the graph, the enemy\'s below</div>' : ''}`;
    },

    // ---------- held abilities ----------
    // Large ability buttons in a row under your bot; enemy's held abilities as small icons under theirs.
    initAbilities() {
      const mk = side => { const d = document.createElement('div'); d.className = `abil abil-under ${side}`; return d; };
      this.abilMe = mk('me'); this.abilOp = mk('op');
      this.el.meBot.after(this.abilMe); this.el.opBot.after(this.abilOp);
      this.abilMe.addEventListener('pointerdown', e => {
        const b = e.target.closest('.abil-slot');
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        if (b.classList.contains('filled')) this.onAction && this.onAction({ a: 'ability', slot: +b.dataset.slot });
      });
      document.addEventListener('keydown', e => {          // desktop: keys 1–3 fire abilities
        if (!document.getElementById('game').classList.contains('active')) return;
        const n = +e.key;
        if (n >= 1 && n <= CONFIG.ABILITY_SLOTS) { this.onAction && this.onAction({ a: 'ability', slot: n - 1 }); e.preventDefault(); }
      });
    },

    abilities(me, op) {
      const slots = CONFIG.ABILITY_SLOTS;
      const draw = (el, p, mine) => {
        const key = p.abilities.join() + '|' + slots;
        if (el._k === key) return; el._k = key;
        el.dataset.n = slots;
        let html = '';
        for (let i = 0; i < slots; i++) {
          const u = UPGRADE_BY_ID[p.abilities[i]];
          html += mine
            ? `<button class="abil-slot ${u ? 'filled ' + u.effect : 'empty'}" data-slot="${i}" style="--i:${i}" title="${u ? u.name + ' — ' + u.desc.replace('Ability · ', '') : 'Empty ability slot'}">
                 <span class="abil-ico">${u ? u.icon : ''}</span><kbd>${i + 1}</kbd></button>`
            : `<span class="abil-slot small ${u ? 'filled ' + u.effect : 'empty'}" style="--i:${i}" title="${u ? 'Enemy holds ' + u.name : 'Empty'}">${u ? u.icon : ''}</span>`;
        }
        el.innerHTML = html;
      };
      draw(this.abilMe, me, true);
      draw(this.abilOp, op, false);
    },

    // ---------- crit zone (on the enemy bot) ----------
    critZone(cz, playing) {
      const el = this.zoneEl;
      const z = playing && cz && cz.active;
      if (!z) { el.style.display = 'none'; el._id = null; return; }
      if (el._id === z.id) return;
      el._id = z.id;                         // new zone: place it and restart its countdown ring
      el.style.left = (z.x * 100) + '%';
      el.style.top = (z.y * 100) + '%';
      el.style.width = el.style.height = (z.r * 2 * this.el.opBot.clientWidth) + 'px';
      el.style.setProperty('--life', z.left + 's');
      el.style.display = '';
      el.classList.remove('spawn'); void el.offsetWidth; el.classList.add('spawn');
    },

    card(tier, idx) { return this.el.shop.querySelector(`.card[data-tier="${tier}"][data-idx="${idx}"]`); },

    pip(target, mine) {
      const d = document.createElement('div');
      d.className = 'click-pip ' + (mine ? 'g' : 'r');
      d.style.left = (20 + Math.random() * 60) + '%';
      d.style.top = (20 + Math.random() * 60) + '%';
      target.appendChild(d);
      setTimeout(() => d.remove(), 600);
    },

    float(target, text, cls, prefix = '') {
      if (this.el.fx.childElementCount > 60) return;
      const c = centerOf(target);
      const d = document.createElement('div');
      d.className = 'float ' + cls;
      d.innerHTML = prefix + text;   // text may hold an inline icon (all other text is escaped by callers)
      d.style.left = (c.x + (Math.random() - 0.5) * c.w * 0.6) + 'px';
      d.style.top = (c.y - c.h * 0.15 + (Math.random() - 0.5) * c.h * 0.3) + 'px';
      this.el.fx.appendChild(d);
      setTimeout(() => d.remove(), 900);
    },

    sparks(target, n, color) {
      if (this.el.fx.childElementCount > 80) return;
      const c = centerOf(target);
      for (let i = 0; i < n; i++) {
        const s = document.createElement('div');
        s.className = 'spark';
        s.style.background = color;
        s.style.left = (c.x + (Math.random() - 0.5) * c.w * 0.4) + 'px';
        s.style.top = (c.y + (Math.random() - 0.5) * c.h * 0.4) + 'px';
        const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 50;
        s.style.setProperty('--dx', Math.cos(a) * r + 'px');
        s.style.setProperty('--dy', Math.sin(a) * r + 'px');
        this.el.fx.appendChild(s);
        setTimeout(() => s.remove(), 500);
      }
    },

    // ---------- phase overlays ----------
    phase(s, myId) {
      const ov = this.el.overlay, title = $('ovTitle'), sub = $('ovSub');
      const changed = s.phase !== this._phase;
      this._phase = s.phase;

      if (s.phase === 'countdown') {
        const n = Math.ceil(s.countdown);
        ov.className = 'overlay countdown';
        $('ovButtons').style.display = 'none'; $('ovStats').innerHTML = ''; $('ovGraph').innerHTML = ''; sub.textContent = '';
        if (this._lastCount !== n) { this._lastCount = n; title.className = 'ov-title big'; title.textContent = n; void title.offsetWidth; SFX.tick(); }
        return;
      }
      if (s.phase === 'playing') {
        if (changed) {
          this._lastCount = null;
          ov.className = 'overlay countdown';
          title.className = 'ov-title big'; title.textContent = 'FIGHT!'; SFX.go();
          setTimeout(() => { if (this._phase === 'playing') ov.className = 'overlay hidden'; }, 800);
        }
        return;
      }
      if (s.phase === 'over') {
        ov.className = 'overlay';
        $('ovButtons').style.display = '';
        const won = s.winner === myId, draw = !s.winner;
        if (changed) {
          title.className = 'ov-title ' + (draw ? '' : won ? 'win' : 'lose');
          title.textContent = draw ? 'DRAW' : won ? 'VICTORY' : 'DEFEAT';
          if (this.spectator && !draw) title.textContent = s.players[s.winner].name.toUpperCase() + ' WINS';
          const loser = s.winner ? (s.winner === 'p1' ? 'p2' : 'p1') : null;
          if (loser && s.players[loser].hp <= 0) (loser === myId ? this.el.meBot : this.el.opBot).classList.add('dead');
          this.spectator ? SFX.tick() : draw ? SFX.tick() : won ? SFX.win() : SFX.lose();
          const me = s.players[myId], op = s.players[myId === 'p1' ? 'p2' : 'p1'];
          const pct = st => `${st.critHits} / ${st.zones || 0}`;
          const row = (label, a, b) => `<div class="l">${a}</div><div class="m">${label}</div><div class="r">${b}</div>`;
          $('ovStats').innerHTML =
            row('', me.name, op.name) +
            row('HP left', me.hp.toLocaleString('en-US'), op.hp.toLocaleString('en-US')) +
            row('Damage dealt', me.stats.dmg, op.stats.dmg) +
            row('Repaired', me.stats.healed, op.stats.healed) +
            row('Mined', me.stats.mined, op.stats.mined) +
            row('Clicks', me.stats.clicks, op.stats.clicks) +
            row('Avg CPS', me.stats.avgCps.toFixed(1), op.stats.avgCps.toFixed(1)) +
            row('Peak CPS', me.stats.peakCps.toFixed(1), op.stats.peakCps.toFixed(1)) +
            row('Crit zones hit', pct(me.stats), pct(op.stats)) +
            row('Upgrades', Object.values(me.upgrades).reduce((a, b) => a + b, 0), Object.values(op.upgrades).reduce((a, b) => a + b, 0));
          this.hpGraph(s, myId);
        }
        const opId = myId === 'p1' ? 'p2' : 'p1';
        const btn = $('btnRematch');
        btn.style.display = '';
        if (this.spectator) {                // viewers can't vote; the next round streams in automatically
          btn.style.display = 'none';
          const votes = (s.rematch.p1 ? 1 : 0) + (s.rematch.p2 ? 1 : 0);
          sub.textContent = s.reason + (votes ? ` · Rematch votes: ${votes}/2` : ' · Waiting for the players…');
          return;
        }
        btn.disabled = !!s.rematch[myId];
        btn.textContent = s.rematch[myId] ? 'Waiting for opponent…' : 'Rematch';
        sub.textContent = s.reason + (s.rematch[opId] && !s.rematch[myId] ? ' · Opponent wants a rematch!' : '');
        return;
      }
      // waiting (opponent left)
      ov.className = 'overlay';
      title.className = 'ov-title'; title.textContent = 'Waiting…';
      sub.textContent = this.spectator ? 'Waiting for the players…' : 'Waiting for an opponent to connect.';
      $('ovStats').innerHTML = '';
      $('ovButtons').style.display = '';
      $('btnRematch').style.display = 'none';
    },
  };

  UI.crystalSVG = crystalSVG;   // reused by the tutorial
  root.UI = UI;
})(window);
