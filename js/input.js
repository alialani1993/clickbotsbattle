/* Player input settings: which input "clicks" in a match.
 *   key  — null = left mouse button (default), or a KeyboardEvent.code like 'KeyF' / 'Space'
 *   shop — when a key is bound, does it also buy shop cards (and the mouse stops buying)?
 * Keys 1 and 2 are reserved for abilities and can't be bound. Saved in localStorage. */
(function (root) {
  const RESERVED = ['Digit1', 'Digit2', 'Numpad1', 'Numpad2', 'Escape', 'Tab'];
  const Input = {
    key: null, label: 'Left click', shop: false,
    load() { try { Object.assign(this, JSON.parse(localStorage.getItem('cb_input') || '{}')); } catch (e) {} if (!this.key) this.label = 'Left click'; },
    save() { try { localStorage.setItem('cb_input', JSON.stringify({ key: this.key, label: this.label, shop: this.shop })); } catch (e) {} },
    allowed: code => !RESERVED.includes(code) && !/^(Shift|Control|Alt|Meta)/.test(code),
    nameOf(e) { if (e.code === 'Space') return 'Space'; if (/^Key[A-Z]$/.test(e.code)) return e.code.slice(3); if (/^Digit\d$/.test(e.code)) return e.code.slice(5);
      return (e.key && e.key.length === 1 ? e.key.toUpperCase() : e.key || e.code).replace(/^Arrow/, '') ; },
    set(e) { this.key = e.code; this.label = this.nameOf(e); this.save(); },
    reset() { this.key = null; this.label = 'Left click'; this.save(); },
  };
  Input.load();
  root.Input = Input;
})(window);
