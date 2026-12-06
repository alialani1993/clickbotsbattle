/* ClickBots PvP — app controller: menus, modes, and wiring between
 * the GameServer (authority), the transport, and the UI (view). */
(function () {
  const $ = id => document.getElementById(id);
  const screens = ['menu', 'lobby', 'game'];
  const show = id => screens.forEach(s => $(s).classList.toggle('active', s === id));

  const store = {
    get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
  };

  let mode = null;        // 'cpu' | 'host' | 'guest'
  let lastSnapAt = 0;     // guest: when the host last sent state
  let hiddenAt = 0;
  let route = '';         // 'direct' | 'relay' once connected

  // Keep the phone screen on while hosting/playing online: a sleeping phone can't answer joins.
  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && !wakeLock && 'wakeLock' in navigator && !document.hidden) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
    } catch (_) { /* not supported / denied: fine */ }
  }
  const inviteUrl = () => location.origin + location.pathname + '#join=' + $('roomCode').textContent;
  const watchUrl = () => location.origin + location.pathname + '#watch=' + $('roomCode').textContent;
  let server = null, cpu = null, host = null, guest = null, loop = null;

  const getMode = () => store.get('cb_mode', CONFIG.DEFAULT_MODE);
  function setMode(m) {
    if (!CONFIG.MATCH_MODES[m]) m = CONFIG.DEFAULT_MODE;
    store.set('cb_mode', m);
    document.querySelectorAll('#modeSeg button').forEach(b => {
      const on = b.dataset.mode === m;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
    });
    buildHpSelect();
  }
  const fmt = n => Number(n).toLocaleString('en-US');

  // ---------- Max HP setting ('default' = the selected mode's tuned value) ----------
  const modeHp = m => CONFIG.MATCH_MODES[m].startHp || CONFIG.START_HP;
  function buildHpSelect() {
    const sel = $('hpSelect'); if (!sel) return;
    const saved = store.get('cb_hp', 'default');
    const opts = [['default', `Mode default (${fmt(modeHp(getMode()))})`], ...CONFIG.HP_PRESETS.map(v => [String(v), fmt(v)]), ['custom', 'Custom…']];
    sel.innerHTML = opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    const isPreset = saved === 'default' || CONFIG.HP_PRESETS.includes(+saved);
    sel.value = isPreset ? saved : 'custom';
    $('hpCustom').hidden = sel.value !== 'custom';
    if (!isPreset) $('hpCustom').value = saved;
  }
  function getHp() {                 // null → mode default
    const v = store.get('cb_hp', 'default');
    const n = Math.round(+v);
    return v !== 'default' && n >= CONFIG.HP_MIN && n <= CONFIG.HP_MAX ? n : null;
  }
  const effectiveHp = () => getHp() || modeHp(getMode());
  const modeText = m => { const t = CONFIG.MATCH_MODES[m].seconds; return `${CONFIG.MATCH_MODES[m].label} · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · ${fmt(effectiveHp())} HP`; };

  const myName = () => ($('nameInput').value.trim() || 'Player').slice(0, 16);
  const setStatus = (id, text, err) => { const el = $(id); el.textContent = text || ''; el.classList.toggle('err', !!err); };

  // ---------- local authoritative loop (CPU + host modes) ----------
  function startLoop(onSnap) {
    stopLoop();
    let last = performance.now();
    loop = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(1.5, (now - last) / 1000);  // clamp after tab sleep
      last = now;
      server.tick(dt);
      onSnap(server.snapshot(), dt);
    }, CONFIG.TICK_MS);
  }
  // For playtesting/QA from the browser console: ClickBotsDebug().server
  window.ClickBotsDebug = () => ({ server, cpu, mode });

  function stopLoop() { if (loop) clearInterval(loop); loop = null; }

  function teardown() {
    stopLoop();
    host && host.close(); guest && guest.close();
    server = cpu = host = guest = null; mode = null; route = '';
    UI.setSpectator(false); UI.myId = 'p1';
    keepAwake(false);
    $('ping').textContent = '';
  }

  function toMenu(msg, err) {
    teardown();
    show('menu');
    setStatus('netStatus', msg, err);
    history.replaceState(null, '', location.pathname + location.search);
  }

  // ---------- vs CPU ----------
  function playCpu() {
    teardown();
    mode = 'cpu';
    const diff = $('difficulty').value;
    server = new GameServer({ names: { p1: myName(), p2: `CPU (${diff})` }, mode: getMode(), startHp: getHp() });
    cpu = new CpuBot('p2', diff, m => server.rpc('p2', m));
    UI.myId = 'p1';
    UI.onAction = m => server && server.rpc('p1', m);
    show('game');
    server.start();
    startLoop((snap, dt) => {
      UI.render(snap);
      cpu.update(snap, dt);
      if (snap.phase === 'over' && !snap.rematch.p2) server.rpc('p2', { a: 'rematch' }); // CPU always wants more
    });
  }

  // ---------- host ----------
  function hostMatch() {
    teardown();
    mode = 'host';
    setStatus('netStatus', 'Creating room…');
    server = new GameServer({ names: { p1: myName(), p2: 'Guest' }, mode: getMode(), startHp: getHp() });
    $('lobbyMode').textContent = modeText(getMode());
    UI.myId = 'p1';
    UI.onAction = m => server && server.rpc('p1', m);

    host = new Net.HostSession({
      onOpen(code) {
        $('roomCode').textContent = code;
        $('inviteUrl').textContent = inviteUrl();
        setStatus('lobbyStatus', 'Room open. Waiting for a player to join…');
        show('lobby');
      },
      onStatus(text) { if (text) setStatus('lobbyStatus', text); },
      onRoute(r) { $('ping').textContent = r === 'relay' ? 'via relay' : 'direct'; },
      onGuest() {
        setStatus('lobbyStatus', 'Opponent connected!');
        show('game');
        server.start();
        startLoop(snap => { UI.render(snap); host.broadcast({ t: 's', s: snap }); });
      },
      onMessage(m) { server && server.rpc('p2', m); },
      onSpectators(n, conn) {
        server.spectators = n;
        if (conn && conn.open) conn.send({ t: 's', s: server.snapshot() });   // new viewer sees the board right away
        if (!loop) setStatus('lobbyStatus', `Waiting for a player to join… (${n} spectator${n === 1 ? '' : 's'} watching)`);
      },
      onGuestLeft() {
        stopLoop();
        server.phase = 'waiting';
        server.setName('p2', 'Guest');
        host.broadcast({ t: 's', s: server.snapshot() });   // spectators see "waiting for players"
        setStatus('lobbyStatus', 'Opponent left. Waiting for a new player…');
        show('lobby');
      },
      onError(text) { toMenu(text, true); },
    });
    host.open();
    keepAwake(true);
  }

  // ---------- guest ----------
  function joinMatch(code, spectate = false) {
    teardown();
    mode = spectate ? 'spectate' : 'guest';
    setStatus('netStatus', spectate ? 'Connecting to watch…' : 'Connecting…');
    UI.myId = spectate ? 'p1' : 'p2';
    UI.setSpectator(spectate);
    guest = new Net.GuestSession({
      onStatus(text) { setStatus('netStatus', text); },
      onConnected() {
        setStatus('netStatus', spectate ? 'Connected! Waiting for the match…' : 'Connected! Waiting for host…');
        if (!spectate) guest.send({ a: 'name', name: myName() });
      },
      onSnapshot(s) {
        lastSnapAt = performance.now();
        if (!$('game').classList.contains('active')) show('game');
        UI.render(s);
      },
      onRoute(r) { route = r; },
      onPing(ms) { $('ping').textContent = ms + ' ms' + (route ? ' · ' + route : ''); },
      onClosed(text) { toMenu(text, true); },
      onError(text) { toMenu(text, true); },
    });
    UI.onAction = spectate ? null : (m => guest && guest.send(m));   // spectators send nothing
    guest.join(code, spectate ? 'spectate' : 'play');
    keepAwake(true);
  }

  // ---------- desktop fixed-size stage ----------
  function setupStage() {
    const q = new URLSearchParams(location.search).get('stage');
    const m = q && q.match(/^(\d{3,4})x(\d{3,4})$/);
    const W = m ? +m[1] : CONFIG.STAGE.w, H = m ? +m[2] : CONFIG.STAGE.h;
    const mouse = matchMedia('(hover: hover) and (pointer: fine)');
    const root = document.documentElement.style;
    root.setProperty('--stage-w', W + 'px');
    root.setProperty('--stage-h', H + 'px');
    const fit = () => {
      document.body.classList.toggle('fixed-stage', mouse.matches);
      // Never scale UP (that would spread targets apart again). Only shrink to fit
      // small windows; uniform scaling keeps the distance-to-size ratio identical.
      const s = Math.min(1, (innerWidth - 24) / W, (innerHeight - 24) / H);
      root.setProperty('--stage-scale', Math.max(0.5, s).toFixed(4));
    };
    addEventListener('resize', fit);
    mouse.addEventListener && mouse.addEventListener('change', fit);
    fit();
  }

  // ---------- wiring ----------
  // UI sounds for every button: hover tick, plus a click / back / tab / open / close sound by role.
  // In a match, the game's own sounds take over (actions, shop and abilities play their own).
  function uiSounds() {
    // hover tick only on the important buttons: the two mode tiles, the play buttons, and Back
    const HOVER = '.ml-tile, #btnCpu, #btnHost, #btnJoin, .ml-back, .tut-back';
    const inMatch = () => document.getElementById('game').classList.contains('active') && !document.querySelector('#overlay:not(.hidden) .btn');
    let lastEl = null;
    document.addEventListener('pointerover', e => {
      if (e.pointerType === 'touch') return;
      const el = e.target.closest(HOVER); if (!el || el.disabled || el === lastEl) return; lastEl = el;
      if (!inMatch()) SFX.ui('hover');
    });
    document.addEventListener('pointerout', e => { if (lastEl && !lastEl.contains(e.relatedTarget)) lastEl = null; });
    const role = el => {
      if (el.matches('.card, .abil-slot, #btnMute, .act, .bot, #node')) return null;          // game sounds handle these
      if (el.matches('.ml-back, .tut-back')) return 'back';
      if (el.matches('.tut-skip')) return 'close';
      if (el.matches('#btnTutorial, #btnUpgrades, .gear-btn, #btnChangelog')) return 'open';
      if (el.closest('.seg, .ml-tabs, #upgList .tabs, [role=tablist]') || el.matches('[data-mode], [role=tab], [role=radio]')) return 'tab';
      return 'click';
    };
    document.addEventListener('click', e => {
      const el = e.target.closest('button, .ml-tile, a.linkbtn'); if (!el || el.disabled) return;
      if (inMatch() && !el.matches('.btn')) return;
      const r = role(el); if (r) { SFX.unlock(); SFX.ui(r); }
    }, true);
    document.addEventListener('change', e => { if (e.target.closest('.cl-filter')) SFX.ui('tab'); });
  }

  function init() {
    uiSounds();
    MenuLayout.apply();
    setupStage();
    const slotsQ = +new URLSearchParams(location.search).get('slots');   // testing: ?slots=3
    if (slotsQ >= 1 && slotsQ <= 4) CONFIG.ABILITY_SLOTS = slotsQ;
    UI.init();
    $('nameInput').value = store.get('cb_name', '');
    $('nameInput').addEventListener('change', () => store.set('cb_name', myName()));
    $('difficulty').value = store.get('cb_diff', 'normal');
    setMode(getMode());
    $('btnTutorial').onclick = () => Tutorial.open();
    Tutorial.maybeAutoOpen();
    $('btnUpgrades').onclick = () => UpgradeList.open();
    document.querySelectorAll('.gear-btn').forEach(b => {
      b.onclick = () => Controls.open();
      const row = b.closest('.menu-card').querySelector(':scope > .build');   // sit on the changelog row when the card has one
      if (row) row.appendChild(b);
    });
    $('btnChangelog').onclick = () => Changelog.open();
    $('hpSelect').addEventListener('change', e => {
      const v = e.target.value;
      $('hpCustom').hidden = v !== 'custom';
      if (v === 'custom') { $('hpCustom').value = $('hpCustom').value || effectiveHp(); $('hpCustom').focus(); store.set('cb_hp', $('hpCustom').value); }
      else store.set('cb_hp', v);
    });
    $('hpCustom').addEventListener('change', e => {
      const n = Math.min(CONFIG.HP_MAX, Math.max(CONFIG.HP_MIN, Math.round(+e.target.value || 0)));
      e.target.value = n; store.set('cb_hp', String(n));
    });
    document.querySelectorAll('#modeSeg button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
    $('difficulty').addEventListener('change', e => store.set('cb_diff', e.target.value));

    $('btnCpu').onclick = () => { SFX.unlock(); store.set('cb_name', myName()); playCpu(); };
    $('btnHost').onclick = () => { SFX.unlock(); store.set('cb_name', myName()); hostMatch(); };
    $('btnJoin').onclick = () => { SFX.unlock(); store.set('cb_name', myName()); joinMatch($('joinCode').value); };
    $('btnWatch').onclick = () => { SFX.unlock(); joinMatch($('joinCode').value, true); };
    $('btnCopyWatch').onclick = async () => {
      try { await navigator.clipboard.writeText(watchUrl()); setStatus('lobbyStatus', 'Watch link copied! Anyone with it can spectate.'); }
      catch (_) { setStatus('lobbyStatus', 'Watch link: ' + watchUrl()); }
    };
    $('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
    $('joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });

    $('btnLobbyBack').onclick = () => toMenu('');
    $('btnCopyLink').onclick = async () => {
      try { await navigator.clipboard.writeText(inviteUrl()); setStatus('lobbyStatus', 'Invite link copied!'); }
      catch (_) { setStatus('lobbyStatus', 'Copy this link: ' + inviteUrl()); }
    };
    // Native share sheet on phones (no need to leave the page to copy the link)
    if (navigator.share) {
      $('btnShare').hidden = false;
      $('btnShare').onclick = async () => {
        try {
          await navigator.share({ title: 'ClickBots PvP', text: `Join my ClickBots match! Room ${$('roomCode').textContent}`, url: inviteUrl() });
          setStatus('lobbyStatus', 'Invite sent. Keep this page open — the game starts when they join.');
        } catch (_) { /* share cancelled */ }
      };
    }

    // Mobile browsers freeze background tabs; reconnect the moment we're visible again.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { hiddenAt = performance.now(); return; }
      const away = hiddenAt ? performance.now() - hiddenAt : 0;
      host && host.resume(away);
      guest && guest.resume();
      if (host || guest) keepAwake(true);   // wake locks are released when the page is hidden
    });
    addEventListener('online', () => { host && host.resume(); guest && guest.resume(); });

    // Guest: warn when the host stops sending state (host switched apps, bad connection).
    setInterval(() => {
      if ((mode !== 'guest' && mode !== 'spectate') || !$('game').classList.contains('active')) return;
      const quiet = performance.now() - lastSnapAt;
      if (quiet > 15000) toMenu('The host stopped responding (they may have closed the game).', true);
      else if (quiet > 2500) $('ping').textContent = '⚠ waiting for host…';
    }, 1000);
    // Closing/leaving the page: tell the other side right away instead of letting it time out.
    addEventListener('pagehide', () => { host && host.close(); guest && guest.close(); });

    $('btnRematch').onclick = () => UI.onAction && UI.onAction({ a: 'rematch' });
    $('btnMenu').onclick = () => toMenu('');
    $('btnMute').onclick = () => { $('btnMute').textContent = SFX.toggle() ? '🔇' : '🔊'; };

    // invite links: index.html#join=ABCDE
    const w = location.hash.match(/watch=([A-Za-z0-9]{5})/);
    if (w) {
      $('joinCode').value = w[1].toUpperCase();
      setStatus('netStatus', 'Watch link found. Press Spectate to watch the match.');
      $('btnWatch').classList.add('primary');
    }
    const m = location.hash.match(/join=([A-Za-z0-9]{5})/);
    if (m) {
      $('joinCode').value = m[1].toUpperCase();
      setStatus('netStatus', 'Invite found — enter your name and press Join.');
    }
    if (!Net.peerAvailable()) {
      // PeerJS loads with `defer`; re-check once the page has fully loaded.
      window.addEventListener('load', () => {
        if (!Net.peerAvailable()) setStatus('netStatus', 'Online play unavailable (PeerJS failed to load). vs CPU still works.', true);
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
