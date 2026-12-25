(() => {
  const baseConfig = window.LILY_CARE_CONFIG || {};
  const store = window.AtelierStore || null;

  // Register offline-first PWA Service Worker (graceful no-op on file:// or unsupported browsers)
  if ("serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  // Prevent accidental 2-finger pinch-zoom of the entire webpage on iOS/Android while keeping 3D Bouquet & Puzzle canvas zoom intact!
  const allowCanvasPinch = (target) => Boolean(target && target.closest && target.closest("#bouquet-canvas, #puzzle-canvas"));
  ["gesturestart", "gesturechange", "gestureend"].forEach((evName) => {
    document.addEventListener(
      evName,
      (e) => {
        if (!allowCanvasPinch(e.target)) e.preventDefault();
      },
      { passive: false }
    );
  });
  document.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches && e.touches.length > 1 && !allowCanvasPinch(e.target)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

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
  // 1C. Liquid Glass WhatsApp Handoff Sheet (Luxury Chat Bubble + Quick Addons)
  // =========================================================================
  const waSheetDialog = document.getElementById("wa-handoff-dialog");
  const waSheetCloseBtn = document.getElementById("close-wa-sheet");
  const waSheetTagEl = document.getElementById("wa-sheet-tag");
  const waSheetTitleEl = document.getElementById("wa-sheet-title");
  const waSheetSubEl = document.getElementById("wa-sheet-sub");
  const waSheetTextarea = document.getElementById("wa-sheet-message");
  const waSheetCharCount = document.getElementById("wa-sheet-char-count");
  const waSheetClearBtn = document.getElementById("wa-sheet-clear-btn");
  const waSheetAddonBtns = document.querySelectorAll("[data-wa-addon]");
  const waSheetOpenLink = document.getElementById("wa-sheet-open-link");
  const waSheetCopyBtn = document.getElementById("wa-sheet-copy-btn");
  const waSheetCopyLabel = document.getElementById("wa-sheet-copy-label");
  const waSheetNoteEl = document.getElementById("wa-sheet-note");

  function buildWaUrl(num, text) {
    const clean = String(num || "").replace(/\D/g, "");
    if (!clean) return "";
    return `https://wa.me/${clean}?text=${encodeURIComponent(text || "")}`;
  }

  function autoSizeWaTextarea() {
    if (!waSheetTextarea) return;
    waSheetTextarea.style.height = "auto";
    const nextH = Math.max(68, Math.min(168, waSheetTextarea.scrollHeight));
    waSheetTextarea.style.height = `${nextH}px`;
  }

  function syncWaSheetState() {
    if (!waSheetTextarea) return;
    const raw = waSheetTextarea.value;
    const text = raw.trim();
    if (waSheetCharCount) waSheetCharCount.textContent = `${raw.length}/500`;
    if (waSheetClearBtn) waSheetClearBtn.hidden = raw.length === 0;
    autoSizeWaTextarea();

    if (!waSheetOpenLink) return;
    const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
    if (cleanWa) {
      waSheetOpenLink.href = buildWaUrl(cleanWa, text);
      waSheetOpenLink.hidden = false;
    } else {
      waSheetOpenLink.hidden = true;
    }
  }

  function setWaSheetNote(msg = "") {
    if (!waSheetNoteEl) return;
    waSheetNoteEl.textContent = msg;
    waSheetNoteEl.hidden = !msg;
  }

  function openWhatsAppSheet({
    tag = "",
    title = "",
    subtitle = "Boleh tambahin atau ubah kata-katanya dulu sebelum dikirim ya, ayy.",
    message = ""
  } = {}) {
    const sender = (config.senderName || "Rasya").trim();
    const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
    if (!waSheetDialog || typeof waSheetDialog.showModal !== "function") {
      const url = buildWaUrl(cleanWa, message);
      if (url) window.open(url, "_blank", "noopener");
      return;
    }
    if (waSheetTitleEl) waSheetTitleEl.textContent = title || `Chat WA ${sender}`;
    if (waSheetTagEl) waSheetTagEl.textContent = tag || "Siap bales chat sayang";
    if (waSheetSubEl) {
      waSheetSubEl.textContent = subtitle;
      waSheetSubEl.hidden = !subtitle;
    }
    if (waSheetTextarea) waSheetTextarea.value = message;
    if (waSheetCopyLabel) waSheetCopyLabel.textContent = "Salin";
    setWaSheetNote(cleanWa ? "" : `Nomor WA belum diatur — klik Salin terus kirim manual ke ${sender} ya.`);
    if (!waSheetDialog.open) waSheetDialog.showModal();
    window.requestAnimationFrame(syncWaSheetState);
  }

  if (waSheetTextarea) {
    waSheetTextarea.addEventListener("input", syncWaSheetState);
  }
  if (waSheetClearBtn && waSheetTextarea) {
    waSheetClearBtn.addEventListener("click", () => {
      waSheetTextarea.value = "";
      syncWaSheetState();
      waSheetTextarea.focus();
    });
  }
  waSheetAddonBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!waSheetTextarea) return;
      const addon = btn.getAttribute("data-wa-addon") || "";
      if (!addon) return;
      const cur = waSheetTextarea.value.trim();
      const next = cur ? `${cur}\n${addon}` : addon;
      waSheetTextarea.value = next.slice(0, 500);
      syncWaSheetState();
      playChime(659.25, 0.4, 0.018);
    });
  });
  if (waSheetCloseBtn && waSheetDialog) {
    waSheetCloseBtn.addEventListener("click", () => waSheetDialog.close());
    waSheetDialog.addEventListener("click", (e) => {
      if (e.target === waSheetDialog) waSheetDialog.close();
    });
  }
  if (waSheetOpenLink && waSheetDialog) {
    waSheetOpenLink.addEventListener("click", (e) => {
      syncWaSheetState();
      if (waSheetTextarea && !waSheetTextarea.value.trim()) {
        e.preventDefault();
        setWaSheetNote("Tulis dulu pesannya di kotak atas atau tap pilihan cepat ya, ayy.");
        waSheetTextarea.focus();
        return;
      }
      playChime(659.25, 0.55, 0.022);
      showToast(`Membuka WhatsApp ke ${config.senderName || "Rasya"}...`);
      window.setTimeout(() => {
        if (waSheetDialog.open) waSheetDialog.close();
      }, 220);
    });
  }
  if (waSheetCopyBtn && waSheetTextarea) {
    waSheetCopyBtn.addEventListener("click", async () => {
      const txt = waSheetTextarea.value.trim();
      if (!txt) {
        setWaSheetNote("Belum ada pesan yang bisa disalin nih, ayy.");
        waSheetTextarea.focus();
        return;
      }
      try {
        await navigator.clipboard.writeText(txt);
        if (waSheetCopyLabel) waSheetCopyLabel.textContent = "Tersalin ✓";
        setWaSheetNote("Pesannya udah kesalin — tinggal tempel di WA ya, ayy.");
        showToast("Pesannya udah kesalin ya, ayy!");
        window.setTimeout(() => {
          if (waSheetCopyLabel) waSheetCopyLabel.textContent = "Salin";
        }, 2000);
      } catch {
        setWaSheetNote("Tekan & salin manual teks di bubble atas ya, sayang.");
      }
    });
  }
  window.AtelierWA = { openSheet: openWhatsAppSheet, buildUrl: buildWaUrl };

  // =========================================================================
  // 2. Global Soft Drifting Petals & Tap-Anywhere Mini Stargazer Blooms
  // =========================================================================
  const fxCanvas = document.getElementById("fx-canvas");
  const fxCtx = fxCanvas.getContext("2d");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const petals = [];
  const tapBlooms = [];

  let lastFxW = 0;
  let lastFxH = 0;
  function resizeFx() {
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    if (lastFxW === nw && Math.abs(nh - lastFxH) < 36) return;
    lastFxW = nw;
    lastFxH = nh;
    const dpr = Math.min(window.devicePixelRatio || 1, nw <= 768 ? 1 : 1.25);
    fxCanvas.width = Math.floor(nw * dpr);
    fxCanvas.height = Math.floor(nh * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeFx();
  window.addEventListener("resize", resizeFx, { passive: true });

  function spawnPetals(count = 14, x = null, y = null) {
    if (prefersReducedMotion) return;
    const cap = window.innerWidth <= 768 ? Math.min(count, 10) : count;
    for (let i = 0; i < cap; i++) {
      const burst = x !== null;
      petals.push({
        x: burst ? x + (Math.random() - 0.5) * 32 : Math.random() * window.innerWidth,
        y: burst ? y + (Math.random() - 0.5) * 24 : -24 - Math.random() * 120,
        vx: burst ? (Math.random() - 0.5) * 4.6 : (Math.random() - 0.35) * 0.45,
        vy: burst ? -(2.1 + Math.random() * 3.0) : 0.4 + Math.random() * 0.6,
        size: 6.5 + Math.random() * 8.0,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.045,
        phase: Math.random() * Math.PI * 2,
        opacity: burst ? 0.88 : 0.42,
        burst: true,
        life: 0,
        maxLife: 88 + Math.random() * 36
      });
    }
    startFxLoop();
  }

  function spawnTapBloom(x, y) {
    if (prefersReducedMotion) return;
    tapBlooms.push({ x, y, age: 0, maxAge: 42, rot: Math.random() * Math.PI });
    startFxLoop();
  }

  // Event-driven FX loop: 0% idle GPU & ZERO idle VRAM when no tap blooms or petal bursts are active!
  let fxRafId = null;
  let lastFxTs = 0;
  if (fxCanvas) fxCanvas.style.display = "none";

  function animateFx(ts) {
    if (document.hidden || (petals.length === 0 && tapBlooms.length === 0)) {
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (fxCanvas) fxCanvas.style.display = "none";
      fxRafId = null;
      lastFxTs = 0;
      return;
    }
    fxRafId = window.requestAnimationFrame(animateFx);
    if (!lastFxTs) lastFxTs = ts;
    const step = Math.min(2.2, Math.max(0.25, (ts - lastFxTs) / 16.6667));
    lastFxTs = ts;
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.life += step;
      p.phase += 0.028 * step;
      p.rot += p.vRot * step;
      p.vy += 0.068 * step;
      p.vx *= Math.pow(0.98, step);
      p.x += p.vx * step;
      p.y += p.vy * step;
      if (p.life > p.maxLife * 0.6) p.opacity -= 0.03 * step;
      if (p.life >= p.maxLife || p.opacity <= 0) {
        petals.splice(i, 1);
        continue;
      }

      fxCtx.save();
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.globalAlpha = Math.max(0, p.opacity);
      const s = p.size;
      fxCtx.fillStyle = "#e889b0";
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
    if (petals.length === 0 && tapBlooms.length === 0) return;
    if (fxCanvas && fxCanvas.style.display === "none") fxCanvas.style.display = "block";
    lastFxTs = 0;
    fxRafId = window.requestAnimationFrame(animateFx);
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) startFxLoop();
  });

  // Only bloom on an intentional clean TAP (NEVER on scroll start — keeps mobile scroll 100% 60/120fps!)
  let bgTapStart = null;
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.target.closest("button, a, input, textarea, canvas, iframe, dialog, #home-lily-card, .polaroid-card, .has-liquid-lens")) {
        bgTapStart = null;
        return;
      }
      bgTapStart = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    },
    { passive: true }
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!bgTapStart || bgTapStart.id !== e.pointerId) return;
      const dx = Math.abs(e.clientX - bgTapStart.x);
      const dy = Math.abs(e.clientY - bgTapStart.y);
      const dt = performance.now() - bgTapStart.t;
      bgTapStart = null;
      if (dx < 9 && dy < 9 && dt < 280) {
        spawnTapBloom(e.clientX, e.clientY);
        spawnPetals(4, e.clientX, e.clientY);
        playChime(null, 0.85, 0.022);
      }
    },
    { passive: true }
  );
  document.addEventListener("pointercancel", () => {
    bgTapStart = null;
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
    if (!silent) showToast("Timer tidurnya dimatiin ya, sayang.");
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
        showToast("Lagunya udah aku matiin pelan-pelan — bobok yang nyenyak ya, sayangku.");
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
    showToast(`Oke ayy, ${minutes} menit lagi lagunya ngecil sendiri pas kamu bobok.`);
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
          showToast("Tap sekali lagi biar lagunya muter ya, sayang.");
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
          showToast("Coba tap sekali lagi ya, sayang.");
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
        const waMsg = "Hai sayang 🌷 aku lagi buka web lily dari kamu nih, makasih ya ayy 🤍";
        chatWaDirect.href = buildWaUrl(cleanWa, waMsg);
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
        showToast("Lagunya udah muter ya sayang, sini rebahan santai.");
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
  const roomGlassVeil = document.getElementById("room-glass-veil");

  let veilTimer = null;
  function triggerGlassVeil(subtle = false, dir = 1) {
    // Skip full-screen veil on mobile (<= 768px) to prevent extra full-screen GPU overdraw!
    if (!roomGlassVeil || prefersReducedMotion || window.innerWidth <= 768) return;
    roomGlassVeil.style.setProperty("--veil-dir", String(dir >= 0 ? 1 : -1));
    roomGlassVeil.classList.remove("is-sweeping", "is-subtle");
    void roomGlassVeil.offsetWidth;
    roomGlassVeil.classList.add(subtle ? "is-subtle" : "is-sweeping");
    if (veilTimer) window.clearTimeout(veilTimer);
    veilTimer = window.setTimeout(() => {
      roomGlassVeil.classList.remove("is-sweeping", "is-subtle");
      veilTimer = null;
    }, subtle ? 380 : 440);
  }

  function triggerStageGlassRipple(el) {
    if (!el || prefersReducedMotion) return;
    el.classList.remove("is-glass-ripple");
    void el.offsetWidth;
    el.classList.add("is-glass-ripple");
    window.setTimeout(() => el.classList.remove("is-glass-ripple"), 460);
  }
  window.AtelierGlass = { ripple: triggerStageGlassRipple, veil: triggerGlassVeil };

  const GAME_ORDER = ["catch", "bouquet", "puzzle"];
  let activeGameKey = "catch";
  let gameAnimTimer = null;

  function switchGameTab(key) {
    const prevIdx = GAME_ORDER.indexOf(activeGameKey);
    const nextIdx = GAME_ORDER.indexOf(key);
    const dir = nextIdx >= prevIdx ? 1 : -1;
    const changed = key !== activeGameKey;
    activeGameKey = key;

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

    // Paint synchronously BEFORE first browser paint so opaque canvases NEVER flash black/blank!
    if (key === "catch") catchGame?.resize();
    else if (key === "bouquet") bouquetStudio?.resize();
    else if (key === "puzzle") puzzleGame?.resize();

    if (changed && !prefersReducedMotion) {
      const targetPanel = key === "catch" ? panelCatch : key === "bouquet" ? panelBouquet : panelPuzzle;
      [panelCatch, panelBouquet, panelPuzzle].forEach((el) => el?.classList.remove("is-glass-in"));
      if (targetPanel) {
        targetPanel.style.setProperty("--pane-dir", String(dir));
        targetPanel.classList.add("is-glass-in");
        if (gameAnimTimer) window.clearTimeout(gameAnimTimer);
        gameAnimTimer = window.setTimeout(() => {
          targetPanel.classList.remove("is-glass-in");
          gameAnimTimer = null;
        }, 350);
      }
      triggerGlassVeil(true, dir);
    }

    window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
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

  // Multi-Room Navigation with Directional Liquid Glass Cross-Dissolve
  const rooms = document.querySelectorAll(".room");
  const dockTabs = document.querySelectorAll(".dock-tab[data-room-target]");
  const ROOM_ORDER = ["home", "play", "chat", "gifts", "care"];
  let roomLeaveTimer = null;
  let roomEnterTimer = null;

  function clearRoomTransitions() {
    if (roomLeaveTimer) {
      window.clearTimeout(roomLeaveTimer);
      roomLeaveTimer = null;
    }
    if (roomEnterTimer) {
      window.clearTimeout(roomEnterTimer);
      roomEnterTimer = null;
    }
    rooms.forEach((r) => r.classList.remove("is-leaving", "is-entering"));
  }

  function switchRoom(roomKey) {
    if (roomKey === activeRoom) return;
    const prevKey = activeRoom;
    const prevIdx = ROOM_ORDER.indexOf(prevKey);
    const nextIdx = ROOM_ORDER.indexOf(roomKey);
    const dir = nextIdx >= prevIdx ? 1 : -1;
    const isMobileViewport = window.innerWidth <= 768;
    const prevRoomEl = document.querySelector(`.room[data-room="${prevKey}"]`);
    const nextRoomEl = document.querySelector(`.room[data-room="${roomKey}"]`);
    const leaveTop = !isMobileViewport && prevRoomEl ? prevRoomEl.offsetTop : 82;

    clearRoomTransitions();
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

    // Reset scroll cleanly to top for the newly active room
    const prevScroll = window.scrollY || document.documentElement.scrollTop || 0;
    if (prevScroll > 0) {
      window.scrollTo({ top: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }

    if (!prefersReducedMotion && prevRoomEl && nextRoomEl && prevRoomEl !== nextRoomEl) {
      const startX = prevRoomEl.dataset.dragShiftX || "0px";
      const startScale = prevRoomEl.dataset.dragScale || "1";
      const startOpacity = prevRoomEl.dataset.dragOpacity || "0.94";
      delete prevRoomEl.dataset.dragShiftX;
      delete prevRoomEl.dataset.dragScale;
      delete prevRoomEl.dataset.dragOpacity;
      prevRoomEl.classList.remove("is-drag-scrubbing", "is-drag-returning");
      prevRoomEl.style.transform = "";
      prevRoomEl.style.opacity = "";

      // On mobile (<= 768px), animate ONE single GPU room layer (avoids 2x full-page texture upload stutter!)
      if (!isMobileViewport) {
        prevRoomEl.style.setProperty("--room-dir", String(dir));
        prevRoomEl.style.setProperty("--leave-top", `${Math.max(0, leaveTop - prevScroll)}px`);
        prevRoomEl.style.setProperty("--leave-start-x", startX);
        prevRoomEl.style.setProperty("--leave-start-scale", startScale);
        prevRoomEl.style.setProperty("--leave-start-opacity", startOpacity);
        prevRoomEl.classList.add("is-leaving");

        roomLeaveTimer = window.setTimeout(() => {
          prevRoomEl.classList.remove("is-leaving");
          prevRoomEl.style.removeProperty("--leave-start-x");
          prevRoomEl.style.removeProperty("--leave-start-scale");
          prevRoomEl.style.removeProperty("--leave-start-opacity");
          roomLeaveTimer = null;
        }, 300);
      }

      nextRoomEl.style.setProperty("--room-dir", String(dir));
      nextRoomEl.classList.add("is-entering");

      triggerGlassVeil(false, dir);

      roomEnterTimer = window.setTimeout(() => {
        nextRoomEl.classList.remove("is-entering");
        roomEnterTimer = null;
      }, 380);
    }

    playChime(587.33, 0.75, 0.022);

    if (roomKey === "play") {
      // Paint synchronously BEFORE first browser paint so canvases never flash blank!
      if (!panelCatch.hidden) catchGame?.resize();
      if (!panelBouquet.hidden) bouquetStudio?.resize();
      if (panelPuzzle && !panelPuzzle.hidden) puzzleGame?.resize();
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
      text: "Sini-siniii kasian banget cantikkk acuuu… tarik napas pelan bareng aku dulu sambil hangetin perutnya ya, ndaa boleh ditahan sendiri.",
      cta: "Sini aku peluk jauh →",
      room: "care"
    },
    manja: {
      text: "Yey hari ini jadwalnya aku manjain princessskkuuuu full! Coba puter roda manja atau gosok kuponnya deh, tinggal klaim ke aku.",
      cta: "Buka Roda Manja →",
      room: "gifts"
    },
    mellow: {
      text: "Gapapa banget kalau lagi pengen nangis, sini aku emongin ayy—cerita aja semua ke aku, aku dengerin terus.",
      cta: "Sini cerita sama aku →",
      room: "chat"
    },
    main: {
      text: "Sini santai dulu ya ayy—coba rangkai buket lily atau main puzzle biar lupa bentar sama sakit perutnya, cantik.",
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
    const lines = config.hugWhispers || ["Satu pelukan hangat buat tayangnyaaa acuuu!"];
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
    homeLilyCard.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        const rect = homeLilyCard.getBoundingClientRect();
        const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -6;
        const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
        homeLilyCard.style.transform = `perspective(900px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
      },
      { passive: true }
    );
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

  // Free-text composer: NEVER fake a bot reply! Opens polished Liquid Glass WA Handoff Sheet!
  if (chatWaDirect) {
    chatWaDirect.addEventListener("click", (e) => {
      const cleanWa = (config.whatsappNumber || "").replace(/\D/g, "");
      if (!cleanWa) return;
      e.preventDefault();
      openWhatsAppSheet({
        title: `Chat WA ${config.senderName || "Rasya"}`,
        tag: "Siap bales chat sayang",
        subtitle: "Boleh tambahin kata-kata dulu di bubble bawah ya, ayy.",
        message: "Hai sayang 🌷 aku lagi buka web lily dari kamu nih, makasih ya ayy 🤍"
      });
    });
  }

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
        appendChatBubble("Siap masuk WA Rasya · tap buat buka lagi ↗", "wa-sent", text);
        openWhatsAppSheet({
          title: `Kirim ke ${config.senderName || "Rasya"}`,
          tag: "Pesan udah siap dikirim",
          subtitle: "Cek dulu pesannya di bawah, tinggal pencet Kirim ke WhatsApp ya sayang.",
          message: text
        });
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
      appendChatBubble("Hai sayang… gimana perutnya hari ini? Sini ndaa usah sok kuat sendirian ya, aku emongin dari sini ayy.", "him", "", true);
      appendChatBubble("Kalau lagi pengen manja, cerita, atau butuh ditemenin, pencet aja pesan di bawah—atau ketik langsung biar masuk ke WA aku ya, tayangnyaaa acuuu.", "him", "", true);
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
      showToast("Chat-nya udah diulang dari awal ya, ayy.");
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

  const GIFT_ORDER = ["wheel", "coupons", "letters"];
  let activeGiftKey = "wheel";
  let giftAnimTimer = null;

  function switchGiftTab(key) {
    const prevIdx = GIFT_ORDER.indexOf(activeGiftKey);
    const nextIdx = GIFT_ORDER.indexOf(key);
    const dir = nextIdx >= prevIdx ? 1 : -1;
    const changed = key !== activeGiftKey;
    activeGiftKey = key;

    giftTabs.forEach((b) => {
      const active = b.getAttribute("data-gift-tab") === key;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    Object.entries(giftPanes).forEach(([k, el]) => {
      el.hidden = k !== key;
      el.classList.remove("is-glass-in");
    });
    if (changed && !prefersReducedMotion && giftPanes[key]) {
      const pane = giftPanes[key];
      pane.style.setProperty("--pane-dir", String(dir));
      pane.classList.add("is-glass-in");
      if (giftAnimTimer) window.clearTimeout(giftAnimTimer);
      giftAnimTimer = window.setTimeout(() => {
        pane.classList.remove("is-glass-in");
        giftAnimTimer = null;
      }, 350);
      triggerGlassVeil(true, dir);
    }
    if (key === "wheel") window.requestAnimationFrame(drawSpinWheel);
    if (key === "coupons") window.requestAnimationFrame(initScratchFoilAll);
    window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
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

  const wheelCacheCanvas = document.createElement("canvas");
  const wheelCacheCtx = wheelCacheCanvas.getContext("2d");
  let wheelCacheKey = "";

  function rebuildSpinWheelCache(size, dpr, isDim, prizes) {
    const targetPx = Math.round(size * dpr);
    wheelCacheCanvas.width = targetPx;
    wheelCacheCanvas.height = targetPx;
    wheelCacheCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wheelCacheCtx.clearRect(0, 0, size, size);

    const wheelPalette = isDim ? WHEEL_COLORS_DIM : WHEEL_COLORS_LIGHT;
    const n = Math.max(1, prizes.length);
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 4;
    const r = outerR - 12;
    const arc = (Math.PI * 2) / n;

    // Outer champagne-gold double rim
    const rimGrad = wheelCacheCtx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, isDim ? "#b68860" : "#e9cfb0");
    rimGrad.addColorStop(0.5, isDim ? "#e3bc94" : "#c6976c");
    rimGrad.addColorStop(1, isDim ? "#a57953" : "#e9cfb0");
    wheelCacheCtx.fillStyle = rimGrad;
    wheelCacheCtx.beginPath();
    wheelCacheCtx.arc(cx, cy, outerR, 0, Math.PI * 2);
    wheelCacheCtx.fill();

    wheelCacheCtx.fillStyle = isDim ? "#22151e" : "#fffdfe";
    wheelCacheCtx.beginPath();
    wheelCacheCtx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    wheelCacheCtx.fill();

    // Slices
    prizes.forEach((p, i) => {
      const start = i * arc;
      const end = start + arc;

      wheelCacheCtx.beginPath();
      wheelCacheCtx.moveTo(cx, cy);
      wheelCacheCtx.arc(cx, cy, r, start, end);
      wheelCacheCtx.closePath();
      wheelCacheCtx.fillStyle = wheelPalette[i % wheelPalette.length];
      wheelCacheCtx.fill();
      wheelCacheCtx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.34)" : "rgba(198, 151, 108, 0.4)";
      wheelCacheCtx.lineWidth = 1.6;
      wheelCacheCtx.stroke();

      wheelCacheCtx.save();
      wheelCacheCtx.translate(cx, cy);
      wheelCacheCtx.rotate(start + arc / 2);
      wheelCacheCtx.fillStyle = isDim ? "#f7e9ef" : "#3a1b2b";
      wheelCacheCtx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      wheelCacheCtx.textAlign = "right";
      wheelCacheCtx.textBaseline = "middle";
      const words = p.label.split(" ");
      if (p.label.length > 14 && words.length >= 2) {
        const mid = Math.ceil(words.length / 2);
        const l1 = words.slice(0, mid).join(" ");
        const l2 = words.slice(mid).join(" ");
        wheelCacheCtx.fillText(l1, r - 16, -7);
        wheelCacheCtx.fillText(l2, r - 16, 7);
      } else {
        wheelCacheCtx.fillText(p.label, r - 16, 0);
      }
      wheelCacheCtx.restore();
    });

    // 18 luminous pearl pegs along outer rim
    const pegs = n * 3;
    for (let k = 0; k < pegs; k++) {
      const pa = (k / pegs) * Math.PI * 2;
      const px = cx + Math.cos(pa) * (r + 7.5);
      const py = cy + Math.sin(pa) * (r + 7.5);
      wheelCacheCtx.fillStyle = isDim ? "#f5dfca" : "#fffdf9";
      wheelCacheCtx.beginPath();
      wheelCacheCtx.arc(px, py, 2.7, 0, Math.PI * 2);
      wheelCacheCtx.fill();
    }

    // Center rose-gold medallion hub
    const hubGrad = wheelCacheCtx.createLinearGradient(cx - 24, cy - 24, cx + 24, cy + 24);
    hubGrad.addColorStop(0, "#c64b7c");
    hubGrad.addColorStop(1, "#8f2650");
    wheelCacheCtx.fillStyle = hubGrad;
    wheelCacheCtx.beginPath();
    wheelCacheCtx.arc(cx, cy, 26, 0, Math.PI * 2);
    wheelCacheCtx.fill();
    wheelCacheCtx.strokeStyle = "#f2dec3";
    wheelCacheCtx.lineWidth = 2.5;
    wheelCacheCtx.stroke();

    if (window.LilyGames?.drawStargazerLily) {
      window.LilyGames.drawStargazerLily(wheelCacheCtx, cx, cy, 14, 1, 0, true);
    }
  }

  function drawSpinWheel() {
    const isDim = document.body.classList.contains("is-dim");
    const prizes = config.wheelPrizes || [];
    const size = 360;
    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 768 ? 1.5 : 2);
    const targetPx = Math.round(size * dpr);
    if (wheelCanvas.width !== targetPx || wheelCanvas.height !== targetPx) {
      wheelCanvas.width = targetPx;
      wheelCanvas.height = targetPx;
    }
    const nextKey = `${isDim ? 1 : 0}|${dpr}|${prizes.map((p) => p.label).join("|")}`;
    if (wheelCacheKey !== nextKey) {
      rebuildSpinWheelCache(size, dpr, isDim, prizes);
      wheelCacheKey = nextKey;
    }
    wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wCtx.clearRect(0, 0, size, size);
    wCtx.save();
    wCtx.translate(size / 2, size / 2);
    wCtx.rotate(wheelAngle);
    wCtx.drawImage(wheelCacheCanvas, -size / 2, -size / 2, size, size);
    wCtx.restore();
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

  claimPrizeBtn.addEventListener("click", () => {
    if (!latestWonPrize) return;
    const msg = [
      "Hai sayang 🌷",
      "Aku baru puter *Roda Manja* terus dapet:",
      `✨ *${latestWonPrize.label}*`,
      "",
      "Mau klaim hadiahnya sekarang ya ayy 🤍"
    ].join("\n");
    openWhatsAppSheet({
      tag: "Klaim Hadiah Roda Manja",
      title: `Klaim: ${latestWonPrize.label}`,
      subtitle: "Pesan klaim hadiah udah disiapin rapi — tinggal tap Lanjut ke WhatsApp ya, sayang!",
      message: msg
    });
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
        showToast(`Yeay, kupon "${c.title}" udah kebuka, ayy!`);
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
      claimBtn.addEventListener("click", () => {
        const msg = [
          "Hai sayang 🌷",
          `Aku baru gosok *${c.label} — ${c.title}* nih!`,
          "",
          "Mau tuker kuponnya sekarang ya ayy 🤍"
        ].join("\n");
        openWhatsAppSheet({
          tag: `Tukar ${c.label}`,
          title: `Klaim: ${c.title}`,
          subtitle: "Kupon udah siap dituker ke WhatsApp — boleh tambahin catatan kecil kalau mau ya, ayy.",
          message: msg
        });
      });

      const canvas = wrap.querySelector(".scratch-canvas");
      if (done) return;
      const entry = { canvas, label: c.label, painted: false, wrap, lastW: 0 };
      couponCanvases.push(entry);

      let dragging = false;
      let lastPt = null;
      let scratchRect = null;
      const GRID_COLS = 24;
      const GRID_ROWS = 12;
      const totalCells = GRID_COLS * GRID_ROWS;
      const clearedGrid = new Uint8Array(totalCells);
      let clearedCount = 0;
      const scratchCtx = canvas.getContext("2d");

      const markClearedCoverage = (x, y, cssW, cssH, radius) => {
        if (cssW < 10 || cssH < 10) return;
        const minC = Math.max(0, Math.floor(((x - radius) / cssW) * GRID_COLS));
        const maxC = Math.min(GRID_COLS - 1, Math.floor(((x + radius) / cssW) * GRID_COLS));
        const minR = Math.max(0, Math.floor(((y - radius) / cssH) * GRID_ROWS));
        const maxR = Math.min(GRID_ROWS - 1, Math.floor(((y + radius) / cssH) * GRID_ROWS));
        const r2 = radius * radius;
        for (let row = minR; row <= maxR; row++) {
          const cyCell = ((row + 0.5) / GRID_ROWS) * cssH;
          const dy = cyCell - y;
          for (let col = minC; col <= maxC; col++) {
            const idx = row * GRID_COLS + col;
            if (clearedGrid[idx]) continue;
            const cxCell = ((col + 0.5) / GRID_COLS) * cssW;
            const dx = cxCell - x;
            if (dx * dx + dy * dy <= r2) {
              clearedGrid[idx] = 1;
              clearedCount += 1;
            }
          }
        }
      };

      const scratchAt = (cx, cy) => {
        const rect = scratchRect || canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = canvas.width / dpr;
        const cssH = canvas.height / dpr;
        const x = ((cx - rect.left) / Math.max(1, rect.width)) * cssW;
        const y = ((cy - rect.top) / Math.max(1, rect.height)) * cssH;
        scratchCtx.save();
        scratchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        scratchCtx.globalCompositeOperation = "destination-out";
        if (lastPt) {
          scratchCtx.lineCap = "round";
          scratchCtx.lineWidth = 54;
          scratchCtx.beginPath();
          scratchCtx.moveTo(lastPt.x, lastPt.y);
          scratchCtx.lineTo(x, y);
          scratchCtx.stroke();
          markClearedCoverage((lastPt.x + x) * 0.5, (lastPt.y + y) * 0.5, cssW, cssH, 27);
        }
        scratchCtx.beginPath();
        scratchCtx.arc(x, y, 27, 0, Math.PI * 2);
        scratchCtx.fill();
        scratchCtx.restore();
        markClearedCoverage(x, y, cssW, cssH, 27);
        lastPt = { x, y };
        if (clearedCount / totalCells > 0.32) {
          revealCoupon(cx, cy);
        }
      };

      canvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        dragging = true;
        lastPt = null;
        scratchRect = canvas.getBoundingClientRect();
        canvas.setPointerCapture?.(e.pointerId);
        scratchAt(e.clientX, e.clientY);
      });
      canvas.addEventListener("pointermove", (e) => {
        if (dragging) scratchAt(e.clientX, e.clientY);
      });
      const stop = () => {
        if (!dragging) return;
        dragging = false;
        lastPt = null;
        scratchRect = null;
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
        homeLettersTitle.textContent = `Semua ${total} surat dari ${sender} udah kebuka`;
        homeLettersSub.textContent = "Tap buat baca lagi surat rahasia spesial buat kamu";
      } else {
        homeLettersTitle.textContent = `Ada ${total} surat kecil dari ${sender} buat manjain kamu`;
        homeLettersSub.textContent = `${openedLetters.size}/${total} kebuka · di akhir ada surat rahasia buat kamu`;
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
        spawnPetals(10, e.clientX, e.clientY);
        playChime(440 + idx * 55, 1.05, 0.032);
        if (wasNew && openedLetters.size === (config.lilyBuds || []).length) {
          spawnPetals(22);
          playSparkleChord();
          showToast("Semua 5 amplop kebuka — ada Surat Rahasia buat kamu!");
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
    const recipient = (config.recipientName || "Yuwi").trim();
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#b83d6e";
    g.font = '600 22px "Plus Jakarta Sans", sans-serif';
    g.fillText(`UNTUK ${recipient.toUpperCase()}  ·  SURAT RAHASIA`, W / 2, 368);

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
    g.fillText(`Untuk ${recipient}  ·  ${dateStr}`, W / 2, signY + 56);

    const link = document.createElement("a");
    link.download = `surat-rahasia-untuk-${recipient.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
    playSparkleChord();
    spawnPetals(16);
    showToast("Kartu surat rahasia udah kesimpan ke galeri kamu ya, sayang!");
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
    { key: "exhale", seconds: 6, cue: "Buang napas pelan-pelan, lepasin capeknya...", tone: 329.63 }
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
    breatheCue.textContent = bCycles > 0 ? "Pinter banget sayang, semoga perutnya lebih lega ya!" : "Ikutin pelan-pelan bareng aku ya, biar perutnya enakan.";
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
        hugFill.style.transform = `scaleY(${(hugProg / 100).toFixed(4)})`;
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
        showToast("Pelukan 100% — tahan aja terus selama kamu masih pengen aku peluk ya, sayang.");
        store?.sendCareEvent("hug_complete");
      }
      // Keep running smoothly as long as her finger stays down (heartbeat & aura NEVER cut off early!)
      if (hugProg < 100) scheduleHugTick();
    } else if (hugProg > 0 && hugProg < 100) {
      hugProg = Math.max(0, hugProg - dt * 0.1);
      hugFill.style.transform = `scaleY(${(hugProg / 100).toFixed(4)})`;
      hugWarmthWash.style.opacity = String((hugProg / 100).toFixed(2));
      setHugAuraLevel(hugProg / 100);
      hugPad.classList.toggle("is-filled", hugProg > 55);
      if (hugProg <= 1) {
        hugProg = 0;
        hugFill.style.transform = "scaleY(0)";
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
      hugFill.style.transform = "scaleY(0)";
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
    crampTip.textContent = `Biar makin enakan: ${m.tip}`;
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
    sendWaBtn.textContent = count > 0 ? `Kirim ke WA aku (${count} pilihan)` : "Kirim ke WA aku";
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

  sendWaBtn.addEventListener("click", (e) => {
    const crampObj = (config.crampLevels || []).find((c) => c.level === activeCramp);
    const picked = (config.careRequests || [])
      .filter((r) => selectedReqs.has(r.id))
      .map((r) => `• ${r.waText}`);
    const custom = customWishInput.value.trim();
    if (!picked.length && !custom) {
      requestFeedback.textContent = "Pencet dulu kamu lagi pengen apa ya sayang, atau tulis aja di kotak atas.";
      return;
    }

    const lines = [
      "Hai sayang, aku lagi red day nih 🌷",
      ""
    ];
    if (crampObj) lines.push(`*Perut sekarang:* ${crampObj.label.toLowerCase()}`);
    if (picked.length) {
      lines.push("*Lagi pengen:*");
      lines.push(...picked);
    }
    if (custom) {
      if (picked.length) lines.push("");
      lines.push(`*Catatan kecil:* ${custom}`);
    }

    const msg = lines.join("\n");
    const summaryLabel = [crampObj?.label, ...picked.map((p) => p.replace(/^• /, "")), custom]
      .filter(Boolean)
      .join(" · ")
      .slice(0, 140);
    store?.sendCareEvent("wa_care_request", { label: summaryLabel });
    spawnPetals(16, e.clientX, e.clientY);
    playSparkleChord();

    requestFeedback.textContent = "Pesan udah siap — tinggal tap Lanjut ke WhatsApp ya, sayang.";
    openWhatsAppSheet({
      tag: "Pesan Manja Buat Rasya",
      title: "Kirim ke WA aku",
      subtitle: "Boleh tambahin apa aja dulu di bawah, terus langsung kirim ke aku ya ayy.",
      message: msg
    });
  });

  // Soft Self-Care Check-in (Gentle Red Day Comfort Prompts)
  const careCheckListEl = document.getElementById("care-check-list");
  const careCheckCountEl = document.getElementById("care-check-count");
  const careCheckNoteEl = document.getElementById("care-check-note");
  const CARE_CHECK_ITEMS = [
    {
      id: "water",
      label: "Mimik air anget dikit-dikit",
      praise: "Pinter banget bayiiik kesayangan acuuu — air anget bantu bikin perut lebih enakan."
    },
    {
      id: "eat",
      label: "Maem dikit biar perut ndaa kosong",
      praise: "Nah pinter banget ayy, yang penting ada yang anget masuk ke perut kamu hari ini."
    },
    {
      id: "warmth",
      label: "Selimutan atau kompres anget",
      praise: "Gitu dong princessskkuuuu, gulung selimut anget-anget sambil rebahan ya."
    },
    {
      id: "rest",
      label: "Rebahan manjaaa tanpa mikirin apa-apa",
      praise: "Hari ini bayiiik ndaa wajib ngapa-ngapain kok, tayangnyaaa acuuu — bobok sama manjaaa dulu aja."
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
        careCheckNoteEl.textContent = "Pinter banget princessskkuuuu udah jaga diri hari ini — aku bangga & sayang banget sama kamu, ayy!";
      } else if (latestPraise) {
        careCheckNoteEl.textContent = latestPraise;
      } else {
        careCheckNoteEl.textContent = "Centang pelan-pelan yang udah sempet kamu lakuin aja ya ayy, ndaa usah dipaksain.";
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

    const isPersistentDock = Boolean(opts.persistent);
    const isDraggable = Boolean(opts.draggable);

    // 60/120fps Damped Harmonic Spring state (velvety iOS 26 Liquid Glass glide — zero snap!)
    let initialized = false;
    let wasHidden = true;
    let isDragging = false;
    let rafId = null;
    let lastTs = 0;
    let lastContainerW = 0;
    let lastContainerH = 0;

    let x = 0, y = 0, w = 0, h = 0;
    let vx = 0, vy = 0, vw = 0, vh = 0;
    let tx = 0, ty = 0, tw = 0, th = 0;
    let baseW = 0, baseH = 0;
    let glideMetrics = [];
    let lensUnderTab = null;
    let activeDragFollow = null;

    function clearLensUnder() {
      container.classList.remove("is-bar-gliding");
      if (lensUnderTab) {
        lensUnderTab.classList.remove("is-lens-under");
        lensUnderTab = null;
      }
      glideMetrics = [];
    }

    // 100% pure float math — ZERO DOM layout reads inside 60/120fps stepSpring!
    function updateLensUnder() {
      if (isDragging || !glideMetrics.length) return;
      const cx = x + w * 0.5;
      let nearest = glideMetrics[0].el;
      let bestDist = Infinity;
      for (let i = 0; i < glideMetrics.length; i++) {
        const m = glideMetrics[i];
        const d = Math.abs(cx - m.center);
        if (d < bestDist) {
          bestDist = d;
          nearest = m.el;
        }
      }
      if (nearest !== lensUnderTab) {
        if (lensUnderTab) lensUnderTab.classList.remove("is-lens-under");
        lensUnderTab = nearest;
        if (lensUnderTab) lensUnderTab.classList.add("is-lens-under");
      }
    }

    function ensureBaseSize(nextW, nextH) {
      if (Math.abs(nextW - baseW) > 0.25 || Math.abs(nextH - baseH) > 0.25) {
        baseW = Math.max(8, nextW);
        baseH = Math.max(8, nextH);
        lens.style.width = `${baseW.toFixed(2)}px`;
        lens.style.height = `${baseH.toFixed(2)}px`;
        return true;
      }
      return false;
    }

    // 100% pure GPU transform per frame (ZERO width/height layout reflows during spring!)
    function applyLens(sx = 1, sy = 1) {
      const safeW = Math.max(8, baseW || tw || w || 8);
      const safeH = Math.max(8, baseH || th || h || 8);
      const morphX = (w / safeW) * sx;
      const morphY = (h / safeH) * sy;
      const drawX = x + (w - safeW) * 0.5;
      const drawY = y + (h - safeH) * 0.5;
      lens.style.transform =
        Math.abs(morphX - 1) < 0.0008 && Math.abs(morphY - 1) < 0.0008
          ? `translate3d(${drawX.toFixed(2)}px, ${drawY.toFixed(2)}px, 0)`
          : `translate3d(${drawX.toFixed(2)}px, ${drawY.toFixed(2)}px, 0) scale(${morphX.toFixed(4)}, ${morphY.toFixed(4)})`;
    }

    function snapToTarget() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      x = tx; y = ty; w = tw; h = th;
      vx = 0; vy = 0; vw = 0; vh = 0;
      ensureBaseSize(tw, th);
      lens.classList.remove("is-gliding");
      clearLensUnder();
      applyLens(1, 1);
    }

    function stepSpring(ts) {
      if (!lastTs) lastTs = ts - 16;
      // Tight dt cap (<= 22ms) ensures gentle start even when a heavy room mounts on the tap frame!
      const dt = Math.min(0.022, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;

      // Plush critically-soft spring: tightly glued while dragging, velvety liquid glide on release
      const k = isDragging ? 720 : 185;
      const c = isDragging ? 48 : 24;

      const ax = (tx - x) * k - vx * c;
      const ay = (ty - y) * k - vy * c;
      const aw = (tw - w) * k - vw * c;
      const ah = (th - h) * k - vh * c;

      vx += ax * dt;
      vy += ay * dt;
      vw += aw * dt;
      vh += ah * dt;

      x += vx * dt;
      y += vy * dt;
      w = Math.max(8, w + vw * dt);
      h = Math.max(8, h + vh * dt);

      const speedX = Math.abs(vx);
      let sx = 1;
      let sy = 1;
      if (!prefersReducedMotion) {
        if (isDragging) {
          const dynStretch = 1 + Math.min(0.12, speedX * 0.00016);
          sx = 1.06 * dynStretch;
          sy = 1.06 / Math.sqrt(1 + Math.min(0.09, speedX * 0.00012));
        } else {
          sx = 1 + Math.min(0.14, speedX * 0.00020);
          sy = 1 / Math.sqrt(sx);
        }
      }

      const settled =
        !isDragging &&
        Math.abs(tx - x) < 0.14 &&
        Math.abs(ty - y) < 0.14 &&
        Math.abs(tw - w) < 0.14 &&
        Math.abs(th - h) < 0.14 &&
        speedX < 1.0 &&
        Math.abs(vw) < 1.0;

      if (settled) {
        snapToTarget();
        return;
      }

      applyLens(sx, sy);
      if (isDragging && activeDragFollow) {
        activeDragFollow();
      } else {
        updateLensUnder();
      }
      rafId = window.requestAnimationFrame(stepSpring);
    }

    function wakeSpring() {
      if (prefersReducedMotion && !isDragging) {
        snapToTarget();
        return;
      }
      if (rafId === null) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(stepSpring);
      }
    }

    function sync(instant = false) {
      if (isDragging) return;
      const active = container.querySelector(`${itemSelector}.is-active`);
      const cw = container.offsetWidth;
      const ch = container.offsetHeight;
      if (!active || cw < 10 || active.offsetWidth < 4 || active.offsetHeight < 4) {
        lens.style.opacity = "0";
        wasHidden = true;
        return;
      }

      lastContainerW = cw;
      lastContainerH = ch;
      const nextTx = active.offsetLeft;
      const nextTy = active.offsetTop;
      const nextTw = active.offsetWidth;
      const nextTh = active.offsetHeight;

      const shouldSnap = instant || wasHidden || !initialized || prefersReducedMotion;
      tx = nextTx;
      ty = nextTy;
      tw = nextTw;
      th = nextTh;
      initialized = true;
      wasHidden = false;
      lens.style.opacity = "1";

      if (shouldSnap) {
        snapToTarget();
      } else {
        // Update base size AND immediately compensate transform so width NEVER pops for 1 frame!
        if (ensureBaseSize(tw, th)) {
          applyLens(1, 1);
        }
        const dist = Math.hypot(tx - x, ty - y) + Math.abs(tw - w) + Math.abs(th - h);
        if (dist > 0.35) {
          if (dist > 1) {
            lens.classList.add("is-gliding");
            // Snapshot tab centers ONCE before gliding (ZERO layout reads during 60/120fps spring!)
            glideMetrics = [...container.querySelectorAll(itemSelector)].map((el) => ({
              el,
              center: el.offsetLeft + el.offsetWidth * 0.5
            }));
            container.classList.add("is-bar-gliding");
            updateLensUnder();
          }
          wakeSpring();
        }
      }
    }

    // Specular caustic light reflection follows mouse smoothly across the glass bar (zero touch layout reads!)
    container.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        const rect = container.getBoundingClientRect();
        if (rect.width < 10) return;
        const lx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        const ly = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
        container.style.setProperty("--lg-x", `${lx.toFixed(1)}px`);
        container.style.setProperty("--lg-y", `${ly.toFixed(1)}px`);
        container.style.setProperty("--lg-sheen", "1");
      },
      { passive: true }
    );
    container.addEventListener("pointerleave", () => {
      container.style.setProperty("--lg-sheen", "0");
    });

    container.addEventListener("click", () => {
      window.requestAnimationFrame(() => sync(false));
    });
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        const cw = container.offsetWidth;
        const ch = container.offsetHeight;
        if (cw < 10) {
          lens.style.opacity = "0";
          wasHidden = true;
          return;
        }
        // Only hard-snap if bar just became visible or its real size changed — NEVER cut off an active glide!
        if (wasHidden || Math.abs(cw - lastContainerW) > 1.5 || Math.abs(ch - lastContainerH) > 1.5) {
          sync(true);
        }
      });
      ro.observe(container);
    }

    // Continuous 1:1 Finger-Following, Width-Morphing & Content-Linked iOS 26 Liquid Glass Drag!
    if (isDraggable) {
      const getDragTarget = typeof opts.getDragTarget === "function" ? opts.getDragTarget : null;
      const allowBarRubber = Boolean(opts.barRubber);
      let pointerDown = false;
      let dragPointerId = null;
      let startX = 0;
      let startY = 0;
      let startActiveTab = null;
      let startActiveCenter = 0;
      let grabOffsetX = 0;
      let dragRect = null;
      let dragMetrics = [];
      let hoveredTab = null;
      let dragTargetEl = null;
      let dragVelX = 0;
      let lastMoveX = 0;
      let lastMoveTs = 0;
      let suppressNextClick = false;
      let returnClearTimer = null;

      function smoothstep01(u) {
        const t = Math.max(0, Math.min(1, u));
        return t * t * (3 - 2 * t);
      }

      // Sync dragged room/pane inside rAF stepSpring — butter-smooth 60/120fps with ZERO raw touch jitter!
      activeDragFollow = () => {
        if (!dragTargetEl || !dragRect || prefersReducedMotion) return;
        const lensCenterNow = x + w * 0.5;
        const deltaFromStart = lensCenterNow - startActiveCenter;
        const barSpan = Math.max(80, dragRect.width * 0.72);
        const norm = Math.max(-1, Math.min(1, deltaFromStart / barSpan));
        const shiftX = -Math.sign(deltaFromStart) * Math.min(26, Math.abs(deltaFromStart) * 0.16);
        const scaleVal = 1 - Math.min(0.012, Math.abs(norm) * 0.012);
        const opacityVal = 1 - Math.min(0.13, Math.abs(norm) * 0.13);
        dragTargetEl.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0) scale(${scaleVal.toFixed(4)})`;
        dragTargetEl.style.opacity = opacityVal.toFixed(3);
        dragTargetEl.dataset.dragShiftX = `${shiftX.toFixed(2)}px`;
        dragTargetEl.dataset.dragScale = scaleVal.toFixed(4);
        dragTargetEl.dataset.dragOpacity = opacityVal.toFixed(3);
      };

      function clearDragContent(smoothBack) {
        if (!dragTargetEl) return;
        const el = dragTargetEl;
        dragTargetEl = null;
        if (returnClearTimer) {
          window.clearTimeout(returnClearTimer);
          returnClearTimer = null;
        }
        el.classList.remove("is-drag-scrubbing");
        if (smoothBack) {
          delete el.dataset.dragShiftX;
          delete el.dataset.dragScale;
          delete el.dataset.dragOpacity;
          el.classList.add("is-drag-returning");
          el.style.transform = "";
          el.style.opacity = "";
          returnClearTimer = window.setTimeout(() => {
            el.classList.remove("is-drag-returning");
            returnClearTimer = null;
          }, 400);
        } else {
          // If target isn't handled by switchRoom handoff (e.g. segmented panel), clear inline immediately
          if (!el.classList.contains("room")) {
            delete el.dataset.dragShiftX;
            delete el.dataset.dragScale;
            delete el.dataset.dragOpacity;
            el.classList.remove("is-drag-returning");
            el.style.transform = "";
            el.style.opacity = "";
          }
        }
      }

      container.addEventListener(
        "click",
        (e) => {
          if (suppressNextClick && e.isTrusted) {
            suppressNextClick = false;
            e.preventDefault();
            e.stopPropagation();
          }
        },
        true
      );

      container.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        pointerDown = true;
        dragPointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        lastMoveX = e.clientX;
        lastMoveTs = performance.now();
        dragVelX = 0;
        hoveredTab = null;
        // Measure ONCE on pointerdown — ZERO layout reads during 120Hz pointermove!
        dragRect = container.getBoundingClientRect();
        dragMetrics = [...container.querySelectorAll(itemSelector)].map((el) => {
          const left = el.offsetLeft;
          const width = el.offsetWidth;
          return { el, left, top: el.offsetTop, width, height: el.offsetHeight, center: left + width * 0.5 };
        });
        const activeMetric = dragMetrics.find((m) => m.el.classList.contains("is-active")) || dragMetrics[0] || null;
        startActiveTab = activeMetric ? activeMetric.el : null;
        startActiveCenter = activeMetric ? activeMetric.center : 0;

        const downLocalX = e.clientX - dragRect.left;
        const lensCenter = x + w * 0.5;
        if (downLocalX >= x - 6 && downLocalX <= x + w + 6) {
          grabOffsetX = downLocalX - lensCenter;
        } else {
          grabOffsetX = 0;
        }
      });

      window.addEventListener("pointermove", (e) => {
        if (!pointerDown || e.pointerId !== dragPointerId) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (!isDragging) {
          const isHorizontalIntent = isPersistentDock
            ? Math.abs(dx) >= 4
            : Math.abs(dx) >= 5 && Math.abs(dx) >= Math.abs(dy) * 0.72;
          if (!isHorizontalIntent) return;
          isDragging = true;
          clearLensUnder();
          container.classList.add("is-bar-dragging");
          lens.classList.add("is-dragging", "is-gliding");
          if (startActiveTab) {
            hoveredTab = startActiveTab;
            hoveredTab.classList.add("is-drag-hover");
          }
          if (getDragTarget && !prefersReducedMotion) {
            dragTargetEl = getDragTarget();
            if (dragTargetEl) {
              dragTargetEl.classList.remove("is-drag-returning");
              dragTargetEl.classList.add("is-drag-scrubbing");
            }
          }
          try {
            container.setPointerCapture?.(e.pointerId);
          } catch {
            // Ignore
          }
        }

        if (!dragMetrics.length || !dragRect) return;
        const now = performance.now();
        const stepDt = Math.max(4, now - lastMoveTs);
        const instVel = ((e.clientX - lastMoveX) / stepDt) * 1000;
        dragVelX = dragVelX * 0.58 + instVel * 0.42;
        lastMoveX = e.clientX;
        lastMoveTs = now;

        const decay = Math.max(0, 1 - Math.abs(dx) / 56);
        const effLocalX = e.clientX - dragRect.left - grabOffsetX * decay;

        // 100% pure cached float math — ZERO DOM layout reads!
        const firstM = dragMetrics[0];
        const lastM = dragMetrics[dragMetrics.length - 1];
        let interpW = firstM.width;
        let interpH = firstM.height;
        let interpY = firstM.top;

        if (effLocalX <= firstM.center) {
          interpW = firstM.width;
          interpH = firstM.height;
          interpY = firstM.top;
        } else if (effLocalX >= lastM.center) {
          interpW = lastM.width;
          interpH = lastM.height;
          interpY = lastM.top;
        } else {
          for (let i = 0; i < dragMetrics.length - 1; i++) {
            const a = dragMetrics[i];
            const b = dragMetrics[i + 1];
            if (effLocalX >= a.center && effLocalX <= b.center) {
              const span = Math.max(1, b.center - a.center);
              const u = smoothstep01((effLocalX - a.center) / span);
              interpW = a.width + (b.width - a.width) * u;
              interpH = a.height + (b.height - a.height) * u;
              interpY = a.top + (b.top - a.top) * u;
              break;
            }
          }
        }

        let bestTab = firstM.el;
        let bestDist = Infinity;
        for (let i = 0; i < dragMetrics.length; i++) {
          const d = Math.abs(effLocalX - dragMetrics[i].center);
          if (d < bestDist) {
            bestDist = d;
            bestTab = dragMetrics[i].el;
          }
        }

        if (bestTab !== hoveredTab) {
          if (hoveredTab) hoveredTab.classList.remove("is-drag-hover");
          hoveredTab = bestTab;
          hoveredTab.classList.add("is-drag-hover");
          gentleVibrate(6);
        }

        const minLeft = firstM.left;
        const maxLeft = lastM.left + lastM.width - interpW;
        const rawLeft = effLocalX - interpW * 0.5;

        let nextLeft = rawLeft;
        let overscroll = 0;
        if (rawLeft < minLeft) {
          overscroll = rawLeft - minLeft;
          nextLeft = minLeft + overscroll * 0.22;
        } else if (rawLeft > maxLeft) {
          overscroll = rawLeft - maxLeft;
          nextLeft = maxLeft + overscroll * 0.22;
        }
        if (allowBarRubber && overscroll !== 0) {
          const rubberBar = Math.max(-5.5, Math.min(5.5, overscroll * 0.14));
          container.style.setProperty("--bar-rubber-x", `${rubberBar.toFixed(2)}px`);
        } else if (allowBarRubber) {
          container.style.setProperty("--bar-rubber-x", "0px");
        }

        tx = nextLeft;
        ty = interpY;
        tw = interpW;
        th = interpH;
        lens.style.opacity = "1";

        if (e.pointerType === "mouse") {
          container.style.setProperty("--lg-x", `${Math.max(0, Math.min(dragRect.width, effLocalX)).toFixed(1)}px`);
          container.style.setProperty("--lg-y", `${(dragRect.height * 0.5).toFixed(1)}px`);
          container.style.setProperty("--lg-sheen", "1");
        }

        wakeSpring();
      });

      const stopDrag = (e) => {
        if (!pointerDown || (e && dragPointerId !== null && e.pointerId !== dragPointerId)) return;
        pointerDown = false;
        dragPointerId = null;

        if (!isDragging) {
          dragRect = null;
          dragMetrics = [];
          return;
        }
        isDragging = false;
        container.classList.remove("is-bar-dragging");
        lens.classList.remove("is-dragging");
        container.style.setProperty("--lg-sheen", "0");
        if (allowBarRubber) {
          container.style.setProperty("--bar-rubber-x", "0px");
        }

        let targetTab = hoveredTab;
        if (targetTab && targetTab === startActiveTab && Math.abs(dragVelX) > 320 && dragMetrics.length > 1) {
          const curIdx = dragMetrics.findIndex((m) => m.el === startActiveTab);
          if (curIdx >= 0) {
            const flickIdx = Math.max(0, Math.min(dragMetrics.length - 1, curIdx + (dragVelX > 0 ? 1 : -1)));
            targetTab = dragMetrics[flickIdx].el;
          }
        }

        if (hoveredTab) {
          hoveredTab.classList.remove("is-drag-hover");
          hoveredTab = null;
        }

        vx = Math.max(-720, Math.min(720, vx * 0.45 + dragVelX * 0.35));

        suppressNextClick = true;
        window.setTimeout(() => {
          suppressNextClick = false;
        }, 70);

        const willSwitch = Boolean(targetTab && !targetTab.classList.contains("is-active"));
        clearDragContent(!willSwitch);
        dragRect = null;
        dragMetrics = [];

        if (willSwitch) {
          targetTab.click();
        } else {
          sync(false);
        }
      };

      window.addEventListener("pointerup", stopDrag);
      window.addEventListener("pointercancel", stopDrag);
      window.addEventListener("blur", () => {
        if (pointerDown) stopDrag(null);
      });
    }

    const ctrl = {
      sync,
      isPersistentDock,
      isActiveGlide: () => rafId !== null || isDragging
    };
    liquidBarControllers.push(ctrl);
    window.requestAnimationFrame(() => sync(true));
    return ctrl;
  }

  attachLiquidGlassBar(document.querySelector(".room-dock"), ".dock-tab", {
    draggable: true,
    persistent: true,
    barRubber: true,
    getDragTarget: () => document.querySelector(".room.is-active")
  });
  document.querySelectorAll(".seg-switch").forEach((el) => {
    const parentRoom = el.closest(".room");
    attachLiquidGlassBar(el, ".seg-btn", {
      draggable: true,
      barRubber: true,
      getDragTarget: () => parentRoom?.querySelector(".game-panel:not([hidden]), .gift-pane:not([hidden])") || null
    });
  });
  attachLiquidGlassBar(document.querySelector(".studio-mode-bar"), ".mode-pill", { draggable: true });
  attachLiquidGlassBar(document.querySelector(".studio-cam-bar"), ".cam-pill", { frosted: true, draggable: true });
  attachLiquidGlassBar(document.querySelector(".tray-filter-group"), ".tray-filter-pill", { draggable: true });

  function syncAllLiquidBars(instant = false, roomSwitch = false) {
    // Run immediately so the spring starts on frame 0 without waiting — NEVER snap mid-flight!
    liquidBarControllers.forEach((c) => {
      if (instant) {
        c.sync(true);
      } else {
        // Hidden bars inside a newly shown room auto-snap via `wasHidden`; visible bars ALWAYS glide smoothly!
        c.sync(false);
      }
    });
  }

  // Re-sync whenever rooms, tabs, fonts, or viewport change!
  window.addEventListener("atelier-liquid-sync", (e) => {
    const roomSwitch = Boolean(e?.detail?.roomSwitch);
    syncAllLiquidBars(false, roomSwitch);
  });
  window.addEventListener("resize", () => syncAllLiquidBars(true), { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      liquidBarControllers.forEach((c) => {
        if (!c.isActiveGlide()) c.sync(true);
      });
    });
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
