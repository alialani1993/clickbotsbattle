/* ClickBots PvP — main menu layout.
 * Home screen with two big tiles (vs CPU / Online); each opens its own sub-screen.
 * The menu's sections (#grpMatch, #grpCpu, #grpOnline, …) are moved into the screens;
 * element ids never change, so every button keeps working. */
(function (root) {
  const $ = id => document.getElementById(id);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  function parts() {
    const card = document.querySelector('#menu .menu-card');
    return {
      card,
      logo: card.querySelector('.logo'), tag: card.querySelector('.tag'),
      name: card.querySelector('label.field'),
      match: $('grpMatch'), cpu: $('grpCpu'), online: $('grpOnline'),
      help: card.querySelector('.menu-help'), foot: card.querySelector('.build'),
    };
  }

  const LAYOUTS = {
    // D — Home screen with two big tiles; each opens its own sub-screen.
    D(p) {
      const home = h('div', 'ml-pane'), cpuPane = h('div', 'ml-pane'), onPane = h('div', 'ml-pane');
      const tiles = h('div', 'ml-tiles', `
        <button type="button" class="ml-tile" data-go="cpu"><span>🤖</span><b>vs CPU</b><small>Practice against the computer</small></button>
        <button type="button" class="ml-tile" data-go="online"><span>🌐</span><b>Online</b><small>Host, join or spectate</small></button>`);
      home.append(p.name, tiles, p.help);
      const back = () => { const b = h('button', 'ml-back'); b.type = 'button'; b.innerHTML = '<svg class="ml-back-arrow" viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg><span>Back</span>'; b.onclick = () => go('home'); return b; };
      const slotCpu = h('div'), slotOn = h('div');
      p.cpu.querySelector('h2').textContent = 'Opponent';
      cpuPane.append(back(), h('h2', 'ml-title', '🤖 vs CPU'), slotCpu, p.cpu);
      p.online.querySelector('h2').remove();
      onPane.append(back(), h('h2', 'ml-title', '🌐 Online'), h('h3', 'ml-sub', 'Host a match'), slotOn, $('rowHost'),
        h('hr', 'ml-hr'), h('h3', 'ml-sub', 'Join or watch'), $('rowJoin'), $('netStatus'));
      const go = where => {
        home.hidden = where !== 'home'; cpuPane.hidden = where !== 'cpu'; onPane.hidden = where !== 'online';
        (where === 'online' ? slotOn : slotCpu).appendChild(p.match);   // home: parked in the hidden CPU screen
      };
      tiles.onclick = e => { const t = e.target.closest('[data-go]'); if (t) go(t.dataset.go); };
      p.card.append(p.logo, p.tag, home, cpuPane, onPane, p.foot);
      p.online.remove();
      // Arriving on an invite/watch link: open the Online screen directly.
      go(/join=|watch=/.test(location.hash) ? 'online' : 'home');
    },

  };

  function apply() {
    const p = parts();
    p.card.dataset.layout = 'D';
    LAYOUTS.D(p);
  }

  root.MenuLayout = { apply };
})(window);
