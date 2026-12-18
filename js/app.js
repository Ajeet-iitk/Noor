/* ==========================================================================
   NOOR — app: i18n, persistence, UI, secrets, raga lab, fx & game flow
   ========================================================================== */
(function () {
  'use strict';

  const D = window.NoorData, I18N = window.NoorI18N;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const SAVE_KEY = 'noor.save.v1';
  const LANGS = ['en', 'hi', 'hing'];
  const LANG_NAME = { en: 'English', hi: 'हिंदी', hing: 'Hinglish' };
  const LANG_SHORT = { en: 'EN', hi: 'हिं', hing: 'Hing' };
  const THEME_WORD = {
    en: { night: 'Night', day: 'Day' },
    hi: { night: 'रात', day: 'दिन' },
    hing: { night: 'Night', day: 'Day' }
  };
  const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('en-IN');
  const escapeHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtTime = (sec) => { sec = Math.max(0, Math.round(sec || 0)); return Math.floor(sec / 60) + ':' + pad2(sec % 60); };
  const isTouchUi = () => !!(window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches);

  /* ------------------------------------------------------------------ */
  /* profile                                                             */
  /* ------------------------------------------------------------------ */
  const DEFAULT_SAVE = {
    lang: 'en', theme: 'night', zen: false, retro: false, trail: 'classic',
    light: 0, best: 0, runs: 0, secrets: [],
    tracks: { wantMusic: true, musicVol: 0.68, sfxVol: 0.78, index: 0 }
  };

  function loadSave() {
    const out = JSON.parse(JSON.stringify(DEFAULT_SAVE));
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return out;
      const s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return out;
      if (LANGS.includes(s.lang)) out.lang = s.lang;
      if (s.theme === 'day' || s.theme === 'night') out.theme = s.theme;
      out.zen = !!s.zen; out.retro = !!s.retro;
      if (typeof s.trail === 'string' && D.trails.some((tr) => tr.id === s.trail)) out.trail = s.trail;
      out.light = Math.max(0, Number(s.light) || 0);
      out.best = Math.max(0, Number(s.best) || 0);
      out.runs = Math.max(0, Math.floor(Number(s.runs) || 0));
      if (Array.isArray(s.secrets)) out.secrets = Array.from(new Set(s.secrets.filter((id) => D.secrets.some((x) => x.id === id))));
      if (s.tracks && typeof s.tracks === 'object') {
        out.tracks.wantMusic = s.tracks.wantMusic !== false;
        if (typeof s.tracks.musicVol === 'number') out.tracks.musicVol = clamp(s.tracks.musicVol, 0, 1);
        if (typeof s.tracks.sfxVol === 'number') out.tracks.sfxVol = clamp(s.tracks.sfxVol, 0, 1);
        if (typeof s.tracks.index === 'number') out.tracks.index = clamp(Math.floor(s.tracks.index), 0, D.tracks.length - 1);
      }
    } catch (e) { /* private mode or corrupt data — start fresh */ }
    return out;
  }

  function storeSave() {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(state.save)); } catch (e) { /* ignore */ }
  }

  const state = {
    save: loadSave(),
    lang: 'en',
    inGame: false, runActive: false, lastResult: null,
    openModal: null, modalOpener: null,
    raga: { melody: [], playing: false, timers: [] },
    ragaVisible: false,
    typing: '', konami: [],
    versionClicks: 0, versionTimer: null, themeTimer: null,
    sunTaps: 0,
    revealTimer: null, mirrorTimer: null,
    inited: false
  };
  state.lang = state.save.lang;

  /* ------------------------------------------------------------------ */
  /* i18n                                                                */
  /* ------------------------------------------------------------------ */
  function t(key, vars) {
    const path = String(key).split('.');
    let cur = I18N[state.lang];
    for (const p of path) cur = cur && cur[p];
    if (cur == null) { cur = I18N.en; for (const p of path) cur = cur && cur[p]; }
    if (typeof cur !== 'string') return key;
    if (vars) cur = cur.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return cur;
  }
  function loc(obj) { return obj ? (obj[state.lang] || obj.en || '') : ''; }

  function applyStaticI18n() {
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $$('[data-i18n-alt]').forEach((el) => { el.setAttribute('alt', t(el.getAttribute('data-i18n-alt'))); });
  }

  function refreshDynamicText() {
    // language buttons
    $$('.lang-switch [data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === state.lang));
    const langNow = $('#exploreLangNow'); if (langNow) langNow.textContent = LANG_SHORT[state.lang];
    const themeNow = $('#exploreThemeNow'); if (themeNow) themeNow.textContent = THEME_WORD[state.lang][document.documentElement.dataset.theme === 'day' ? 'day' : 'night'];
    // meta
    document.title = t('meta.title');
    const md = $('#metaDesc'); if (md) md.setAttribute('content', t('meta.desc'));
    // game bits
    applyGameHint();
    if (window.game && state.inGame && window.game.state !== 'idle') {
      window.game.lang = state.lang;
      try { window.game._updateChapterHud(); } catch (e) {}
    }
    // dynamic regions
    buildAtlasCards(); renderAtlas();
    buildSecretCards(); renderSecrets();
    buildRaga(); updateRagaStatus();
    renderTrails(); renderArchivist(); renderZenUi(); syncAudioUi();
    if (state.save.secrets.includes('chai')) { const cup = $('#chaiCup'); if (cup) cup.classList.add('poured'); }
  }

  function setLang(lang, opts) {
    opts = opts || {};
    if (!LANGS.includes(lang)) return;
    const changed = state.lang !== lang;
    state.lang = lang;
    state.save.lang = lang;
    document.documentElement.setAttribute('lang', lang === 'hi' ? 'hi' : 'en');
    document.documentElement.setAttribute('data-lang', lang);
    storeSave();
    applyStaticI18n();
    refreshDynamicText();
    if (changed && !opts.silent) {
      toast(t('toast.lang', { name: LANG_NAME[lang] }));
      sfx('select');
    }
  }
  function cycleLang() {
    const i = LANGS.indexOf(state.lang);
    setLang(LANGS[(i + 1) % LANGS.length]);
  }

  /* ------------------------------------------------------------------ */
  /* small helpers                                                       */
  /* ------------------------------------------------------------------ */
  function audio() { return window.audioEngine || null; }
  function sfx(name, opts) { const a = audio(); if (a) { try { a.sfx(name, opts || {}); } catch (e) {} } }
  function unlockAudio() {
    const a = audio(); if (!a) return;
    try { a.unlock(); } catch (e) {}
    document.body.classList.add('audio-ready');
    syncAudioUi();
  }
  function storeTracks() {
    const a = audio(); if (!a) return;
    state.save.tracks.wantMusic = !!a.want;
    state.save.tracks.musicVol = a.volMusic;
    state.save.tracks.sfxVol = a.volSfx;
    state.save.tracks.index = a.trackIndex;
    storeSave();
  }

  /* ------------------------------------------------------------------ */
  /* toasts                                                              */
  /* ------------------------------------------------------------------ */
  function toast(msg) {
    if (!msg) return;
    const stack = $('#toastStack'); if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    stack.appendChild(el);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => el.classList.add('out'), 3300);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3800);
  }

  /* ------------------------------------------------------------------ */
  /* theme                                                               */
  /* ------------------------------------------------------------------ */
  function setTheme(theme, opts) {
    opts = opts || {};
    theme = theme === 'day' ? 'day' : 'night';
    const root = document.documentElement;
    const changed = root.dataset.theme !== theme;
    if (changed) {
      root.classList.add('theme-anim');
      void root.offsetWidth; // commit transition rules before the palette flips
      if (state.themeTimer) clearTimeout(state.themeTimer);
      state.themeTimer = setTimeout(() => { root.classList.remove('theme-anim'); state.themeTimer = null; }, 900);
    }
    root.dataset.theme = theme;
    state.save.theme = theme; storeSave();
    const meta = $('#metaTheme'); if (meta) meta.setAttribute('content', theme === 'day' ? '#fdf2e2' : '#05060f');
    const now = $('#exploreThemeNow'); if (now) now.textContent = THEME_WORD[state.lang][theme];
    const btn = $('#themeToggle'); if (btn) btn.setAttribute('aria-pressed', theme === 'day' ? 'true' : 'false');
    const icon = $('.theme-ico', btn || document);
    if (window.game) window.game.setTheme(theme);
    if (changed) {
      if (!opts.silent) {
        toast(t(theme === 'day' ? 'toast.themeDay' : 'toast.themeNight'));
        sfx('whoosh');
        if (!opts.noRipple) themeRipple(theme);
        if (!REDUCED) fxBurst(opts.x != null ? opts.x : window.innerWidth - 80, opts.y != null ? opts.y : 40, 14, 0.7);
      }
      window.dispatchEvent(new CustomEvent('noor:theme', { detail: { theme } }));
    }
    return changed;
  }
  function toggleTheme(e) {
    const theme = document.documentElement.dataset.theme === 'day' ? 'night' : 'day';
    let x = window.innerWidth / 2, y = window.innerHeight / 2;
    if (e && e.clientX != null) { x = e.clientX; y = e.clientY; }
    else {
      const b = $('#themeToggle');
      if (b) { const r = b.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    }
    setTheme(theme, { x, y });
  }
  function themeRipple(theme) {
    if (REDUCED) return;
    const el = document.createElement('div');
    el.className = 'theme-ripple ' + theme;
    document.body.appendChild(el);
    if (el.animate) {
      const anim = el.animate([
        { opacity: 0.85, transform: 'scale(0.2)' },
        { opacity: 0, transform: 'scale(1)' }
      ], { duration: 900, easing: 'cubic-bezier(.22,.61,.36,1)' });
      anim.onfinish = () => el.remove();
      setTimeout(() => el.remove(), 1200);
    } else setTimeout(() => el.remove(), 400);
  }

  /* ------------------------------------------------------------------ */
  /* sound panel + audio UI                                              */
  /* ------------------------------------------------------------------ */
  function syncAudioUi() {
    const a = audio(); if (!a) return;
    const playing = !!(a.playing && a.want);
    const panel = $('#soundPanel'), toggle = $('#musicToggle'), playBtn = $('#playTrack');
    document.body.classList.toggle('music-on', playing);
    if (toggle) toggle.classList.toggle('playing', playing);
    if (toggle) toggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
    if (panel) panel.classList.toggle('playing', playing);
    if (playBtn) {
      playBtn.classList.toggle('is-playing', playing);
      playBtn.setAttribute('aria-label', playing ? t('sound.pause') : t('sound.play'));
    }
    const cfg = D.tracks[a.trackIndex] || D.tracks[0];
    const nameEl = $('#trackName'), subEl = $('#trackSub');
    if (nameEl) nameEl.textContent = loc(cfg.name);
    if (subEl) subEl.textContent = loc(cfg.sub);
    // sliders / outputs
    const setRange = (id, v) => { const el = $('#' + id); if (el && document.activeElement !== el) el.value = v; };
    setRange('musicVol', a.volMusic); setRange('pauseMusicVol', a.volMusic);
    setRange('sfxVol', a.volSfx); setRange('pauseSfxVol', a.volSfx);
    const mo = $('#musicVolOut'), so = $('#sfxVolOut');
    if (mo) mo.textContent = Math.round(a.volMusic * 100);
    if (so) so.textContent = Math.round(a.volSfx * 100);
  }

  function setPanelOpen(open) {
    const panel = $('#soundPanel'), toggle = $('#musicToggle'); if (!panel) return;
    panel.classList.toggle('open', !!open);
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function toggleSoundPanel() {
    const panel = $('#soundPanel'); if (!panel) return;
    const open = !panel.classList.contains('open');
    if (open) unlockAudio();
    setPanelOpen(open);
    sfx('click');
  }

  function setMusicVolume(v) {
    const a = audio(); v = clamp(Number(v) || 0, 0, 1);
    if (a) a.setMusicVolume(v);
    state.save.tracks.musicVol = v; storeSave(); syncAudioUi();
  }
  function setSfxVolume(v) {
    const a = audio(); v = clamp(Number(v) || 0, 0, 1);
    if (a) a.setSfxVolume(v);
    state.save.tracks.sfxVol = v; storeSave(); syncAudioUi();
  }
  function toggleMusic() {
    const a = audio(); if (!a) return;
    try { a.toggle(); } catch (e) {}
    storeTracks(); syncAudioUi();
  }
  function stepTrack(dir) {
    const a = audio(); if (!a) return;
    if (!a.ctx) unlockAudio();
    try { a.nextTrack(dir); } catch (e) {}
    storeTracks(); syncAudioUi();
    sfx('click');
  }

  function initAudio() {
    if (!window.NoorAudio) return;
    const a = new window.NoorAudio({
      wantMusic: state.save.tracks.wantMusic,
      musicVol: state.save.tracks.musicVol,
      sfxVol: state.save.tracks.sfxVol,
      track: state.save.tracks.index
    });
    a.onState = syncAudioUi;
    window.audioEngine = a;
    syncAudioUi();
  }

  /* ------------------------------------------------------------------ */
  /* sparkle / fx canvas                                                 */
  /* ------------------------------------------------------------------ */
  const fx = { canvas: null, ctx: null, parts: [], raf: null, w: 0, h: 0, dpr: 1 };
  const FX_NIGHT = ['#ffd166', '#7ff5e6', '#ff8a5b', '#9b8cff', '#ff6b8b', '#ffffff'];
  const FX_DAY = ['#e4582b', '#0d9488', '#be185d', '#e6961a', '#5b21b6', '#c2410c'];
  function fxColors() { return document.documentElement.dataset.theme === 'day' ? FX_DAY : FX_NIGHT; }

  function initFx() {
    fx.canvas = $('#fxCanvas'); if (!fx.canvas) return;
    fx.ctx = fx.canvas.getContext('2d');
    const size = () => {
      fx.dpr = Math.min(2, window.devicePixelRatio || 1);
      fx.w = window.innerWidth; fx.h = window.innerHeight;
      fx.canvas.width = Math.round(fx.w * fx.dpr); fx.canvas.height = Math.round(fx.h * fx.dpr);
      if (fx.ctx) fx.ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
    };
    size();
    window.addEventListener('resize', size);
    fx._size = size;
  }
  function fxBurst(x, y, count, power) {
    if (!fx.ctx) return;
    power = power || 1; count = count || 10;
    const cols = fxColors();
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = (70 + Math.random() * 330) * power;
      fx.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30 * power,
        life: 0.55 + Math.random() * 0.75, max: 1.3, size: (2 + Math.random() * 4.5) * Math.pow(power, 0.35),
        color: cols[Math.floor(Math.random() * cols.length)], spin: Math.random() * 6.28, star: i % 3 === 0
      });
    }
    if (fx.parts.length > 520) fx.parts.splice(0, fx.parts.length - 520);
    if (!fx.raf) { fx.last = performance.now(); fx.raf = requestAnimationFrame(fxLoop); }
  }
  function fxLoop(now) {
    fx.raf = null;
    if (!fx.ctx) return;
    let dt = (now - (fx.last || now)) / 1000; fx.last = now;
    if (!isFinite(dt) || dt <= 0) dt = 0.016; dt = Math.min(dt, 0.05);
    const ctx = fx.ctx;
    ctx.clearRect(0, 0, fx.w, fx.h);
    const night = document.documentElement.dataset.theme !== 'day';
    ctx.save();
    if (night) ctx.globalCompositeOperation = 'lighter';
    const arr = fx.parts;
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      p.life -= dt;
      if (p.life <= 0) { arr.splice(i, 1); continue; }
      p.vy += 240 * dt; p.vx *= Math.exp(-1.6 * dt); p.vy *= Math.exp(-0.6 * dt);
      p.x += p.vx * dt; p.y += p.vy * dt; p.spin += dt * 5;
      const a = clamp(p.life / 0.7, 0, 1), s = p.size * (0.5 + a * 0.8);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.star) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin);
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 === 0 ? s * 2.6 : s * 0.8, ang = (k / 8) * Math.PI * 2;
          const px = Math.cos(ang) * r, py = Math.sin(ang) * r;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    if (arr.length) fx.raf = requestAnimationFrame(fxLoop);
    else ctx.clearRect(0, 0, fx.w, fx.h);
  }

  /* ------------------------------------------------------------------ */
  /* secrets                                                             */
  /* ------------------------------------------------------------------ */
  function secretById(id) { return D.secrets.find((s) => s.id === id) || null; }
  function hasSecret(id) { return state.save.secrets.indexOf(id) !== -1; }
  function unlockedCount() { return D.constellations.filter((c) => c.req <= state.save.light).length; }

  function trailUnlocked(tr) { return !tr.unlock || hasSecret(tr.unlock); }
  function activeTrail() {
    return D.trails.find((tr) => tr.id === state.save.trail && trailUnlocked(tr)) || D.trails[0];
  }

  function applySecretEffects(id) {
    if (id === 'moksha') {
      state.save.zen = true; storeSave(); renderZenUi();
      setTimeout(() => toast(t('toast.zenOn')), 900);
    } else if (id === 'retro') {
      state.save.retro = true; storeSave(); applyRetro();
    }
  }

  function applyRetro() {
    const on = !!state.save.retro;
    document.documentElement.classList.toggle('retro', on);
    document.body.classList.toggle('retro', on);
  }
  function handleKonami() {
    if (!hasSecret('retro')) {
      discoverSecret('retro');
    } else {
      state.save.retro = !state.save.retro; storeSave(); applyRetro();
      toast(t(state.save.retro ? 'toast.retroOn' : 'toast.retroOff'));
      sfx('whoosh');
    }
  }
  function handleMoksha() {
    if (!hasSecret('moksha')) {
      discoverSecret('moksha');
    } else if (!state.save.zen) {
      state.save.zen = true; storeSave(); renderZenUi();
      toast(t('toast.zenOn')); sfx('select');
      fxBurst(window.innerWidth / 2, window.innerHeight * 0.4, 18, 0.8);
    } else {
      toast(t('toast.secretAgain'));
    }
  }

  function showReveal(sec) {
    const el = $('#secretReveal'); if (!el) return;
    const glyph = $('#srGlyph'), title = $('#srTitle'), desc = $('#srDesc');
    if (glyph) glyph.textContent = sec.glyph || '✦';
    if (title) title.textContent = loc(sec.title);
    if (desc) desc.textContent = loc(sec.desc);
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    document.body.classList.add('reveal-open');
    if (state.revealTimer) clearTimeout(state.revealTimer);
    state.revealTimer = setTimeout(hideReveal, 5600);
  }
  function hideReveal() {
    const el = $('#secretReveal'); if (el) el.classList.remove('show');
    document.body.classList.remove('reveal-open');
    if (state.revealTimer) { clearTimeout(state.revealTimer); state.revealTimer = null; }
  }

  function discoverSecret(id, opts) {
    opts = opts || {};
    const sec = secretById(id); if (!sec) return false;
    const isNew = !hasSecret(id);
    if (isNew) {
      state.save.secrets.push(id);
      storeSave();
      applySecretEffects(id);
      renderSecrets(); renderArchivist(); renderTrails(); renderZenUi();
    }
    const x = opts.x != null ? opts.x : window.innerWidth / 2;
    const y = opts.y != null ? opts.y : window.innerHeight * 0.42;
    fxBurst(x, y, isNew ? 36 : 12, isNew ? 1.05 : 0.6);
    sfx(isNew ? 'secret' : 'select');
    const quiet = opts.reveal === false;
    if (isNew) {
      if (quiet) toast(t('secret.foundToast', { name: loc(sec.title) }));
      else showReveal(sec);
    } else if (!opts.silent) {
      toast(t('toast.secretAgain'));
    }
    return isNew;
  }

  /* ------------------------------------------------------------------ */
  /* atlas                                                               */
  /* ------------------------------------------------------------------ */
  function constSvg(c) {
    let s = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g class="cs-lines">';
    (c.lines || []).forEach((ln) => {
      const p = c.pts[ln[0]], q = c.pts[ln[1]];
      if (p && q) s += '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"/>';
    });
    s += '</g><g class="cs-stars">';
    (c.pts || []).forEach((p, i) => { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i === 0 ? 3.2 : 2.4) + '"/>'; });
    s += '</g></svg>';
    return s;
  }

  function buildAtlasCards() {
    const grid = $('#constellationGrid'); if (!grid) return;
    grid.innerHTML = D.constellations.map((c, i) => {
      const lit = c.req <= state.save.light;
      return '<article class="const-card ' + (lit ? 'lit' : 'locked') + '" data-const="' + c.id + '" style="--i:' + i + '">' +
        '<div class="const-head"><span class="const-idx">' + pad2(i + 1) + '</span><span class="const-state">' + (lit ? '✦ ' + escapeHtml(t('atlas.awake')) : escapeHtml(t('atlas.sleeping'))) + '</span></div>' +
        '<div class="const-sigil">' + constSvg(c) + '</div>' +
        '<h3 class="const-name">' + escapeHtml(loc(c.name)) + '<small>' + escapeHtml(loc(c.sub)) + '</small></h3>' +
        '<p class="const-lore">' + escapeHtml(loc(c.lore)) + '</p>' +
        '<div class="const-req">' + (lit ? '✦ ' + escapeHtml(t('atlas.awake')) : escapeHtml(t('atlas.req', { n: fmt(c.req) }))) + '</div>' +
        '</article>';
    }).join('');
  }

  function renderAtlas(opts) {
    opts = opts || {};
    const list = D.constellations, light = state.save.light;
    let unlocked = 0, next = null;
    list.forEach((c) => { if (c.req <= light) unlocked++; else if (!next) next = c; });
    const totalEl = $('#atlasTotal'); if (totalEl) totalEl.textContent = fmt(light);
    const countEl = $('#atlasCount'); if (countEl) countEl.textContent = unlocked + ' / ' + list.length;
    const fill = $('#atlasFill'); if (fill) fill.style.width = clamp((light / list[list.length - 1].req) * 100, 0, 100) + '%';
    const bar = $('#atlasBar'); if (bar) { bar.setAttribute('aria-valuenow', String(unlocked)); bar.setAttribute('aria-valuemax', String(list.length)); }
    const nextEl = $('#atlasNext');
    if (nextEl) nextEl.textContent = next ? (loc(next.name) + ' · ' + fmt(next.req)) : t('atlas.complete');
    // card states (also freshly lit)
    $$('.const-card', $('#constellationGrid') || document).forEach((card) => {
      const c = list.find((x) => x.id === card.dataset.const); if (!c) return;
      const lit = c.req <= light;
      card.classList.toggle('lit', lit); card.classList.toggle('locked', !lit);
      const st = $('.const-state', card); if (st) st.textContent = lit ? '✦ ' + t('atlas.awake') : t('atlas.sleeping');
      const req = $('.const-req', card); if (req) req.textContent = lit ? '✦ ' + t('atlas.awake') : t('atlas.req', { n: fmt(c.req) });
      if (lit && opts.fresh && opts.fresh.indexOf(c.id) !== -1) {
        card.classList.remove('fresh'); void card.offsetWidth; card.classList.add('fresh');
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* secret chamber                                                      */
  /* ------------------------------------------------------------------ */
  function buildSecretCards() {
    const grid = $('#secretGrid'); if (!grid) return;
    grid.innerHTML = D.secrets.map((s, i) => {
      const found = hasSecret(s.id);
      return '<article class="myst-card ' + (found ? 'found' : 'sealed') + '" data-secret="' + s.id + '" style="--i:' + i + '">' +
        '<div class="myst-top"><span class="myst-glyph" aria-hidden="true">' + escapeHtml(s.glyph) + '</span><span class="myst-state">' + escapeHtml(found ? t('myst.found') : t('myst.sealed')) + '</span></div>' +
        '<h3 class="myst-title">' + escapeHtml(loc(s.title)) + '</h3>' +
        '<p class="myst-hint"><b>' + escapeHtml(t('myst.riddle')) + '</b>' + escapeHtml(loc(s.hint)) + '</p>' +
        '<p class="myst-desc">' + (found ? escapeHtml(loc(s.desc)) : '') + '</p>' +
        '</article>';
    }).join('');
  }

  function renderSecrets() {
    const total = D.secrets.length, found = state.save.secrets.length;
    const prog = $('#mystProgress'); if (prog) prog.textContent = t('myst.progress', { a: found, b: total });
    const fill = $('#mystFill'); if (fill) fill.style.width = (total ? (found / total) * 100 : 0) + '%';
    $$('.myst-card', $('#secretGrid') || document).forEach((card) => {
      const s = secretById(card.dataset.secret); if (!s) return;
      const isFound = hasSecret(s.id);
      card.classList.toggle('found', isFound); card.classList.toggle('sealed', !isFound);
      const st = $('.myst-state', card); if (st) st.textContent = isFound ? t('myst.found') : t('myst.sealed');
      const desc = $('.myst-desc', card); if (desc) desc.textContent = isFound ? loc(s.desc) : '';
    });
  }

  /* ------------------------------------------------------------------ */
  /* trails + archivist + zen                                            */
  /* ------------------------------------------------------------------ */
  function setTrail(id, opts) {
    opts = opts || {};
    const tr = D.trails.find((x) => x.id === id); if (!tr) return false;
    if (!trailUnlocked(tr)) {
      toast(t('toast.trailLocked')); sfx('click');
      return false;
    }
    const changed = state.save.trail !== id;
    state.save.trail = id; storeSave();
    renderTrails();
    if (changed && !opts.silent) { toast(t('toast.trailNow', { name: loc(tr.name) })); sfx('select'); }
    return true;
  }
  function cycleTrail() {
    const open = D.trails.filter(trailUnlocked);
    if (open.length <= 1) { toast(t('toast.trailNone')); sfx('click'); return; }
    const cur = activeTrail();
    const idx = open.findIndex((x) => x.id === cur.id);
    const next = open[(idx + 1) % open.length];
    state.save.trail = next.id; storeSave(); renderTrails();
    toast(t('toast.trailNow', { name: loc(next.name) })); sfx('select');
  }
  function renderTrails() {
    const tr = activeTrail();
    const now = $('#exploreTrailNow'); if (now) now.textContent = loc(tr.name);
    const swatch = $('#exploreTrailSwatch'); if (swatch) swatch.style.background = 'linear-gradient(90deg,' + tr.colors.join(',') + ')';
    const picker = $('#pauseTrails');
    if (picker) {
      picker.innerHTML = D.trails.map((x) => {
        const unlocked = trailUnlocked(x), active = tr.id === x.id;
        return '<button type="button" class="trail-opt ' + (active ? 'active' : '') + ' ' + (unlocked ? '' : 'locked') + '" data-trail="' + x.id + '" aria-pressed="' + (active ? 'true' : 'false') + '"' + (unlocked ? '' : ' aria-disabled="true"') + '>' +
          '<span class="trail-swatch" style="background:linear-gradient(90deg,' + x.colors.join(',') + ')"></span>' +
          '<span class="trail-name">' + escapeHtml(loc(x.name)) + '</span>' +
          (unlocked ? '' : '<svg class="trail-lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>') +
          '</button>';
      }).join('');
    }
  }

  function renderArchivist() {
    const set = (id, val) => { const el = $('#' + id); if (el) el.textContent = val; };
    set('archRuns', fmt(state.save.runs));
    set('archLight', fmt(state.save.light));
    set('archBest', fmt(state.save.best));
    set('archSecrets', state.save.secrets.length + ' / ' + D.secrets.length);
    set('archConst', unlockedCount() + ' / ' + D.constellations.length);
  }

  function renderZenUi() {
    const sw = $('#zenSwitch'); if (sw) { sw.classList.toggle('on', !!state.save.zen); sw.setAttribute('aria-checked', state.save.zen ? 'true' : 'false'); }
    const blk = $('#zenBlock'); if (blk) blk.classList.toggle('unlocked', hasSecret('moksha'));
  }

  /* ------------------------------------------------------------------ */
  /* raga lab                                                            */
  /* ------------------------------------------------------------------ */
  const RAGA_HUES = [42, 20, 350, 322, 276, 208, 168];
  function padCoords(i) {
    const a = (-90 + i * (360 / 7)) * Math.PI / 180;
    return { x: 50 + Math.cos(a) * 34.5, y: 50 + Math.sin(a) * 34.5 };
  }
  function buildRaga() {
    const wrap = $('#ragaPads'); if (!wrap) return;
    const names = D.swaras[state.lang] || D.swaras.en;
    wrap.innerHTML = names.map((nm, i) => {
      const c = padCoords(i);
      return '<button type="button" class="swara-pad" data-pad="' + i + '" style="--x:' + c.x.toFixed(2) + ';--y:' + c.y.toFixed(2) + ';--hue:' + RAGA_HUES[i] + '" aria-label="' + escapeHtml(t('raga.padAria', { swara: nm })) + '">' +
        '<span class="pad-core"><b>' + escapeHtml(nm) + '</b><small>' + (i + 1) + '</small></span></button>';
    }).join('');
  }
  function updateRagaStatus(custom) {
    const el = $('#ragaStatus'); if (!el) return;
    const n = state.raga.melody.length;
    if (custom) el.textContent = custom;
    else if (n === 0) el.textContent = t('raga.melodyEmpty');
    else el.textContent = t('raga.melodyCount', { n });
    el.classList.toggle('live', n > 0 || !!custom);
  }
  function drawMelody(activeIdx) {
    const mel = state.raga.melody;
    const poly = $('#ragaPoly'), dots = $('#ragaDots');
    if (poly) {
      poly.setAttribute('points', mel.map((n) => n.x.toFixed(1) + ',' + n.y.toFixed(1)).join(' '));
      poly.style.opacity = mel.length > 1 ? '1' : '0';
    }
    if (dots) {
      dots.innerHTML = mel.map((n, i) => {
        const cls = i === mel.length - 1 ? 'newest' : (activeIdx === i ? 'sing' : '');
        return '<circle class="raga-dot ' + cls + '" cx="' + n.x.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" r="' + (i === mel.length - 1 ? 1.25 : 0.95) + '"/>';
      }).join('');
    }
  }
  function flashPad(i) {
    const pads = $$('#ragaPads .swara-pad');
    const p = pads[i]; if (!p) return;
    p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit');
    setTimeout(() => p.classList.remove('hit'), 260);
  }
  function stopRagaPlayback() {
    state.raga.timers.forEach((id) => clearTimeout(id));
    state.raga.timers = []; state.raga.playing = false;
    const stage = $('#ragaStage'); if (stage) stage.classList.remove('playing');
    const btn = $('#ragaPlayBtn'); if (btn) btn.classList.remove('playing');
  }
  function ragaTap(i, opts) {
    opts = opts || {};
    if (i < 0 || i > 6) return;
    if (state.raga.playing) { stopRagaPlayback(); updateRagaStatus(); }
    const a = audio();
    if (a) { try { a.padNote(i, { vol: opts.vol || 0.21 }); } catch (e) {} }
    flashPad(i);
    const c = padCoords(i);
    state.raga.melody.push({ i, x: c.x, y: c.y });
    if (state.raga.melody.length > 16) state.raga.melody.shift();
    drawMelody();
    updateRagaStatus();
  }
  function playRaga() {
    const mel = state.raga.melody.slice();
    if (state.raga.playing) { stopRagaPlayback(); updateRagaStatus(); return; }
    if (!mel.length) {
      const stage = $('#ragaStage');
      if (stage) { stage.classList.remove('nudge'); void stage.offsetWidth; stage.classList.add('nudge'); }
      const el = $('#ragaStatus'); if (el) { el.textContent = t('raga.melodyEmpty'); el.classList.add('nudge'); setTimeout(() => el.classList.remove('nudge'), 500); }
      sfx('click');
      return;
    }
    stopRagaPlayback();
    state.raga.playing = true;
    const stage = $('#ragaStage'); if (stage) stage.classList.add('playing');
    const btn = $('#ragaPlayBtn'); if (btn) btn.classList.add('playing');
    updateRagaStatus(t('raga.nowPlaying'));
    const stepMs = 330;
    mel.forEach((n, idx) => {
      const id = setTimeout(() => {
        const a = audio(); if (a) { try { a.padNote(n.i, { vol: 0.24 }); } catch (e) {} }
        flashPad(n.i);
        // light up the currently sounding dot
        const dots = $$('#ragaDots .raga-dot');
        dots.forEach((d, k) => d.classList.toggle('sing', k === idx));
      }, idx * stepMs + 40);
      state.raga.timers.push(id);
    });
    const endId = setTimeout(() => {
      state.raga.playing = false; state.raga.timers = [];
      if (stage) stage.classList.remove('playing');
      if (btn) btn.classList.remove('playing');
      drawMelody();
      updateRagaStatus(t('raga.done'));
    }, mel.length * stepMs + 380);
    state.raga.timers.push(endId);
  }
  function autoRaga() {
    stopRagaPlayback();
    const len = 9 + Math.floor(Math.random() * 4);
    const mel = [];
    let cur = Math.floor(Math.random() * 3);
    let dir = 1;
    for (let k = 0; k < len; k++) {
      const c = padCoords(cur);
      mel.push({ i: cur, x: c.x, y: c.y });
      if (cur + dir > 6 || cur + dir < 2) dir = -dir;
      const step = Math.random() < 0.72 ? dir : -dir;
      cur = clamp(cur + step * (Math.random() < 0.3 ? 2 : 1), 0, 6);
      if (k === Math.floor(len / 2)) cur = clamp(cur + (Math.random() < 0.5 ? -1 : 1), 0, 6);
    }
    state.raga.melody = mel;
    drawMelody();
    updateRagaStatus();
    setTimeout(() => { if (state.raga.melody === mel) playRaga(); }, 220);
  }
  function clearRaga() {
    stopRagaPlayback();
    state.raga.melody = [];
    drawMelody();
    updateRagaStatus();
    sfx('click');
  }

  /* ------------------------------------------------------------------ */
  /* modals / drawer                                                     */
  /* ------------------------------------------------------------------ */
  function openModal(id, opener) {
    closeAllModals();
    const m = $('#' + id); if (!m) return;
    state.openModal = id;
    state.modalOpener = opener || document.activeElement;
    m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    sfx('open');
    const f = m.querySelector('.modal-x'); if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function closeAllModals() {
    if (!state.openModal) return;
    const m = $('#' + state.openModal); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }
    document.body.classList.remove('modal-open');
    state.openModal = null;
    const op = state.modalOpener; state.modalOpener = null;
    if (op && typeof op.focus === 'function' && document.contains(op)) { try { op.focus({ preventScroll: true }); } catch (e) {} }
    sfx('close');
  }

  function openDiya(e) {
    if (audio()) sfx('unlock');
    const chaiFound = hasSecret('chai');
    const q = $('#diyaQuote'); if (q) { q.textContent = t(chaiFound ? 'diya.chaiQuote' : 'diya.quote'); q.classList.remove('swap'); }
    const cup = $('#chaiCup'); if (cup) cup.classList.toggle('poured', chaiFound);
    const card = $('.diya-card'); if (card) card.classList.toggle('chai-poured', chaiFound);
    openModal('diyaModal', (e && e.currentTarget) || null);
    discoverSecret('diya', { reveal: false, x: (e && e.clientX) || window.innerWidth / 2, y: (e && e.clientY) || window.innerHeight * 0.8, silent: hasSecret('diya') });
  }

  function tapChai(e) {
    const cup = $('#chaiCup'), card = $('.diya-card'), q = $('#diyaQuote');
    if (cup) { cup.classList.remove('poured'); void cup.offsetWidth; cup.classList.add('poured'); }
    if (card) card.classList.add('chai-poured');
    if (q) { q.textContent = t('diya.chaiQuote'); q.classList.remove('swap'); void q.offsetWidth; q.classList.add('swap'); }
    const r = cup ? cup.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    if (hasSecret('chai')) {
      toast(t('toast.chaiAgain')); sfx('select');
      fxBurst(r.left + r.width / 2, r.top + r.height * 0.4, 10, 0.6);
    } else {
      discoverSecret('chai', { reveal: false, x: r.left + r.width / 2, y: r.top + r.height * 0.4, silent: false });
    }
  }

  function openArchivist(e) {
    renderArchivist();
    openModal('archivistModal', (e && e.currentTarget) || null);
    discoverSecret('archivist', { reveal: false, silent: true, x: (e && e.clientX) || window.innerWidth / 2, y: (e && e.clientY) || window.innerHeight - 40 });
  }
  function bindVersion() {
    const btn = $('#versionBtn'); if (!btn) return;
    btn.addEventListener('click', (e) => {
      state.versionClicks++;
      btn.classList.remove('knock'); void btn.offsetWidth; btn.classList.add('knock');
      sfx('click');
      if (state.versionTimer) clearTimeout(state.versionTimer);
      state.versionTimer = setTimeout(() => { state.versionClicks = 0; }, 1300);
      if (state.versionClicks >= 3) {
        state.versionClicks = 0; if (state.versionTimer) clearTimeout(state.versionTimer);
        openArchivist(e);
      }
    });
  }

  function openDrawer() {
    const d = $('#mobileDrawer'), b = $('#menuBtn'); if (!d) return;
    d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    if (b) b.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    const d = $('#mobileDrawer'), b = $('#menuBtn'); if (!d) return;
    if (!d.classList.contains('open')) return;
    d.classList.remove('open'); d.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    if (b) b.setAttribute('aria-expanded', 'false');
  }
  function toggleDrawer() { const d = $('#mobileDrawer'); if (d && d.classList.contains('open')) closeDrawer(); else openDrawer(); }

  /* ------------------------------------------------------------------ */
  /* game flow                                                           */
  /* ------------------------------------------------------------------ */
  function applyGameHint() {
    const hint = $('#gameHint'); if (!hint) return;
    hint.textContent = t(isTouchUi() ? 'game.hintTouch' : 'game.hintDesktop');
  }

  function startGame() {
    closeDrawer(); setPanelOpen(false); closeAllModals(); hideReveal();
    const g = window.game; if (!g) return;
    unlockAudio();
    state.inGame = true; state.runActive = true;
    const screen = $('#gameScreen');
    if (screen) { screen.classList.add('active'); screen.setAttribute('aria-hidden', 'false'); screen.classList.remove('mirror-realm'); }
    document.body.classList.add('game-open');
    const pm = $('#pauseModal'), om = $('#overModal');
    if (pm) { pm.classList.remove('active'); pm.setAttribute('aria-hidden', 'true'); }
    if (om) { om.classList.remove('active'); om.setAttribute('aria-hidden', 'true'); }
    if (state.mirrorTimer) { clearTimeout(state.mirrorTimer); state.mirrorTimer = null; }
    const a = audio(); if (a) { a.setInGame(true); a.setIntensity(0.5); }
    g.start({
      lang: state.lang, zen: !!state.save.zen, trail: activeTrail().id,
      prevLight: state.save.light, theme: state.save.theme
    });
  }

  /* called by NoorGame.start() once the run is live */
  function onGameStarted(g) {
    state.inGame = true; state.runActive = true;
    const screen = $('#gameScreen');
    if (screen && !screen.classList.contains('active')) { screen.classList.add('active'); screen.setAttribute('aria-hidden', 'false'); }
    document.body.classList.add('game-open');
    const hint = $('#gameHint');
    if (hint) { applyGameHint(); hint.classList.remove('fade'); void hint.offsetWidth; setTimeout(() => hint.classList.add('fade'), 9000); }
    renderTrails(); renderZenUi(); syncAudioUi();
    // keep Space/Enter from re-activating the page button that launched the run
    if (document.activeElement && typeof document.activeElement.blur === 'function') { try { document.activeElement.blur(); } catch (e) {} }
    g.lang = state.lang;
    g.setTheme(state.save.theme);
  }

  function handlePause(paused) {
    const pm = $('#pauseModal'); if (!pm) return;
    pm.classList.toggle('active', !!paused);
    pm.setAttribute('aria-hidden', paused ? 'false' : 'true');
    const a = audio();
    if (paused) {
      renderTrails(); renderZenUi(); syncAudioUi();
      if (a) { a.setInGame(false); a.setIntensity(0.3); }
      sfx('open');
      setTimeout(() => { const b = $('#resumeBtn'); if (b && pm.classList.contains('active')) { try { b.focus({ preventScroll: true }); } catch (e) {} } }, 90);
    } else {
      if (a) { a.setInGame(true); a.setIntensity(0.55); }
      if (document.activeElement && typeof document.activeElement.blur === 'function') { try { document.activeElement.blur(); } catch (e) {} }
      sfx('close');
    }
  }

  function showOverModal(res, isBest) {
    const set = (id, v) => { const el = $('#' + id); if (el) el.textContent = v; };
    set('overScore', fmt(res.score));
    set('overMotes', fmt(res.motes));
    set('overBanished', fmt(res.banished));
    set('overCombo', fmt(res.maxCombo));
    set('overTime', fmtTime(res.time));
    const best = $('#overBest'); if (best) best.style.display = isBest ? '' : 'none';
    const strip = $('#overUnlocked');
    const ids = Array.isArray(res.unlocked) ? res.unlocked : [];
    if (strip) {
      strip.innerHTML = ids.map((id) => {
        const c = D.constellations.find((x) => x.id === id); if (!c) return '';
        return '<span class="over-const"><i aria-hidden="true">✦</i>' + escapeHtml(loc(c.name)) + ' · ' + escapeHtml(loc(c.sub)) + '</span>';
      }).join('');
    }
    const nextEl = $('#overNext');
    if (nextEl) {
      const next = D.constellations.find((c) => c.req > state.save.light);
      nextEl.textContent = next ? t('over.nextStar', { n: fmt(next.req - state.save.light) }) : t('over.allAwake');
    }
    const om = $('#overModal');
    if (om) { om.classList.add('active'); om.setAttribute('aria-hidden', 'false'); }
    sfx('unlock');
    if (document.activeElement && typeof document.activeElement.blur === 'function') { try { document.activeElement.blur(); } catch (e) {} }
  }

  function endRun(res, showOver) {
    if (!res) return;
    state.lastResult = res;
    if (!state.runActive) { if (showOver) showOverModal(res, false); return; }
    state.runActive = false;
    const gained = Math.max(0, Math.round(res.score || 0));
    const prevBest = state.save.best;
    const isBest = gained > prevBest;
    state.save.runs += 1;
    state.save.best = Math.max(prevBest, gained);
    state.save.light += gained;
    storeSave();
    const a = audio(); if (a) { a.setInGame(false); a.setIntensity(0.2); }
    renderAtlas({ fresh: res.unlocked || [] });
    renderArchivist(); renderTrails();
    if (showOver) showOverModal(res, isBest);
  }

  function leaveGame(opts) {
    opts = opts || {};
    const g = window.game; if (!g) return;
    try { g.stop(); } catch (e) {}
    state.inGame = false; state.runActive = false;
    const screen = $('#gameScreen');
    if (screen) { screen.classList.remove('active', 'mirror-realm'); screen.setAttribute('aria-hidden', 'true'); }
    const pm = $('#pauseModal'), om = $('#overModal');
    if (pm) { pm.classList.remove('active'); pm.setAttribute('aria-hidden', 'true'); }
    if (om) { om.classList.remove('active'); om.setAttribute('aria-hidden', 'true'); }
    document.body.classList.remove('game-open');
    if (state.mirrorTimer) { clearTimeout(state.mirrorTimer); state.mirrorTimer = null; }
    hideReveal();
    const a = audio(); if (a) { a.setInGame(false); a.setIntensity(0.18); }
    if (opts.scroll !== false) {
      const atlas = $('#constellations');
      if (atlas) {
        try { atlas.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); } catch (e) {}
      }
    }
  }

  function restartRun() {
    // bank the run being abandoned mid-flight so no gathered light is ever lost
    const g = window.game;
    if (g && (g.state === 'playing' || g.state === 'paused')) {
      let res = null;
      try { res = g.finish(); } catch (e) {}
      if (res) endRun(res, false);
    }
    startGame();
  }

  function leaveFromPause() {
    const g = window.game; if (!g) return;
    let res = null;
    try { res = g.finish(); } catch (e) {}
    const gained = res ? Math.round(res.score) : 0;
    if (res) endRun(res, false);
    leaveGame({ scroll: true });
    if (gained > 0) toast(t('over.scoreLabel') + ' · +' + fmt(gained) + ' ✦');
  }

  function triggerMirror() {
    const screen = $('#gameScreen'); if (!screen) return;
    const on = !screen.classList.contains('mirror-realm');
    screen.classList.toggle('mirror-realm', on);
    if (state.mirrorTimer) { clearTimeout(state.mirrorTimer); state.mirrorTimer = null; }
    if (on) {
      state.mirrorTimer = setTimeout(() => { screen.classList.remove('mirror-realm'); state.mirrorTimer = null; }, 6000);
      if (!REDUCED) fxBurst(window.innerWidth / 2, window.innerHeight / 2, 22, 0.9);
      if (!hasSecret('aaina')) discoverSecret('aaina', { reveal: false, silent: true, x: window.innerWidth / 2, y: window.innerHeight * 0.35 });
      else { toast(t('secret.foundToast', { name: loc(secretById('aaina').title) })); sfx('secret'); }
    } else {
      sfx('close');
    }
  }

  function shareResult(btn) {
    const res = state.lastResult; if (!res) return;
    const url = location.href.split('#')[0];
    const text = t('over.shareText', {
      score: fmt(res.score), banished: res.banished, unlocked: (res.unlocked || []).length, url
    });
    const done = () => {
      toast(t('over.shareCopied'));
      if (btn) {
        const span = btn.querySelector('span'); if (span) { const old = t('over.share'); span.textContent = t('over.shareCopied'); setTimeout(() => { if (span.isConnected) span.textContent = t('over.share'); }, 2600); }
      }
      sfx('select');
    };
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done();
      } catch (e) { toast(text); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  /* ------------------------------------------------------------------ */
  /* hero interactions                                                   */
  /* ------------------------------------------------------------------ */
  function buildMandala() {
    const g = $('#mandalaPetals'); if (!g) return;
    let html = '';
    for (let i = 0; i < 24; i++) {
      const long = i % 2 === 0;
      const r1 = 174, r2 = long ? 250 : 226, wq = long ? 11.5 : 8.5;
      html += '<g class="petal ' + (long ? 'long' : 'short') + '" transform="rotate(' + (i * 15) + ' 300 300)">' +
        '<path d="M300 ' + (300 - r1) + ' Q ' + (300 - wq) + ' ' + (300 - (r1 + r2) / 2) + ' 300 ' + (300 - r2) + ' Q ' + (300 + wq) + ' ' + (300 - (r1 + r2) / 2) + ' 300 ' + (300 - r1) + ' Z"/>' +
        (long ? '<circle cx="300" cy="' + (300 - r2 - 9) + '" r="2"/>' : '') +
        '</g>';
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      html += '<circle class="mandala-dot" cx="' + (300 + Math.cos(a) * 160).toFixed(1) + '" cy="' + (300 + Math.sin(a) * 160).toFixed(1) + '" r="' + (i % 3 === 0 ? 2.6 : 1.5) + '"/>';
    }
    g.innerHTML = html;
  }

  function bindSun() {
    const sun = $('#sunGate'); if (!sun) return;
    sun.addEventListener('click', (e) => {
      if (hasSecret('sun')) { sun.classList.add('awake'); toast(t('toast.secretAgain')); sfx('select'); return; }
      state.sunTaps++;
      sun.classList.remove('tap'); void sun.offsetWidth; sun.classList.add('tap');
      sfx('collect', { streak: state.sunTaps * 2 });
      fxBurst(e.clientX, e.clientY, 6 + state.sunTaps, 0.55);
      if (state.sunTaps >= 7) {
        state.sunTaps = 0;
        sun.classList.add('awake');
        const b = sun.getBoundingClientRect();
        discoverSecret('sun', { x: b.left + b.width / 2, y: b.top + b.height / 2 });
      }
    });
  }

  function bindStar() {
    const star = $('#secretStar'); if (!star) return;
    star.addEventListener('click', (e) => {
      if (hasSecret('star')) { toast(t('toast.secretAgain')); sfx('select'); return; }
      star.classList.add('found');
      const r = star.getBoundingClientRect();
      discoverSecret('star', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    });
  }

  function bindHeroParallax() {
    if (REDUCED) return;
    const hero = $('#top'), emblem = $('#sunEmblem'); if (!hero || !emblem) return;
    let raf = null;
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const r = hero.getBoundingClientRect();
        const px = (e.clientX - r.left) / Math.max(1, r.width) - 0.5, py = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        emblem.style.setProperty('--px', px.toFixed(3));
        emblem.style.setProperty('--py', py.toFixed(3));
      });
    });
    hero.addEventListener('pointerleave', () => { emblem.style.setProperty('--px', '0'); emblem.style.setProperty('--py', '0'); });
  }

  /* ------------------------------------------------------------------ */
  /* hero cosmos canvas                                                  */
  /* ------------------------------------------------------------------ */
  function initCosmos() {
    const c = $('#cosmos'), hero = $('#top'); if (!c || !hero) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let w = 0, h = 0, dpr = 1, stars = [], dusts = [], meteors = [], raf = null, last = 0, clock = 0;
    let pmx = 0.5, pmy = 0.5, smx = 0.5, smy = 0.5, nextMeteor = 2.2, visible = true;

    const colors = () => {
      const day = document.documentElement.dataset.theme === 'day';
      return day
        ? { star: '146,85,45', a: [255, 138, 80], b: [24, 156, 150], c: [206, 92, 150], starA: 0.34, blob: 0.12, dust: [228, 88, 43] }
        : { star: '255,243,214', a: [255, 132, 72], b: [86, 222, 210], c: [132, 104, 255], starA: 0.9, blob: 0.2, dust: [255, 210, 122] };
    };

    function resize() {
      const r = hero.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      const count = Math.round(clamp((w * h) / 8200, 60, 200));
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random(), y: Math.random(),
          r: 0.45 + Math.random() * Math.random() * 1.9,
          ph: Math.random() * Math.PI * 2, sp: 0.35 + Math.random() * 1.5,
          d: 0.25 + Math.random() * 0.85, big: i % 13 === 0, tint: i % 5 === 0
        });
      }
      dusts = [];
      for (let i = 0; i < 22; i++) {
        dusts.push({
          x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 1.7,
          ph: Math.random() * Math.PI * 2, sp: 0.2 + Math.random() * 0.45,
          vy: 0.012 + Math.random() * 0.02, d: 0.35 + Math.random() * 0.7, kind: i % 3
        });
      }
      if (REDUCED) draw(0.016);
    }

    function draw(dt) {
      if (!w || !h) return;
      const day = document.documentElement.dataset.theme === 'day';
      const col = colors();
      clock += dt;
      smx += (pmx - smx) * Math.min(1, dt * 2.4);
      smy += (pmy - smy) * Math.min(1, dt * 2.4);
      const par = REDUCED ? 0 : 1;
      ctx.clearRect(0, 0, w, h);

      // soft aurora blobs
      const blobs = [
        { x: 0.2 + 0.05 * Math.sin(clock * 0.11), y: 0.3 + 0.04 * Math.cos(clock * 0.09), r: 0.52, c: col.a, a: col.blob },
        { x: 0.82 + 0.04 * Math.cos(clock * 0.08), y: 0.28 + 0.05 * Math.sin(clock * 0.1), r: 0.46, c: col.b, a: col.blob * 0.8 },
        { x: 0.62 + 0.05 * Math.sin(clock * 0.07 + 2), y: 0.82 + 0.04 * Math.cos(clock * 0.11), r: 0.55, c: col.c, a: col.blob * 0.85 }
      ];
      if (!day) ctx.globalCompositeOperation = 'lighter';
      blobs.forEach((b) => {
        const cx = b.x * w, cy = b.y * h, R = Math.max(w, h) * b.r;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, 'rgba(' + b.c[0] + ',' + b.c[1] + ',' + b.c[2] + ',' + b.a + ')');
        g.addColorStop(0.5, 'rgba(' + b.c[0] + ',' + b.c[1] + ',' + b.c[2] + ',' + (b.a * 0.35) + ')');
        g.addColorStop(1, 'rgba(' + b.c[0] + ',' + b.c[1] + ',' + b.c[2] + ',0)');
        ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      });
      ctx.globalCompositeOperation = 'source-over';

      // stars
      const px = (smx - 0.5) * par, py = (smy - 0.5) * par;
      for (const s of stars) {
        const tw = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(clock * s.sp + s.ph), 1.6);
        const sx = ((s.x + 1) % 1) * w - px * 46 * s.d + Math.sin(clock * 0.07 + s.ph) * 3 * par;
        const sy = ((s.y + 1) % 1) * h - py * 28 * s.d;
        ctx.globalAlpha = clamp(col.starA * (0.35 + 0.65 * tw) * (0.55 + 0.45 * s.d), 0, 1);
        ctx.fillStyle = s.tint ? 'rgba(' + col.b.join(',') + ',1)' : 'rgb(' + col.star + ')';
        if (s.big) {
          const l = s.r * 3.6 * (0.7 + 0.5 * tw);
          ctx.beginPath(); ctx.arc(sx, sy, s.r * 0.9, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha *= 0.55; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(sx - l, sy); ctx.lineTo(sx + l, sy); ctx.moveTo(sx, sy - l); ctx.lineTo(sx, sy + l); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // drifting dust motes
      for (const d of dusts) {
        const yy = (((d.y - clock * d.vy * (REDUCED ? 0 : 1)) % 1) + 1) % 1;
        const dx = d.x * w + Math.sin(clock * d.sp + d.ph) * 26 * par - px * 22 * d.d;
        const dy = yy * h - py * 12 * d.d;
        const al = (day ? 0.42 : 0.62) * (0.45 + 0.55 * Math.sin(clock * d.sp * 2.2 + d.ph));
        const dc = d.kind === 0 ? col.dust : (d.kind === 1 ? col.b : [255, 240, 230]);
        const g = ctx.createRadialGradient(dx, dy, 0, dx, dy, d.r * 7);
        g.addColorStop(0, 'rgba(' + dc.join(',') + ',' + Math.max(0, al).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + dc.join(',') + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dx, dy, d.r * 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,250,240,' + (Math.max(0, al) * 0.8).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(dx, dy, d.r * 0.55, 0, Math.PI * 2); ctx.fill();
      }

      // shooting stars
      if (!REDUCED) {
        nextMeteor -= dt;
        if (nextMeteor <= 0) {
          nextMeteor = 3.4 + Math.random() * 4.5;
          const startX = w * (0.12 + Math.random() * 0.6), startY = h * (0.04 + Math.random() * 0.28);
          const ang = (0.32 + Math.random() * 0.28) * Math.PI; // down-right-ish
          const speed = 520 + Math.random() * 260;
          meteors.push({ x: startX, y: startY, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, life: 0, max: 0.85, len: 0.07 + Math.random() * 0.04 });
        }
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt;
          if (m.life > m.max) { meteors.splice(i, 1); continue; }
          const f = Math.sin((m.life / m.max) * Math.PI);
          const tx = m.x - m.vx * m.len, ty = m.y - m.vy * m.len;
          const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
          const mc = day ? '255,255,255' : '255,246,222';
          g.addColorStop(0, 'rgba(' + mc + ',' + (0.95 * f).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(' + mc + ',0)');
          ctx.strokeStyle = g; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
          if (!day) ctx.globalCompositeOperation = 'lighter';
          ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = 'rgba(' + mc + ',' + (0.9 * f).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(m.x, m.y, 1.7, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      raf = null;
      if (!last) last = now;
      let dt = (now - last) / 1000; last = now;
      if (!isFinite(dt) || dt <= 0) dt = 0.016; dt = Math.min(dt, 0.05);
      if (visible && !document.hidden && !state.inGame) draw(dt);
      raf = requestAnimationFrame(loop);
    }

    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      pmx = e.clientX / Math.max(1, window.innerWidth); pmy = e.clientY / Math.max(1, window.innerHeight);
    }, { passive: true });

    let rz = null;
    window.addEventListener('resize', () => { if (rz) cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { rz = null; resize(); }); });
    window.addEventListener('noor:theme', () => { if (REDUCED) draw(0.016); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { entries.forEach((en) => { visible = en.isIntersecting; }); }, { threshold: 0.02 }).observe(hero);
    }
    resize();

    if (!REDUCED) {
      // wait for fonts/layout, then start
      requestAnimationFrame(() => { last = 0; raf = requestAnimationFrame(loop); });
    }
  }

  /* ------------------------------------------------------------------ */
  /* reveal-on-scroll                                                    */
  /* ------------------------------------------------------------------ */
  function initReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window) || REDUCED) { els.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------ */
  /* nav / scroll                                                        */
  /* ------------------------------------------------------------------ */
  function initNav() {
    const shell = $('#navShell');
    const links = $$('.nav-links a[href^="#"]');
    const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
    let ticking = false;
    const update = () => {
      ticking = false;
      if (shell) shell.classList.toggle('scrolled', window.scrollY > 24);
      let cur = '';
      sections.forEach((sec) => { const r = sec.getBoundingClientRect(); if (r.top <= window.innerHeight * 0.42) cur = '#' + sec.id; });
      links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === cur));
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------ */
  /* global input                                                        */
  /* ------------------------------------------------------------------ */
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  function konamiMatches() {
    if (state.konami.length < KONAMI.length) return false;
    const tail = state.konami.slice(-KONAMI.length).map((k) => String(k).toLowerCase());
    return KONAMI.every((k, i) => tail[i] === k);
  }

  function handleEscape() {
    const reveal = $('#secretReveal');
    if (reveal && reveal.classList.contains('show')) { hideReveal(); return; }
    if (state.openModal) { closeAllModals(); return; }
    const drawer = $('#mobileDrawer');
    if (drawer && drawer.classList.contains('open')) { closeDrawer(); return; }
    const panel = $('#soundPanel');
    if (panel && panel.classList.contains('open')) { setPanelOpen(false); return; }
    if (state.inGame && window.game) {
      if (window.game.state === 'over') { leaveGame({ scroll: true }); }
      // playing / paused: NoorGame owns Escape (pause/resume)
    }
  }

  function onKeyDown(e) {
    const tgt = e.target;
    const typing = tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable);
    if (e.key === 'Escape') { handleEscape(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    // NOTE: no single-letter global shortcut before the typed-word buffer below,
    // otherwise words like MOKSHA could never be completed (the "M" would be swallowed).
    // konami
    state.konami.push(k);
    if (state.konami.length > 12) state.konami.shift();
    if (konamiMatches()) { state.konami = []; handleKonami(); return; }
    // raga digits (when the lab is on screen and not inside the game)
    if (!state.inGame && !e.repeat && /^[1-7]$/.test(k) && state.ragaVisible && !state.openModal) {
      ragaTap(parseInt(k, 10) - 1, { user: true });
      return;
    }
    // typed words while on the page
    if (!state.inGame && !e.repeat && /^[a-zA-Z]$/.test(k)) {
      state.typing = (state.typing + k.toUpperCase()).slice(-12);
      if (state.typing.endsWith('NOOR')) { state.typing = ''; discoverSecret('naam'); }
      else if (state.typing.endsWith('MOKSHA')) { state.typing = ''; handleMoksha(); }
    }
  }

  /* ------------------------------------------------------------------ */
  /* wiring                                                              */
  /* ------------------------------------------------------------------ */
  function bindUI() {
    // language buttons
    document.addEventListener('click', (e) => {
      const lb = e.target.closest && e.target.closest('[data-lang]');
      if (lb && lb.closest('.lang-switch')) { setLang(lb.dataset.lang); return; }
      const trailBtn = e.target.closest && e.target.closest('[data-trail]');
      if (trailBtn) { setTrail(trailBtn.dataset.trail); return; }
      const pad = e.target.closest && e.target.closest('[data-pad]');
      if (pad) { ragaTap(parseInt(pad.dataset.pad, 10), { user: true }); return; }
    });

    // play buttons
    $$('[data-action="play"]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); startGame(); }));

    // explore actions
    $$('[data-explore-action]').forEach((b) => b.addEventListener('click', () => {
      const act = b.dataset.exploreAction;
      sfx('click');
      if (act === 'play') startGame();
      else if (act === 'atlas') scrollToId('constellations');
      else if (act === 'raga') scrollToId('raga');
      else if (act === 'secrets') scrollToId('mysteries');
      else if (act === 'lang') cycleLang();
      else if (act === 'theme') toggleTheme();
      else if (act === 'trails') cycleTrail();
      else if (act === 'sound') { unlockAudio(); setPanelOpen(true); }
    }));

    // theme
    $$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', (e) => toggleTheme(e)));

    // sound panel
    const musicToggle = $('#musicToggle');
    if (musicToggle) musicToggle.addEventListener('click', (e) => { e.stopPropagation(); toggleSoundPanel(); });
    const playTrack = $('#playTrack'); if (playTrack) playTrack.addEventListener('click', () => { unlockAudio(); toggleMusic(); });
    const prevTrack = $('#prevTrack'); if (prevTrack) prevTrack.addEventListener('click', () => { unlockAudio(); stepTrack(-1); });
    const nextTrack = $('#nextTrack'); if (nextTrack) nextTrack.addEventListener('click', () => { unlockAudio(); stepTrack(1); });
    const musicVol = $('#musicVol'); if (musicVol) musicVol.addEventListener('input', () => setMusicVolume(musicVol.value));
    const sfxVol = $('#sfxVol'); if (sfxVol) sfxVol.addEventListener('input', () => setSfxVolume(sfxVol.value));
    const pMusic = $('#pauseMusicVol'); if (pMusic) pMusic.addEventListener('input', () => setMusicVolume(pMusic.value));
    const pSfx = $('#pauseSfxVol'); if (pSfx) pSfx.addEventListener('input', () => setSfxVolume(pSfx.value));
    document.addEventListener('pointerdown', (e) => {
      const panel = $('#soundPanel'); if (!panel || !panel.classList.contains('open')) return;
      if (panel.contains(e.target) || (musicToggle && musicToggle.contains(e.target))) return;
      setPanelOpen(false);
    }, true);

    // mobile drawer
    const menuBtn = $('#menuBtn'); if (menuBtn) menuBtn.addEventListener('click', toggleDrawer);
    const drawer = $('#mobileDrawer');
    if (drawer) drawer.addEventListener('click', (e) => {
      if (e.target === drawer || (e.target.closest && e.target.closest('a, button'))) closeDrawer();
    });

    // modals
    $$('.modal-layer').forEach((layer) => {
      layer.addEventListener('click', (e) => {
        if (e.target === layer || (e.target.closest && e.target.closest('[data-close]'))) closeAllModals();
      });
      layer.setAttribute('aria-hidden', 'true');
    });
    const diya = $('#footerDiya'); if (diya) diya.addEventListener('click', (e) => openDiya(e));
    const cup = $('#chaiCup'); if (cup) cup.addEventListener('click', (e) => { e.stopPropagation(); tapChai(e); });
    bindVersion();

    // secret reveal dismiss
    const reveal = $('#secretReveal'); if (reveal) reveal.addEventListener('click', hideReveal);

    // sun + star
    bindSun(); bindStar();

    // raga controls
    const ragaPlay = $('#ragaPlayBtn'); if (ragaPlay) ragaPlay.addEventListener('click', playRaga);
    const ragaAuto = $('#ragaAutoBtn'); if (ragaAuto) ragaAuto.addEventListener('click', () => { sfx('click'); autoRaga(); });
    const ragaClear = $('#ragaClearBtn'); if (ragaClear) ragaClear.addEventListener('click', clearRaga);
    if ('IntersectionObserver' in window) {
      const ragaSec = $('#raga');
      if (ragaSec) new IntersectionObserver((entries) => { entries.forEach((en) => { state.ragaVisible = en.isIntersecting; }); }, { threshold: 0.18 }).observe(ragaSec);
    }

    // pause modal controls
    const resumeBtn = $('#resumeBtn'); if (resumeBtn) resumeBtn.addEventListener('click', () => { const g = window.game; if (g) g.togglePause(false); });
    const restartBtn = $('#restartBtn'); if (restartBtn) restartBtn.addEventListener('click', restartRun);
    const leaveBtn = $('#leaveBtn'); if (leaveBtn) leaveBtn.addEventListener('click', leaveFromPause);
    const zenSwitch = $('#zenSwitch'); if (zenSwitch) zenSwitch.addEventListener('click', () => {
      state.save.zen = !state.save.zen; storeSave(); renderZenUi();
      toast(t(state.save.zen ? 'toast.zenOn' : 'toast.zenOff')); sfx('select');
    });

    // over modal controls
    const riseAgain = $('#riseAgainBtn'); if (riseAgain) riseAgain.addEventListener('click', restartRun);
    const overHome = $('#overHomeBtn'); if (overHome) overHome.addEventListener('click', () => leaveGame({ scroll: true }));
    const shareBtn = $('#shareBtn'); if (shareBtn) shareBtn.addEventListener('click', () => shareResult(shareBtn));

    // card glow follows the pointer across the Observatory bento
    $$('.ex-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (((e.clientX - r.left) / Math.max(1, r.width)) * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (((e.clientY - r.top) / Math.max(1, r.height)) * 100).toFixed(1) + '%');
      });
    });

    // click sparkles everywhere
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
      fxBurst(e.clientX, e.clientY, 4, 0.38);
    }, { passive: true });

    // visibility -> pause game
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && window.game && window.game.state === 'playing') { try { window.game.togglePause(true); } catch (e) {} }
    });

    // first gesture wakes audio
    const wakeAudio = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', wakeAudio);
      window.removeEventListener('keydown', wakeAudio);
    };
    window.addEventListener('pointerdown', wakeAudio, { passive: true });
    window.addEventListener('keydown', wakeAudio);

    window.addEventListener('keydown', onKeyDown);

    // keep touch hint honest
    window.addEventListener('resize', () => { if (state.inGame) applyGameHint(); });
  }

  function scrollToId(id) {
    const el = $('#' + id); if (!el) return;
    try { el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); }
  }

  /* ------------------------------------------------------------------ */
  /* boot                                                                */
  /* ------------------------------------------------------------------ */
  function initGame() {
    const canvas = $('#gameCanvas'); if (!canvas || !window.NoorGame) return;
    let g;
    try { g = new window.NoorGame(canvas); } catch (e) { console.error('Noor: failed to create game', e); return; }
    window.game = g;
    window.__game = g;
    const pm = $('#pauseModal'), om = $('#overModal');
    if (pm) pm.setAttribute('aria-hidden', 'true');
    if (om) om.setAttribute('aria-hidden', 'true');

    g.on('gameover', (res) => endRun(res, true));
    g.on('pause', (paused) => handlePause(paused));
    g.on('secret', (id) => {
      const had = hasSecret(id);
      discoverSecret(id, { reveal: false, silent: true, x: window.innerWidth / 2, y: window.innerHeight * 0.32 });
      if (had) {
        const sec = secretById(id);
        if (sec) toast(t('secret.foundToast', { name: loc(sec.title) }));
        sfx('select');
      }
    });
    g.on('constellation', (c) => { fxBurst(window.innerWidth / 2, window.innerHeight * 0.28, 20, 0.85); });
    g.on('mirror', () => triggerMirror());
    g.on('powerup', (kind) => {
      if (REDUCED) return;
      const screen = $('#gameScreen');
      if (screen) { const cls = kind === 'surya' ? 'pw-surya' : 'pw-chandra'; screen.classList.remove(cls); void screen.offsetWidth; screen.classList.add(cls); setTimeout(() => screen.classList.remove(cls), 700); }
    });
  }

  function boot() {
    // reflect stored theme/lang on the root before anything paints
    document.documentElement.dataset.theme = state.save.theme;
    document.documentElement.dataset.lang = state.lang;
    document.documentElement.setAttribute('lang', state.lang === 'hi' ? 'hi' : 'en');
    if (state.save.retro) applyRetro();

    initAudio();
    initFx();
    buildMandala();
    initGame();
    buildUI();
    bindUI();
    applyStaticI18n();
    refreshDynamicText();
    setTheme(state.save.theme, { silent: true });
    applyRetro();
    initCosmos();
    initNav();
    initReveal();
    bindHeroParallax();
    state.inited = true;
  }

  function buildUI() {
    // build dynamic pieces that don't depend on data changes
    buildAtlasCards(); renderAtlas();
    buildSecretCards(); renderSecrets();
    buildRaga(); updateRagaStatus();
    renderTrails(); renderArchivist(); renderZenUi();
  }

  /* Public surface used by NoorGame + tests */
  window.NoorApp = {
    t: t,
    loc: loc,
    unlockAudio: unlockAudio,
    onGameStarted: onGameStarted,
    startGame: startGame,
    setLang: setLang,
    setTheme: setTheme,
    discoverSecret: discoverSecret,
    hasSecret: hasSecret,
    getState: function () { return state; },
    getSave: function () { return state.save; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
