/* ClickBots PvP — "Upgrades" reference on the main menu.
 * Lists every upgrade by tier with its effect and price. Values come straight from
 * config.js (scaled per match mode), so the list always matches the game. */
(function (root) {
  const UpgradeList = {
    el: null,
    mode: null,

    build() {
      const el = document.createElement('div');
      el.id = 'upgList';
      el.className = 'tut upg-modal hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Upgrades');
      el.innerHTML = `
        <div class="tut-card upg-card">
          <button class="tut-skip" type="button">Close</button>
          <h2 class="tut-title">Upgrades</h2>
          <div class="seg upg-modes"></div>
          <p class="upg-hint"></p>
          <div class="upg-body"></div>
        </div>`;
      document.body.appendChild(el);
      this.el = el;
      el.querySelector('.tut-skip').onclick = () => this.close();
      el.addEventListener('click', e => { if (e.target === el) this.close(); });
      el.querySelector('.upg-modes').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) this.render(b.dataset.mode); };
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !el.classList.contains('hidden')) this.close(); });
    },

    render(mode) {
      const { CONFIG, UPGRADES, describeUpgrade, modePrice } = root;
      this.mode = mode;
      const modes = CONFIG.MATCH_MODES;
      this.el.querySelector('.upg-modes').innerHTML = Object.entries(modes).map(([id, m]) =>
        `<button type="button" data-mode="${id}" class="${id === mode ? 'on' : ''}"><b>${m.label}</b><small>${Math.floor(m.seconds / 60)}:${String(m.seconds % 60).padStart(2, '0')}</small></button>`).join('');
      this.el.querySelector('.upg-hint').innerHTML =
        `Values for <b>${modes[mode].label}</b>. Both players share the shop. <span class="upg-tag">ABILITY</span> = held in a slot and fired later.`;
      this.el.querySelector('.upg-body').innerHTML = Object.entries(CONFIG.TIERS).map(([tier, t]) => {
        const price = Math.round(t.baseCost * modePrice(mode));
        const rows = UPGRADES.filter(u => u.tier === tier).map(u => {
          const desc = describeUpgrade(u, mode).replace(/^Ability · /, '');
          return `<div class="upg-row"><span class="upg-ico">${u.icon}</span>
            <span class="upg-txt"><b>${u.name}</b>${u.kind === 'active' ? ' <span class="upg-tag">ABILITY</span>' : ''}<small>${desc}</small></span></div>`;
        }).join('');
        return `<section class="upg-tier ${tier}"><header><span>${t.label}</span><span class="upg-price">◆ ${price}</span></header>${rows}</section>`;
      }).join('');
    },

    open() {
      if (!this.el) this.build();
      let mode = root.CONFIG.DEFAULT_MODE;
      try { mode = localStorage.getItem('cb_mode') || mode; } catch (_) {}
      if (!root.CONFIG.MATCH_MODES[mode]) mode = root.CONFIG.DEFAULT_MODE;
      this.render(mode);
      this.el.classList.remove('hidden');
    },

    close() { if (this.el) this.el.classList.add('hidden'); },
  };

  root.UpgradeList = UpgradeList;
})(window);
