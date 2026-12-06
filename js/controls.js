/* ClickBots PvP — "Controls" panel on the main menu.
 * Pick the one input that "clicks" in a match: left mouse button (default) or any key.
 * Keys 1 and 2 are reserved for abilities. Settings live in js/input.js (Input). */
(function (root) {
  const Controls = {
    el: null, listening: false,

    build() {
      const el = document.createElement('div');
      el.id = 'ctlPanel';
      el.className = 'tut ctl-modal hidden';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Controls');
      el.innerHTML = `
        <div class="tut-card ctl-card">
          <button class="tut-skip" type="button">Close</button>
          <h2 class="tut-title">Controls</h2>
          <section class="ctl-sec">
            <h3>Click with</h3>
            <div class="ctl-bind">
              <div class="ctl-cap" aria-live="polite"></div>
              <div class="ctl-btns">
                <button class="btn primary ctl-change" type="button">Change key</button>
                <button class="btn ctl-reset" type="button">Use left click</button>
              </div>
            </div>
            <p class="ctl-msg" aria-live="polite"></p>
            <p class="ctl-help">Point at the enemy, your mech or the crystal and press your key. Holding it down counts once. <b>1</b> and <b>2</b> fire abilities, so they can't be used.</p>
          </section>
          <section class="ctl-sec ctl-shop">
            <label class="ctl-switch"><input type="checkbox" class="ctl-shopbox"><span class="ctl-track" aria-hidden="true"></span>
              <span class="ctl-lbl"><b>Use key in the shop too</b><small class="ctl-shopnote"></small></span></label>
          </section>
          <p class="ctl-touch">On touch screens, tapping always works.</p>
        </div>`;
      document.body.appendChild(el);
      this.el = el;
      el.querySelector('.tut-skip').onclick = () => this.close();
      el.addEventListener('click', e => { if (e.target === el) this.close(); });
      el.querySelector('.ctl-change').onclick = () => this.listen();
      el.querySelector('.ctl-reset').onclick = () => { Input.reset(); this.stop(); this.render('Back to left click.'); };
      el.querySelector('.ctl-shopbox').onchange = e => { Input.shop = e.target.checked; Input.save(); this.render(); };
      document.addEventListener('keydown', e => {
        if (el.classList.contains('hidden')) return;
        if (this.listening) {
          e.preventDefault(); e.stopPropagation();
          if (e.code === 'Escape') { this.stop(); return this.render('Cancelled.'); }
          if (/^(Digit|Numpad)[12]$/.test(e.code)) return this.render('1 and 2 are for abilities. Pick another key.', true);
          if (!Input.allowed(e.code)) return this.render('That key can’t be used. Pick another.', true);
          Input.set(e); this.stop(); return this.render(`Saved: ${Input.label}`);
        }
        if (e.key === 'Escape') this.close();
      }, true);
    },

    listen() { this.listening = true; this.el.classList.add('listening'); this.render(); },
    stop() { this.listening = false; this.el && this.el.classList.remove('listening'); },

    render(msg, bad) {
      const el = this.el, keyed = !!Input.key;
      el.querySelector('.ctl-cap').innerHTML = this.listening ? '<span class="ctl-wait">Press any key…</span><small>Esc to cancel</small>'
        : keyed ? `<kbd>${Input.label.replace(/[&<>"]/g, '')}</kbd><small>key</small>` : '<kbd class="mouse">Left click</kbd><small>mouse</small>';
      el.querySelector('.ctl-change').textContent = this.listening ? 'Listening…' : keyed ? 'Change key' : 'Use a key';
      el.querySelector('.ctl-reset').hidden = !keyed || this.listening;
      const m = el.querySelector('.ctl-msg'); m.textContent = msg || ''; m.classList.toggle('bad', !!bad);
      const box = el.querySelector('.ctl-shopbox'); box.checked = Input.shop; box.disabled = !keyed;
      el.querySelector('.ctl-shop').classList.toggle('off', !keyed);
      el.querySelector('.ctl-shopnote').textContent = !keyed ? 'Choose a key first.'
        : Input.shop ? `${Input.label} buys the card you're pointing at; the mouse stops buying.` : 'Buy cards with the mouse; your key only hits targets.';
    },

    open() { if (!this.el) this.build(); this.stop(); this.render(); this.el.classList.remove('hidden'); this.el.querySelector('.ctl-change').focus({ preventScroll: true }); },
    close() { this.stop(); if (this.el) this.el.classList.add('hidden'); },
  };
  root.Controls = Controls;
})(window);
