/* ==========================================================================
   NOOR — game core. Canvas 2D, no engines, no spritesheets, just math & light.
   (Rendering lives in game-render.js and is mixed into NoorGame.prototype.)
   ========================================================================== */
(function () {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const hexRgb = (hex) => {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  const romans = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
  const roman = (n) => romans[n] || String(n);
  const fmt = (n) => Math.round(n).toLocaleString('en-IN');

  const CHAPTER_DUR = 25;
  const BLOOM_COST = 20;

  const PALETTES = {
    night: {
      top: '#050714', mid: '#0c0a2a', bottom: '#180c32',
      nebA: [255, 132, 72], nebB: [86, 222, 210], nebC: [132, 104, 255],
      star: '#fff3d6', gold: '#ffbf69', aqua: '#6ee7d8', rose: '#ff6b8b', violet: '#9b8cff',
      mote: '#ffd27a', mote2: '#7ff5e6', surya: '#ffc04d', chandra: '#b8d4ff', hearth: '#ff8fa3',
      player: '#ffd27a', player2: '#ff8a5b', core: '#fff8ea',
      enemy: '#090616', enemyRim: '#a56bff', eye: '#ff7da0', gloomRim: '#ff5c8a',
      bloom: '#ffcf7a', bloom2: '#7ff5e6', danger: '#ff4d7d', boss: '#ff4d8d', white: '#fff8ea',
      vignette: [3, 2, 14], blend: 'lighter', bgBlend: 'screen', lineAlpha: 0.11, faint: 0.6
    },
    day: {
      top: '#fdf2e2', mid: '#f9dcc6', bottom: '#f2c4b1',
      nebA: [255, 124, 76], nebB: [24, 156, 150], nebC: [206, 92, 150],
      star: '#96552d', gold: '#c2410c', aqua: '#0f766e', rose: '#be185d', violet: '#5b21b6',
      mote: '#e8631e', mote2: '#0d9488', surya: '#e6961a', chandra: '#4173c9', hearth: '#d63d69',
      player: '#e2572b', player2: '#f0a020', core: '#fffaf0',
      enemy: '#24133f', enemyRim: '#7a2fd0', eye: '#ff4d79', gloomRim: '#c81e4f',
      bloom: '#e4582b', bloom2: '#0d9488', danger: '#c81e4f', boss: '#be185d', white: '#fffaf0',
      vignette: [92, 34, 42], blend: 'source-over', bgBlend: 'source-over', lineAlpha: 0.12, faint: 0.8
    }
  };

  /* tiny vector helpers exposed for the renderer */
  const U = { TAU, clamp, lerp, rand, pick, hexRgb, rgba, roman, fmt, PALETTES, CHAPTER_DUR, BLOOM_COST };

  class NoorGame {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = 0; this.h = 0; this.dpr = 1;
      this.state = 'idle';           // idle | playing | paused | over
      this.zen = false; this.lang = 'en'; this.theme = 'night';
      this.trailStyle = 'classic';
      this.palette = PALETTES.night;
      this.glowCache = {}; this.bg = null; this.bgStars = []; this.dustSeed = [];
      this.handlers = {}; this.keys = new Set();
      this.pointer = { active: false, x: 0, y: 0, touchId: null };
      this.hud = this._cacheHud();
      this.time = 0; this.clock = 0; this.raf = null; this.last = 0;
      this.bannerTimer = null; this.intenT = 0; this.elapsed = 0;
      this._bind();
    }

    on(evt, fn) { (this.handlers[evt] = this.handlers[evt] || []).push(fn); return this; }
    emit(evt, data) { (this.handlers[evt] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } }); }
    T(k) { return (window.NoorApp && window.NoorApp.t) ? window.NoorApp.t(k) : k; }
    L(obj) { return obj ? (obj[this.lang] || obj.en) : ''; }
    pal(key) { return this.palette[key]; }

    _cacheHud() {
      const $ = (s) => document.querySelector(s);
      return {
        screen: $('#gameScreen'), score: $('#scoreValue'), combo: $('#comboChip'), comboBar: $('#comboBar'),
        flames: $('#flames'), chapterNum: $('#chapterNum'), chapterName: $('#chapterName'),
        nextName: $('#nextConstName'), nextBar: $('#nextConstBar'), nextTxt: $('#nextConstTxt'),
        bossBar: $('#bossBar'), bossFill: $('#bossFill'), bossHp: $('#bossHp'), bossName: $('#bossName'),
        pranaFill: $('#pranaFill'), pranaPct: $('#pranaPct'), pranaWrap: $('.prana-wrap'),
        banner: $('#chapterBanner'), bannerKicker: $('#bannerKicker'), bannerTitle: $('#bannerTitle'),
        hint: $('#gameHint'), bloomBtn: $('#bloomBtn'), pauseBtn: $('#gamePauseBtn'), zenBadge: $('#zenBadge')
      };
    }

    /* ------------------------------------------------------------------ */
    /* setup + input                                                       */
    /* ------------------------------------------------------------------ */
    setTheme(theme) {
      this.theme = theme === 'day' ? 'day' : 'night';
      this.palette = PALETTES[this.theme];
      this.glowCache = {};
      if (this.w && this.h) this._buildBg();
    }

    _bind() {
      const c = this.canvas;
      const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

      window.addEventListener('resize', () => { if (this.state !== 'idle') this.resize(); });

      c.addEventListener('pointermove', (e) => {
        if (this.state !== 'playing') return;
        if (e.pointerType === 'mouse') {
          const p = pos(e); this.pointer.x = p.x; this.pointer.y = p.y; this.pointer.active = true;
        } else if (e.pointerId === this.pointer.touchId) {
          const p = pos(e); this.pointer.x = p.x; this.pointer.y = clamp(p.y - 34, 20, this.h - 20);
        }
      });

      c.addEventListener('pointerdown', (e) => {
        if (this.state !== 'playing') return;
        if (window.NoorApp) window.NoorApp.unlockAudio();
        const p = pos(e);
        if (e.pointerType === 'mouse') {
          this.pointer.x = p.x; this.pointer.y = p.y; this.pointer.active = true;
          if (e.button === 0) this.bloom();
          e.preventDefault();
        } else {
          this.pointer.touchId = e.pointerId;
          this.pointer.x = p.x; this.pointer.y = clamp(p.y - 34, 20, this.h - 20); this.pointer.active = true;
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
        }
      });

      const endTouch = (e) => {
        if (e.pointerId === this.pointer.touchId) {
          this.pointer.touchId = null;
          this.pointer.active = false;
        }
      };
      c.addEventListener('pointerup', endTouch);
      c.addEventListener('pointercancel', endTouch);
      c.addEventListener('contextmenu', (e) => e.preventDefault());

      window.addEventListener('keydown', (e) => {
        if (this.state === 'idle') return;
        const active = this.state === 'playing' || this.state === 'paused';
        if (e.code === 'Escape' || e.code === 'KeyP') {
          if (active) { e.preventDefault(); this.togglePause(); }
          return;
        }
        if (this.state === 'paused') {
          // hidden secret: type AAINA while the world holds its breath
          if (/^Key[A-Z]$/.test(e.code)) {
            this._secretBuf = ((this._secretBuf || '') + e.code.slice(3)).slice(-12);
            if (this._secretBuf.endsWith('AAINA') && !this._mirrorUsed) {
              this._mirrorUsed = true;
              this.emit('mirror');
              this._secretBuf = '';
            }
          }
          return;
        }
        if (this.state !== 'playing') return;
        const codes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
        if (codes.includes(e.code)) { this.keys.add(e.code); e.preventDefault(); }
        if (e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat) { if (window.NoorApp) window.NoorApp.unlockAudio(); this.bloom(); }
        }
      });
      window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
      window.addEventListener('blur', () => { this.keys.clear(); });

      if (this.hud.bloomBtn) {
        this.hud.bloomBtn.addEventListener('click', (e) => {
          e.preventDefault();
          if (window.NoorApp) window.NoorApp.unlockAudio();
          this.bloom();
          this.hud.bloomBtn.blur();
        });
      }
      if (this.hud.pauseBtn) {
        this.hud.pauseBtn.addEventListener('click', (e) => { e.preventDefault(); if (this.state === 'playing' || this.state === 'paused') this.togglePause(); });
      }
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(320, rect.width || window.innerWidth);
      const h = Math.max(320, rect.height || window.innerHeight);
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = w; this.h = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.glowCache = {};
      this._buildBg();
      if (this.player) { this.player.x = clamp(this.player.x, 28, w - 28); this.player.y = clamp(this.player.y, 28, h - 28); }
    }

    /* ------------------------------------------------------------------ */
    /* run lifecycle                                                       */
    /* ------------------------------------------------------------------ */
    start(opts = {}) {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.lang = opts.lang || 'en';
      this.zen = !!opts.zen;
      this.trailStyle = (window.NoorData.trails.find((t) => t.id === opts.trail) ? opts.trail : 'classic');
      this.trailColors = (window.NoorData.trails.find((t) => t.id === this.trailStyle) || window.NoorData.trails[0]).colors;
      this.prevLight = opts.prevLight || 0;
      this.theme = opts.theme === 'day' ? 'day' : 'night';
      this.palette = PALETTES[this.theme]; this.glowCache = {};
      this.unlockedIds = []; this.notified = {}; this._runSecrets = {}; this._mirrorUsed = false; this._secretBuf = '';
      if (this.bannerTimer) clearTimeout(this.bannerTimer);

      this.resize();
      const w = this.w, h = this.h;
      this.player = { x: w / 2, y: h / 2, vx: 0, vy: 0, r: 16, iframes: 1.2, trail: [] };
      this.pointer = { active: false, x: w / 2, y: h / 2, touchId: null };
      this.keys.clear();

      this.time = 0; this.clock = 0; this.elapsed = 0;
      this.score = 0; this.displayScore = 0; this.combo = 0; this.comboTimer = 0; this.comboMult = 1; this.maxCombo = 0;
      this.lives = 3; this.maxLives = 3;
      this.motesCollected = 0; this.banished = 0; this.blooms = 0; this.bossKills = 0; this.resonances = 0;
      this.prana = 100; this.bloomCd = 0; this.radiant = 0; this.chill = 0;
      this.flash = 0; this.shake = 0; this.kick = 0; this.hurtFx = 0; this.slowmo = 0;
      this.chapter = 1; this.chapterTime = 0; this.boss = null; this.bossSpawnT = 0; this.spawnT = 2.0; this.specialT = this.zen ? 9 : 12; this.specialIdx = -1;
      this.enemies = []; this.pickups = []; this.particles = []; this.rings = []; this.floaters = []; this.shocks = [];
      this.state = 'playing';
      this._spawnAcc = 0; this._trailAcc = 0; this._ambT = 0;
      this.loop = this.loop.bind(this);
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);

      this._renderFlames();
      this._updateChapterHud();
      this._updateHud(0.016);
      this._syncClasses();
      if (this.zen) { this._banner(this.T('game.zenKicker'), this.T('game.zenBanner'), 'zen', 2600); }
      else this._banner(this.T('game.chapterKicker').replace('{n}', roman(1)), this._chapterName(1), '', 2400);
      if (window.NoorApp) window.NoorApp.onGameStarted(this);
    }

    _chapterName(n) {
      const c = window.NoorData.chapters[(n - 1) % window.NoorData.chapters.length];
      return c ? (c[this.lang] || c.en) : '';
    }

    _result() {
      return {
        score: Math.round(this.score), motes: this.motesCollected, banished: this.banished, blooms: this.blooms,
        maxCombo: this.maxCombo, time: this.elapsed, chapter: this.chapter, zen: this.zen, bosses: this.bossKills,
        unlocked: this.unlockedIds.slice()
      };
    }

    /* finish a run early (e.g. "leave to cosmos") — returns the result, no gameover modal */
    finish() {
      if (this.state === 'idle' || this.state === 'over') return null;
      const res = this._result();
      this.state = 'over';
      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      this.slowmo = 0;
      return res;
    }

    stop() {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
      this.state = 'idle';
      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      this.keys.clear();
      this._showBossBar(false);
      const el = this.hud.screen;
      if (el) {
        ['is-playing', 'is-paused', 'is-over', 'is-radiant', 'is-chill', 'is-low', 'is-zen', 'mirror-realm'].forEach((c) => el.classList.remove(c));
      }
      if (this.hud.banner) this.hud.banner.classList.remove('show');
    }

    _gameOver() {
      if (this.state === 'over') return;
      this.state = 'over';
      this.slowmo = 0; this.radiant = 0;
      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      this._syncClasses();
      if (window.NoorAudio && window.audioEngine) { window.audioEngine.sfx('gameover'); }
      this._burst(this.player.x, this.player.y, 46, [this.palette.player, this.palette.rose, this.palette.aqua, '#ffffff'], 300, { life: 1.4, size: 20 });
      this.shake = 18; this.flash = 0.7;
      this.emit('gameover', this._result());
      // keep painting the frozen cosmos under the modal
      this._draw(0.016);
    }

    togglePause(force) {
      if (this.state !== 'playing' && this.state !== 'paused') return;
      const wantPaused = typeof force === 'boolean' ? force : this.state === 'playing';
      if (wantPaused && this.state === 'playing') {
        this.state = 'paused'; this.keys.clear(); this._secretBuf = '';
        this._syncClasses();
        this.emit('pause', true);
      } else if (!wantPaused && this.state === 'paused') {
        this.state = 'playing'; this.last = performance.now();
        this._syncClasses();
        this.emit('pause', false);
      }
    }

    _secret(id) {
      if (this._runSecrets[id]) return;
      this._runSecrets[id] = true;
      this.emit('secret', id);
    }

    _syncClasses() {
      const el = this.hud.screen; if (!el) return;
      el.classList.toggle('is-playing', this.state === 'playing');
      el.classList.toggle('is-paused', this.state === 'paused');
      el.classList.toggle('is-over', this.state === 'over');
      el.classList.toggle('is-radiant', this.state === 'playing' && this.radiant > 0);
      el.classList.toggle('is-chill', this.state === 'playing' && this.chill > 0);
      el.classList.toggle('is-zen', this.zen);
      el.classList.toggle('is-low', this.prana < BLOOM_COST && this.state === 'playing');
    }

    /* ------------------------------------------------------------------ */
    /* player input -> bloom                                               */
    /* ------------------------------------------------------------------ */
    bloom() {
      if (this.state !== 'playing') return;
      const p = this.player;
      if (this.bloomCd > 0) return;
      if (this.prana < BLOOM_COST) {
        this.bloomCd = 0.22;
        if (window.audioEngine) window.audioEngine.sfx('click');
        this.hud.pranaWrap && this.hud.pranaWrap.classList.remove('deny');
        void (this.hud.pranaWrap && this.hud.pranaWrap.offsetWidth);
        this.hud.pranaWrap && this.hud.pranaWrap.classList.add('deny');
        return;
      }
      const isRad = this.radiant > 0;
      this.prana -= BLOOM_COST;
      this.bloomCd = 0.24;
      this.blooms++;
      this.kick = 1;
      const maxR = isRad ? 260 : 188;
      this.rings.push({ x: p.x, y: p.y, r: 22, max: maxR, speed: 560, hit: new Set(), count: 0, resonated: false, radiant: isRad, age: 0 });
      if (window.audioEngine) window.audioEngine.sfx('bloom', { radiant: isRad });
      this._burst(p.x, p.y, isRad ? 16 : 9, isRad ? [this.palette.surya, '#fff3b0', this.palette.player2] : [this.palette.bloom, this.palette.bloom2, '#ffffff'], 170, { life: 0.5, size: 14 });
      // little pull for loose motes (also handled in pickup update)
      const btn = this.hud.bloomBtn;
      if (btn) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
      this._syncClasses();
    }

    /* ------------------------------------------------------------------ */
    /* spawning                                                            */
    /* ------------------------------------------------------------------ */
    _edgePos(margin) {
      const w = this.w, h = this.h, side = Math.floor(Math.random() * 4);
      if (side === 0) return { x: rand(0, w), y: -margin };
      if (side === 1) return { x: w + margin, y: rand(0, h) };
      if (side === 2) return { x: rand(0, w), y: h + margin };
      return { x: -margin, y: rand(0, h) };
    }

    _spawnPos(minDist) {
      const m = 64, p = this.player;
      for (let i = 0; i < 20; i++) {
        const x = rand(m, this.w - m), y = rand(m + 40, this.h - m);
        if (!p || Math.hypot(x - p.x, y - p.y) > minDist) return { x, y };
      }
      return { x: rand(m, this.w - m), y: rand(m + 40, this.h - m) };
    }

    _spawnMote(type) {
      const p = this._spawnPos(type === 'mote' ? 90 : 170);
      const a = rand(0, TAU), sp = type === 'mote' ? rand(8, 26) : rand(0, 4);
      const m = {
        type, x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: type === 'mote' ? 7 : 13,
        seed: rand(0, 100), age: 0, life: type === 'mote' ? Infinity : (type === 'hearth' ? 9 : 11), alive: true
      };
      this.pickups.push(m);
      return m;
    }

    _pickType() { return ['surya', 'chandra', 'surya', 'chandra'][Math.floor(Math.random() * 4)]; }

    _makeEnemy(type, x, y, inside) {
      const ch = this.chapter, p = this.player;
      const baseSpeed = Math.min(220, 76 + ch * 9.5);
      const e = {
        type, x, y, vx: 0, vy: 0, kx: 0, ky: 0, age: inside ? 0.25 : 0, hitFlash: 0, enraged: false, dead: false,
        seed: rand(0, 100), spin: rand(0, TAU), turn: 2.2
      };
      if (type === 'wisp') { e.r = 15; e.hp = 1; e.maxHp = 1; e.speed = baseSpeed * rand(0.92, 1.06); e.turn = 2.2; e.score = 15; }
      else if (type === 'drifter') { e.r = 12.5; e.hp = 1; e.maxHp = 1; e.speed = baseSpeed * rand(1.32, 1.48); e.turn = 3.2; e.score = 20; }
      else if (type === 'gloom') { e.r = 27; e.hp = 2; e.maxHp = 2; e.speed = baseSpeed * 0.72; e.turn = 1.7; e.score = 35; }
      else if (type === 'colossus') {
        e.r = 46 + this.bossKills * 3; e.hp = 6 + this.bossKills * 3; e.maxHp = e.hp; e.speed = 44 + ch * 1.9; e.turn = 1.0; e.score = 260;
      }
      if (inside && p) { const a = rand(0, TAU); e.vx = Math.cos(a) * 80; e.vy = Math.sin(a) * 80; }
      return e;
    }

    _spawnEnemy(forceType) {
      const ch = this.chapter, p = this.player;
      let type = forceType;
      if (!type) {
        const r = Math.random();
        const driftP = ch >= 3 ? Math.min(0.34, 0.08 + ch * 0.025) : 0;
        const gloomP = ch >= 4 ? Math.min(0.18, 0.04 + (ch - 3) * 0.022) : 0;
        if (r < gloomP) type = 'gloom';
        else if (r < gloomP + driftP) type = 'drifter';
        else type = 'wisp';
      }
      const pos = this._edgePos(46);
      const e = this._makeEnemy(type, pos.x, pos.y, false);
      const a = Math.atan2(p.y - e.y, p.x - e.x);
      e.vx = Math.cos(a) * e.speed * 0.35; e.vy = Math.sin(a) * e.speed * 0.35;
      this.enemies.push(e);
      return e;
    }

    _spawnBoss() {
      const ch = this.chapter, p = this.player;
      const pos = this._edgePos(90);
      const e = this._makeEnemy('colossus', pos.x, pos.y, false);
      e.age = 0.3;
      this.enemies.push(e);
      this.boss = e;
      this._showBossBar(true);
      this._banner(this.T('game.bossKicker'), this.T('game.boss'), 'boss', 2500);
      if (window.audioEngine) window.audioEngine.sfx('whoosh');
      this.shake = Math.max(this.shake, 8);
      this._burst(e.x, e.y, 26, [this.palette.enemyRim, this.palette.boss, this.palette.enemy], 220, { life: 0.9, size: 22 });
    }

    _showBossBar(on) {
      const b = this.hud.bossBar; if (!b) return;
      b.classList.toggle('show', !!on);
    }

    _nextChapter() {
      this.chapter++;
      this.chapterTime = 0;
      this._updateChapterHud();
      this._showBossBar(false);
      if (this.zen) this._banner(this.T('game.zenKicker'), this.T('game.zenChapter'), 'zen', 1900);
      else this._banner(this.T('game.chapterKicker').replace('{n}', roman(this.chapter)), this._chapterName(this.chapter), '', 2400);
      this.emit('chapter', this.chapter);
      if (!this.zen && this.chapter % 3 === 0) {
        this.bossSpawnT = 1.15;
      }
    }

    _updateChapterHud() {
      const h = this.hud; if (!h.chapterNum) return;
      h.chapterNum.textContent = roman(this.chapter);
      h.chapterName.textContent = this.zen ? this.T('game.zenName') : this._chapterName(this.chapter);
      if (h.zenBadge) h.zenBadge.classList.toggle('show', this.zen);
    }

    /* ------------------------------------------------------------------ */
    /* combat                                                              */
    /* ------------------------------------------------------------------ */
    _hitEnemy(e, ring) {
      if (e.dead) return;
      e.hp--; e.hitFlash = 0.22;
      const p = this.player, dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
      const amp = e.type === 'colossus' ? 55 : (e.type === 'gloom' ? 190 : 270);
      e.kx += (dx / d) * amp; e.ky += (dy / d) * amp;
      if (e.hp > 0) {
        if (e.type === 'gloom' && !e.enraged) { e.enraged = true; e.kx *= 1.3; e.ky *= 1.3; }
        this._burst(e.x, e.y, 8, [this.palette.enemyRim, '#ffffff', this.palette.violet], 150, { life: 0.45, size: 12 });
        if (window.audioEngine) window.audioEngine.sfx('click');
        this.shake = Math.max(this.shake, 3);
        return;
      }
      this._banish(e, ring, {});
    }

    _banish(e, ring, opts) {
      if (e.dead) return;
      e.dead = true;
      const p = this.player, pal = this.palette;
      const touch = !!opts.touch;
      this.banished++;
      if (ring) ring.count++;
      // combo rises
      this.combo = Math.min(99, this.combo + 1);
      this.comboTimer = 3.0;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboMult = 1 + Math.min(this.combo, 20) * 0.1;
      // score
      const base = e.score || 15;
      const gain = Math.max(1, Math.round(base * this.comboMult * (this.radiant > 0 ? 2 : 1) * (touch ? 0.6 : 1)));
      this.score += gain;
      this.prana = Math.min(100, this.prana + (e.type === 'colossus' ? 35 : 11));
      this._floater(e.x, e.y - e.r * 0.6, '+' + gain, touch ? 17 : 21, this.combo >= 5 ? pal.gold : '#fff5dc', 1.0);
      this._burst(e.x, e.y, e.type === 'colossus' ? 50 : (e.type === 'gloom' ? 22 : 13), [pal.enemyRim, pal.rose, pal.gold, pal.aqua, '#ffffff'], e.type === 'colossus' ? 380 : 210, { life: 0.7, size: e.type === 'colossus' ? 22 : 15 });
      this.shake = Math.max(this.shake, e.type === 'colossus' ? 15 : 4.5);

      if (e.type === 'colossus') {
        this._bossDefeated(e, gain);
      } else {
        if (window.audioEngine) window.audioEngine.sfx('banish', { combo: this.combo });
        if (e.type === 'gloom') {
          // a gloom splits into two upset little wisps
          for (let i = 0; i < 2; i++) {
            const w = this._makeEnemy('wisp', e.x + rand(-16, 16), e.y + rand(-16, 16), true);
            w.age = 0.25; w.hp = 1; w.score = 10;
            const a = Math.atan2(p.y - e.y, p.x - e.x) + (i ? 0.75 : -0.75);
            w.kx = Math.cos(a) * 170; w.ky = Math.sin(a) * 170;
            this.enemies.push(w);
          }
        }
        // resonance threshold (from ring banishes)
        if (ring && ring.count >= 3 && !ring.resonated) this._resonance(ring);
        if (ring && ring.count >= 5) this._secret('supernova');
      }
      if (this.combo > 0 && this.combo % 5 === 0 && window.audioEngine) window.audioEngine.sfx('combo');
    }

    _bossDefeated(e, gain) {
      this.boss = null;
      this.bossKills++;
      this._showBossBar(false);
      this.resonances++;
      this.flash = Math.max(this.flash, 0.55);
      this.shake = 20;
      this._burst(e.x, e.y, 40, [this.palette.gold, this.palette.rose, this.palette.aqua, '#ffffff'], 420, { life: 1.4, size: 24 });
      this._floater(e.x, e.y - 70, this.T('game.titanFallen'), 30, this.palette.gold, 1.8, true);
      if (window.audioEngine) window.audioEngine.sfx('resonance');
      this._secret('titan');
      // the titan dissolves into a circle of motes
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rand(-0.15, 0.15), d = rand(36, 80);
        const m = this._spawnMote('mote');
        m.x = clamp(e.x + Math.cos(a) * d, 40, this.w - 40); m.y = clamp(e.y + Math.sin(a) * d, 60, this.h - 40);
        m.vx = Math.cos(a) * 50; m.vy = Math.sin(a) * 50;
      }
      if (this.lives < this.maxLives) {
        const h = this._spawnMote('hearth');
        h.x = clamp(e.x, 50, this.w - 50); h.y = clamp(e.y, 70, this.h - 50);
      }
    }

    _resonance(ring) {
      ring.resonated = true;
      this.resonances++;
      this.slowmo = Math.max(this.slowmo, 0.42);
      this.flash = Math.max(this.flash, 0.32);
      this.shake = Math.max(this.shake, 8);
      const bonus = Math.round(60 * ring.count * this.comboMult * (this.radiant > 0 ? 2 : 1));
      this.score += bonus;
      this._floater(ring.x, ring.y - 54, this.T('game.resonance') + '  +' + fmt(bonus), 30, this.palette.gold, 1.5, true);
      this._burst(ring.x, ring.y, 28, [this.palette.gold, this.palette.aqua, this.palette.rose, '#ffffff'], 330, { life: 1.0, size: 20 });
      if (window.audioEngine) window.audioEngine.sfx('resonance');
    }

    _hurt(e) {
      const p = this.player, pal = this.palette;
      p.iframes = 1.85;
      this.lives--;
      this.combo = 0; this.comboTimer = 0; this.comboMult = 1;
      this.shake = 16; this.flash = 0.72; this.hurtFx = 1;
      this._renderFlames();
      this._burst(p.x, p.y, 22, [pal.danger, pal.rose, '#ffffff'], 260, { life: 0.8, size: 18 });
      if (window.audioEngine) window.audioEngine.sfx('hurt');
      // push the dark away so we get a breath
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      p.vx += (dx / d) * 260; p.vy += (dy / d) * 260;
      if (e) { e.kx += (dx / d) * 320; e.ky += (dy / d) * 320; }
      for (const o of this.enemies) {
        if (o === e || o.dead) continue;
        const ox = o.x - p.x, oy = o.y - p.y, od = Math.hypot(ox, oy) || 1;
        if (od < 190) { const k = (1 - od / 190) * 360; o.kx += (ox / od) * k; o.ky += (oy / od) * k; }
      }
      if (this.lives <= 0) this._gameOver();
    }

    _collect(m) {
      const p = this.player, pal = this.palette;
      if (m.type === 'mote') {
        m.alive = false;
        this.motesCollected++;
        const gain = Math.round(10 * this.comboMult * (this.radiant > 0 ? 2 : 1));
        this.score += gain;
        this.prana = Math.min(100, this.prana + 7);
        this._burst(m.x, m.y, 6, [pal.mote, pal.mote2, '#fff3c4'], 110, { life: 0.42, size: 10 });
        this._floater(m.x, m.y - 14, '+' + gain, 15, '#ffe9b0', 0.7);
        if (window.audioEngine) window.audioEngine.sfx('collect', { streak: this.motesCollected + this.banished });
        if (this.motesCollected >= 108) this._secret('shatabdi');
      } else if (m.type === 'surya') {
        m.alive = false;
        this.radiant = 8.5;
        this.score += Math.round(50 * this.comboMult);
        this._floater(m.x, m.y - 26, this.T('game.surya'), 28, pal.surya, 1.4, true);
        this._shock(m.x, m.y, pal.surya);
        this.flash = Math.max(this.flash, 0.35);
        this._burst(m.x, m.y, 26, [pal.surya, '#fff3b0', pal.player2], 280, { life: 0.9, size: 20 });
        if (window.audioEngine) window.audioEngine.sfx('powerup');
        this.emit('powerup', 'surya');
      } else if (m.type === 'chandra') {
        m.alive = false;
        this.chill = 4.6;
        this.score += Math.round(50 * this.comboMult);
        this._floater(m.x, m.y - 26, this.T('game.chandra'), 28, pal.chandra, 1.4, true);
        this._shock(m.x, m.y, pal.chandra);
        this.flash = Math.max(this.flash, 0.25);
        this._burst(m.x, m.y, 24, [pal.chandra, '#e8f1ff', pal.violet], 240, { life: 0.9, size: 18 });
        if (window.audioEngine) window.audioEngine.sfx('powerup');
        this.emit('powerup', 'chandra');
      } else if (m.type === 'hearth') {
        m.alive = false;
        if (this.lives < this.maxLives) { this.lives++; this._renderFlames(); }
        else this.score += Math.round(40 * this.comboMult);
        this._floater(m.x, m.y - 26, '+1 ' + this.T('game.flame'), 24, pal.hearth, 1.2, true);
        this._burst(m.x, m.y, 16, [pal.hearth, pal.rose, '#fff'], 200, { life: 0.7, size: 16 });
        if (window.audioEngine) window.audioEngine.sfx('powerup');
      }
      this._syncClasses();
    }

    /* ------------------------------------------------------------------ */
    /* update                                                              */
    /* ------------------------------------------------------------------ */
    loop(now) {
      if (this.state === 'idle') return;
      this.raf = requestAnimationFrame(this.loop);
      let realDt = (now - this.last) / 1000;
      this.last = now;
      if (!isFinite(realDt) || realDt <= 0) realDt = 0.016;
      realDt = Math.min(realDt, 0.033);
      if (this.state === 'playing') {
        this._update(realDt);
      } else if (this.state === 'over') {
        // let particles drift while the game-over card is up
        this.clock += realDt;
        this._updateParticles(realDt * 0.6, realDt);
      }
      this._draw(realDt);
    }

    _update(realDt) {
      if (this.state !== 'playing') return;
      this.clock += realDt;
      this.elapsed += realDt;
      let dt = realDt;
      if (this.slowmo > 0) { this.slowmo -= realDt; dt *= 0.34; }
      this.dt = dt;

      this.bloomCd = Math.max(0, this.bloomCd - realDt);
      this.flash = Math.max(0, this.flash - realDt * 2.3);
      this.shake = Math.max(0, this.shake - realDt * 42);
      this.kick = Math.max(0, this.kick - realDt * 4.5);
      this.hurtFx = Math.max(0, this.hurtFx - realDt * 2.2);
      if (this.radiant > 0) { this.radiant -= realDt; if (this.radiant <= 0) { this.radiant = 0; this._syncClasses(); } }
      if (this.chill > 0) { this.chill -= realDt; if (this.chill <= 0) { this.chill = 0; this._syncClasses(); } }
      if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) { this.comboTimer = 0; this.combo = 0; this.comboMult = 1; } }
      this.prana = Math.min(100, this.prana + (11 + (this.radiant > 0 ? 10 : 0)) * dt);

      this._updatePlayer(dt, realDt);
      this._updatePickups(dt, realDt);
      this._updateRings(dt);
      this._updateEnemies(dt, realDt);
      if (this.state !== 'playing') return;
      this._updateParticles(dt, realDt);
      this._updateDirectors(dt, realDt);
      this._updateHud(realDt);

      // audio intensity follows the drama (throttled)
      this.intenT -= realDt;
      if (this.intenT <= 0) {
        this.intenT = 0.4;
        if (window.audioEngine) {
          const inten = clamp(0.48 + this.chapter * 0.035 + (this.boss ? 0.14 : 0) + Math.min(0.18, this.enemies.length * 0.008) + (this.radiant > 0 ? 0.08 : 0), 0.45, 1);
          window.audioEngine.setIntensity(inten);
        }
      }
    }

    _updatePlayer(dt, realDt) {
      const p = this.player, pal = this.palette, w = this.w, h = this.h;
      p.iframes = Math.max(0, p.iframes - realDt);
      let kx = 0, ky = 0;
      const k = this.keys;
      if (k.has('KeyA') || k.has('ArrowLeft')) kx -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) kx += 1;
      if (k.has('KeyW') || k.has('ArrowUp')) ky -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const l = Math.hypot(kx, ky) || 1; kx /= l; ky /= l;
        p.vx += kx * 3400 * dt; p.vy += ky * 3400 * dt;
        const damp = Math.exp(-6.6 * dt); p.vx *= damp; p.vy *= damp;
      } else if (this.pointer.active) {
        const ax = (this.pointer.x - p.x) * 68 - p.vx * 11.5;
        const ay = (this.pointer.y - p.y) * 68 - p.vy * 11.5;
        p.vx += ax * dt; p.vy += ay * dt;
        const damp = Math.exp(-0.6 * dt); p.vx *= damp; p.vy *= damp;
      } else {
        const damp = Math.exp(-4.6 * dt); p.vx *= damp; p.vy *= damp;
      }
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 860) { p.vx = (p.vx / sp) * 860; p.vy = (p.vy / sp) * 860; }
      p.x += p.vx * dt; p.y += p.vy * dt;

      const pad = 25;
      if (p.x < pad) { p.x = pad; p.vx = Math.abs(p.vx) * 0.25; }
      if (p.x > w - pad) { p.x = w - pad; p.vx = -Math.abs(p.vx) * 0.25; }
      if (p.y < pad) { p.y = pad; p.vy = Math.abs(p.vy) * 0.25; }
      if (p.y > h - pad) { p.y = h - pad; p.vy = -Math.abs(p.vy) * 0.25; }

      // aging trail
      const tr = p.trail;
      if (tr.length === 0 || Math.hypot(tr[tr.length - 1].x - p.x, tr[tr.length - 1].y - p.y) > 2.5) {
        tr.push({ x: p.x, y: p.y, t: this.clock });
        if (tr.length > 42) tr.shift();
      }
      while (tr.length && this.clock - tr[0].t > 0.56) tr.shift();

      // ambient sparkle shed from the player
      this._ambT -= realDt;
      if (this._ambT <= 0) {
        this._ambT = this.radiant > 0 ? 0.018 : 0.045;
        const c = this.trailColors[Math.floor(Math.random() * this.trailColors.length)];
        this.particles.push({
          x: p.x + rand(-8, 8), y: p.y + rand(-8, 8), vx: -p.vx * 0.08 + rand(-24, 24), vy: -p.vy * 0.08 + rand(-24, 24),
          life: rand(0.35, 0.75), max: 0.75, size: rand(6, 13), color: c, drag: 1.8, grav: 0, kind: 'glow'
        });
      }
    }

    _updatePickups(dt, realDt) {
      const p = this.player, w = this.w, h = this.h, rad = this.radiant > 0;
      const magR = rad ? 290 : 78;
      // keep the sky stocked with motes
      const targetMotes = clamp(7 + Math.floor(this.chapter / 2), 8, 15);
      let count = 0;
      for (const m of this.pickups) if (m.type === 'mote' && m.alive) count++;
      this._spawnAcc -= dt;
      if (count < targetMotes && this._spawnAcc <= 0) { this._spawnMote('mote'); this._spawnAcc = 0.22; }

      // specials
      this.specialT -= dt;
      const specialAlive = this.pickups.some((m) => m.alive && (m.type === 'surya' || m.type === 'chandra'));
      if (this.specialT <= 0 && !specialAlive) {
        this.specialIdx = (this.specialIdx + 1) % 2;
        this._spawnMote(this.specialIdx === 0 ? 'surya' : 'chandra');
        this.specialT = this.zen ? rand(15, 20) : rand(19, 26);
      }

      for (const m of this.pickups) {
        if (!m.alive) continue;
        m.age += realDt;
        if (m.life !== Infinity) { m.life -= realDt; if (m.life <= 0) { m.alive = false; continue; } }
        const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
        // bloom rings gently pull motes inward
        let pulled = false;
        for (const ring of this.rings) {
          const dr = Math.hypot(m.x - ring.x, m.y - ring.y);
          if (dr < ring.max + 30) {
            const rd = Math.hypot(ring.x - m.x, ring.y - m.y) || 1;
            m.vx += ((ring.x - m.x) / rd) * 110 * dt; m.vy += ((ring.y - m.y) / rd) * 110 * dt; pulled = true;
          }
        }
        let mr = magR;
        if (m.type === 'surya' || m.type === 'chandra') mr = rad ? 160 : 64;
        if (m.type === 'hearth') mr = 84;
        if (d < mr) {
          const pull = m.type === 'mote' ? (rad ? 3200 : 1300) : 1500;
          m.vx += (dx / d) * pull * dt; m.vy += (dy / d) * pull * dt;
          const damp = Math.exp(-2.2 * dt); m.vx *= damp; m.vy *= damp;
        } else if (!pulled) {
          // lazy drift + edge bounce
          m.x += m.vx * dt; m.y += m.vy * dt;
          if (m.x < 34) { m.x = 34; m.vx = Math.abs(m.vx); }
          if (m.x > w - 34) { m.x = w - 34; m.vx = -Math.abs(m.vx); }
          if (m.y < 64) { m.y = 64; m.vy = Math.abs(m.vy); }
          if (m.y > h - 34) { m.y = h - 34; m.vy = -Math.abs(m.vy); }
          m.vx *= Math.exp(-0.3 * dt); m.vy *= Math.exp(-0.3 * dt);
          continue;
        }
        m.x += m.vx * dt; m.y += m.vy * dt;
        m.x = clamp(m.x, 20, w - 20); m.y = clamp(m.y, 40, h - 20);
        if (d < p.r + m.r + 5) this._collect(m);
      }
      if (this.pickups.length > 46) this.pickups = this.pickups.filter((m) => m.alive);
    }

    _updateRings(dt) {
      const p = this.player, pal = this.palette;
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.age += dt;
        ring.r += ring.speed * dt;
        // hit detection: any enemy the wavefront has swept over (once per ring)
        for (const e of this.enemies) {
          if (e.dead || ring.hit.has(e) || e.age < 0.15) continue;
          const dx = e.x - ring.x, dy = e.y - ring.y, d = Math.hypot(dx, dy);
          if (d - e.r * 0.85 <= ring.r) {
            ring.hit.add(e);
            this._hitEnemy(e, ring);
          }
        }
        if (ring.r > ring.max + 26) this.rings.splice(i, 1);
      }
      if (this.enemies.some((e) => e.dead)) this.enemies = this.enemies.filter((e) => !e.dead);
    }

    _updateEnemies(dt, realDt) {
      const p = this.player, w = this.w, h = this.h, pal = this.palette;
      const slowFactor = this.chill > 0 ? 0.34 : 1;
      for (const e of this.enemies) {
        if (e.dead) continue;
        e.age += dt;
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.spin += dt * (e.type === 'colossus' ? 0.35 : 0.8);
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        const nx = dx / d, ny = dy / d;
        const speed = e.speed * slowFactor * (e.enraged ? 1.28 : 1);
        let tvx, tvy;
        if (e.type === 'drifter') {
          const sw = Math.sin(e.age * 5.2 + e.seed) * speed * 0.85;
          tvx = nx * speed - ny * sw; tvy = ny * speed + nx * sw;
        } else if (e.type === 'colossus') {
          tvx = nx * speed; tvy = ny * speed;
        } else {
          tvx = nx * speed; tvy = ny * speed;
        }
        const k = 1 - Math.exp(-(e.type === 'colossus' ? 1.1 : e.turn) * dt);
        e.vx = lerp(e.vx, tvx, k); e.vy = lerp(e.vy, tvy, k);
        const kd = Math.exp(-3.4 * dt); e.kx *= kd; e.ky *= kd;
        e.x += (e.vx + e.kx) * dt; e.y += (e.vy + e.ky) * dt;
        // soft bounds: after entering, don't wander forever off screen
        if (e.age > 0.6) {
          const m = e.type === 'colossus' ? 10 : -30;
          if (e.x < m) { e.x = m; e.vx = Math.abs(e.vx) * 0.4; }
          if (e.x > w - m) { e.x = w - m; e.vx = -Math.abs(e.vx) * 0.4; }
          if (e.y < m) { e.y = m; e.vy = Math.abs(e.vy) * 0.4; }
          if (e.y > h - m) { e.y = h - m; e.vy = -Math.abs(e.vy) * 0.4; }
        }
      }

      // collision with the player
      for (const e of this.enemies) {
        if (e.dead || e.age < 0.16) continue;
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        const hitR = e.r * 0.78 + p.r * 0.62;
        if (d >= hitR) continue;
        if (this.radiant > 0) {
          if (e.type === 'colossus') {
            e.kx += (dx / d) * 300; e.ky += (dy / d) * 300;
            this._burst(p.x, p.y, 4, [pal.surya, '#fff3b0'], 120, { life: 0.35, size: 10 });
          } else {
            this._banish(e, null, { touch: true });
            this._burst(p.x, p.y, 5, [pal.surya, '#ffffff'], 150, { life: 0.4, size: 12 });
          }
        } else if (p.iframes <= 0) {
          this._hurt(e);
          if (this.state !== 'playing') return;
        } else {
          // while invincible, let shadows slide off rather than camping on the player
          e.kx += (dx / d) * 140 * dt * 60 * 0.08; e.ky += (dy / d) * 140 * dt * 60 * 0.08;
        }
      }
      if (this.enemies.some((e) => e.dead)) this.enemies = this.enemies.filter((e) => !e.dead);
      if (this.boss && this.boss.dead) this.boss = null;
    }

    _updateParticles(dt, realDt) {
      const arr = this.particles;
      for (let i = arr.length - 1; i >= 0; i--) {
        const q = arr[i];
        q.life -= (q.visual ? realDt : dt);
        if (q.life <= 0) { arr.splice(i, 1); continue; }
        q.x += q.vx * dt; q.y += q.vy * dt;
        const dmp = Math.exp(-(q.drag || 1.4) * dt);
        q.vx *= dmp; q.vy *= dmp; if (q.grav) q.vy += q.grav * dt;
      }
      if (arr.length > 720) arr.splice(0, arr.length - 720);
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.life -= realDt;
        if (f.life <= 0) { this.floaters.splice(i, 1); continue; }
        f.y -= (f.vy || 36) * realDt;
      }
      for (let i = this.shocks.length - 1; i >= 0; i--) {
        const s = this.shocks[i]; s.life -= realDt; s.r += s.speed * realDt;
        if (s.life <= 0) this.shocks.splice(i, 1);
      }
    }

    _updateDirectors(dt, realDt) {
      const p = this.player, pal = this.palette, w = this.w, h = this.h;
      // boss arrival
      if (this.bossSpawnT > 0) {
        this.bossSpawnT -= dt;
        if (this.bossSpawnT <= 0 && !this.zen) { this.bossSpawnT = 0; this._spawnBoss(); }
      } else if (!this.zen && !this.boss) {
        // chapter clock only ticks while no titan is on stage
        this.chapterTime += dt;
        if (this.chapterTime >= CHAPTER_DUR) this._nextChapter();
      }

      // regular spawns
      if (!this.zen && !this.boss && this.bossSpawnT <= 0) {
        this.spawnT -= dt;
        const maxE = Math.min(27, 4 + this.chapter * 2);
        if (this.spawnT <= 0) {
          if (this.enemies.length < maxE) this._spawnEnemy();
          const interval = Math.max(0.34, 1.22 - this.chapter * 0.072) * rand(0.76, 1.24);
          this.spawnT = interval;
        }
      }
      // combo timer flare
      if (this.combo >= 3 && Math.random() < dt * 5) {
        const c = pick(this.trailColors);
        this.particles.push({ x: p.x + rand(-30, 30), y: p.y + rand(-30, 30), vx: rand(-30, 30), vy: rand(-50, 10), life: rand(0.3, 0.7), max: 0.7, size: rand(5, 11), color: c, drag: 1.5, grav: 0, kind: 'glow' });
      }
    }

    _burst(x, y, n, colors, speed, opts = {}) {
      const life = opts.life || 0.7, size = opts.size || 14;
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), s = rand(0.25, 1) * speed;
        this.particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * rand(0.6, 1.15), max: life,
          size: size * rand(0.55, 1.25), color: pick(colors), drag: opts.drag || 2.2, grav: opts.grav || 0, kind: 'glow'
        });
      }
    }

    _floater(x, y, text, size, color, life, serif) {
      this.floaters.push({ x, y, text, size: size || 20, color: color || '#fff', life: life || 1, max: life || 1, serif: !!serif, vy: 38 });
      if (this.floaters.length > 28) this.floaters.shift();
    }

    _shock(x, y, color) {
      this.shocks.push({ x, y, r: 16, speed: 620, life: 0.55, max: 0.55, color });
    }

    _banner(kicker, title, tone, dur) {
      const b = this.hud.banner; if (!b) return;
      this.hud.bannerKicker.textContent = kicker || '';
      this.hud.bannerTitle.textContent = title || '';
      b.className = 'chapter-banner ' + (tone || '');
      void b.offsetWidth;
      b.classList.add('show');
      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => { b.classList.remove('show'); }, dur || 2300);
    }

    _renderFlames() {
      const el = this.hud.flames; if (!el) return;
      let html = '';
      for (let i = 0; i < this.maxLives; i++) {
        html += `<span class="flame ${i < this.lives ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4 .2 1.4 1 2 2 2.2C10.2 7 10.6 4.4 12 2Z"/></svg></span>`;
      }
      el.innerHTML = html;
    }

    _updateHud(realDt) {
      const h = this.hud, pal = this.palette;
      // score roll
      if (Math.abs(this.score - this.displayScore) > 0.6) this.displayScore += (this.score - this.displayScore) * Math.min(1, realDt * 10);
      else this.displayScore = this.score;
      if (h.score) h.score.textContent = fmt(this.displayScore);

      // combo chip
      if (h.combo) {
        const hot = this.combo >= 2;
        h.combo.classList.toggle('hot', hot);
        h.combo.firstElementChild && (h.combo.firstElementChild.textContent = '×' + this.comboMult.toFixed(1));
        if (h.comboBar) h.comboBar.style.transform = `scaleX(${clamp(this.comboTimer / 3, 0, 1)})`;
      }

      // atlas progress + in-run awakenings
      const live = this.prevLight + this.score;
      const list = window.NoorData.constellations;
      for (const c of list) {
        if (c.req > this.prevLight && c.req <= live && !this.notified[c.id]) {
          this.notified[c.id] = true;
          this.unlockedIds.push(c.id);
          this.emit('constellation', c);
          this._banner(this.T('game.constellationKicker'), this.L(c.name) + ' · ' + this.L(c.sub), 'gold', 2700);
          if (window.audioEngine) window.audioEngine.sfx('unlock');
          this._burst(this.w / 2, this.h * 0.35, 36, [pal.gold, pal.aqua, pal.rose, '#ffffff'], 360, { life: 1.2, size: 22 });
        }
      }
      let nextIdx = -1;
      for (let i = 0; i < list.length; i++) { if (list[i].req > live) { nextIdx = i; break; } }
      if (h.nextName) {
        if (nextIdx === -1) {
          h.nextName.textContent = this.T('game.atlasComplete');
          h.nextBar.style.width = '100%';
          h.nextTxt.textContent = fmt(live) + ' ✦';
        } else {
          const c = list[nextIdx];
          h.nextName.textContent = this.L(c.name);
          const prevReq = nextIdx > 0 ? list[nextIdx - 1].req : 0;
          const base = Math.max(this.prevLight, prevReq);
          const pct = clamp((live - base) / Math.max(1, c.req - base), 0, 1) * 100;
          h.nextBar.style.width = pct.toFixed(1) + '%';
          h.nextTxt.textContent = fmt(live) + ' / ' + fmt(c.req);
        }
      }

      // prana
      if (h.pranaFill) {
        h.pranaFill.style.width = this.prana.toFixed(1) + '%';
        if (h.pranaPct) h.pranaPct.textContent = Math.round(this.prana);
        h.pranaWrap && h.pranaWrap.classList.toggle('low', this.prana < BLOOM_COST);
      }
      // boss
      if (this.boss && !this.boss.dead) {
        if (h.bossFill) h.bossFill.style.width = clamp(this.boss.hp / this.boss.maxHp, 0, 1) * 100 + '%';
        if (h.bossHp) h.bossHp.textContent = this.boss.hp + ' / ' + this.boss.maxHp;
      }
      // low-prana / radiant / chill classes (cheap)
      const el = h.screen;
      if (el) {
        const lowNow = this.prana < BLOOM_COST;
        if (el.classList.contains('is-low') !== lowNow) el.classList.toggle('is-low', lowNow);
        if (el.classList.contains('is-radiant') !== (this.radiant > 0)) el.classList.toggle('is-radiant', this.radiant > 0);
        if (el.classList.contains('is-chill') !== (this.chill > 0)) el.classList.toggle('is-chill', this.chill > 0);
      }
    }
  }

  /* renderer methods are attached in game-render.js */
  window.NoorGame = NoorGame;
  window.NoorGameUtil = U;
})();
