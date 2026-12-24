(() => {
  const baseConfig = window.LILY_CARE_CONFIG || {};
  const store = window.AtelierStore || null;

  // Register offline-first PWA Service Worker (graceful no-op on file:// or unsupported browsers)
  if ("serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  // Production Toast Notification Engine
  const appToastEl = document.getElementById("app-toast");
  let toastTimer = null;
  function showToast(msg, durationMs = 2600) {
    if (!appToastEl || !msg) return;
    if (toastTimer) window.clearTimeout(toastTimer);
    appToastEl.textContent = msg;
    appToastEl.hidden = false;
    window.requestAnimationFrame(() => appToastEl.classList.add("is-show"));
    toastTimer = window.setTimeout(() => {
      appToastEl.classList.remove("is-show");
      window.setTimeout(() => {
        if (!appToastEl.classList.contains("is-show")) appToastEl.hidden = true;
      }, 300);
    }, durationMs);
  }

  function loadEffectiveConfig() {
    const cfg = { ...baseConfig };
    const saved = store?.getState()?.senderOverrides || null;
    if (saved && typeof saved === "object") {
      if (saved.herName) cfg.herName = saved.herName;
      if (saved.senderName) cfg.senderName = saved.senderName;
      if (saved.whatsappNumber !== undefined) cfg.whatsappNumber = saved.whatsappNumber;
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("nama")) cfg.herName = params.get("nama").trim().slice(0, 40);
    if (params.get("dari")) cfg.senderName = params.get("dari").trim().slice(0, 40);
    if (params.get("wa")) cfg.whatsappNumber = params.get("wa").replace(/\D/g, "").slice(0, 20);
    return cfg;
  }

  let config = loadEffectiveConfig();

  function gentleVibrate(pattern) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore
      }
    }
  }

  // =========================================================================
  // 1. Cozy Atelier Audio Engine (Soft Rain + Music Box + Wheel Ticks)
  // =========================================================================
  let audioCtx = null;
  let masterGain = null;
  let ambientRunning = false;
  let ambientNodes = [];
  let melodyTimer = null;
  let soundEnabled = false;
  let songAudio = null;

  const PENTATONIC = [440, 493.88, 587.33, 659.25, 783.99, 880];
  let noteIdx = 0;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.85, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function playChime(freq = null, dur = 1.15, vol = 0.036) {
    if (!soundEnabled) return;
    try {
      const ctx = ensureAudio();
      if (!ctx) return;
      const f = freq || PENTATONIC[noteIdx++ % PENTATONIC.length];
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const over = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      over.type = "triangle";
      over.frequency.setValueAtTime(f * 2, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      over.connect(g);
      g.connect(masterGain);
      osc.start(now);
      over.start(now);
      osc.stop(now + dur + 0.04);
      over.stop(now + dur + 0.04);
    } catch {
      // Ignore
    }
  }

  function playHeartbeatSound() {
    try {
      const ctx = ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(240, now);
      filter.Q.setValueAtTime(1.1, now);
      filter.connect(masterGain);

      const triggerThump = (offset, subStart, subEnd, bodyStart, bodyEnd, peakGain, dur) => {
        // Sub-bass chest thump (felt deeply on headphones/speakers)
        const sub = ctx.createOscillator();
        const subG = ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(subStart, now + offset);
        sub.frequency.exponentialRampToValueAtTime(subEnd, now + offset + dur);
        subG.gain.setValueAtTime(0.0001, now + offset);
        subG.gain.linearRampToValueAtTime(peakGain, now + offset + 0.018);
        subG.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
        sub.connect(subG);
        subG.connect(filter);
        sub.start(now + offset);
        sub.stop(now + offset + dur + 0.04);

        // Warm muffled mid-bass body (clearly audible even on tiny phone speakers!)
        const body = ctx.createOscillator();
        const bodyG = ctx.createGain();
        body.type = "triangle";
        body.frequency.setValueAtTime(bodyStart, now + offset);
        body.frequency.exponentialRampToValueAtTime(bodyEnd, now + offset + dur * 0.85);
        bodyG.gain.setValueAtTime(0.0001, now + offset);
        bodyG.gain.linearRampToValueAtTime(peakGain * 0.42, now + offset + 0.014);
        bodyG.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur * 0.85);
        body.connect(bodyG);
        bodyG.connect(filter);
        body.start(now + offset);
        body.stop(now + offset + dur + 0.03);
      };

      // Realistic warm ~70 BPM anatomical lub-dub heartbeat
      triggerThump(0.0, 96, 38, 152, 68, 0.5, 0.165);
      triggerThump(0.18, 80, 32, 126, 56, 0.36, 0.145);
    } catch {
      // Ignore
    }
  }

  function playWheelTick() {
    if (!soundEnabled) return;
    try {
      const ctx = ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.035, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {
      // Ignore
    }
  }

  function playSparkleChord() {
    if (!soundEnabled) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      window.setTimeout(() => playChime(hz, 1.05, 0.028), i * 68);
    });
  }

  function startAmbient() {
    const ctx = ensureAudio();
    if (!ctx || ambientRunning) return;
    ambientRunning = true;
    const now = ctx.currentTime;

    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.996 * b0 + w * 0.03;
      b1 = 0.96 * b1 + w * 0.05;
      data[i] = (b0 + b1) * 0.095;
    }

    const rain = ctx.createBufferSource();
    rain.buffer = buf;
    rain.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(540, now);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.075, now);
    rain.connect(lp);
    lp.connect(rg);
    rg.connect(masterGain);
    rain.start(now);

    ambientNodes = [rain];
    melodyTimer = window.setInterval(() => {
      if (!soundEnabled) return;
      playChime(PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)], 2.4, 0.011);
    }, 6400);
  }

  function stopAmbient() {
    ambientRunning = false;
    window.clearInterval(melodyTimer);
    melodyTimer = null;
    ambientNodes.forEach((n) => {
      try {
        n.stop();
      } catch {
        // Ignore
      }
    });
    ambientNodes = [];
    if (songAudio) {
      try {
        songAudio.pause();
      } catch {
        // Ignore
      }
    }
  }

  const soundToggle = document.getElementById("sound-toggle");
  const soundLabel = document.getElementById("sound-label");

  async function setSoundState(enabled) {
    soundEnabled = Boolean(enabled);
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundLabel.textContent = soundEnabled ? "Aktif" : "Suara";

    if (soundEnabled) {
      // Pause local full-length song cleanly so ambient rain & chime never clash with Lana/Bruno
      if (typeof stopLocalTrackAudio === "function") stopLocalTrackAudio(false);
      if (config.musicUrl) {
        try {
          if (!songAudio) {
            songAudio = new Audio(config.musicUrl);
            songAudio.loop = true;
            songAudio.volume = config.musicVolume ?? 0.4;
          }
          await songAudio.play();
          return;
        } catch {
          // Fall back to ambient
        }
      }
      startAmbient();
    } else {
      stopAmbient();
    }
  }

  soundToggle.addEventListener("click", () => setSoundState(!soundEnabled));

  // =========================================================================
  // 1B. Warm Candlelight Dim Mode ("Mode Redup" — Comfort for Dark Rooms)
  // =========================================================================
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeLabelEl = document.getElementById("theme-label");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function applyThemeMode(mode, persistChoice = true) {
    const isDim = mode === "dim";
    document.body.classList.toggle("is-dim", isDim);
    document.documentElement.classList.toggle("is-dim", isDim);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(isDim));
      themeToggleBtn.setAttribute(
        "aria-label",
        isDim ? "Kembali ke tampilan cerah" : "Aktifkan mode malam redup yang nyaman di mata"
      );
      const moonIcon = themeToggleBtn.querySelector(".icon-moon");
      const sunIcon = themeToggleBtn.querySelector(".icon-sun");
      if (moonIcon) moonIcon.hidden = isDim;
      if (sunIcon) sunIcon.hidden = !isDim;
    }
    if (themeLabelEl) themeLabelEl.textContent = isDim ? "Cerah" : "Redup";
    if (themeColorMeta) themeColorMeta.setAttribute("content", isDim ? "#171015" : "#fdf7f9");
    if (persistChoice) store?.patch({ themeMode: isDim ? "dim" : "light" });
    window.dispatchEvent(new CustomEvent("atelier-theme-change"));
  }

  const savedThemePref = store?.getState()?.themeMode;
  const nowHour = new Date().getHours();
  const initialThemeMode =
    savedThemePref === "dim" || savedThemePref === "light"
      ? savedThemePref
      : nowHour >= 20 || nowHour < 5
      ? "dim"
      : "light";
  applyThemeMode(initialThemeMode, false);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const nextDim = !document.body.classList.contains("is-dim");
      applyThemeMode(nextDim ? "dim" : "light", true);
      playChime(nextDim ? 493.88 : 659.25, 0.55, 0.02);
      showToast(
        nextDim
          ? "Mode redup aktif — lebih adem di mata buat rebahan ya, sayang."
          : "Tampilan cerah aktif kembali ya, ayy."
      );
    });
  }

  // =========================================================================
  // 2. Global Soft Drifting Petals & Tap-Anywhere Mini Stargazer Blooms
  // =========================================================================
  const fxCanvas = document.getElementById("fx-canvas");
  const fxCtx = fxCanvas.getContext("2d");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const petals = [];
  const tapBlooms = [];

  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    fxCanvas.width = Math.floor(window.innerWidth * dpr);
    fxCanvas.height = Math.floor(window.innerHeight * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeFx();
  window.addEventListener("resize", resizeFx, { passive: true });

  function spawnPetals(count = 14, x = null, y = null) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < count; i++) {
      const burst = x !== null;
      petals.push({
        x: burst ? x + (Math.random() - 0.5) * 32 : Math.random() * window.innerWidth,
        y: burst ? y + (Math.random() - 0.5) * 24 : -24 - Math.random() * 120,
        vx: burst ? (Math.random() - 0.5) * 5.0 : (Math.random() - 0.35) * 0.45,
        vy: burst ? -(2.1 + Math.random() * 3.2) : 0.4 + Math.random() * 0.6,
        size: 6.5 + Math.random() * 8.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.045,
        phase: Math.random() * Math.PI * 2,
        opacity: burst ? 0.88 : 0.25 + Math.random() * 0.16,
        burst,
        life: 0,
        maxLife: burst ? 115 + Math.random() * 45 : 99999
      });
    }
  }

  function spawnTapBloom(x, y) {
    if (prefersReducedMotion) return;
    tapBlooms.push({ x, y, age: 0, maxAge: 44, rot: Math.random() * Math.PI });
  }

  if (!prefersReducedMotion) {
    for (let i = 0; i < 11; i++) {
      petals.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.35) * 0.42,
        vy: 0.36 + Math.random() * 0.5,
        size: 6.5 + Math.random() * 7.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.028,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.24 + Math.random() * 0.15,
        burst: false,
        life: 0,
        maxLife: 99999
      });
    }
  }

  let fxRafId = null;
  let lastFxTs = 0;

  function animateFx(ts) {
    if (document.hidden) {
      fxRafId = null;
      lastFxTs = 0;
      return;
    }
    fxRafId = window.requestAnimationFrame(animateFx);
    if (!lastFxTs) lastFxTs = ts;
    // Delta-time normalized to 60fps so 60Hz, 90Hz, 120Hz & 144Hz screens all glide at identical silky pace!
    const step = Math.min(2.2, Math.max(0.25, (ts - lastFxTs) / 16.6667));
    lastFxTs = ts;
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.life += step;
      p.phase += 0.028 * step;
      p.rot += p.vRot * step;
      if (p.burst) {
        p.vy += 0.068 * step;
        p.vx *= Math.pow(0.98, step);
        p.x += p.vx * step;
        p.y += p.vy * step;
        if (p.life > p.maxLife * 0.65) p.opacity -= 0.025 * step;
        if (p.life >= p.maxLife || p.opacity <= 0) {
          petals.splice(i, 1);
          continue;
        }
      } else {
        p.x += (p.vx + Math.sin(p.phase) * 0.42) * step;
        p.y += p.vy * step;
        if (p.y > window.innerHeight + 30) {
          p.y = -25;
          p.x = Math.random() * window.innerWidth;
        }
      }

      fxCtx.save();
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.globalAlpha = Math.max(0, p.opacity);
      const s = p.size;
      const g = fxCtx.createLinearGradient(0, -s, 0, s);
      g.addColorStop(0, "#fffafc");
      g.addColorStop(0.55, "#f3a8c4");
      g.addColorStop(1, "#c44577");
      fxCtx.fillStyle = g;
      fxCtx.beginPath();
      fxCtx.moveTo(0, -s);
      fxCtx.bezierCurveTo(s * 0.85, -s * 0.45, s * 0.72, s * 0.65, 0, s);
      fxCtx.bezierCurveTo(-s * 0.72, s * 0.65, -s * 0.85, -s * 0.45, 0, -s);
      fxCtx.fill();
      fxCtx.restore();
    }

    for (let i = tapBlooms.length - 1; i >= 0; i--) {
      const b = tapBlooms[i];
      b.age += step;
      if (b.age >= b.maxAge) {
        tapBlooms.splice(i, 1);
        continue;
      }
      const prog = b.age / b.maxAge;
      const rad = 11 + Math.sin(Math.min(1, prog * 1.4) * (Math.PI / 2)) * 22;
      const alpha = prog < 0.25 ? prog * 4 : (1 - prog) / 0.75;
      if (window.LilyGames?.drawStargazerLily) {
        window.LilyGames.drawStargazerLily(fxCtx, b.x, b.y, rad, alpha * 0.82, b.rot + prog * 0.45, false);
      }
    }
  }

  function startFxLoop() {
    if (prefersReducedMotion || document.hidden || fxRafId !== null) return;
    lastFxTs = 0;
    fxRafId = window.requestAnimationFrame(animateFx);
  }

  startFxLoop();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) startFxLoop();
  });

  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a, input, canvas, iframe, dialog, #home-lily-card, .polaroid-card")) return;
    spawnTapBloom(e.clientX, e.clientY);
    spawnPetals(4, e.clientX, e.clientY);
    playChime(null, 0.85, 0.022);
  });

  // =========================================================================
  // 3. Personal Copy, Opening Curtain & Multi-Room Switcher
  // =========================================================================
  const coverEl = document.getElementById("opening-cover");
  const coverForEl = document.getElementById("cover-for");
  const coverTitleEl = document.getElementById("cover-title");
  const coverLeadEl = document.getElementById("cover-lead");
  const openWorldBtn = document.getElementById("open-world-btn");
  const openSilentBtn = document.getElementById("open-silent-btn");
  const headerNameEl = document.getElementById("header-name");
  const headerSubEl = document.getElementById("header-sub");
  const chatSenderNameEl = document.getElementById("chat-sender-name");
  const spotifyCard = document.getElementById("spotify-card");
  const spotifyIframe = document.getElementById("spotify-iframe");
  const spotifyLabel = document.getElementById("spotify-label");
  const spotifyOpenLink = document.getElementById("spotify-open-link");
  const spotifyTrackPills = document.getElementById("spotify-track-pills");
  const homeOpenMusicBtn = document.getElementById("home-open-music-btn");
  const globalMusicDock = document.getElementById("global-music-dock");
  const musicDrawerToggle = document.getElementById("music-drawer-toggle");
  const musicDrawerClose = document.getElementById("music-drawer-close");
  const drawerSpotifyLabel = document.getElementById("drawer-spotify-label");
  const drawerSpotifyOpen = document.getElementById("drawer-spotify-open");
  const drawerTrackPills = document.getElementById("drawer-track-pills");
  const musicSourceBtns = document.querySelectorAll("[data-music-source]");
  const localMusicBox = document.getElementById("local-music-box");
  const localMusicPrevBtn = document.getElementById("local-music-prev");
  const localMusicPlayBtn = document.getElementById("local-music-play");
  const localMusicTrack = document.getElementById("local-music-track");
  const localMusicFill = document.getElementById("local-music-fill");
  const localMusicTime = document.getElementById("local-music-time");
  const localMusicNextBtn = document.getElementById("local-music-next");
  const localMusicVolInput = document.getElementById("local-music-vol");
  const localMusicSleepBtn = document.getElementById("local-music-sleep");
  const musicToggleLabel = document.getElementById("music-toggle-label");
  const chatWaDirect = document.getElementById("chat-wa-direct");
  const bouquetNoteInput = document.getElementById("bouquet-note-input");
  let worldEntered = false;
  let activeTrackIdx = 0;
  let musicDrawerOpen = false;
  let musicSource = "youtube"; // "youtube" (local full MP3 or YouTube full) | "spotify"
  let localTrackAudio = null;
  let activeLocalAudioUrl = "";
  let userSilencedMusic = false;
  let userMusicVolume = Math.max(0.1, Math.min(1, Number(store?.getState()?.musicVolume ?? 0.85) || 0.85));
  let sleepEndMs = 0;
  let sleepModeMinutes = 0; // 0 | 15 | 30
  let sleepInterval = null;
  let seekingLocal = false;

  if (localMusicVolInput) {
    localMusicVolInput.value = String(userMusicVolume);
  }

  function clearSleepTimer(silent = true) {
    sleepEndMs = 0;
    sleepModeMinutes = 0;
    if (sleepInterval) {
      window.clearInterval(sleepInterval);
      sleepInterval = null;
    }
    if (localTrackAudio) localTrackAudio.volume = userMusicVolume;
    if (localMusicSleepBtn) {
      localMusicSleepBtn.textContent = "☾ Tidur: Mati";
      localMusicSleepBtn.classList.remove("is-active");
      localMusicSleepBtn.setAttribute("aria-pressed", "false");
    }
    if (!silent) showToast("Timer tidur dimatikan ya, sayang.");
  }

  function setSleepTimer(minutes) {
    clearSleepTimer(true);
    if (!minutes) return;
    sleepModeMinutes = minutes;
    sleepEndMs = Date.now() + minutes * 60 * 1000;
    if (localMusicSleepBtn) {
      localMusicSleepBtn.classList.add("is-active");
      localMusicSleepBtn.setAttribute("aria-pressed", "true");
    }
    const tickSleep = () => {
      const remMs = sleepEndMs - Date.now();
      if (remMs <= 0) {
        stopLocalTrackAudio(false);
        clearSleepTimer(true);
        showToast("Timer tidur selesai — istirahat yang nyenyak ya, sayangku.");
        return;
      }
      const remSec = Math.ceil(remMs / 1000);
      if (localMusicSleepBtn) {
        localMusicSleepBtn.textContent = `☾ ${formatVnSec(remSec)}`;
      }
      // Gentle 8-second fade-out before pausing so she never gets startled awake!
      if (localTrackAudio && !localTrackAudio.paused && remMs <= 8000) {
        const fadeFactor = Math.max(0.05, remMs / 8000);
        localTrackAudio.volume = Math.max(0.02, userMusicVolume * fadeFactor);
      }
    };
    tickSleep();
    sleepInterval = window.setInterval(tickSleep, 500);
    showToast(`Timer tidur ${minutes} menit aktif — lagu bakal mengecil pelan-pelan ya, ayy.`);
  }

  if (localMusicVolInput) {
    localMusicVolInput.addEventListener("input", () => {
      userMusicVolume = Math.max(0.1, Math.min(1, Number(localMusicVolInput.value) || 0.85));
      if (localTrackAudio) localTrackAudio.volume = userMusicVolume;
      store?.patch({ musicVolume: userMusicVolume });
    });
  }

  if (localMusicSleepBtn) {
    localMusicSleepBtn.addEventListener("click", () => {
      const next = sleepModeMinutes === 0 ? 15 : sleepModeMinutes === 15 ? 30 : 0;
      if (next === 0) clearSleepTimer(false);
      else setSleepTimer(next);
    });
  }

  function syncLocalMusicUi(isPlaying) {
    const playing = Boolean(isPlaying && localTrackAudio && !localTrackAudio.paused);
    document.body.classList.toggle("is-music-playing", playing);
    if (localMusicPlayBtn) {
      localMusicPlayBtn.textContent = playing ? "❚❚" : "▶";
      localMusicPlayBtn.classList.toggle("is-playing", playing);
      localMusicPlayBtn.setAttribute("aria-pressed", String(playing));
    }
    if (musicDrawerToggle) {
      musicDrawerToggle.classList.toggle("is-playing", playing);
    }
    if (musicToggleLabel) {
      musicToggleLabel.textContent = playing ? "Diputar" : "Lagu";
    }
    if (globalMusicDock) {
      globalMusicDock.classList.toggle("is-playing", playing);
    }
    if (spotifyCard) {
      spotifyCard.classList.toggle("is-playing", playing);
    }
    if (homeOpenMusicBtn) {
      homeOpenMusicBtn.textContent = playing ? "Sedang diputar" : "Putar lagu";
    }
  }

  function stopLocalTrackAudio(resetSource = false) {
    if (localTrackAudio) {
      try {
        localTrackAudio.pause();
      } catch {
        // Ignore
      }
      if (resetSource) {
        localTrackAudio.removeAttribute("src");
        localTrackAudio = null;
        activeLocalAudioUrl = "";
      }
    }
    syncLocalMusicUi(false);
  }

  let fadeRafId = null;

  async function playLocalTrack(opts = {}) {
    if (!localTrackAudio) return false;
    // Pause ambient rain & voice note cleanly so the full song sounds crystal clear
    if (soundEnabled) setSoundState(false);
    if (vnAudio && !vnAudio.paused) {
      vnAudio.pause();
      vnPlayBtn?.classList.remove("is-playing");
      vnPlayBtn?.setAttribute("aria-pressed", "false");
      if (vnIcon) vnIcon.textContent = "▶";
    }
    if (fadeRafId) {
      window.cancelAnimationFrame(fadeRafId);
      fadeRafId = null;
    }
    const targetVol = userMusicVolume;
    const fadeMs = Number(opts.fadeInMs || 0);
    const startVol = fadeMs > 0 ? Math.min(targetVol, 0.32) : targetVol;
    localTrackAudio.volume = startVol;
    try {
      await localTrackAudio.play();
      userSilencedMusic = false;
      syncLocalMusicUi(true);
      if (fadeMs > 0 && targetVol > startVol) {
        const startTs = performance.now();
        const stepFade = (now) => {
          if (!localTrackAudio || localTrackAudio.paused) {
            fadeRafId = null;
            return;
          }
          const p = Math.min(1, (now - startTs) / fadeMs);
          const eased = 1 - Math.pow(1 - p, 2);
          localTrackAudio.volume = Math.max(startVol, Math.min(userMusicVolume, startVol + (userMusicVolume - startVol) * eased));
          if (p < 1) {
            fadeRafId = window.requestAnimationFrame(stepFade);
          } else {
            fadeRafId = null;
          }
        };
        fadeRafId = window.requestAnimationFrame(stepFade);
      }
      return true;
    } catch {
      localTrackAudio.volume = targetVol;
      syncLocalMusicUi(false);
      return false;
    }
  }

  musicSourceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-music-source") === "spotify" ? "spotify" : "youtube";
      if (next === musicSource) return;
      musicSource = next;
      musicSourceBtns.forEach((b) => {
        const act = b === btn;
        b.classList.toggle("is-active", act);
        b.setAttribute("aria-pressed", String(act));
      });
      applySpotifyTrack(activeTrackIdx, { forceReload: true, autoplay: next === "youtube" && !userSilencedMusic });
      playChime(next === "youtube" ? 659.25 : 587.33, 0.45, 0.02);
    });
  });

  if (localMusicPlayBtn) {
    localMusicPlayBtn.addEventListener("click", async () => {
      if (!localTrackAudio) {
        applySpotifyTrack(activeTrackIdx, { autoplay: true });
        return;
      }
      if (localTrackAudio.paused) {
        userSilencedMusic = false;
        const ok = await playLocalTrack();
        if (!ok) {
          showToast("Ketuk sekali lagi buat mulai memutar lagu ya, sayang.");
        }
      } else {
        userSilencedMusic = true;
        stopLocalTrackAudio(false);
      }
    });
  }

  if (localMusicPrevBtn) {
    localMusicPrevBtn.addEventListener("click", () => {
      const tracks = getSpotifyTracks();
      if (!tracks.length) return;
      if (localTrackAudio && localTrackAudio.currentTime > 3.5) {
        localTrackAudio.currentTime = 0;
        playLocalTrack();
        return;
      }
      applySpotifyTrack((activeTrackIdx - 1 + tracks.length) % tracks.length, { autoplay: true });
    });
  }

  if (localMusicNextBtn) {
    localMusicNextBtn.addEventListener("click", () => {
      const tracks = getSpotifyTracks();
      if (!tracks.length) return;
      applySpotifyTrack((activeTrackIdx + 1) % tracks.length, { autoplay: true });
    });
  }

  if (localMusicTrack) {
    const applySeekRatio = (ratio) => {
      if (!localTrackAudio || !Number.isFinite(localTrackAudio.duration) || localTrackAudio.duration <= 0) return;
      const clamped = Math.max(0, Math.min(1, ratio));
      const targetSec = clamped * localTrackAudio.duration;
      if (localMusicFill) localMusicFill.style.width = `${(clamped * 100).toFixed(1)}%`;
      if (localMusicTime) localMusicTime.textContent = `${formatVnSec(targetSec)} / ${formatVnSec(localTrackAudio.duration)}`;
      localMusicTrack.setAttribute("aria-valuenow", String(Math.round(clamped * 100)));
      try {
        localTrackAudio.currentTime = targetSec;
      } catch {
        // Ignore if not yet seekable
      }
    };
    const seekToClientX = (clientX) => {
      const rect = localMusicTrack.getBoundingClientRect();
      if (rect.width <= 0) return;
      applySeekRatio((clientX - rect.left) / rect.width);
    };
    localMusicTrack.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      seekingLocal = true;
      localMusicTrack.setPointerCapture?.(e.pointerId);
      seekToClientX(e.clientX);
    });
    localMusicTrack.addEventListener("pointermove", (e) => {
      if (!seekingLocal) return;
      seekToClientX(e.clientX);
    });
    const endScrub = () => {
      seekingLocal = false;
    };
    localMusicTrack.addEventListener("pointerup", endScrub);
    localMusicTrack.addEventListener("pointercancel", endScrub);
    localMusicTrack.addEventListener("keydown", (e) => {
      if (!localTrackAudio || !Number.isFinite(localTrackAudio.duration) || localTrackAudio.duration <= 0) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const delta = e.key === "ArrowRight" ? 10 : -10;
        applySeekRatio((localTrackAudio.currentTime + delta) / localTrackAudio.duration);
      }
    });
  }

  function setMusicDrawerOpen(open) {
    musicDrawerOpen = Boolean(open);
    if (globalMusicDock) {
      globalMusicDock.classList.toggle("is-collapsed", !musicDrawerOpen);
    }
    if (musicDrawerToggle) {
      musicDrawerToggle.classList.toggle("is-open", musicDrawerOpen);
      musicDrawerToggle.setAttribute("aria-expanded", String(musicDrawerOpen));
    }
    if (musicDrawerOpen && worldEntered) {
      loadSpotifyEmbedIfReady();
    }
  }

  if (musicDrawerToggle) {
    musicDrawerToggle.addEventListener("click", () => {
      setMusicDrawerOpen(!musicDrawerOpen);
      playChime(musicDrawerOpen ? 659.25 : 493.88, 0.5, 0.02);
    });
  }

  if (musicDrawerClose) {
    musicDrawerClose.addEventListener("click", () => {
      setMusicDrawerOpen(false);
      const isPlayingNow = Boolean(localTrackAudio && !localTrackAudio.paused);
      showToast(
        isPlayingNow
          ? "Lagu tetap muter di belakang — ketuk Diputar di kanan atas kapan aja ya, sayang."
          : "Pemutar lagu disimpan — ketuk Lagu di kanan atas kapan aja ya, sayang."
      );
    });
  }

  if (homeOpenMusicBtn) {
    homeOpenMusicBtn.addEventListener("click", () => {
      setMusicDrawerOpen(true);
      if (musicSource !== "spotify") {
        if (!localTrackAudio) {
          applySpotifyTrack(activeTrackIdx, { autoplay: true });
        } else if (localTrackAudio.paused) {
          playLocalTrack();
        }
      }
    });
  }

  // Tap outside or press Escape to smoothly tuck the music drawer away (music keeps playing!)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && musicDrawerOpen) {
      setMusicDrawerOpen(false);
      musicDrawerToggle?.focus?.();
    }
  });

  document.addEventListener("pointerdown", (e) => {
    if (!musicDrawerOpen) return;
    const t = e.target;
    if (
      globalMusicDock?.contains(t) ||
      musicDrawerToggle?.contains(t) ||
      homeOpenMusicBtn?.contains(t) ||
      spotifyTrackPills?.contains(t)
    ) {
      return;
    }
    setMusicDrawerOpen(false);
  });

  function getSpotifyTracks() {
    if (Array.isArray(config.spotifyTracks) && config.spotifyTracks.length) {
      return config.spotifyTracks;
    }
    if (config.spotifyTrackId) {
      return [{ id: config.spotifyTrackId, shortLabel: config.spotifyLabel || "Lagu", label: config.spotifyLabel || "Lagu spesial" }];
    }
    return [];
  }

  function applySpotifyTrack(idx, opts = {}) {
    const tracks = getSpotifyTracks();
    if (!tracks.length) {
      if (spotifyCard) spotifyCard.hidden = true;
      if (musicDrawerToggle) musicDrawerToggle.hidden = true;
      return;
    }
    if (spotifyCard) spotifyCard.hidden = false;
    if (musicDrawerToggle) musicDrawerToggle.hidden = false;
    activeTrackIdx = Math.max(0, Math.min(tracks.length - 1, idx));
    const tr = tracks[activeTrackIdx];
    const trackId = encodeURIComponent(tr.id);
    const fullLabel = tr.label || tr.shortLabel || "Lagu spesial";
    const trackUrl = `https://open.spotify.com/track/${trackId}`;

    if (spotifyLabel) spotifyLabel.textContent = fullLabel;
    if (spotifyOpenLink) spotifyOpenLink.href = trackUrl;
    if (drawerSpotifyLabel) drawerSpotifyLabel.textContent = fullLabel;
    if (drawerSpotifyOpen) drawerSpotifyOpen.href = trackUrl;

    [spotifyTrackPills, drawerTrackPills].forEach((container) => {
      if (!container) return;
      container.querySelectorAll(".track-pill").forEach((pill, i) => {
        const active = i === activeTrackIdx;
        pill.classList.toggle("is-active", active);
        pill.setAttribute("aria-selected", String(active));
      });
    });

    const localUrl = (tr.localAudioUrl || "").trim();
    const shouldPrepareLocal = Boolean(localUrl && musicSource !== "spotify" && (worldEntered || opts.preloadLocal || opts.autoplay));

    if (shouldPrepareLocal && spotifyIframe) {
      // Use built-in HTML5 Liquid Glass player for full local MP3 tracks!
      if (localMusicBox) localMusicBox.hidden = false;
      spotifyIframe.hidden = true;
      if (spotifyIframe.src && spotifyIframe.src !== "about:blank") spotifyIframe.src = "about:blank";

      const isSameTrackLoaded = Boolean(localTrackAudio && activeLocalAudioUrl === localUrl && !opts.forceReload);
      if (!isSameTrackLoaded) {
        stopLocalTrackAudio(true);
        activeLocalAudioUrl = localUrl;
        localTrackAudio = new Audio(localUrl);
        localTrackAudio.preload = "auto";
        localTrackAudio.volume = userMusicVolume;
        if (localMusicFill) localMusicFill.style.width = "0%";
        if (localMusicTime) localMusicTime.textContent = "00:00 / 00:00";

        const syncLocal = () => {
          if (!localTrackAudio || seekingLocal) return;
          const cur = localTrackAudio.currentTime || 0;
          const dur = Number.isFinite(localTrackAudio.duration) && localTrackAudio.duration > 0 ? localTrackAudio.duration : 0;
          const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
          if (localMusicFill) localMusicFill.style.width = `${pct.toFixed(1)}%`;
          if (localMusicTime) localMusicTime.textContent = `${formatVnSec(cur)} / ${formatVnSec(dur)}`;
          if (localMusicTrack) localMusicTrack.setAttribute("aria-valuenow", String(Math.round(pct)));
        };
        localTrackAudio.addEventListener("loadedmetadata", syncLocal);
        localTrackAudio.addEventListener("seeked", syncLocal);
        localTrackAudio.addEventListener("timeupdate", syncLocal);
        localTrackAudio.addEventListener("play", () => syncLocalMusicUi(true));
        localTrackAudio.addEventListener("pause", () => syncLocalMusicUi(false));
        localTrackAudio.addEventListener("ended", () => {
          const list = getSpotifyTracks();
          if (!list.length) return;
          applySpotifyTrack((activeTrackIdx + 1) % list.length, { autoplay: true });
        });
      }
      if (opts.autoplay && localTrackAudio.paused) {
        playLocalTrack({ fadeInMs: opts.fadeInMs || 0 });
      } else {
        syncLocalMusicUi(localTrackAudio && !localTrackAudio.paused);
      }
    } else if (worldEntered && spotifyIframe) {
      stopLocalTrackAudio(true);
      if (localMusicBox) localMusicBox.hidden = true;
      spotifyIframe.hidden = false;
      const useYoutube = musicSource === "youtube" && Boolean(tr.youtubeId);
      spotifyIframe.classList.toggle("is-youtube", useYoutube);
      spotifyIframe.height = useYoutube ? "168" : "80";
      const desiredSrc = useYoutube
        ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(tr.youtubeId)}?rel=0&modestbranding=1&playsinline=1`
        : `https://open.spotify.com/embed/track/${trackId}?utm_source=generator`;
      if (spotifyIframe.src !== desiredSrc) spotifyIframe.src = desiredSrc;
    }
  }

  function renderSpotifyTrackPills() {
    const tracks = getSpotifyTracks();
    [spotifyTrackPills, drawerTrackPills].forEach((container) => {
      if (!container) return;
      container.innerHTML = "";
      container.hidden = tracks.length <= 1;
      tracks.forEach((tr, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `track-pill${idx === activeTrackIdx ? " is-active" : ""}`;
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(idx === activeTrackIdx));
        btn.textContent = tr.shortLabel || tr.label;
        btn.addEventListener("click", () => {
          const hasLocal = Boolean((tr.localAudioUrl || "").trim()) && musicSource !== "spotify";
          applySpotifyTrack(idx, { autoplay: hasLocal });
          setMusicDrawerOpen(true);
          if (!hasLocal) playChime(587.33 + idx * 65, 0.7, 0.022);
        });
        container.appendChild(btn);
      });
    });
  }

  function loadSpotifyEmbedIfReady() {
    applySpotifyTrack(activeTrackIdx);
  }

  // Optional Voice Note Player from Rasya (auto-visible when config.voiceNoteUrl is set!)
  const vnCard = document.getElementById("voice-note-card");
  const vnPlayBtn = document.getElementById("vn-play-btn");
  const vnIcon = document.getElementById("vn-icon");
  const vnTitle = document.getElementById("vn-title");
  const vnCaption = document.getElementById("vn-caption");
  const vnProgressFill = document.getElementById("vn-progress-fill");
  const vnTime = document.getElementById("vn-time");
  let vnAudio = null;

  function formatVnSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function initVoiceNotePlayer() {
    if (!vnCard || !vnPlayBtn) return;
    const url = (config.voiceNoteUrl || "").trim();
    if (!url) {
      vnCard.hidden = true;
      return;
    }
    vnCard.hidden = false;
    if (vnTitle && config.voiceNoteTitle) vnTitle.textContent = config.voiceNoteTitle;
    if (vnCaption && config.voiceNoteCaption) vnCaption.textContent = config.voiceNoteCaption;

    vnAudio = new Audio(url);
    vnAudio.preload = "metadata";

    const syncVnUi = () => {
      if (!vnAudio) return;
      const cur = vnAudio.currentTime || 0;
      const dur = Number.isFinite(vnAudio.duration) && vnAudio.duration > 0 ? vnAudio.duration : 0;
      if (vnProgressFill) vnProgressFill.style.width = dur > 0 ? `${Math.min(100, (cur / dur) * 100).toFixed(1)}%` : "0%";
      if (vnTime) vnTime.textContent = dur > 0 ? `${formatVnSec(cur)} / ${formatVnSec(dur)}` : formatVnSec(cur);
    };

    vnAudio.addEventListener("loadedmetadata", syncVnUi);
    vnAudio.addEventListener("timeupdate", syncVnUi);
    vnAudio.addEventListener("ended", () => {
      vnPlayBtn.classList.remove("is-playing");
      vnPlayBtn.setAttribute("aria-pressed", "false");
      if (vnIcon) vnIcon.textContent = "▶";
      if (vnProgressFill) vnProgressFill.style.width = "0%";
    });

    vnPlayBtn.addEventListener("click", async () => {
      if (!vnAudio) return;
      if (vnAudio.paused) {
        try {
          stopLocalTrackAudio(false);
          await vnAudio.play();
          vnPlayBtn.classList.add("is-playing");
          vnPlayBtn.setAttribute("aria-pressed", "true");
          if (vnIcon) vnIcon.textContent = "❚❚";
        } catch {
          showToast("Coba ketuk sekali lagi buat muter pesan suaranya ya, sayang.");
        }
      } else {
        vnAudio.pause();
        vnPlayBtn.classList.remove("is-playing");
        vnPlayBtn.setAttribute("aria-pressed", "false");
        if (vnIcon) vnIcon.textContent = "▶";
      }
    });
  }
  initVoiceNotePlayer();

  function getTimeAwareSubtitle(recipientName = "Yuwi", senderName = "Rasya") {
    const to = (recipientName || "Yuwi").trim();
    const who = (senderName || "Rasya").trim();
    return `For ${to} · by ${who}`;
  }

  const coverSignatureEl = document.getElementById("cover-signature");
  const atelierCreditEl = document.getElementById("atelier-credit");

  function renderPersonalCopy() {
    const herName = config.herName || "Sayangku";
    const recipient = config.recipientName || "Yuwi";
    const sender = config.senderName || "Rasya";
    document.title = `Untuk ${recipient} — by ${sender}`;
    coverForEl.textContent = config.coverForLabel || `Untuk ${herName}`;
    headerNameEl.textContent = `Untuk ${herName}`;
    if (headerSubEl) headerSubEl.textContent = getTimeAwareSubtitle(recipient, sender);
    if (coverSignatureEl) {
      coverSignatureEl.innerHTML = "";
      coverSignatureEl.append("Dibuat khusus buat ");
      const toEl = document.createElement("strong");
      toEl.textContent = recipient;
      coverSignatureEl.append(toEl, " · ");
      const byEl = document.createElement("strong");
      byEl.textContent = `by ${sender}`;
      coverSignatureEl.append(byEl);
    }
    if (atelierCreditEl) {
      atelierCreditEl.innerHTML = "";
      atelierCreditEl.append("Dibuat khusus buat ");
      const toEl = document.createElement("strong");
      toEl.textContent = recipient;
      atelierCreditEl.append(toEl, " · ");
      const byEl = document.createElement("strong");
      byEl.textContent = `by ${sender}`;
      atelierCreditEl.append(byEl);
    }
    chatSenderNameEl.textContent = sender;
    if (config.introTitle) coverTitleEl.textContent = config.introTitle;
    if (config.introLead) coverLeadEl.textContent = config.introLead;
    if (config.introButton) openWorldBtn.textContent = config.introButton;
    if (bouquetNoteInput && (!bouquetNoteInput.value || bouquetNoteInput.value.startsWith("Untuk "))) {
      bouquetNoteInput.value = `Untuk ${herName}`;
    }

    const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
    if (chatWaDirect) {
      if (cleanWa) {
        const waMsg = `Halo sayang, aku lagi buka taman lily dari kamu nih...`;
        chatWaDirect.href = `https://wa.me/${cleanWa}?text=${encodeURIComponent(waMsg)}`;
        chatWaDirect.hidden = false;
      } else {
        chatWaDirect.hidden = true;
      }
    }

    renderSpotifyTrackPills();
    applySpotifyTrack(activeTrackIdx);
  }

  renderPersonalCopy();

  // Prime first local MP3 track immediately on load & try gentle autoplay.
  // If browser autoplay policy requires a user gesture, unlock seamlessly on the very first tap/click!
  let autoUnlockArmed = false;
  function disarmMusicAutoUnlock() {
    if (!autoUnlockArmed) return;
    autoUnlockArmed = false;
    window.removeEventListener("pointerdown", handleFirstGestureMusicUnlock, true);
    window.removeEventListener("keydown", handleFirstGestureMusicUnlock, true);
  }

  function handleFirstGestureMusicUnlock(e) {
    if (userSilencedMusic || soundEnabled) {
      disarmMusicAutoUnlock();
      return;
    }
    const target = e.target;
    if (
      target?.closest?.("#open-silent-btn") ||
      target?.closest?.("#sound-toggle") ||
      target?.closest?.("#local-music-play")
    ) {
      disarmMusicAutoUnlock();
      return;
    }
    disarmMusicAutoUnlock();
    if (localTrackAudio && localTrackAudio.paused) {
      playLocalTrack({ fadeInMs: 750 });
    } else if (!localTrackAudio) {
      applySpotifyTrack(activeTrackIdx, { autoplay: true, fadeInMs: 750 });
    }
  }

  const initialTracks = getSpotifyTracks();
  if (initialTracks[activeTrackIdx]?.localAudioUrl && musicSource !== "spotify") {
    applySpotifyTrack(activeTrackIdx, { preloadLocal: true });
    playLocalTrack({ fadeInMs: 700 }).then((started) => {
      if (!started && !userSilencedMusic) {
        autoUnlockArmed = true;
        window.addEventListener("pointerdown", handleFirstGestureMusicUnlock, true);
        window.addEventListener("keydown", handleFirstGestureMusicUnlock, true);
      }
    });
  }

  function enterWorld(withSound) {
    worldEntered = true;
    coverEl.classList.add("is-dismissed");
    document.body.classList.remove("is-intro");
    spawnPetals(20);
    gentleVibrate(16);
    if (withSound) {
      userSilencedMusic = false;
      disarmMusicAutoUnlock();
      const tracks = getSpotifyTracks();
      const hasLocalSong = Boolean(tracks[activeTrackIdx]?.localAudioUrl);
      if (hasLocalSong) {
        if (!localTrackAudio || localTrackAudio.paused) {
          applySpotifyTrack(activeTrackIdx, { autoplay: true, fadeInMs: 750 });
        } else {
          syncLocalMusicUi(true);
        }
        showToast("Lagu pengantar rebahan mulai diputar ya, sayang.");
      } else {
        loadSpotifyEmbedIfReady();
        setSoundState(true);
        window.setTimeout(playSparkleChord, 200);
      }
    } else {
      userSilencedMusic = true;
      disarmMusicAutoUnlock();
      stopLocalTrackAudio(false);
      loadSpotifyEmbedIfReady();
    }
    // Preload 3D bouquet models smoothly in background AFTER cover settles (zero initial open lag!)
    window.setTimeout(() => bouquetStudio?.preload?.(), 450);
    store?.sendCareEvent("world_enter", { withSound });
  }

  openWorldBtn.addEventListener("click", () => enterWorld(true));
  openSilentBtn.addEventListener("click", () => enterWorld(false));

  // Initialize Room 2 Games from games.js & puzzle.js
  const gameTabs = document.querySelectorAll("[data-game]");
  const panelCatch = document.getElementById("game-catch");
  const panelBouquet = document.getElementById("game-bouquet");
  const panelPuzzle = document.getElementById("game-puzzle");

  function switchGameTab(key) {
    gameTabs.forEach((b) => {
      const active = b.getAttribute("data-game") === key;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    panelCatch.hidden = key !== "catch";
    panelBouquet.hidden = key !== "bouquet";
    if (panelPuzzle) panelPuzzle.hidden = key !== "puzzle";
    if (key !== "catch") catchGame?.stop();
    if (key !== "bouquet") bouquetStudio?.stop();
    if (key !== "puzzle") puzzleGame?.stop();
    window.requestAnimationFrame(() => {
      if (key === "catch") catchGame?.resize();
      else if (key === "bouquet") bouquetStudio?.resize();
      else if (key === "puzzle") puzzleGame?.resize();
      window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
    });
  }

  const catchGame = window.LilyGames?.initCatchGame({
    onTone: playChime,
    onChord: playSparkleChord,
    onVibrate: gentleVibrate,
    onCelebrate: () => {
      spawnPetals(24);
      playSparkleChord();
    },
    onOpenBouquet: () => switchGameTab("bouquet")
  });

  const puzzleGame = window.LilyPuzzle?.initPuzzleGame({
    onTone: playChime,
    onChord: playSparkleChord,
    onVibrate: gentleVibrate,
    onCelebrate: () => {
      spawnPetals(28);
      playSparkleChord();
      store?.sendCareEvent("puzzle_solved");
    }
  });

  let bouquetStudio = null;
  function mountBouquet3D() {
    if (bouquetStudio) return;
    if (window.LilyBouquet3D?.initBouquetStudio3D) {
      bouquetStudio = window.LilyBouquet3D.initBouquetStudio3D({
        onTone: playChime,
        onChord: playSparkleChord,
        onToast: showToast,
        getHerName: () => config.herName || "Sayangku",
        getWhatsappNumber: () => config.whatsappNumber || "",
        loadDraft: () => store?.getState()?.bouquetDraft || null,
        saveDraft: (draft) => store?.patch({ bouquetDraft: draft })
      });
      window.requestAnimationFrame(() => bouquetStudio?.resize());
    }
  }
  mountBouquet3D();
  window.addEventListener("lily-bouquet-3d-ready", mountBouquet3D, { once: true });

  gameTabs.forEach((btn) => {
    btn.addEventListener("click", () => switchGameTab(btn.getAttribute("data-game")));
  });

  let activeRoom = "home";
  let playResizeTimer = null;
  window.addEventListener(
    "resize",
    () => {
      if (activeRoom !== "play") return;
      if (playResizeTimer) window.clearTimeout(playResizeTimer);
      playResizeTimer = window.setTimeout(() => {
        playResizeTimer = null;
        if (activeRoom !== "play") return;
        if (!panelCatch.hidden) catchGame?.resize();
        if (!panelBouquet.hidden) bouquetStudio?.resize();
        if (panelPuzzle && !panelPuzzle.hidden) puzzleGame?.resize();
      }, 120);
    },
    { passive: true }
  );

  // Multi-Room Navigation
  const rooms = document.querySelectorAll(".room");
  const dockTabs = document.querySelectorAll(".dock-tab[data-room-target]");

  function switchRoom(roomKey) {
    activeRoom = roomKey;
    if (roomKey !== "play") {
      catchGame?.stop();
      bouquetStudio?.stop();
      puzzleGame?.stop();
    }
    if (roomKey !== "care") {
      if (breathingActive) stopBreathing();
      if (typeof releaseHug === "function") releaseHug();
    }
    if (roomKey !== "chat" && typeof cancelChatTyping === "function") {
      cancelChatTyping();
    }
    // On compact phones, gracefully tuck the music drawer when switching rooms (audio keeps playing live!)
    if (musicDrawerOpen && window.innerWidth <= 600) {
      setMusicDrawerOpen(false);
    }
    rooms.forEach((r) => {
      const active = r.getAttribute("data-room") === roomKey;
      r.classList.toggle("is-active", active);
    });
    dockTabs.forEach((tab) => {
      const active = tab.getAttribute("data-room-target") === roomKey;
      tab.classList.toggle("is-active", active);
      if (active) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
    // Reset scroll immediately on room switch so mobile cards never tuck under the fixed header
    window.scrollTo({ top: 0, behavior: "auto" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    spawnPetals(5);
    playChime(587.33, 0.75, 0.022);

    if (roomKey === "play") {
      window.requestAnimationFrame(() => {
        if (!panelCatch.hidden) catchGame?.resize();
        if (!panelBouquet.hidden) bouquetStudio?.resize();
        if (panelPuzzle && !panelPuzzle.hidden) puzzleGame?.resize();
      });
    }
    if (roomKey === "gifts") {
      window.requestAnimationFrame(() => {
        drawSpinWheel();
        initScratchFoilAll();
      });
    }
    window.dispatchEvent(new CustomEvent("atelier-liquid-sync", { detail: { roomSwitch: true } }));
  }

  dockTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchRoom(tab.getAttribute("data-room-target")));
  });

  document.querySelectorAll("[data-goto-room]").forEach((btn) => {
    btn.addEventListener("click", () => switchRoom(btn.getAttribute("data-goto-room")));
  });

  // =========================================================================
  // 4. ROOM 1: Quick Hug Counter + Lily Tilt
  // =========================================================================
  const quickHugBtn = document.getElementById("quick-hug-btn");
  const hugCountChip = document.getElementById("hug-count-chip");
  const homeWhisper = document.getElementById("home-whisper");
  const homeWhisperBox = document.getElementById("home-whisper-box");
  const whisperActionBtn = document.getElementById("whisper-action-btn");
  const moodPills = document.querySelectorAll(".mood-pill[data-mood]");
  const homeLilyCard = document.getElementById("home-lily-card");

  const MOOD_RESPONSES = {
    kram: {
      text: "Aduh kasihan banget sayang… tarik napas pelan bareng aku dulu sambil hangetin perutnya ya.",
      cta: "Buka Napas & Peluk Jauh →",
      room: "care"
    },
    manja: {
      text: "Hari ini bebas manja sepuasnya buat princessskkuuuu! Coba puter roda manja atau gosok kuponnya deh.",
      cta: "Buka Roda Manja →",
      room: "gifts"
    },
    mellow: {
      text: "Nggak apa-apa banget kalau lagi mellow hari ini, ayy—sini cerita aja, aku selalu dengerin tayangggnyaaa acuuu.",
      cta: "Ngobrol sama aku →",
      room: "chat"
    },
    main: {
      text: "Sini santai dulu ya ayy—coba rangkai buket lily atau main puzzle di sini, cantik.",
      cta: "Buka Taman Main →",
      room: "play"
    }
  };

  let whisperActionRoom = null;
  if (whisperActionBtn) {
    whisperActionBtn.addEventListener("click", () => {
      if (whisperActionRoom) switchRoom(whisperActionRoom);
    });
  }

  function showHomeWhisper(text, actionLabel = "", actionRoom = null) {
    homeWhisper.textContent = text;
    if (whisperActionBtn) {
      if (actionLabel && actionRoom) {
        whisperActionBtn.textContent = actionLabel;
        whisperActionRoom = actionRoom;
        whisperActionBtn.hidden = false;
      } else {
        whisperActionRoom = null;
        whisperActionBtn.hidden = true;
      }
    }
    if (homeWhisperBox) {
      homeWhisperBox.classList.remove("is-pop");
      void homeWhisperBox.offsetWidth;
      homeWhisperBox.classList.add("is-pop");
    }
  }

  moodPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const key = pill.getAttribute("data-mood");
      const info = MOOD_RESPONSES[key];
      if (!info) return;
      moodPills.forEach((p) => p.classList.toggle("is-active", p === pill));
      showHomeWhisper(info.text, info.cta, info.room);
      store?.patch({ lastMood: key });
      store?.sendCareEvent("mood_checkin", { label: key });
      spawnPetals(8);
      playChime(587.33, 0.7, 0.024);
    });
  });

  let totalHugs = Number(store?.getState()?.hugs || 0) || 0;
  let hugWhisperIdx = 0;

  function updateHugChip() {
    hugCountChip.textContent = `${totalHugs} pelukan hari ini`;
  }
  updateHugChip();

  const savedMood = store?.getState()?.lastMood;
  if (savedMood && MOOD_RESPONSES[savedMood]) {
    const mInfo = MOOD_RESPONSES[savedMood];
    moodPills.forEach((p) => p.classList.toggle("is-active", p.getAttribute("data-mood") === savedMood));
    showHomeWhisper(mInfo.text, mInfo.cta, mInfo.room);
  }

  function triggerQuickHug(x, y) {
    totalHugs += 1;
    store?.patch({ hugs: totalHugs });
    updateHugChip();
    const lines = config.hugWhispers || ["Satu pelukan hangat buat tayangggnyaaa acuuu!"];
    moodPills.forEach((p) => p.classList.remove("is-active"));
    showHomeWhisper(lines[hugWhisperIdx++ % lines.length]);
    spawnTapBloom(x, y);
    spawnPetals(14, x, y);
    playSparkleChord();
    gentleVibrate([15, 30, 15]);
  }

  quickHugBtn.addEventListener("click", (e) => triggerQuickHug(e.clientX, e.clientY));
  homeLilyCard.addEventListener("click", (e) => triggerQuickHug(e.clientX, e.clientY));

  if (!prefersReducedMotion) {
    homeLilyCard.addEventListener("pointermove", (e) => {
      const rect = homeLilyCard.getBoundingClientRect();
      const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -6;
      const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
      homeLilyCard.style.transform = `perspective(900px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
    });
    homeLilyCard.addEventListener("pointerleave", () => {
      homeLilyCard.style.transform = "";
    });
  }

  // =========================================================================
  // 5. ROOM 3: Interactive Boyfriend Chat + Stationery Polaroid Memories
  // =========================================================================
  const chatMessagesEl = document.getElementById("chat-messages");
  const chatRepliesEl = document.getElementById("chat-quick-replies");
  const chatComposerEl = document.getElementById("chat-composer");
  const chatFreeInputEl = document.getElementById("chat-free-input");
  const chatResetBtn = document.getElementById("chat-reset-btn");
  const polaroidStackEl = document.getElementById("polaroid-stack");

  let chatLog = Array.isArray(store?.getState()?.chatHistory) ? [...store.getState().chatHistory] : [];

  function saveChatLog() {
    if (chatLog.length > 40) chatLog = chatLog.slice(-40);
    store?.patch({ chatHistory: chatLog });
  }

  function formatClockNow() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function appendChatBubble(text, who = "him", waForwardText = "", persistItem = true, tsLabel = "") {
    const div = document.createElement("div");
    div.className = `bubble ${
      who === "her"
        ? "bubble-her"
        : who === "typing"
        ? "bubble-typing"
        : who === "wa-sent"
        ? "bubble-wa-sent"
        : "bubble-him"
    }`;
    const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
    const timeStr = tsLabel || (who === "him" || who === "her" ? formatClockNow() : "");
    if (who === "wa-sent" && waForwardText && cleanWa) {
      const a = document.createElement("a");
      a.className = "bubble-wa-direct";
      a.href = `https://wa.me/${cleanWa}?text=${encodeURIComponent(waForwardText)}`;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = text;
      div.appendChild(a);
    } else {
      const span = document.createElement("span");
      span.className = "bubble-text";
      span.textContent = text;
      div.appendChild(span);
      if (timeStr) {
        const tm = document.createElement("time");
        tm.className = "bubble-time";
        tm.textContent = timeStr;
        div.appendChild(tm);
      }
    }
    chatMessagesEl.appendChild(div);
    chatMessagesEl.scrollTo({ top: chatMessagesEl.scrollHeight, behavior: "smooth" });
    if (persistItem && who !== "typing") {
      chatLog.push({ text, who, waForwardText, ts: timeStr });
      saveChatLog();
    }
    return div;
  }

  let chatBusy = false;
  let chatTimers = [];
  let pendingChatReplies = [];

  function setChatRepliesDisabled(disabled) {
    chatBusy = disabled;
    chatRepliesEl.querySelectorAll(".quick-reply-btn").forEach((b) => {
      b.disabled = disabled;
    });
    if (chatFreeInputEl) chatFreeInputEl.disabled = disabled;
    const sendBtn = chatComposerEl?.querySelector("button[type='submit']");
    if (sendBtn) sendBtn.disabled = disabled;
  }

  function cancelChatTyping() {
    if (!chatTimers.length) return;
    chatTimers.forEach((id) => window.clearTimeout(id));
    chatTimers = [];
    chatMessagesEl?.querySelectorAll(".bubble-typing").forEach((el) => el.remove());
    // Gracefully flush any remaining replies silently so conversation stays complete without off-room chimes!
    if (pendingChatReplies.length) {
      pendingChatReplies.forEach((rep) => appendChatBubble(rep, "him"));
      pendingChatReplies = [];
    }
    setChatRepliesDisabled(false);
  }

  function runChatSequence(userText, replies) {
    if (chatBusy) return;
    if (replies.length) setChatRepliesDisabled(true);
    appendChatBubble(userText, "her");
    playChime(587.33, 0.7, 0.025);
    pendingChatReplies = [...replies];

    let delay = 320;
    replies.forEach((rep, idx) => {
      const isLast = idx === replies.length - 1;
      const t1 = window.setTimeout(() => {
        const typing = appendChatBubble("sedang mengetik...", "typing");
        const t2 = window.setTimeout(() => {
          typing.remove();
          pendingChatReplies.shift();
          appendChatBubble(rep, "him");
          if (activeRoom === "chat") playChime(440 + idx * 55, 0.9, 0.028);
          if (isLast) {
            chatTimers = [];
            setChatRepliesDisabled(false);
          }
        }, 620);
        chatTimers.push(t2);
      }, delay);
      chatTimers.push(t1);
      delay += 1180;
    });
  }

  // Free-text composer: NEVER fake a bot reply! Send her exact message straight to Rasya's real WhatsApp!
  if (chatComposerEl && chatFreeInputEl) {
    chatComposerEl.addEventListener("submit", (e) => {
      e.preventDefault();
      if (chatBusy) return;
      const text = chatFreeInputEl.value.trim();
      if (!text) return;
      chatFreeInputEl.value = "";
      appendChatBubble(text, "her");
      playChime(659.25, 0.65, 0.025);

      const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
      if (cleanWa) {
        const waUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(text)}`;
        appendChatBubble("Diteruskan ke WhatsApp Rasya · ketuk kalau belum kebuka ↗", "wa-sent", text);
        window.open(waUrl, "_blank", "noopener");
        showToast("Membuka WhatsApp ke Rasya...");
      } else {
        appendChatBubble("Nomor WhatsApp belum diatur — hubungi Rasya langsung ya, sayang.", "him");
      }
    });
  }

  function initChat(forceFresh = false) {
    chatBusy = false;
    chatMessagesEl.innerHTML = "";
    if (forceFresh || !chatLog.length) {
      chatLog = [];
      appendChatBubble("Hai sayang… gimana rasanya hari ini? Pelan-pelan aja ya ayy, nggak usah dipaksain kuat sendirian.", "him", "", true);
      appendChatBubble("Kalau lagi pengen cerita atau butuh ditemenin, pencet aja pesan di bawah—atau ketik langsung biar masuk ke WhatsApp aku ya, tayangggnyaaa acuuu.", "him", "", true);
    } else {
      chatLog.forEach((m) => appendChatBubble(m.text, m.who, m.waForwardText || "", false, m.ts || ""));
    }

    chatRepliesEl.innerHTML = "";
    (config.chatOptions || []).forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-reply-btn";
      btn.textContent = opt.userText;
      btn.addEventListener("click", () => {
        if (chatBusy) return;
        btn.classList.add("is-asked");
        runChatSequence(opt.userText, opt.replies || []);
      });
      chatRepliesEl.appendChild(btn);
    });
  }

  if (chatResetBtn) {
    chatResetBtn.addEventListener("click", () => {
      if (chatBusy) return;
      initChat(true);
      showToast("Obrolan dimulai ulang dari awal ya, sayang.");
    });
  }

  const polaroidLightbox = document.getElementById("polaroid-lightbox");
  const closeLightboxBtn = document.getElementById("close-lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbDate = document.getElementById("lb-date");
  const lbCap = document.getElementById("lb-cap");

  if (closeLightboxBtn && polaroidLightbox) {
    closeLightboxBtn.addEventListener("click", () => polaroidLightbox.close());
    polaroidLightbox.addEventListener("click", (e) => {
      if (e.target === polaroidLightbox) polaroidLightbox.close();
    });
  }

  function renderPolaroids() {
    polaroidStackEl.innerHTML = "";
    (config.memories || []).forEach((m) => {
      const card = document.createElement("figure");
      card.className = "polaroid-card";
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-label", `Perbesar foto: ${m.date}`);
      card.innerHTML = `
        <img src="${m.image}" alt="${m.date}" loading="lazy" />
        <span class="polaroid-date">${m.date}</span>
        <figcaption class="polaroid-cap">${m.caption}</figcaption>
      `;
      const openLb = () => {
        if (!polaroidLightbox) return;
        lbImg.src = m.image;
        lbImg.alt = m.date;
        lbDate.textContent = m.date;
        lbCap.textContent = m.caption;
        polaroidLightbox.showModal();
        playChime(659.25, 0.7, 0.024);
      };
      card.addEventListener("click", openLb);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLb();
        }
      });
      polaroidStackEl.appendChild(card);
    });
  }

  initChat();
  renderPolaroids();

  // =========================================================================
  // 6. ROOM 4: Luxury Champagne Spin Wheel + Scratch Coupons + 5 Envelopes
  // =========================================================================
  const giftTabs = document.querySelectorAll("[data-gift-tab]");
  const giftPanes = {
    wheel: document.getElementById("gift-pane-wheel"),
    coupons: document.getElementById("gift-pane-coupons"),
    letters: document.getElementById("gift-pane-letters")
  };

  function switchGiftTab(key) {
    giftTabs.forEach((b) => {
      const active = b.getAttribute("data-gift-tab") === key;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    Object.entries(giftPanes).forEach(([k, el]) => {
      el.hidden = k !== key;
    });
    if (key === "wheel") window.requestAnimationFrame(drawSpinWheel);
    if (key === "coupons") window.requestAnimationFrame(initScratchFoilAll);
    window.dispatchEvent(new CustomEvent("atelier-liquid-sync", { detail: { roomSwitch: true } }));
  }

  giftTabs.forEach((btn) => {
    btn.addEventListener("click", () => switchGiftTab(btn.getAttribute("data-gift-tab")));
  });

  const homeLettersCta = document.getElementById("home-letters-cta");
  const homeLettersTitle = document.getElementById("home-letters-title");
  const homeLettersSub = document.getElementById("home-letters-sub");
  if (homeLettersCta) {
    homeLettersCta.addEventListener("click", () => {
      switchRoom("gifts");
      switchGiftTab("letters");
    });
  }

  // --- Luxury Champagne-Rose Spin Wheel with Peg Ticks ---
  const wheelCanvas = document.getElementById("wheel-canvas");
  const wCtx = wheelCanvas.getContext("2d");
  const wheelPointer = document.getElementById("wheel-pointer");
  const spinBtn = document.getElementById("spin-wheel-btn");
  const claimPrizeBtn = document.getElementById("claim-prize-btn");
  const wheelResultTitle = document.getElementById("wheel-result-title");
  const wheelResultDesc = document.getElementById("wheel-result-desc");

  const WHEEL_COLORS_LIGHT = ["#f8e1ea", "#fbf2e7", "#efe2f5", "#f4d2e0", "#f7ebe2", "#f5e3ed"];
  const WHEEL_COLORS_DIM = ["#3e2232", "#34222c", "#2f1e36", "#482639", "#3a252d", "#372133"];
  let wheelAngle = 0;
  let wheelSpinning = false;
  let latestWonPrize = store?.getState()?.lastWonPrize || null;
  if (latestWonPrize && latestWonPrize.label) {
    wheelResultTitle.textContent = `Hadiah buat sayang: ${latestWonPrize.label}`;
    wheelResultDesc.textContent = latestWonPrize.detail || "";
    claimPrizeBtn.hidden = false;
  }

  function drawSpinWheel() {
    const isDim = document.body.classList.contains("is-dim");
    const wheelPalette = isDim ? WHEEL_COLORS_DIM : WHEEL_COLORS_LIGHT;
    const prizes = config.wheelPrizes || [];
    const n = Math.max(1, prizes.length);
    const size = 360;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetPx = Math.round(size * dpr);
    if (wheelCanvas.width !== targetPx || wheelCanvas.height !== targetPx) {
      wheelCanvas.width = targetPx;
      wheelCanvas.height = targetPx;
    }
    wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 4;
    const r = outerR - 12;
    const arc = (Math.PI * 2) / n;

    wCtx.clearRect(0, 0, size, size);

    // Outer champagne-gold double rim
    const rimGrad = wCtx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, isDim ? "#b68860" : "#e9cfb0");
    rimGrad.addColorStop(0.5, isDim ? "#e3bc94" : "#c6976c");
    rimGrad.addColorStop(1, isDim ? "#a57953" : "#e9cfb0");
    wCtx.fillStyle = rimGrad;
    wCtx.beginPath();
    wCtx.arc(cx, cy, outerR, 0, Math.PI * 2);
    wCtx.fill();

    wCtx.fillStyle = isDim ? "#22151e" : "#fffdfe";
    wCtx.beginPath();
    wCtx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    wCtx.fill();

    // Slices
    prizes.forEach((p, i) => {
      const start = wheelAngle + i * arc;
      const end = start + arc;

      wCtx.beginPath();
      wCtx.moveTo(cx, cy);
      wCtx.arc(cx, cy, r, start, end);
      wCtx.closePath();
      wCtx.fillStyle = wheelPalette[i % wheelPalette.length];
      wCtx.fill();
      wCtx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.34)" : "rgba(198, 151, 108, 0.4)";
      wCtx.lineWidth = 1.6;
      wCtx.stroke();

      wCtx.save();
      wCtx.translate(cx, cy);
      wCtx.rotate(start + arc / 2);
      wCtx.fillStyle = isDim ? "#f7e9ef" : "#3a1b2b";
      wCtx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      wCtx.textAlign = "right";
      wCtx.textBaseline = "middle";
      const words = p.label.split(" ");
      if (p.label.length > 14 && words.length >= 2) {
        const mid = Math.ceil(words.length / 2);
        const l1 = words.slice(0, mid).join(" ");
        const l2 = words.slice(mid).join(" ");
        wCtx.fillText(l1, r - 16, -7);
        wCtx.fillText(l2, r - 16, 7);
      } else {
        wCtx.fillText(p.label, r - 16, 0);
      }
      wCtx.restore();
    });

    // 18 luminous pearl pegs along outer rim
    const pegs = n * 3;
    for (let k = 0; k < pegs; k++) {
      const pa = wheelAngle + (k / pegs) * Math.PI * 2;
      const px = cx + Math.cos(pa) * (r + 7.5);
      const py = cy + Math.sin(pa) * (r + 7.5);
      wCtx.fillStyle = isDim ? "#f5dfca" : "#fffdf9";
      wCtx.beginPath();
      wCtx.arc(px, py, 2.7, 0, Math.PI * 2);
      wCtx.fill();
    }

    // Center rose-gold medallion hub
    const hubGrad = wCtx.createLinearGradient(cx - 24, cy - 24, cx + 24, cy + 24);
    hubGrad.addColorStop(0, "#c64b7c");
    hubGrad.addColorStop(1, "#8f2650");
    wCtx.fillStyle = hubGrad;
    wCtx.beginPath();
    wCtx.arc(cx, cy, 26, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.strokeStyle = "#f2dec3";
    wCtx.lineWidth = 2.5;
    wCtx.stroke();

    if (window.LilyGames?.drawStargazerLily) {
      window.LilyGames.drawStargazerLily(wCtx, cx, cy, 14, 1, 0, true);
    }
  }
  window.addEventListener("atelier-theme-change", drawSpinWheel);

  drawSpinWheel();

  spinBtn.addEventListener("click", () => {
    if (wheelSpinning) return;
    const prizes = config.wheelPrizes || [];
    if (!prizes.length) return;

    wheelSpinning = true;
    spinBtn.disabled = true;
    claimPrizeBtn.hidden = true;

    const startAngle = wheelAngle;
    const extraSpins = Math.PI * 2 * (5.5 + Math.random() * 2.5);
    const totalDelta = extraSpins + Math.random() * Math.PI * 2;
    const duration = 3900;
    const startTs = performance.now();
    const pegArc = (Math.PI * 2) / (prizes.length * 3);
    let lastPegIdx = Math.floor(wheelAngle / pegArc);

    function animateSpin(now) {
      const t = Math.min(1, (now - startTs) / duration);
      const easeOut = 1 - Math.pow(1 - t, 3.6);
      wheelAngle = startAngle + totalDelta * easeOut;
      drawSpinWheel();

      const currPegIdx = Math.floor(wheelAngle / pegArc);
      if (currPegIdx !== lastPegIdx) {
        lastPegIdx = currPegIdx;
        playWheelTick();
        wheelPointer.classList.add("is-tick");
        window.setTimeout(() => wheelPointer.classList.remove("is-tick"), 70);
      }

      if (t < 1) {
        window.requestAnimationFrame(animateSpin);
      } else {
        wheelSpinning = false;
        spinBtn.disabled = false;

        const arc = (Math.PI * 2) / prizes.length;
        const normalized = ((Math.PI * 1.5 - wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const winIdx = Math.floor(normalized / arc) % prizes.length;
        latestWonPrize = prizes[winIdx];

        wheelResultTitle.textContent = `Hadiah buat sayang: ${latestWonPrize.label}`;
        wheelResultDesc.textContent = latestWonPrize.detail;
        claimPrizeBtn.hidden = false;
        store?.patch({ lastWonPrize: latestWonPrize });
        store?.sendCareEvent("wheel_spin", { label: latestWonPrize.label });
        spawnPetals(22);
        playSparkleChord();
        gentleVibrate([25, 45, 30]);
      }
    }

    playChime(523.25, 0.5, 0.028);
    window.requestAnimationFrame(animateSpin);
  });

  claimPrizeBtn.addEventListener("click", async () => {
    if (!latestWonPrize) return;
    const msg = `Halo sayang, aku baru putar Roda Hadiah Atelier Lily terus dapet: ${latestWonPrize.label}! Mau klaim sekarang ya ayy.`;
    const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
    if (cleanWa) {
      window.open(`https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      return;
    }
    try {
      await navigator.clipboard.writeText(msg);
      wheelResultDesc.textContent = "Pesan klaim hadiah tersalin! Tinggal tempel di chat WhatsApp ya.";
    } catch {
      wheelResultDesc.textContent = msg;
    }
  });

  // --- 3 Rose-Gold Scratch-Off Coupons (Crisp Retina DPR + Silky Brush + Quick Open) ---
  const couponGrid = document.getElementById("coupon-grid");
  let scratchedSet = new Set(Array.isArray(store?.getState()?.scratchedCoupons) ? store.getState().scratchedCoupons : []);

  function paintFoil(canvas, label) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#ebd1c5");
    g.addColorStop(0.5, "#dfb0bf");
    g.addColorStop(1, "#e7cbb4");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 1.25;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.fillStyle = "#592238";
    ctx.font = 'italic 500 20px "Fraunces", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, w / 2, h / 2 - 10);
    ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("Gosok pelan di sini", w / 2, h / 2 + 16);
    return true;
  }

  const couponCanvases = [];
  function renderScratchCoupons() {
    couponGrid.innerHTML = "";
    couponCanvases.length = 0;

    (config.scratchCoupons || []).forEach((c) => {
      const done = scratchedSet.has(c.id);
      const wrap = document.createElement("div");
      wrap.className = `scratch-card${done ? " is-revealed" : ""}`;
      wrap.innerHTML = `
        <div class="scratch-underneath">
          <p class="scratch-label">${c.label}</p>
          <h3>${c.title}</h3>
          <p>${c.desc}</p>
          <button type="button" class="coupon-claim-btn">Klaim ke WA Sayang</button>
        </div>
        <canvas class="scratch-canvas" aria-label="${c.label} — gosok untuk membuka"></canvas>
        <button type="button" class="scratch-quick-btn" aria-label="Buka langsung ${c.label}">Buka langsung</button>
      `;
      couponGrid.appendChild(wrap);

      const revealCoupon = (cx, cy) => {
        if (wrap.classList.contains("is-revealed")) return;
        wrap.classList.add("is-revealed");
        scratchedSet.add(c.id);
        store?.patch({ scratchedCoupons: [...scratchedSet] });
        showToast(`Kupon "${c.title}" berhasil kebuka!`);
        spawnPetals(16, cx, cy);
        playSparkleChord();
      };

      const quickBtn = wrap.querySelector(".scratch-quick-btn");
      if (quickBtn) {
        quickBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          revealCoupon(e.clientX, e.clientY);
        });
      }

      const claimBtn = wrap.querySelector(".coupon-claim-btn");
      claimBtn.addEventListener("click", async () => {
        const msg = `Halo sayang, aku baru gosok ${c.label} (${c.title}) di Atelier Lily! Mau klaim sekarang ya ayy.`;
        const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
        if (cleanWa) {
          window.open(`https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
          return;
        }
        try {
          await navigator.clipboard.writeText(msg);
          claimBtn.textContent = "Tersalin ke clipboard!";
        } catch {
          claimBtn.textContent = "Buka WA untuk klaim";
        }
      });

      const canvas = wrap.querySelector(".scratch-canvas");
      if (done) return;
      const entry = { canvas, label: c.label, painted: false, wrap, lastW: 0 };
      couponCanvases.push(entry);

      let dragging = false;
      let lastPt = null;
      let ticks = 0;
      const scratchAt = (cx, cy) => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const x = ((cx - rect.left) / Math.max(1, rect.width)) * (canvas.width / dpr);
        const y = ((cy - rect.top) / Math.max(1, rect.height)) * (canvas.height / dpr);
        const ctx = canvas.getContext("2d");
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = "destination-out";
        if (lastPt) {
          ctx.lineCap = "round";
          ctx.lineWidth = 54;
          ctx.beginPath();
          ctx.moveTo(lastPt.x, lastPt.y);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x, y, 27, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        lastPt = { x, y };
        ticks += 1;
        if (ticks % 6 === 0) checkDone(cx, cy);
      };

      const checkDone = (cx, cy) => {
        if (wrap.classList.contains("is-revealed")) return;
        const px = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
        let cleared = 0;
        const step = 64;
        const total = Math.floor(px.length / step);
        for (let i = 3; i < px.length; i += step) {
          if (px[i] < 40) cleared += 1;
        }
        if (cleared / Math.max(1, total) > 0.28) {
          revealCoupon(cx, cy);
        }
      };

      canvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        dragging = true;
        lastPt = null;
        canvas.setPointerCapture?.(e.pointerId);
        scratchAt(e.clientX, e.clientY);
      });
      canvas.addEventListener("pointermove", (e) => {
        if (dragging) scratchAt(e.clientX, e.clientY);
      });
      const stop = (e) => {
        if (!dragging) return;
        dragging = false;
        lastPt = null;
        checkDone(e.clientX, e.clientY);
      };
      canvas.addEventListener("pointerup", stop);
      canvas.addEventListener("pointercancel", stop);
    });
  }

  function initScratchFoilAll(forceOnResize = false) {
    couponCanvases.forEach((entry) => {
      if (entry.wrap.classList.contains("is-revealed")) return;
      const curW = Math.round(entry.canvas.getBoundingClientRect().width);
      if ((!entry.painted || (forceOnResize && Math.abs(curW - entry.lastW) > 12)) && paintFoil(entry.canvas, entry.label)) {
        entry.painted = true;
        entry.lastW = curW;
      }
    });
  }

  window.addEventListener("resize", () => {
    if (activeRoom === "gifts") initScratchFoilAll(true);
  }, { passive: true });

  renderScratchCoupons();

  // --- 5 Stationery Love Envelopes (Crisp SVG Icons) ---
  const envelopeGrid = document.getElementById("envelope-grid");
  const lettersCountEl = document.getElementById("letters-count");
  const giftsDockBadge = document.getElementById("gifts-dock-badge");
  const secretCard = document.getElementById("secret-card");
  const secretTitle = document.getElementById("secret-title");
  const secretBody = document.getElementById("secret-body");
  const secretSign = document.getElementById("secret-sign");

  const ICON_ENVELOPE_SEALED =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"></rect><path d="M3 7l9 6 9-6"></path></svg>';
  const ICON_LILY_OPEN =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2.2 3.4 2.7 6.6 0 9-2.7-2.4-2.2-5.6 0-9z"></path><path d="M12 12c3.4-2.1 6.6-2.5 9 0-2.4 2.6-5.6 2.1-9 0z"></path><path d="M12 12c-3.4-2.1-6.6-2.5-9 0 2.4 2.6 5.6 2.1 9 0z"></path><path d="M12 12c2.1 3 2.4 5.8 0 8.2-2.4-2.4-2.1-5.2 0-8.2z"></path></svg>';

  let openedLetters = new Set(Array.isArray(store?.getState()?.openedLetters) ? store.getState().openedLetters : []);

  function renderSecretLetter() {
    const total = (config.lilyBuds || []).length;
    const sender = config.senderName || "Rasya";
    lettersCountEl.textContent = `${openedLetters.size}/${total}`;
    if (giftsDockBadge) giftsDockBadge.hidden = openedLetters.size >= total;
    if (homeLettersTitle && homeLettersSub) {
      if (openedLetters.size >= total && total > 0) {
        homeLettersTitle.textContent = `Semua ${total} surat dari ${sender} sudah terbuka`;
        homeLettersSub.textContent = "Ketuk buat baca lagi surat rahasia spesial buat sayang";
      } else {
        homeLettersTitle.textContent = `Ada ${total} surat kecil dari ${sender} buat kamu`;
        homeLettersSub.textContent = `${openedLetters.size}/${total} terbuka · ada surat rahasia di akhir`;
      }
    }
    if (openedLetters.size >= total && total > 0 && config.secretLetter) {
      secretTitle.textContent = config.secretLetter.title;
      secretBody.textContent = config.secretLetter.body;
      secretSign.textContent = `— ${config.senderName || "Aku"}`;
      secretCard.hidden = false;
    } else {
      secretCard.hidden = true;
    }
  }

  function renderEnvelopes() {
    envelopeGrid.innerHTML = "";
    (config.lilyBuds || []).forEach((bud, idx) => {
      const open = openedLetters.has(bud.id);
      const card = document.createElement("button");
      card.type = "button";
      card.className = `envelope-card${open ? " is-open" : ""}`;
      card.innerHTML = `
        <div class="env-head">
          <span class="env-tag">${bud.tag}</span>
          <span class="env-icon" aria-hidden="true">${open ? ICON_LILY_OPEN : ICON_ENVELOPE_SEALED}</span>
        </div>
        <h3 class="env-title">${bud.title}</h3>
        <p class="env-body">${open ? bud.body : "Sentuh amplop ini buat buka catatan kecil dari aku..."}</p>
      `;
      card.addEventListener("click", (e) => {
        const wasNew = !openedLetters.has(bud.id);
        openedLetters.add(bud.id);
        store?.patch({ openedLetters: [...openedLetters] });
        renderEnvelopes();

  // Save Secret Letter as a Luxury 1080x1350 Botanical Stationery Keepsake Card (HD PNG)
  const saveSecretCardBtn = document.getElementById("save-secret-card-btn");

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let current = "";
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function exportSecretLetterCard() {
    if (!config.secretLetter) return;
    const W = 1080;
    const H = 1350;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");

    // 1. Warm cream-blush luxury cotton-linen stationery backdrop
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#fffdf9");
    bg.addColorStop(0.52, "#fdf5f8");
    bg.addColorStop(1, "#f8e8ef");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // 2. Soft watercolor blush corner washes
    const wash1 = g.createRadialGradient(170, 190, 20, 170, 190, 440);
    wash1.addColorStop(0, "rgba(235, 168, 195, 0.24)");
    wash1.addColorStop(1, "rgba(235, 168, 195, 0)");
    g.fillStyle = wash1;
    g.fillRect(0, 0, W, H);

    const wash2 = g.createRadialGradient(W - 160, H - 200, 20, W - 160, H - 200, 460);
    wash2.addColorStop(0, "rgba(223, 180, 118, 0.2)");
    wash2.addColorStop(1, "rgba(223, 180, 118, 0)");
    g.fillStyle = wash2;
    g.fillRect(0, 0, W, H);

    // 3. Double champagne-gold hairline frame
    g.strokeStyle = "rgba(198, 151, 108, 0.55)";
    g.lineWidth = 2.5;
    g.strokeRect(52, 52, W - 104, H - 104);
    g.strokeStyle = "rgba(198, 151, 108, 0.26)";
    g.lineWidth = 1.5;
    g.strokeRect(68, 68, W - 136, H - 136);

    // 4. Delicate botanical Stargazer Lily centerpiece
    if (window.LilyGames?.drawStargazerLily) {
      window.LilyGames.drawStargazerLily(g, W / 2, 232, 74, 0.96, -0.1, false);
      window.LilyGames.drawStargazerLily(g, W / 2 - 96, 252, 34, 0.55, -0.45, false);
      window.LilyGames.drawStargazerLily(g, W / 2 + 96, 252, 34, 0.55, 0.45, false);
    }

    // 5. Eyebrow & ornamental gold hairline
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#b83d6e";
    g.font = '600 22px "Plus Jakarta Sans", sans-serif';
    g.fillText("ATELIER LILY PINK  ·  SURAT RAHASIA", W / 2, 368);

    g.strokeStyle = "rgba(198, 151, 108, 0.52)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(W / 2 - 120, 404);
    g.lineTo(W / 2 + 120, 404);
    g.stroke();

    // 6. Editorial display title
    g.fillStyle = "#2c1521";
    g.font = '500 54px "Fraunces", Georgia, serif';
    const titleLines = wrapCanvasText(g, config.secretLetter.title, W - 220);
    let y = 478;
    titleLines.forEach((line) => {
      g.fillText(line, W / 2, y);
      y += 68;
    });

    // 7. Warm heartfelt body text
    y += 30;
    g.fillStyle = "#5b3b4c";
    g.font = '400 32px "Plus Jakarta Sans", sans-serif';
    const bodyLines = wrapCanvasText(g, config.secretLetter.body, W - 240);
    bodyLines.forEach((line) => {
      g.fillText(line, W / 2, y);
      y += 54;
    });

    // 8. Signature & Indonesian date footer
    const signY = Math.max(y + 84, H - 230);
    g.strokeStyle = "rgba(198, 151, 108, 0.42)";
    g.beginPath();
    g.moveTo(W / 2 - 70, signY - 48);
    g.lineTo(W / 2 + 70, signY - 48);
    g.stroke();

    const sender = config.senderName || "Rasya";
    g.fillStyle = "#9b2c59";
    g.font = 'italic 500 42px "Fraunces", Georgia, serif';
    g.fillText(`Dengan sayang, ${sender}`, W / 2, signY);

    const dateStr = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
    g.fillStyle = "#8a6d7c";
    g.font = '500 21px "Plus Jakarta Sans", sans-serif';
    g.fillText(`Untuk ${(config.herName || "Sayangku")}  ·  ${dateStr}`, W / 2, signY + 56);

    const link = document.createElement("a");
    link.download = `surat-rahasia-dari-${sender.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
    playSparkleChord();
    spawnPetals(16);
    showToast("Kartu surat rahasia udah tersimpan ke galerimu ya, sayang!");
  }

  if (saveSecretCardBtn) {
    saveSecretCardBtn.addEventListener("click", exportSecretLetterCard);
  }
        spawnPetals(10, e.clientX, e.clientY);
        playChime(440 + idx * 55, 1.05, 0.032);
        if (wasNew && openedLetters.size === (config.lilyBuds || []).length) {
          spawnPetals(22);
          playSparkleChord();
          showToast("Semua 5 amplop terbuka — Surat Rahasia menunggumu!");
          store?.sendCareEvent("secret_letter_unlocked");
          window.setTimeout(() => {
            secretCard?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 180);
        }
      });
      envelopeGrid.appendChild(card);
    });
    renderSecretLetter();
  }

  renderEnvelopes();

  // Save Secret Letter as a Luxury 1080x1350 Botanical Stationery Keepsake Card (HD PNG)
  const saveSecretCardBtn = document.getElementById("save-secret-card-btn");

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let current = "";
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function exportSecretLetterCard() {
    if (!config.secretLetter) return;
    const W = 1080;
    const H = 1350;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");

    // 1. Warm cream-blush luxury cotton-linen stationery backdrop
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#fffdf9");
    bg.addColorStop(0.52, "#fdf5f8");
    bg.addColorStop(1, "#f8e8ef");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // 2. Soft watercolor blush corner washes
    const wash1 = g.createRadialGradient(170, 190, 20, 170, 190, 440);
    wash1.addColorStop(0, "rgba(235, 168, 195, 0.24)");
    wash1.addColorStop(1, "rgba(235, 168, 195, 0)");
    g.fillStyle = wash1;
    g.fillRect(0, 0, W, H);

    const wash2 = g.createRadialGradient(W - 160, H - 200, 20, W - 160, H - 200, 460);
    wash2.addColorStop(0, "rgba(223, 180, 118, 0.2)");
    wash2.addColorStop(1, "rgba(223, 180, 118, 0)");
    g.fillStyle = wash2;
    g.fillRect(0, 0, W, H);

    // 3. Double champagne-gold hairline frame
    g.strokeStyle = "rgba(198, 151, 108, 0.55)";
    g.lineWidth = 2.5;
    g.strokeRect(52, 52, W - 104, H - 104);
    g.strokeStyle = "rgba(198, 151, 108, 0.26)";
    g.lineWidth = 1.5;
    g.strokeRect(68, 68, W - 136, H - 136);

    // 4. Delicate botanical Stargazer Lily centerpiece
    if (window.LilyGames?.drawStargazerLily) {
      window.LilyGames.drawStargazerLily(g, W / 2, 232, 74, 0.96, -0.1, false);
      window.LilyGames.drawStargazerLily(g, W / 2 - 96, 252, 34, 0.55, -0.45, false);
      window.LilyGames.drawStargazerLily(g, W / 2 + 96, 252, 34, 0.55, 0.45, false);
    }

    // 5. Eyebrow & ornamental gold hairline
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#b83d6e";
    g.font = '600 22px "Plus Jakarta Sans", sans-serif';
    g.fillText("ATELIER LILY PINK  ·  SURAT RAHASIA", W / 2, 368);

    g.strokeStyle = "rgba(198, 151, 108, 0.52)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(W / 2 - 120, 404);
    g.lineTo(W / 2 + 120, 404);
    g.stroke();

    // 6. Editorial display title
    g.fillStyle = "#2c1521";
    g.font = '500 54px "Fraunces", Georgia, serif';
    const titleLines = wrapCanvasText(g, config.secretLetter.title, W - 220);
    let y = 478;
    titleLines.forEach((line) => {
      g.fillText(line, W / 2, y);
      y += 68;
    });

    // 7. Warm heartfelt body text
    y += 30;
    g.fillStyle = "#5b3b4c";
    g.font = '400 32px "Plus Jakarta Sans", sans-serif';
    const bodyLines = wrapCanvasText(g, config.secretLetter.body, W - 240);
    bodyLines.forEach((line) => {
      g.fillText(line, W / 2, y);
      y += 54;
    });

    // 8. Signature & Indonesian date footer
    const signY = Math.max(y + 84, H - 230);
    g.strokeStyle = "rgba(198, 151, 108, 0.42)";
    g.beginPath();
    g.moveTo(W / 2 - 70, signY - 48);
    g.lineTo(W / 2 + 70, signY - 48);
    g.stroke();

    const sender = config.senderName || "Rasya";
    g.fillStyle = "#9b2c59";
    g.font = 'italic 500 42px "Fraunces", Georgia, serif';
    g.fillText(`Dengan sayang, ${sender}`, W / 2, signY);

    const dateStr = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
    g.fillStyle = "#8a6d7c";
    g.font = '500 21px "Plus Jakarta Sans", sans-serif';
    g.fillText(`Untuk ${(config.herName || "Sayangku")}  ·  ${dateStr}`, W / 2, signY + 56);

    const link = document.createElement("a");
    link.download = `surat-rahasia-dari-${sender.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
    playSparkleChord();
    spawnPetals(16);
    showToast("Kartu surat rahasia udah tersimpan ke galerimu ya, sayang!");
  }

  if (saveSecretCardBtn) {
    saveSecretCardBtn.addEventListener("click", exportSecretLetterCard);
  }

  // =========================================================================
  // 7. ROOM 5: Ruang Manja (Napas 4·2·6 + Kompres Hangat + WA Concierge)
  // =========================================================================
  const breatheVisual = document.getElementById("breathe-visual");
  const breatheCue = document.getElementById("breathe-cue");
  const breatheTimer = document.getElementById("breathe-timer");
  const breatheBtn = document.getElementById("breathe-btn");

  const BREATHE_PHASES = [
    { key: "inhale", seconds: 4, cue: "Tarik napas pelan...", tone: 392 },
    { key: "hold", seconds: 2, cue: "Tahan sebentar...", tone: 440 },
    { key: "exhale", seconds: 6, cue: "Hembuskan pelan, lepas tegangnya...", tone: 329.63 }
  ];
  let breathingActive = false;
  let breatheInt = null;
  let bIdx = 0;
  let bLeft = 0;
  let bCycles = 0;

  function stopBreathing() {
    breathingActive = false;
    window.clearInterval(breatheInt);
    breatheInt = null;
    breatheVisual.setAttribute("data-phase", "idle");
    breatheBtn.textContent = "Mulai napas";
    breatheCue.textContent = bCycles > 0 ? "Semoga agak lebih lega ya!" : "Biar tegang di perut pelan-pelan reda.";
    breatheTimer.textContent = bCycles > 0 ? `${bCycles} siklus selesai` : "12 detik / siklus";
  }

  function enterBreathe(idx) {
    const ph = BREATHE_PHASES[idx];
    bIdx = idx;
    bLeft = ph.seconds;
    breatheVisual.setAttribute("data-phase", ph.key);
    breatheCue.textContent = ph.cue;
    breatheTimer.textContent = `${bLeft} detik`;
    playChime(ph.tone, 1.35, 0.025);
    if (ph.key === "inhale") gentleVibrate([16, 40, 16]);
    else if (ph.key === "hold") gentleVibrate(10);
    else gentleVibrate([24, 50, 14]);
  }

  breatheBtn.addEventListener("click", () => {
    if (breathingActive) return stopBreathing();
    breathingActive = true;
    breatheBtn.textContent = "Berhenti";
    enterBreathe(0);
    breatheInt = window.setInterval(() => {
      bLeft -= 1;
      if (bLeft <= 0) {
        const next = (bIdx + 1) % BREATHE_PHASES.length;
        if (next === 0) bCycles += 1;
        enterBreathe(next);
      } else {
        breatheTimer.textContent = `${bLeft} detik`;
      }
    }, 1000);
  });

  // Hold-to-Hug Heating Pad with Realistic Lub-Dub Heartbeat Haptics & Warm Screen Aura
  const hugPad = document.getElementById("hug-pad");
  const hugFill = document.getElementById("hug-fill");
  const hugWarmthWash = document.getElementById("hug-warmth-wash");
  const hugWarmthAura = document.getElementById("hug-warmth-aura");
  const hugPercent = document.getElementById("hug-percent");
  const hugSub = document.getElementById("hug-sub");
  const hugResultTitle = document.getElementById("hug-result-title");
  const hugResultMessage = document.getElementById("hug-result-message");

  let hugProg = 0;
  let hugDown = false;
  let hugCompletedThisHold = false;
  let hugRaf = null;
  let lastHugTs = 0;
  let hugHeartbeatInt = null;
  let hugBeatClearTimer = null;
  let hugCompleteFadeTimer = null;

  function setHugAuraLevel(ratio) {
    if (!hugWarmthAura) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    hugWarmthAura.style.setProperty("--hug-glow", clamped.toFixed(3));
    hugWarmthAura.classList.toggle("is-active", clamped > 0.02);
  }

  function triggerHeartbeatPulse() {
    gentleVibrate([95, 115, 70]);
    playHeartbeatSound();
    hugWarmthAura?.classList.add("is-beat");
    hugPad?.classList.add("is-beat");
    if (hugBeatClearTimer) window.clearTimeout(hugBeatClearTimer);
    hugBeatClearTimer = window.setTimeout(() => {
      hugWarmthAura?.classList.remove("is-beat");
      hugPad?.classList.remove("is-beat");
    }, 340);
  }

  function startHugHeartbeat() {
    if (hugCompleteFadeTimer) {
      window.clearTimeout(hugCompleteFadeTimer);
      hugCompleteFadeTimer = null;
    }
    stopHugHeartbeat();
    ensureAudio();
    triggerHeartbeatPulse();
    hugHeartbeatInt = window.setInterval(() => {
      if (!hugDown) return stopHugHeartbeat();
      triggerHeartbeatPulse();
    }, 860);
  }

  function stopHugHeartbeat(cancelVibe = false) {
    if (hugHeartbeatInt) {
      window.clearInterval(hugHeartbeatInt);
      hugHeartbeatInt = null;
    }
    if (hugBeatClearTimer) {
      window.clearTimeout(hugBeatClearTimer);
      hugBeatClearTimer = null;
    }
    if (cancelVibe) gentleVibrate(0);
    hugWarmthAura?.classList.remove("is-beat");
    hugPad?.classList.remove("is-beat");
  }

  function scheduleHugTick() {
    if (hugRaf !== null) {
      window.cancelAnimationFrame(hugRaf);
      hugRaf = null;
    }
    hugRaf = window.requestAnimationFrame(tickHug);
  }

  function tickHug(ts) {
    hugRaf = null;
    if (!lastHugTs) lastHugTs = ts;
    const dt = Math.min(60, ts - lastHugTs);
    lastHugTs = ts;
    if (hugDown) {
      if (hugProg < 100) {
        hugProg = Math.min(100, hugProg + dt * 0.032);
        hugFill.style.height = `${hugProg}%`;
        hugWarmthWash.style.opacity = String((hugProg / 100).toFixed(2));
        setHugAuraLevel(Math.max(0.28, hugProg / 100));
        hugPercent.textContent = `${Math.round(hugProg)}%`;
        hugSub.textContent = "hangat";
        hugPad.classList.toggle("is-filled", hugProg > 55);
      }
      if (hugProg >= 100 && !hugCompletedThisHold) {
        hugCompletedThisHold = true;
        hugPercent.textContent = "100%";
        hugSub.textContent = "dipeluk terus";
        hugResultTitle.textContent = config.hugCompleteTitle || "Pelukan jarak jauh terkirim!";
        hugResultMessage.textContent = config.hugCompleteMessage || "";
        const rect = hugPad.getBoundingClientRect();
        spawnPetals(18, rect.left + rect.width / 2, rect.top + rect.height / 2);
        playSparkleChord();
        showToast("Pelukan 100% — tahan terus selama kamu mau rasain detak jantungnya ya, sayang.");
        store?.sendCareEvent("hug_complete");
      }
      // Keep running smoothly as long as her finger stays down (heartbeat & aura NEVER cut off early!)
      if (hugProg < 100) scheduleHugTick();
    } else if (hugProg > 0 && hugProg < 100) {
      hugProg = Math.max(0, hugProg - dt * 0.1);
      hugFill.style.height = `${hugProg}%`;
      hugWarmthWash.style.opacity = String((hugProg / 100).toFixed(2));
      setHugAuraLevel(hugProg / 100);
      hugPad.classList.toggle("is-filled", hugProg > 55);
      if (hugProg <= 1) {
        hugProg = 0;
        hugFill.style.height = "0%";
        hugWarmthWash.style.opacity = "0";
        setHugAuraLevel(0);
        hugPercent.textContent = "Tahan";
        hugSub.textContent = "peluk jauh";
        return;
      }
      hugPercent.textContent = `${Math.round(hugProg)}%`;
      scheduleHugTick();
    }
  }

  hugPad.addEventListener("contextmenu", (e) => e.preventDefault());
  hugPad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    hugPad.setPointerCapture?.(e.pointerId);
    if (hugProg >= 100) {
      hugProg = 0;
      hugFill.style.height = "0%";
      hugPad.classList.remove("is-filled");
    }
    hugCompletedThisHold = false;
    hugDown = true;
    lastHugTs = 0;
    hugPad.classList.add("is-holding");
    setHugAuraLevel(0.28);
    startHugHeartbeat();
    scheduleHugTick();
  });
  const releaseHug = () => {
    if (!hugDown) return;
    hugDown = false;
    stopHugHeartbeat(true);
    hugPad.classList.remove("is-holding");
    if (hugProg >= 100) {
      hugSub.textContent = "terkirim";
      hugCompleteFadeTimer = window.setTimeout(() => {
        setHugAuraLevel(0);
        hugCompleteFadeTimer = null;
      }, 750);
    } else {
      lastHugTs = 0;
      scheduleHugTick();
    }
  };
  window.addEventListener("pointerup", releaseHug);
  window.addEventListener("pointercancel", releaseHug);

  // Cramp Pills & WhatsApp Order
  const crampPillsEl = document.getElementById("cramp-pills");
  const crampTitle = document.getElementById("cramp-title");
  const crampMessage = document.getElementById("cramp-message");
  const crampTip = document.getElementById("cramp-tip");
  const requestChipsEl = document.getElementById("request-chips");
  const customWishInput = document.getElementById("custom-wish");
  const sendWaBtn = document.getElementById("send-wa-btn");
  const requestFeedback = document.getElementById("request-feedback");

  let activeCramp = Number(store?.getState()?.crampLevel || 3) || 3;
  const selectedReqs = new Set();

  function renderCramp(lvl) {
    activeCramp = Number(lvl);
    store?.patch({ crampLevel: activeCramp });
    const levels = config.crampLevels || [];
    const m = levels.find((x) => x.level === activeCramp) || levels[2];
    if (!m) return;
    crampTitle.textContent = m.title;
    crampMessage.textContent = m.message;
    crampTip.textContent = `Saran kecil: ${m.tip}`;
    crampPillsEl.querySelectorAll(".cramp-pill").forEach((p) => {
      p.setAttribute("aria-checked", String(Number(p.getAttribute("data-level")) === activeCramp));
    });
  }

  (config.crampLevels || []).forEach((item) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cramp-pill";
    b.setAttribute("role", "radio");
    b.setAttribute("data-level", String(item.level));
    b.textContent = item.label;
    b.addEventListener("click", () => renderCramp(item.level));
    crampPillsEl.appendChild(b);
  });
  renderCramp(activeCramp);

  function updateWaButtonLabel() {
    const count = selectedReqs.size;
    sendWaBtn.textContent = count > 0 ? `Kirim ke WhatsApp aku (${count} pilihan)` : "Kirim ke WhatsApp aku";
  }

  (config.careRequests || []).forEach((req) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "request-chip";
    b.textContent = req.label;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      if (selectedReqs.has(req.id)) {
        selectedReqs.delete(req.id);
        b.setAttribute("aria-pressed", "false");
      } else {
        selectedReqs.add(req.id);
        b.setAttribute("aria-pressed", "true");
      }
      requestFeedback.textContent = "";
      updateWaButtonLabel();
    });
    requestChipsEl.appendChild(b);
  });
  updateWaButtonLabel();

  sendWaBtn.addEventListener("click", async (e) => {
    const crampObj = (config.crampLevels || []).find((c) => c.level === activeCramp);
    const picked = (config.careRequests || [])
      .filter((r) => selectedReqs.has(r.id))
      .map((r) => `- ${r.waText}`);
    const custom = customWishInput.value.trim();
    if (!picked.length && !custom) {
      requestFeedback.textContent = "Pilih minimal satu keinginan dulu ya sayang, atau tulis di kolom atas.";
      return;
    }

    const lines = [
      `Halo sayang, aku lagi red day hari pertama nih.`,
      crampObj ? `Kondisi perut: ${crampObj.label.toLowerCase()}.` : ""
    ].filter(Boolean);
    if (picked.length) {
      lines.push("Aku lagi pengen:");
      lines.push(...picked);
    }
    if (custom) lines.push(`Tambahan: ${custom}`);

    const msg = lines.join("\n");
    const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
    const summaryLabel = [crampObj?.label, ...picked.map((p) => p.replace(/^- /, "")), custom]
      .filter(Boolean)
      .join(" · ")
      .slice(0, 140);
    store?.sendCareEvent("wa_care_request", { label: summaryLabel });
    spawnPetals(16, e.clientX, e.clientY);
    playSparkleChord();

    if (cleanWa) {
      requestFeedback.textContent = "Membuka WhatsApp dengan pesan siap kirim...";
      window.open(`https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      return;
    }

    try {
      await navigator.clipboard.writeText(msg);
      requestFeedback.textContent = "Pesannya tersalin! Tinggal tempel di WhatsApp (atau isi nomor WA kamu di ikon pengaturan kanan atas).";
    } catch {
      requestFeedback.textContent = msg;
    }
  });

  // Soft Self-Care Check-in (Gentle Day-1 Comfort Prompts)
  const careCheckListEl = document.getElementById("care-check-list");
  const careCheckCountEl = document.getElementById("care-check-count");
  const careCheckNoteEl = document.getElementById("care-check-note");
  const CARE_CHECK_ITEMS = [
    {
      id: "water",
      label: "Minum air hangat dikit-dikit",
      praise: "Pinter banget sayang — air hangat bantu bikin perut lebih enakan."
    },
    {
      id: "eat",
      label: "Makan dikit biar perut nggak kosong",
      praise: "Bagus banget ayy, yang penting ada yang hangat masuk ke perut hari ini."
    },
    {
      id: "warmth",
      label: "Selimutan atau kompres hangat",
      praise: "Nah gitu dong princessskkuuuu, nyaman-nyaman di selimut sambil rebahan ya."
    },
    {
      id: "rest",
      label: "Rebahan santai tanpa mikirin kerjaan",
      praise: "Hari ini kamu nggak wajib ngapa-ngapain kok, tayangggnyaaa acuuu — istirahat dulu yang penting."
    }
  ];
  const checkedCareSet = new Set(Array.isArray(store?.getState()?.careChecks) ? store.getState().careChecks : []);

  function renderCareChecklist(latestPraise = "") {
    if (!careCheckListEl) return;
    careCheckListEl.innerHTML = "";
    CARE_CHECK_ITEMS.forEach((item) => {
      const done = checkedCareSet.has(item.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `care-check-item${done ? " is-done" : ""}`;
      btn.setAttribute("aria-pressed", String(done));
      btn.innerHTML = `<span class="care-check-box" aria-hidden="true">${done ? "✓" : ""}</span><span>${item.label}</span>`;
      btn.addEventListener("click", (e) => {
        if (checkedCareSet.has(item.id)) {
          checkedCareSet.delete(item.id);
          store?.patch({ careChecks: [...checkedCareSet] });
          renderCareChecklist("");
        } else {
          checkedCareSet.add(item.id);
          store?.patch({ careChecks: [...checkedCareSet] });
          spawnPetals(8, e.clientX, e.clientY);
          playChime(659.25, 0.75, 0.024);
          renderCareChecklist(item.praise);
        }
      });
      careCheckListEl.appendChild(btn);
    });
    if (careCheckCountEl) careCheckCountEl.textContent = `${checkedCareSet.size}/${CARE_CHECK_ITEMS.length}`;
    if (careCheckNoteEl) {
      if (checkedCareSet.size === CARE_CHECK_ITEMS.length) {
        careCheckNoteEl.textContent = "Hebat banget princessskkuuuu udah jaga diri hari ini — aku bangga & sayang kamu banget, ayy!";
      } else if (latestPraise) {
        careCheckNoteEl.textContent = latestPraise;
      } else {
        careCheckNoteEl.textContent = "Centang pelan-pelan yang udah sempat dilakukan aja ya ayy, nggak usah dipaksa.";
      }
    }
  }
  renderCareChecklist();

  // =========================================================================
  // 8. Sender Personalization Modal
  // =========================================================================
  const customizerDialog = document.getElementById("customizer-dialog");
  const openCustomizerBtn = document.getElementById("open-customizer");
  const closeCustomizerBtn = document.getElementById("close-customizer");
  const cfgHer = document.getElementById("cfg-her-name");
  const cfgSender = document.getElementById("cfg-sender-name");
  const cfgWa = document.getElementById("cfg-wa-number");
  const applyCfgBtn = document.getElementById("apply-customizer");
  const copyLinkBtn = document.getElementById("copy-share-link");
  const cfgStatus = document.getElementById("customizer-status");

  openCustomizerBtn.addEventListener("click", () => {
    cfgHer.value = config.herName || "";
    cfgSender.value = config.senderName || "";
    cfgWa.value = config.whatsappNumber || "";
    cfgStatus.textContent = "";
    customizerDialog.showModal();
  });

  closeCustomizerBtn.addEventListener("click", () => customizerDialog.close());
  customizerDialog.addEventListener("click", (e) => {
    if (e.target === customizerDialog) customizerDialog.close();
  });

  function saveCfg() {
    const nextHer = cfgHer.value.trim() || "Sayang";
    const nextSender = cfgSender.value.trim() || "Aku";
    const nextWa = cfgWa.value.replace(/\D/g, "");
    config.herName = nextHer;
    config.senderName = nextSender;
    config.whatsappNumber = nextWa;
    store?.patch({ senderOverrides: { herName: nextHer, senderName: nextSender, whatsappNumber: nextWa } });
    renderPersonalCopy();
    initChat(true);
    renderSecretLetter();
    bouquetStudio?.render();
    showToast("Pengaturan nama & WA udah disimpan!");
    return { nextHer, nextSender, nextWa };
  }

  applyCfgBtn.addEventListener("click", () => {
    saveCfg();
    cfgStatus.textContent = "Tersimpan! Tampilan sudah diperbarui.";
  });

  copyLinkBtn.addEventListener("click", async () => {
    const { nextHer, nextSender, nextWa } = saveCfg();
    const url = new URL(window.location.href);
    url.searchParams.set("nama", nextHer);
    url.searchParams.set("dari", nextSender);
    if (nextWa) url.searchParams.set("wa", nextWa);
    else url.searchParams.delete("wa");
    try {
      await navigator.clipboard.writeText(url.toString());
      cfgStatus.textContent = "Link khusus buat dia udah tersalin!";
    } catch {
      cfgStatus.textContent = url.toString();
    }
  });

  if (new URLSearchParams(window.location.search).get("edit") === "1") {
    openCustomizerBtn.hidden = false;
    enterWorld(false);
    customizerDialog.showModal();
  }

  // =========================================================================
  // 9. Adaptive Device Class + iOS 26 Liquid Glass Sliding Lens & Range Engine
  // =========================================================================
  function syncDeviceClass() {
    const w = window.innerWidth;
    const dev = w <= 600 ? "mobile" : w <= 1024 ? "tablet" : "desktop";
    if (document.documentElement.dataset.device !== dev) {
      document.documentElement.dataset.device = dev;
    }
  }
  syncDeviceClass();
  window.addEventListener("resize", syncDeviceClass, { passive: true });

  const liquidBarControllers = [];

  function attachLiquidGlassBar(container, itemSelector, opts = {}) {
    if (!container) return null;
    const lens = document.createElement("span");
    lens.className = `liquid-lens${opts.frosted ? " is-frosted-rose" : ""}`;
    lens.setAttribute("aria-hidden", "true");
    container.classList.add("has-liquid-lens");
    container.prepend(lens);

    let glideTimer = null;
    let wasHidden = true;
    const isPersistentDock = Boolean(opts.draggable);

    function sync(instant = false) {
      const active = container.querySelector(`${itemSelector}.is-active`);
      if (!active || container.offsetWidth < 10 || active.offsetWidth < 4 || active.offsetHeight < 4) {
        lens.style.opacity = "0";
        wasHidden = true;
        return;
      }
      const shouldSnap = instant || wasHidden;
      wasHidden = false;
      lens.style.opacity = "1";
      if (shouldSnap) {
        lens.classList.remove("is-gliding");
        lens.classList.add("is-instant");
      } else {
        lens.classList.remove("is-instant");
        lens.classList.add("is-gliding");
        if (glideTimer) window.clearTimeout(glideTimer);
        glideTimer = window.setTimeout(() => lens.classList.remove("is-gliding"), 380);
      }
      lens.style.width = `${active.offsetWidth}px`;
      lens.style.height = `${active.offsetHeight}px`;
      lens.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
      if (shouldSnap) {
        void lens.offsetWidth;
        lens.classList.remove("is-instant");
      }
    }

    container.addEventListener("click", () => {
      window.requestAnimationFrame(() => sync(false));
    });
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => sync(true));
      ro.observe(container);
    }

    // Interactive drag-to-slide on the floating bottom dock (like iOS 26 Liquid Glass!)
    if (opts.draggable) {
      let draggingDock = false;
      let startX = 0;
      container.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        draggingDock = true;
        startX = e.clientX;
      });
      window.addEventListener("pointermove", (e) => {
        if (!draggingDock) return;
        if (Math.abs(e.clientX - startX) < 12) return;
        const tabs = [...container.querySelectorAll(itemSelector)];
        for (const tab of tabs) {
          const r = tab.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right) {
            if (!tab.classList.contains("is-active")) {
              tab.click();
            }
            break;
          }
        }
      });
      const stopDockDrag = () => {
        draggingDock = false;
      };
      window.addEventListener("pointerup", stopDockDrag);
      window.addEventListener("pointercancel", stopDockDrag);
    }

    const ctrl = { sync, isPersistentDock };
    liquidBarControllers.push(ctrl);
    window.requestAnimationFrame(() => sync(true));
    return ctrl;
  }

  attachLiquidGlassBar(document.querySelector(".room-dock"), ".dock-tab", { draggable: true });
  document.querySelectorAll(".seg-switch").forEach((el) => attachLiquidGlassBar(el, ".seg-btn"));
  attachLiquidGlassBar(document.querySelector(".studio-mode-bar"), ".mode-pill");
  attachLiquidGlassBar(document.querySelector(".studio-cam-bar"), ".cam-pill", { frosted: true });
  attachLiquidGlassBar(document.querySelector(".tray-filter-group"), ".tray-filter-pill");

  let settleLiquidTimer = null;
  function syncAllLiquidBars(instant = false, roomSwitch = false) {
    window.requestAnimationFrame(() => {
      liquidBarControllers.forEach((c) => c.sync(roomSwitch ? !c.isPersistentDock : instant));
    });
    if (settleLiquidTimer) window.clearTimeout(settleLiquidTimer);
    settleLiquidTimer = window.setTimeout(() => {
      liquidBarControllers.forEach((c) => c.sync(true));
    }, 80);
  }

  // Re-sync whenever rooms, tabs, fonts, or viewport change!
  window.addEventListener("atelier-liquid-sync", (e) => {
    const roomSwitch = Boolean(e?.detail?.roomSwitch);
    syncAllLiquidBars(false, roomSwitch);
  });
  window.addEventListener("resize", () => syncAllLiquidBars(true), { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncAllLiquidBars(true));
  }

  // Sync Liquid Glass Range Sliders' translucent rose fill track (`--range-pct`)
  function syncLiquidRange(input) {
    if (!input) return;
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const val = Number(input.value || min);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    input.style.setProperty("--range-pct", `${pct.toFixed(1)}%`);
  }

  document.querySelectorAll('input[type="range"]').forEach((rng) => {
    syncLiquidRange(rng);
    rng.addEventListener("input", () => syncLiquidRange(rng));
    rng.addEventListener("change", () => syncLiquidRange(rng));
  });

  // Also keep puzzle size slider fill synced when quick preset pills (3x3..10x10) are clicked!
  const puzzleSizeSliderEl = document.getElementById("puzzle-size-slider");
  document.querySelectorAll("[data-puzzle-size]").forEach((btn) => {
    btn.addEventListener("click", () => window.requestAnimationFrame(() => syncLiquidRange(puzzleSizeSliderEl)));
  });
})();
