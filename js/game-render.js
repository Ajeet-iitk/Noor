/* ==========================================================================
   NOOR — renderer (mixed into NoorGame.prototype)
   ========================================================================== */
(function () {
  const U = window.NoorGameUtil;
  const { TAU, clamp, rand, pick, hexRgb, rgba } = U;
  const P = window.NoorGame.prototype;

  /* ---------------- glow sprite cache ---------------- */
  P._glow = function (color) {
    let s = this.glowCache[color];
    if (s) return s;
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d');
    const rgb = hexRgb(color);
    const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, 'rgba(255,255,255,0.96)');
    grad.addColorStop(0.16, rgba(rgb, 0.92));
    grad.addColorStop(0.42, rgba(rgb, 0.42));
    grad.addColorStop(0.72, rgba(rgb, 0.12));
    grad.addColorStop(1, rgba(rgb, 0));
    g.fillStyle = grad; g.fillRect(0, 0, 96, 96);
    this.glowCache[color] = c;
    return c;
  };

  P._drawGlow = function (color, x, y, size, alpha, blend) {
    const ctx = this.ctx, s = this._glow(color);
    ctx.save();
    ctx.globalCompositeOperation = blend || this.palette.blend;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(s, x - size / 2, y - size / 2, size, size);
    ctx.restore();
  };

  /* ---------------- static backdrop ---------------- */
  P._buildBg = function () {
    const w = this.w, h = this.h, dpr = this.dpr, p = this.palette;
    if (!w || !h) return;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
    const x = c.getContext('2d'); x.scale(dpr, dpr);

    const g = x.createLinearGradient(0, 0, w * 0.25, h);
    g.addColorStop(0, p.top); g.addColorStop(0.55, p.mid); g.addColorStop(1, p.bottom);
    x.fillStyle = g; x.fillRect(0, 0, w, h);

    // nebula clouds
    const blobs = [
      [0.16, 0.2, 0.62, p.nebA, 0.32], [0.86, 0.24, 0.58, p.nebC, 0.3],
      [0.54, 0.92, 0.7, p.nebB, 0.25], [0.05, 0.82, 0.5, p.nebA, 0.2], [0.8, 0.72, 0.46, p.nebC, 0.2]
    ];
    x.save(); x.globalCompositeOperation = p.bgBlend;
    for (const [bx, by, br, col, al] of blobs) {
      const R = Math.max(w, h) * br, cx = w * bx, cy = h * by;
      const rg = x.createRadialGradient(cx, cy, 0, cx, cy, R);
      rg.addColorStop(0, rgba(col, al)); rg.addColorStop(0.45, rgba(col, al * 0.42)); rg.addColorStop(1, rgba(col, 0));
      x.fillStyle = rg; x.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    // horizon bloom
    const hb = x.createLinearGradient(0, h * 0.72, 0, h);
    hb.addColorStop(0, rgba(p.nebA, 0)); hb.addColorStop(1, rgba(p.nebA, this.theme === 'night' ? 0.2 : 0.14));
    x.fillStyle = hb; x.fillRect(0, h * 0.7, w, h * 0.3);
    x.restore();

    // static stars / dust
    const n = this.theme === 'night' ? Math.min(260, Math.round((w * h) / 5200)) : Math.min(130, Math.round((w * h) / 10000));
    x.save();
    for (let i = 0; i < n; i++) {
      const sx = Math.random() * w, sy = Math.random() * h, r = rand(0.4, this.theme === 'night' ? 1.7 : 1.2);
      x.globalAlpha = this.theme === 'night' ? rand(0.2, 0.85) : rand(0.06, 0.26);
      x.fillStyle = p.star;
      x.beginPath(); x.arc(sx, sy, r, 0, TAU); x.fill();
      if (i % 29 === 0) {
        x.globalAlpha *= 0.7;
        x.strokeStyle = p.star; x.lineWidth = 0.8;
        x.beginPath(); x.moveTo(sx - 5, sy); x.lineTo(sx + 5, sy); x.moveTo(sx, sy - 5); x.lineTo(sx, sy + 5); x.stroke();
      }
    }
    x.restore();
    this.bg = c;

    // living layers
    this.bgStars = [];
    for (let i = 0; i < 44; i++) this.bgStars.push({ x: Math.random() * w, y: Math.random() * h, r: rand(0.5, 1.9), ph: rand(0, TAU), sp: rand(0.7, 2.1), base: rand(0.25, 0.75) });
    this.bgDust = [];
    for (let i = 0; i < 18; i++) this.bgDust.push({ x: Math.random() * w, y: Math.random() * h, r: rand(0.6, 2), ph: rand(0, TAU), sp: rand(0.3, 0.8), drift: rand(6, 22), amp: rand(10, 34) });
  };

  P._drawBackground = function (t) {
    const ctx = this.ctx, w = this.w, h = this.h, p = this.palette;
    if (this.bg) ctx.drawImage(this.bg, 0, 0, w, h);
    else { ctx.fillStyle = p.mid; ctx.fillRect(0, 0, w, h); }
    const night = this.theme === 'night';

    // breathing nebula
    ctx.save(); ctx.globalCompositeOperation = p.bgBlend;
    let gx = w * (0.24 + 0.05 * Math.sin(t * 0.1)), gy = h * (0.3 + 0.05 * Math.cos(t * 0.08)), R = Math.max(w, h) * 0.46;
    let rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, R);
    rg.addColorStop(0, rgba(p.nebA, 0.1 + 0.03 * Math.sin(t * 0.4))); rg.addColorStop(1, rgba(p.nebA, 0));
    ctx.fillStyle = rg; ctx.fillRect(gx - R, gy - R, R * 2, R * 2);
    gx = w * (0.82 + 0.04 * Math.cos(t * 0.07)); gy = h * (0.7 + 0.06 * Math.sin(t * 0.09)); R = Math.max(w, h) * 0.44;
    rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, R);
    rg.addColorStop(0, rgba(p.nebB, 0.08 + 0.03 * Math.cos(t * 0.33))); rg.addColorStop(1, rgba(p.nebB, 0));
    ctx.fillStyle = rg; ctx.fillRect(gx - R, gy - R, R * 2, R * 2);
    ctx.restore();

    // slow cosmic yantra
    const cx = w * 0.5, cy = h * 0.52, R0 = Math.min(w, h), goldRgb = hexRgb(p.gold);
    ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = rgba(goldRgb, p.lineAlpha); ctx.lineWidth = 1;
    ctx.save(); ctx.rotate(t * 0.011);
    ctx.setLineDash([2, 17]); ctx.beginPath(); ctx.arc(0, 0, R0 * 0.36, 0, TAU); ctx.stroke();
    ctx.setLineDash([24, 108]); ctx.beginPath(); ctx.arc(0, 0, R0 * 0.56, 0, TAU); ctx.stroke();
    ctx.setLineDash([1, 23]); ctx.beginPath(); ctx.arc(0, 0, R0 * 0.79, 0, TAU); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.rotate(-t * 0.017);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU, r1 = R0 * 0.29, r2 = R0 * (i % 2 ? 0.43 : 0.47);
      ctx.globalAlpha = i % 2 ? 0.65 : 1;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
    }
    ctx.restore();
    const dotRgb = hexRgb(p.aqua);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + t * 0.028, rr = R0 * 0.65;
      ctx.fillStyle = rgba(dotRgb, 0.28 + 0.18 * Math.sin(t * 1.3 + i));
      ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, i % 3 === 0 ? 2.4 : 1.5, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // twinkling stars
    const starRgb = hexRgb(p.star);
    for (const s of this.bgStars) {
      const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * s.sp + s.ph), 1.5);
      ctx.fillStyle = rgba(starRgb, (night ? 0.9 : 0.4) * s.base * tw);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (0.7 + 0.4 * tw), 0, TAU); ctx.fill();
    }

    // fireflies / dust
    ctx.save(); ctx.globalCompositeOperation = p.blend;
    const dustRgb = hexRgb(p.mote);
    for (const d of this.bgDust) {
      const yy = (((d.y - t * d.drift) % (h + 60)) + (h + 60)) % (h + 60) - 30;
      const xx = d.x + Math.sin(t * d.sp + d.ph) * d.amp;
      const al = (night ? 0.38 : 0.22) * (0.55 + 0.45 * Math.sin(t * d.sp * 2.4 + d.ph));
      ctx.fillStyle = rgba(dustRgb, al);
      ctx.beginPath(); ctx.arc(xx, yy, d.r, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(dustRgb, al * 0.25);
      ctx.beginPath(); ctx.arc(xx, yy, d.r * 3.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /* ---------------- bloom rings + shockwaves ---------------- */
  P._drawRings = function () {
    const ctx = this.ctx, pal = this.palette;
    ctx.save();
    ctx.globalCompositeOperation = pal.blend;
    for (const s of this.shocks) {
      const a = clamp(s.life / s.max, 0, 1);
      ctx.strokeStyle = s.color; ctx.globalAlpha = a * 0.6; ctx.lineWidth = 2 + a * 5;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.stroke();
    }
    for (const ring of this.rings) {
      const f = clamp(ring.r / ring.max, 0, 1), a = clamp(1 - f * f, 0, 1);
      const col = ring.radiant ? pal.surya : pal.bloom;
      ctx.save();
      ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18;
      ctx.globalAlpha = 0.16 + 0.74 * a; ctx.lineWidth = 1.5 + 8.5 * a;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, TAU); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = ring.radiant ? pal.aqua : pal.bloom2;
      ctx.globalAlpha = 0.5 * a; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, Math.max(1, ring.r - 11), 0, TAU); ctx.stroke();
      if (ring.radiant) {
        ctx.globalAlpha = 0.24 * a; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ring.x, ring.y, Math.max(1, ring.r - 23), 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  };

  /* ---------------- motes & specials ---------------- */
  P._drawMotes = function () {
    const ctx = this.ctx, p = this.palette, t = this.clock, blend = p.blend;
    for (const m of this.pickups) {
      if (!m.alive) continue;
      if (m.type === 'mote') {
        if (m.age < 0.3) continue;
        const bob = Math.sin(t * 2.4 + m.seed) * 2.5, x = m.x, y = m.y + bob;
        const pulse = 0.88 + 0.12 * Math.sin(t * 4.2 + m.seed);
        ctx.save(); ctx.globalCompositeOperation = blend; ctx.globalAlpha = 0.86;
        const s = this._glow(m.seed % 5 === 0 ? p.mote2 : p.mote);
        ctx.drawImage(s, x - 23 * pulse, y - 23 * pulse, 46 * pulse, 46 * pulse);
        ctx.restore();
        // four-point star
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.45 + m.seed); ctx.globalCompositeOperation = blend;
        ctx.strokeStyle = p.white; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
        const l = 9.5 * pulse;
        ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(l, 0); ctx.moveTo(0, -l); ctx.lineTo(0, l); ctx.stroke();
        ctx.fillStyle = p.white; ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.arc(0, 0, 2.7, 0, TAU); ctx.fill();
        ctx.restore();
      } else {
        const blink = (m.life < 3 && Math.sin(m.age * 24) < -0.2) ? 0.22 : 1;
        const bob = Math.sin(t * 2 + m.seed) * 4, x = m.x, y = m.y + bob;
        const alpha = (m.age < 0.3 ? m.age / 0.3 : 1) * blink;
        const col = m.type === 'surya' ? p.surya : (m.type === 'chandra' ? p.chandra : p.hearth);
        ctx.save();
        ctx.globalAlpha = alpha; ctx.globalCompositeOperation = blend;
        const gs = this._glow(col), sz = 104 + Math.sin(t * 4 + m.seed) * 10;
        ctx.drawImage(gs, x - sz / 2, y - sz / 2, sz, sz);
        ctx.restore();
        ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
        if (m.type === 'surya') {
          ctx.rotate(t * 0.7);
          ctx.strokeStyle = p.surya; ctx.lineWidth = 2; ctx.lineCap = 'round';
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * TAU, r1 = 15, r2 = i % 2 ? 21 : 25;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
          }
          ctx.rotate(-t * 0.7);
          const dg = ctx.createRadialGradient(-3, -4, 1, 0, 0, 13);
          dg.addColorStop(0, '#fffbe8'); dg.addColorStop(0.55, p.surya); dg.addColorStop(1, p.player2);
          ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, TAU); ctx.stroke();
        } else if (m.type === 'chandra') {
          ctx.rotate(-0.35 + Math.sin(t * 0.8) * 0.15);
          ctx.fillStyle = p.chandra;
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0.32 * Math.PI, 1.68 * Math.PI, false);
          ctx.arc(8, -1.5, 11.5, 1.58 * Math.PI, 0.42 * Math.PI, true);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.globalAlpha = alpha * 0.9;
          ctx.beginPath(); ctx.arc(-12, -10, 1.7, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(6, 12, 1.2, 0, TAU); ctx.fill();
        } else if (m.type === 'hearth') {
          ctx.fillStyle = p.hearth; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-5.5, 0); ctx.lineTo(5.5, 0); ctx.moveTo(0, -5.5); ctx.lineTo(0, 5.5); ctx.stroke();
        }
        ctx.restore();
      }
    }
  };

  /* ---------------- enemies ---------------- */
  P._drawEnemies = function () {
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.type === 'colossus') this._drawBoss(e); else this._drawEnemy(e);
    }
  };

  P._drawEnemy = function (e) {
    const ctx = this.ctx, pal = this.palette, t = this.clock, p = this.player;
    const grow = clamp(e.age / 0.42, 0, 1), alpha = Math.min(1, e.age / 0.25);
    if (alpha <= 0) return;
    const dirA = Math.atan2(p.y - e.y, p.x - e.x);
    const rim = e.enraged ? pal.gloomRim : (e.type === 'drifter' ? pal.rose : pal.enemyRim);
    const flash = e.hitFlash > 0;

    // aura
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.globalCompositeOperation = pal.blend; ctx.globalAlpha = alpha * (e.enraged ? 0.62 : 0.46);
    const aura = e.r * (e.enraged ? 6.8 : 5.4), sp = this._glow(rim);
    ctx.drawImage(sp, -aura, -aura, aura * 2, aura * 2);
    ctx.restore();

    ctx.save(); ctx.translate(e.x, e.y); ctx.globalAlpha = alpha;
    const gs = 0.55 + 0.45 * grow; ctx.scale(gs, gs);
    if (e.type === 'drifter') {
      ctx.rotate(Math.atan2(e.vy + e.ky, e.vx + e.kx));
      const r = e.r * (1 + 0.08 * Math.sin(t * 6 + e.seed));
      ctx.beginPath(); ctx.moveTo(r * 1.45, 0); ctx.lineTo(-r * 0.15, r * 0.85); ctx.lineTo(-r * 0.95, r * 0.3); ctx.lineTo(-r * 0.55, 0); ctx.lineTo(-r * 0.95, -r * 0.3); ctx.lineTo(-r * 0.15, -r * 0.85); ctx.closePath();
      ctx.fillStyle = flash ? '#fff1f7' : pal.enemy; ctx.fill();
      ctx.lineWidth = 1.9; ctx.strokeStyle = flash ? '#ffffff' : rim; ctx.stroke();
    } else {
      const lobes = e.type === 'gloom' ? 10 : 8, wob = 1 + 0.08 * Math.sin(t * 5 + e.seed);
      // shadow tendrils trailing away from the player
      ctx.save(); ctx.rotate(dirA); ctx.strokeStyle = rim; ctx.globalAlpha = alpha * 0.32; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath(); ctx.moveTo(-e.r * 0.7, k * e.r * 0.28);
        ctx.quadraticCurveTo(-e.r * 1.55, k * e.r * 0.42 + Math.sin(t * 4 + e.seed + k) * 5, -e.r * 2.05, k * e.r * 0.62 + Math.sin(t * 3.2 + e.seed + k) * 7);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i <= lobes; i++) {
        const a = (i / lobes) * TAU;
        const rr = e.r * wob * (1 + 0.13 * Math.sin(a * 3 + e.seed + t * 2.4) + (e.type === 'gloom' ? 0.12 * Math.cos(a * 5 - e.spin * 2) : 0));
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = flash ? '#fff1f8' : pal.enemy; ctx.fill();
      ctx.strokeStyle = flash ? '#ffffff' : rim; ctx.globalAlpha = alpha * (0.72 + 0.22 * Math.sin(t * 3 + e.seed)); ctx.lineWidth = e.type === 'gloom' ? 2.4 : 1.7; ctx.stroke();
      ctx.globalAlpha = alpha;
      if (e.type === 'gloom') {
        ctx.beginPath(); ctx.arc(0, 0, e.r * 0.55, 0, TAU); ctx.strokeStyle = rim; ctx.globalAlpha = alpha * 0.4; ctx.lineWidth = 1.3; ctx.stroke();
      }
    }
    ctx.restore();

    // eyes track the player
    const fwd = e.r * 0.34 * gs, sep = e.r * 0.27 * gs;
    const ex = e.x + Math.cos(dirA) * fwd, ey = e.y + Math.sin(dirA) * fwd;
    const nx = -Math.sin(dirA), ny = Math.cos(dirA);
    ctx.save(); ctx.globalCompositeOperation = pal.blend; ctx.globalAlpha = alpha * 0.85;
    const eyeGlow = this._glow(flash ? '#ffffff' : pal.eye);
    for (const s of [-1, 1]) {
      const x = ex + nx * sep * s, y = ey + ny * sep * s;
      ctx.drawImage(eyeGlow, x - 9, y - 9, 18, 18);
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = flash ? '#ffffff' : pal.eye;
    for (const s of [-1, 1]) {
      const x = ex + nx * sep * s, y = ey + ny * sep * s;
      ctx.beginPath(); ctx.ellipse(x, y, Math.max(1.6, e.r * 0.075), Math.max(2.2, e.r * 0.14), dirA, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  P._drawBoss = function (e) {
    const ctx = this.ctx, pal = this.palette, t = this.clock, p = this.player;
    const r = e.r, alpha = clamp(e.age / 0.5, 0, 1), gs = 0.5 + 0.5 * alpha;
    const dirA = Math.atan2(p.y - e.y, p.x - e.x);
    const flash = e.hitFlash > 0;
    const rim = flash ? '#ffffff' : pal.boss;
    const rimRgb = hexRgb(pal.boss);

    // huge aura
    ctx.save(); ctx.translate(e.x, e.y); ctx.globalCompositeOperation = pal.blend; ctx.globalAlpha = alpha * 0.6;
    const aura = r * 6.4 + Math.sin(t * 2) * 10, sp = this._glow(pal.enemyRim);
    ctx.drawImage(sp, -aura, -aura, aura * 2, aura * 2);
    ctx.restore();

    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(gs, gs); ctx.globalAlpha = alpha;

    // outer dotted orbit
    ctx.save(); ctx.rotate(t * 0.35);
    ctx.strokeStyle = rgba(rimRgb, 0.55); ctx.lineWidth = 2.2; ctx.setLineDash([16, 17]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r * 1.62, 0, TAU); ctx.stroke();
    ctx.setLineDash([]); ctx.rotate(-t * 0.8);
    ctx.fillStyle = rgba(rimRgb, 0.8);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.86, Math.sin(a) * r * 1.86, 3.2, 0, TAU); ctx.fill(); }
    ctx.restore();

    // crown of shards
    ctx.save(); ctx.rotate(e.spin * 0.6 + t * 0.15);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, half = 0.115, len = r * (1.46 + 0.14 * Math.sin(t * 3 + i * 1.7));
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - half) * r * 0.92, Math.sin(a - half) * r * 0.92);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a + half) * r * 0.92, Math.sin(a + half) * r * 0.92);
      ctx.closePath();
      ctx.fillStyle = pal.enemy; ctx.fill();
      ctx.strokeStyle = rim; ctx.lineWidth = 2.2; ctx.stroke();
    }
    ctx.restore();

    // body blob
    ctx.save(); ctx.rotate(e.spin * 0.25);
    ctx.beginPath();
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU, rr = r * (1 + 0.065 * Math.sin(a * 3 + e.seed + t * 2) + 0.04 * Math.cos(a * 5 - e.spin * 2 + t));
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = flash ? '#fff0fa' : pal.enemy; ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 3.6; ctx.stroke();
    ctx.rotate(-e.spin * 0.25);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, TAU);
    ctx.strokeStyle = rgba(rimRgb, 0.35); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.rotate(t * 0.55); ctx.strokeStyle = rgba(rimRgb, 0.28); ctx.lineWidth = 1.2; ctx.setLineDash([6, 12]);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    ctx.restore();

    // eyes — three of them, all watching you
    const eyeGlow = this._glow(flash ? '#ffffff' : pal.eye);
    const cosA = Math.cos(dirA), sinA = Math.sin(dirA);
    for (let k = -1; k <= 1; k++) {
      const fwd = (r * 0.36 - Math.abs(k) * r * 0.13) * gs, side = k * r * 0.4 * gs;
      const x = e.x + cosA * fwd - sinA * side, y = e.y + sinA * fwd + cosA * side;
      const sz = k === 0 ? 34 : 24;
      ctx.save(); ctx.globalCompositeOperation = pal.blend; ctx.globalAlpha = alpha * 0.9;
      ctx.drawImage(eyeGlow, x - sz / 2, y - sz / 2, sz, sz); ctx.restore();
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = flash ? '#ffffff' : pal.eye;
      ctx.beginPath(); ctx.ellipse(x, y, (k === 0 ? 7.2 : 5) * gs, (k === 0 ? 12.5 : 8.5) * gs, dirA, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.enemy; ctx.beginPath(); ctx.ellipse(x + cosA * 2, y + sinA * 2, 2.6 * gs, 5.6 * gs, dirA, 0, TAU); ctx.fill();
      ctx.restore();
    }
  };

  /* ---------------- player ---------------- */
  P._drawTrail = function () {
    const p = this.player, ctx = this.ctx, pts = p.trail;
    if (!pts || pts.length < 2) return;
    const cols = this.trailColors, n = pts.length, pal = this.palette;
    const blink = p.iframes > 0 && Math.floor(this.clock * 18) % 2 === 0;
    const aMul = blink ? 0.35 : 1;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (this.theme === 'night') ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i < n; i++) {
      const a = pts[i - 1], b = pts[i];
      const ageF = 1 - clamp((this.clock - b.t) / 0.56, 0, 1);
      const col = cols[Math.min(cols.length - 1, Math.floor(ageF * (cols.length - 1)))];
      ctx.strokeStyle = col; ctx.globalAlpha = (0.12 + 0.72 * ageF) * aMul;
      ctx.lineWidth = 1 + ageF * ageF * 11 + (this.radiant > 0 ? 3 : 0);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.globalCompositeOperation = pal.blend;
    for (let i = 0; i < n; i += 3) {
      const q = pts[i], f = 1 - clamp((this.clock - q.t) / 0.56, 0, 1);
      if (f <= 0) continue;
      const s = this._glow(cols[Math.min(cols.length - 1, Math.floor(f * (cols.length - 1)))]);
      const sz = 8 + 22 * f;
      ctx.globalAlpha = 0.3 * f * aMul;
      ctx.drawImage(s, q.x - sz, q.y - sz, sz * 2, sz * 2);
    }
    ctx.restore();
  };

  P._drawPlayer = function () {
    const p = this.player, ctx = this.ctx, pal = this.palette, t = this.clock;
    const blink = p.iframes > 0 && Math.floor(t * 18) % 2 === 0, alpha = blink ? 0.36 : 1;

    // aura + inner white glow
    ctx.save(); ctx.globalCompositeOperation = pal.blend; ctx.globalAlpha = alpha;
    const air = (this.radiant > 0 ? 190 : 96) + Math.sin(t * 5) * 6;
    let sp = this._glow(this.radiant > 0 ? pal.surya : pal.player);
    ctx.drawImage(sp, p.x - air / 2, p.y - air / 2, air, air);
    const coreSz = 36 + Math.sin(t * 7) * 3;
    sp = this._glow('#ffffff'); ctx.globalAlpha = alpha * 0.9;
    ctx.drawImage(sp, p.x - coreSz / 2, p.y - coreSz / 2, coreSz, coreSz);
    ctx.restore();

    // orbiting ring & firefly satellites
    ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = alpha;
    if (this.theme === 'night') ctx.globalCompositeOperation = 'lighter';
    ctx.rotate(t * 1.35); ctx.strokeStyle = pal.player; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 24 + Math.sin(t * 3) * 1.6, -0.5, 1.15); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 24, Math.PI - 0.25, Math.PI + 1.05); ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const a = t * 2.15 + k * TAU / 3;
      ctx.fillStyle = k === 0 ? pal.core : (k === 1 ? pal.aqua : pal.rose);
      ctx.beginPath(); ctx.arc(Math.cos(a) * 28.5, Math.sin(a) * 28.5, k === 0 ? 2.1 : 1.6, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // radiant rays
    if (this.radiant > 0) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 1.1); ctx.globalAlpha = alpha;
      if (this.theme === 'night') ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = pal.surya; ctx.lineCap = 'round';
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU, len = 34 + 9 * Math.sin(t * 8 + k);
        ctx.globalAlpha = (k % 2 ? 0.45 : 0.8) * alpha; ctx.lineWidth = k % 2 ? 1.3 : 2.2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a) * (30 + len), Math.sin(a) * (30 + len)); ctx.stroke();
      }
      ctx.restore();
    }

    // solid little heart of light
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = pal.core; ctx.beginPath(); ctx.arc(p.x, p.y, 7.4 + Math.sin(t * 6) * 0.7, 0, TAU); ctx.fill();
    ctx.strokeStyle = pal.player; ctx.lineWidth = 1.2; ctx.globalAlpha = alpha * 0.75;
    ctx.beginPath(); ctx.arc(p.x, p.y, 11.4 + Math.sin(t * 2.2) * 1.2, 0, TAU); ctx.stroke();
    ctx.restore();
  };

  /* ---------------- particles, floaters, vignette ---------------- */
  P._drawParticles = function () {
    const ctx = this.ctx, pal = this.palette;
    ctx.save(); ctx.globalCompositeOperation = pal.blend;
    for (const q of this.particles) {
      const a = clamp(q.life / q.max, 0, 1);
      if (q.kind === 'glow') {
        const s = this._glow(q.color);
        const half = q.size * (0.45 + 0.75 * Math.min(1, a * 1.6));
        ctx.globalAlpha = clamp(a, 0, 1) * 0.9;
        ctx.drawImage(s, q.x - half, q.y - half, half * 2, half * 2);
      }
    }
    ctx.restore();
  };

  P._drawFloaters = function () {
    const ctx = this.ctx, pal = this.palette;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of this.floaters) {
      const age = 1 - clamp(f.life / f.max, 0, 1), a = clamp(f.life / f.max, 0, 1);
      const pop = f.serif ? 1 + 0.16 * Math.sin(Math.min(1, age * 5) * Math.PI) : 1;
      const size = f.size * (0.72 + 0.28 * Math.min(1, age * 7)) * pop;
      ctx.globalAlpha = clamp(a * 1.7, 0, 1);
      ctx.font = (f.serif ? 'italic 700 ' : '700 ') + size.toFixed(1) + 'px ' + (f.serif ? '"Fraunces", Georgia, serif' : '"Outfit", system-ui, sans-serif');
      ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.strokeStyle = rgba(pal.vignette, 0.6); ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  };

  P._drawOverlays = function () {
    const ctx = this.ctx, w = this.w, h = this.h, pal = this.palette, night = this.theme === 'night';
    if (this.radiant > 0) {
      const a = 0.1 + 0.04 * Math.sin(this.clock * 6);
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.74);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, rgba(hexRgb(pal.surya), a));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    if (this.slowmo > 0) { ctx.fillStyle = 'rgba(130,190,255,0.06)'; ctx.fillRect(0, 0, w, h); }
    if (this.chill > 0) { ctx.fillStyle = 'rgba(120,170,255,0.05)'; ctx.fillRect(0, 0, w, h); }

    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.36, w / 2, h / 2, Math.max(w, h) * 0.78);
    vg.addColorStop(0, rgba(pal.vignette, 0)); vg.addColorStop(1, rgba(pal.vignette, night ? 0.62 : 0.18));
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);

    if (this.flash > 0) {
      const hurtish = this.hurtFx > 0.12;
      const col = hurtish ? pal.danger : pal.gold;
      const fg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.22, w / 2, h / 2, Math.max(w, h) * 0.8);
      fg.addColorStop(0, rgba(hexRgb(col), 0)); fg.addColorStop(1, rgba(hexRgb(col), clamp(this.flash, 0, 1) * (hurtish ? 0.5 : 0.26)));
      ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h);
    }
  };

  /* ---------------- main draw ---------------- */
  P._draw = function () {
    const ctx = this.ctx, w = this.w, h = this.h;
    if (!w || !h) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (this.state === 'idle') return;
    this._drawBackground(this.clock);
    let sx = 0, sy = 0;
    if (this.shake > 0) { sx = rand(-1, 1) * this.shake * 0.5; sy = rand(-1, 1) * this.shake * 0.5; }
    ctx.save(); ctx.translate(sx, sy);
    if (this.player) {
      this._drawRings();
      this._drawMotes();
      this._drawEnemies();
      this._drawTrail();
      this._drawPlayer();
      this._drawParticles();
      this._drawFloaters();
    }
    ctx.restore();
    this._drawOverlays();
  };
})();
