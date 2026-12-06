/* ClickBots animated background (canvas behind every screen).
 * Menus: warp starfield + a "tug of war" over a gold crystal, drawn below the menu card
 *        (blue beam from the left, red from the right, the crystal slides as one side gains).
 * Match: the warp starfield only (it shows around the arena on desktop).
 * Honours prefers-reduced-motion (draws one still frame) and pauses when the tab is hidden. */
(function () {
  const cv = document.getElementById('bgfx'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const CY = '60,242,255', RED = '255,61,94', GOLD = '255,181,71', AMT = 0.6;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W = 0, H = 0;
  const stars = Array.from({ length: 200 }, () => ({ a: rnd(0, 6.28), d: rnd(0, 1), v: rnd(.05, .18) }));
  const tug = { p: 0, goal: 0, next: 0, sparks: [] };

  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function drawStars(dt) {
    const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .5);
    glow.addColorStop(0, `rgba(${GOLD},${.07 * AMT})`); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      const d0 = s.d; s.d += s.v * dt * (.3 + s.d);
      if (s.d > 1) { s.d = rnd(0, .1); s.a = rnd(0, 6.28); continue; }
      const r0 = d0 * d0 * R, r1 = s.d * s.d * R;
      ctx.strokeStyle = `rgba(${CY},${Math.min(1, s.d * 1.4) * .8 * AMT})`; ctx.lineWidth = .5 + s.d * 1.6;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(s.a) * r0, cy + Math.sin(s.a) * r0);
      ctx.lineTo(cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1); ctx.stroke();
    }
  }
  function beam(x0, y0, x1, y1, col, t) {
    const n = 26; ctx.lineCap = 'round';
    for (const [wd, op] of [[9, .12], [3, .55], [1.2, .95]]) {
      ctx.strokeStyle = `rgba(${col},${op * AMT * 1.25})`; ctx.lineWidth = wd; ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const k = i / n, j = (i && i < n) ? Math.sin(t * 14 + i * 1.7) * 3 + rnd(-1.5, 1.5) : 0;
        ctx[i ? 'lineTo' : 'moveTo'](x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + j);
      }
      ctx.stroke();
    }
  }
  function crystal(x, y, r, spin) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
    g.addColorStop(0, `rgba(${GOLD},.35)`); g.addColorStop(1, `rgba(${GOLD},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
    const w = r * (.55 + .45 * Math.abs(Math.cos(spin)));
    ctx.beginPath(); ctx.moveTo(x, y - r * 1.3); ctx.lineTo(x + w, y); ctx.lineTo(x, y + r * 1.3); ctx.lineTo(x - w, y); ctx.closePath();
    ctx.fillStyle = `rgba(${GOLD},.9)`; ctx.fill(); ctx.strokeStyle = 'rgba(255,236,190,.8)'; ctx.lineWidth = 1; ctx.stroke();
  }
  // where the tug of war goes: a band below the visible menu card (none if there's no room)
  function tugY() {
    const card = document.querySelector('.screen.active .menu-card, .screen.active .lobby-card');
    if (!card) return H * .82;
    const b = card.getBoundingClientRect().bottom, room = H - b;
    return room >= 70 ? b + Math.min(room / 2, 90) : null;
  }
  function drawTug(t, dt) {
    const base = tugY(); if (base == null) return;
    if (t > tug.next) { tug.goal = rnd(-.85, .85); tug.next = t + rnd(1.2, 2.6); }
    tug.p += (tug.goal - tug.p) * Math.min(1, dt * 1.6);
    const x = W / 2 + tug.p * W * .32, y = base + Math.sin(t * 2.3) * 5;
    beam(0, base, x - 14, y, CY, t); beam(W, base, x + 14, y, RED, t + 3);
    if (Math.random() < .5) tug.sparks.push({ x, y, vx: rnd(-90, 90) + (tug.goal - tug.p) * 160, vy: rnd(-90, 90), l: 1 });
    tug.sparks = tug.sparks.filter(s => (s.l -= dt * 1.4) > 0);
    for (const s of tug.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; ctx.fillStyle = `rgba(${GOLD},${s.l * .9 * AMT})`; ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3); }
    crystal(x, y, 13, t * 2);
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H);
    drawStars(dt);
    const inMatch = document.getElementById('game')?.classList.contains('active');
    if (!inMatch) drawTug(now / 1000, dt);
    if (!reduce) requestAnimationFrame(frame);
  }
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduce) { last = performance.now(); } });
  size();
  if (reduce) { for (let i = 0; i < 60; i++) frame(last + i * 33); } else requestAnimationFrame(frame);
})();
