<div align="center">

# NOOR · नूर
### The Last Light — a handcrafted cosmic arcade fable

**▶ Play it live → [ajeet-iitk.github.io/Noor](https://ajeet-iitk.github.io/Noor/)**

[![NOOR — The Last Light](screenshots/hero-night.webp)](https://ajeet-iitk.github.io/Noor/)

*One page. Zero game engines. Zero build step. Zero audio files. Just math, light and a little stubborn hope.*

</div>

---

> **The Hush has swallowed every star.** You are one small spark with one luminous trick: a **Bloom** that turns darkness into music. Glide, gather starlight, and wake the twelve lost constellations before the night forgets how to end.

**NOOR** is a complete, playable browser game *and* the world around it — an interactive homepage, a playable raga synth, a constellation atlas, a day/night sky, three languages, generative background music, and twelve hidden doors to find.

---

## ✦ What's inside

| | |
|---|---|
| **🎮 A real arcade survival game** | Canvas 2D, 60fps, no engine. Move with mouse, WASD/arrows or touch. Release a *Bloom* pulse to banish shadows and bank *Light* toward the Star Atlas. |
| **🌌 Twelve lost constellations** | Every run adds to a shared pool of Cosmic Light. 12 hand-drawn constellations wake at 400 → 21,000 Light, each with its own poem. |
| **🎵 Music that never repeats** | Three generative Web Audio tracks — *Raag Noor*, *The Hush*, *First Light* — scheduled note-by-note from Indian scales, with a floating sound panel, play/pause, next track and volume sliders. |
| **🎹 Raga Lab** | Seven swara orbs on a cosmic circle. Tap or press keys 1–7 to play plucks and draw the melody in light; chain up to 16 notes and replay your own raag. |
| **🌗 Day / Night** | Midnight indigo ↔ dawn-paper. Smooth, animated theme cross-fade across the whole site (and the game palette changes with it). |
| **🗣️ Three voices** | **English**, **हिंदी**, and **Hinglish** (Gen-Z) — the entire interface, game HUD, pause/over modals, constellation poems and riddles are translated and re-laid out for each. |
| **🚪 Twelve mysteries** | Riddles hidden in the sky, in the game, in the footer and in the words you type. Solve one and it reveals itself — and usually unlocks a trail or a room. |
| **📱 Handheld-friendly** | Thoughtful layouts for tablet and phone, on-screen Bloom orb, a slide-in drawer, thumb-friendly pause controls and safe-area padding. |
| **♿ Considerate** | Keyboard shortcuts, focus styles, ARIA labels, semantic landmarks, and a `prefers-reduced-motion` mode that calms the motion. |

---

## 🕹️ How to play

| Action | Mouse / Touch | Keyboard |
|---|---|---|
| **Glide** | Move the mouse, or drag a finger | `W A S D` / arrow keys |
| **Bloom** (banish shadows) | Click / tap anywhere, or press the glowing **BLOOM** orb | `Space` |
| **Pause** | Tap the pause button | `Esc` or `P` |

**The short version**

1. **Glide** — your spark follows you with a little momentum. Move gently.
2. **Gather** — soak up white *Kiran* motes to refill Prana (the Bloom meter) and grow your score. Golden **Surya** and silver **Chandra** are rare gifts; a red *Hearth* mote restores a flame.
3. **Bloom** — a ring of light expands around you. Any shadow it touches is banished for points. Blooming 3+ shadows in one pulse triggers a slow-motion **Resonance**. Blooming **five or more at once** is one of the twelve mysteries.
4. **Rise** — every third chapter, something enormous crawls out of the dark: a **Hush Titan**. Bloom it until it forgets its own name.

A run lasts as long as you do. You have three flames, Bloom costs Prana, and your score is banked as Light even if you leave mid-run. The **Zen Garden** switch in the pause menu turns off shadows and damage for a gentler run that still counts toward the Atlas.

### Screenshots of a run

![Gameplay — a live Bloom in a chapter-one run](screenshots/gameplay.webp)

| | |
|---|---|
| ![A radiant Surya pickup and constellation awakening mid-run](screenshots/game-action.webp) | ![Pause menu with trail picker, sound sliders and Zen Garden](screenshots/game-pause.webp) |
| *Surya! — a radiant pickup, a chain of +points and a new constellation waking.* | *Pause: trail of light picker, music & SFX sliders, Zen Garden.* |

![The run-end card: Light gathered, motes, shadows banished, constellations awakened](screenshots/game-over.webp)

---

## 🌠 The Star Atlas

Light is permanent. It lives in your browser's `localStorage` (key `noor.save.v1`) and pools across every run. Wake all twelve and *the night has no room left for the Hush.*

| # | Constellation | Meaning | Light needed |
|---|---|---|---:|
| 01 | **Bindu** | The Seed | 400 |
| 02 | **Kiran** | The First Ray | 1,000 |
| 03 | **Nadi** | River of Stars | 1,800 |
| 04 | **Hansa** | The Silver Swan | 2,800 |
| 05 | **Kamal** | The Lotus | 4,000 |
| 06 | **Mayur** | The Dancing Peacock | 5,500 |
| 07 | **Vayu** | The Wind Chaser | 7,200 |
| 08 | **Saptarishi** | The Seven Sages | 9,200 |
| 09 | **Shesha** | The Endless Coil | 11,500 |
| 10 | **Garuda** | Wings of Dawn | 14,000 |
| 11 | **Kaal** | The Wheel of Time | 17,000 |
| 12 | **Noor** | The Infinite Light | 21,000 |

Each card has a hand-plotted star diagram, a name in three languages and a one-line poem. Waking one mid-run lights a banner in the game.

---

## 🚪 Twelve doors with no handles

The **Mysteries** section lists twelve real, solvable secrets — no fake buttons, no console tricks. Each card shows a sealed riddle; once found, the door swings open for good. A few rewards:

- **4 hidden light trails** for your spark in-game — *Ember* (default), *Aurora*, *Solar* and *Void* — chosen from the pause menu.
- A **retro CRT sky** for those who remember 1987.
- A **Diya room** with chai, a rotating quote and a tiny lamp that asks for nothing.
- The **Archivist's room** behind the version number.
- **Aaina**, a mirrored realm that flips the whole game for six seconds.
- **Shatabdi** and **Supernova** — two feats of light that only the patient (or the fearless) will land.
- **Zen Garden**, unlocked by a six-letter word for liberation.

<details>
<summary><strong>Peek at three riddles (spoilers kept vague)</strong></summary>

- *The Word of Power* — four letters, the name of this very world. Type it anywhere outside an input box.
- *The Humble Diya* — scroll to the very bottom. A small lamp is burning there for you.
- *The Quiet Door* — liberation, in six letters. Type it on the page and the Garden answers.

The other nine are for you to find on the site. Every riddle is solvable in the browser, with no tools beyond the page itself.
</details>

---

## 🌗 A world in two skies, three voices

| Night — *the Hush* | Day — *dawn paper* |
|---|---|
| ![Homepage at night](screenshots/hero-night.webp) | ![Homepage in day mode](screenshots/hero-day.webp) |

The theme switch (sun/moon button in the navbar, or the card in Explore) doesn't just swap colours — it cross-fades every gradient, shadow, starfield, mandala petal and glyph for about a second, and the game's palette follows you into your next run.

| | |
|---|---|
| ![Explore section at night](screenshots/explore-night.webp) | ![Explore section in day mode](screenshots/explore-day.webp) |

### Three voices, one sky

Switch languages any time from the navbar (EN · हिं · Hing).

| Language | Hero headline | Flavour |
|---|---|---|
| **English** | *Become the last light in the universe.* | Poetic and spare. |
| **हिंदी** | *ब्रह्मांड की आख़िरी रोशनी बन जाओ।* | Devanagari typography with Rozha One & Tiro Devanagari Hindi, re-tuned spacing and line-heights. |
| **Hinglish** | *Universe ki last light ban ja.* | Gen-Z Hinglish — the way you actually text your friends at 2 a.m. |

Every label, riddle, constellation poem, game banner, toast and modal title follows the language live, without a reload.

---

## 🎨 Explore the universe

The **Explore** section is a bento of eight rooms that all lead somewhere real:

1. **The Endless Night** — jump straight into a run.
2. **The Star Atlas** — your constellations and the road to all twelve.
3. **Raga Lab** — the playable synth.
4. **Turn the sky** — toggle day/night with a single tap.
5. **Hidden Mysteries** — the twelve doors.
6. **Trail of Light** — unlockable trails, picked in the pause menu.
7. **Three voices** — cycle English → हिंदी → Hinglish.
8. **Sound panel** — open music controls from anywhere.

Each card reacts to your pointer with a soft light that follows the cursor.

| | |
|---|---|
| ![The Constellation Atlas at night](screenshots/atlas-night.webp) | ![Raga Lab — a played raag drawn in light](screenshots/raga-night.webp) |
| *The Star Atlas: Cosmic Light bar, next star, twelve cards.* | *Raga Lab: seven swara orbs, a melody traced as glowing lines.* |

![The mystery chamber in day mode](screenshots/mysteries-day.webp)

### Raga Lab

Seven **swaras** — Sa, Re, Ga, Ma, Pa, Dha, Ni — sit on a cosmic wheel. Click or tap an orb (or press keys `1`–`7`) to hear a plucked note and draw a line between the notes. Chain up to sixteen notes, press **Play my raag** to hear your melody performed back, **Surprise me** to borrow a random phrase, or **Clear melody** to begin again. It uses the same Web Audio synthesis engine as the soundtrack, so it sounds like it belongs to the same sky.

---

## 📱 On your phone

<div align="center">
<img src="screenshots/mobile-hero.webp" width="270" alt="NOOR homepage on a phone">
&nbsp;&nbsp;&nbsp;
<img src="screenshots/mobile-gameplay.webp" width="270" alt="NOOR gameplay on a phone with touch Bloom orb">
</div>

- A compact floating navbar that becomes a glass pill with a slide-in drawer.
- Big touch targets, an on-screen **BLOOM** orb, and a game area that fills the screen.
- Fluid type, safe-area padding, and layouts verified from **320px** up to ultrawide with no horizontal scroll.
- Music starts on your first tap or key press (as browsers require) — the sound button in the navbar and the in-game pause menu both carry full controls.

---

## ⚙️ Under the hood

```
index.html          one page: hero, rhythm guide, explore bento, atlas, Raga Lab, mysteries, CTA, footer
css/                11 hand-written stylesheets (no framework)
  base · nav · hero · rhythm · explore · atlas-raga · mysteries-footer
  overlays · game-hud · game-modals · responsive
js/
  data.js           constellations, chapters, trails, swaras, songs, 12 riddles — in en / hi / hing
  i18n.js           DOM translation, language metadata, number formatting
  audio.js          generative music + synthesized SFX (Web Audio API)
  game.js           game loop, spawning, Bloom physics, bosses, scoring, secrets
  game-render.js    Canvas 2D renderer: glow sprites, constellation enemies, rulers, particles
  app.js            UI engine: theme, language, menu, forms, Raga Lab, reveal overlays, persistence
screenshots/        images used on this page and as the social cover
favicon.svg         a tiny sun with a face
```

- **No runtime dependencies, no bundler, no `npm install`.** Open `index.html` and it runs.
- **Canvas 2D** for the game and the hero starfield — sprites are generated procedurally at runtime as cached glowing gradients.
- **Web Audio API** for everything you hear: an Indian-scale sequencer with plucks, drones, bells and soft percussion, plus a small synth for pickups, blooms, UI clicks and unlock chimes. There are no audio files.
- **CSS custom properties + `data-theme` / `data-lang`** drive the day/night palettes and typography.
- **`localStorage`** (key `noor.save.v1`) remembers your theme, language, Cosmic Light, best run, trails, found mysteries, Zen Garden preference and music volume.
- **Accessibility**: semantic landmarks, focus-visible rings, ARIA labels/dialogs, keyboard shortcuts, and a `prefers-reduced-motion` fallback.

### Run it locally

```bash
git clone https://github.com/Ajeet-iitk/Noor.git
cd Noor
# any static server works, e.g.
python -m http.server 8080
# then open http://localhost:8080
```

Opening `index.html` directly from disk also works; a local server is just nicer for sharing.

### Deploying

The site is plain static files, so it is published with **GitHub Pages** from the `main` branch (root). Push a change to `main` and it goes live at **[ajeet-iitk.github.io/Noor](https://ajeet-iitk.github.io/Noor/)** within a minute or so.

---

## 🖋️ Credits

- **Design, code, words & music** — [Ajeet](https://github.com/Ajeet-iitk)
- **Typefaces** — *Fraunces*, *Outfit*, *Rozha One* and *Tiro Devanagari Hindi* via Google Fonts (SIL Open Font License)
- **Everything else** — hand-written in HTML, CSS and JavaScript. No game engine, no sprites, no samples.

<div align="center">

*Built with math, light and a little stubborn hope.*
**✦ Play NOOR → [ajeet-iitk.github.io/Noor](https://ajeet-iitk.github.io/Noor/) ✦**

</div>
