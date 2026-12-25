/**
 * Atelier Lily Pink — Pro Arcade Engine ("Taman Lily Catcher")
 * Features: Sunlit conservatory parallax world, swaying lily hills, 3 escalating rhythmic waves,
 * Blender Cycles 3D Stargazer Pink & Champagne-Gold Lily sprites, basket that fills visually
 * with caught lilies, Fever x4 magnet aura, ascending pentatonic combo scale, & zero-bug lifecycle.
 */
(() => {
  // Shared botanical vector helper (used by app.js tap-bloom & spin wheel hub!)
  function drawStargazerLily(ctx, x, y, radius, alpha = 1, rot = 0, golden = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = Math.max(0, alpha);

    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 + (layer === 1 ? Math.PI / 3 : 0);
        ctx.save();
        ctx.rotate(angle);
        const g = ctx.createLinearGradient(0, 0, 0, -radius);
        if (golden) {
          g.addColorStop(0, layer === 0 ? "#c88d3a" : "#dfa64e");
          g.addColorStop(0.55, "#f7d996");
          g.addColorStop(1, "#fffcf2");
        } else {
          g.addColorStop(0, layer === 0 ? "#9e2755" : "#be376a");
          g.addColorStop(0.48, layer === 0 ? "#e17ba3" : "#ef9bbb");
          g.addColorStop(0.84, "#fce4ee");
          g.addColorStop(1, "#ffffff");
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const w = layer === 0 ? 0.34 : 0.38;
        ctx.bezierCurveTo(-radius * w, -radius * 0.34, -radius * (w * 0.85), -radius * 0.84, 0, -radius);
        ctx.bezierCurveTo(radius * (w * 0.85), -radius * 0.84, radius * w, -radius * 0.34, 0, 0);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = golden ? "#fff4c9" : "#dce5a6";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHotCocoaCup(ctx, x, y, scale = 1, time = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 2.0;
    ctx.lineCap = "round";
    for (let i = -1; i <= 1; i += 2) {
      const wave = Math.sin(time * 4.5 + i) * 3.5;
      ctx.beginPath();
      ctx.moveTo(i * 5.5, -14);
      ctx.quadraticCurveTo(i * 5.5 + wave, -22, i * 5.5 - wave * 0.6, -30);
      ctx.stroke();
    }

    ctx.strokeStyle = "#f4dfe6";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(14, 1, 7, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    const cupGrad = ctx.createLinearGradient(-15, -10, 15, 16);
    cupGrad.addColorStop(0, "#ffffff");
    cupGrad.addColorStop(1, "#f2dbe3");
    // Fast soft drop shadow without expensive per-frame shadowBlur
    ctx.fillStyle = "rgba(110, 44, 72, 0.14)";
    ctx.beginPath();
    ctx.ellipse(0, 17, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = cupGrad;
    ctx.beginPath();
    ctx.moveTo(-15, -10);
    ctx.lineTo(15, -10);
    ctx.lineTo(12, 12);
    ctx.quadraticCurveTo(10, 17, 0, 17);
    ctx.quadraticCurveTo(-10, 17, -12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(198, 151, 108, 0.5)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#693b2d";
    ctx.beginPath();
    ctx.ellipse(0, -10, 14.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8f4";
    ctx.beginPath();
    ctx.arc(-4.2, -10.5, 2.7, 0, Math.PI * 2);
    ctx.arc(3.8, -9.8, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b83d6e";
    ctx.beginPath();
    ctx.moveTo(0, 6.5);
    ctx.bezierCurveTo(-5.5, 2, -5.5, -2.5, 0, 1);
    ctx.bezierCurveTo(5.5, -2.5, 5.5, 2, 0, 6.5);
    ctx.fill();
    ctx.restore();
  }

  function drawWarmCushion(ctx, x, y, scale = 1, time = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const pulse = 1 + Math.sin(time * 5.5) * 0.1;
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 27 * pulse);
    halo.addColorStop(0, "rgba(232, 184, 120, 0.55)");
    halo.addColorStop(1, "rgba(232, 184, 120, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 27 * pulse, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(-16, -14, 16, 14);
    g.addColorStop(0, "#fae0ea");
    g.addColorStop(1, "#dc7fa5");
    ctx.fillStyle = g;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(-16, -14, 32, 28, 11);
    else ctx.rect(-16, -14, 32, 28);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.setLineDash([3, 2.5]);
    ctx.lineWidth = 1.25;
    ctx.strokeRect(-11.5, -9.5, 23, 19);
    ctx.setLineDash([]);

    ctx.fillStyle = "#fff9fb";
    ctx.beginPath();
    ctx.moveTo(0, 5.5);
    ctx.bezierCurveTo(-6.5, 0, -6.5, -5.5, 0, -1.5);
    ctx.bezierCurveTo(6.5, -5.5, 6.5, 0, 0, 5.5);
    ctx.fill();
    ctx.restore();
  }

  function drawStormCloud(ctx, x, y, scale = 1, time = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Subtle danger aura so obstacle is unmistakably readable
    const warn = ctx.createRadialGradient(0, 2, 8, 0, 2, 28);
    warn.addColorStop(0, "rgba(92, 62, 112, 0.25)");
    warn.addColorStop(1, "rgba(92, 62, 112, 0)");
    ctx.fillStyle = warn;
    ctx.beginPath();
    ctx.arc(0, 2, 28, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(0, -18, 0, 14);
    g.addColorStop(0, "#756085");
    g.addColorStop(1, "#453352");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(-12, 2, 10.5, 0, Math.PI * 2);
    ctx.arc(0, -5, 13, 0, Math.PI * 2);
    ctx.arc(13, 2, 10, 0, Math.PI * 2);
    ctx.fillRect(-12, 2, 25, 10);
    ctx.fill();

    // Gentle warm amber lightning bolt (no harsh strobe flicker!)
    const boltPulse = 0.5 + 0.5 * Math.sin(time * 4.2);
    ctx.fillStyle = `rgb(${Math.round(238 + boltPulse * 14)}, ${Math.round(164 + boltPulse * 38)}, ${Math.round(100 + boltPulse * 12)})`;
    ctx.beginPath();
    ctx.moveTo(1, 8);
    ctx.lineTo(-4.5, 16.5);
    ctx.lineTo(0, 16.5);
    ctx.lineTo(-2.5, 24);
    ctx.lineTo(5.5, 14);
    ctx.lineTo(1, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawWovenBasket(ctx, x, y, tilt, squash, hasShield, fever, caughtVisualCount, spriteImg, spriteReady) {
    ctx.save();
    ctx.translate(x, y);

    // Soft elliptical meadow shadow
    ctx.fillStyle = "rgba(102, 34, 64, 0.16)";
    ctx.beginPath();
    ctx.ellipse(0, 28, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(tilt);
    ctx.scale(1 + squash * 0.14, 1 - squash * 0.11);

    if (fever) {
      const fHalo = ctx.createRadialGradient(0, 0, 18, 0, 0, 74);
      fHalo.addColorStop(0, "rgba(240, 198, 118, 0.44)");
      fHalo.addColorStop(1, "rgba(240, 198, 118, 0)");
      ctx.fillStyle = fHalo;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hasShield) {
      ctx.strokeStyle = "rgba(218, 160, 92, 0.85)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 62, 38, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Back blush linen rim
    ctx.fillStyle = "#fceaf1";
    ctx.beginPath();
    ctx.ellipse(0, -15, 48, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Caught lilies visibly piling up inside the basket!
    const peekPositions = [
      [-26, -21, -0.35, 0.9],
      [26, -21, 0.35, 0.9],
      [-10, -24, -0.15, 1.0],
      [12, -23, 0.18, 0.95],
      [0, -27, 0.04, 1.05],
      [-18, -28, -0.22, 0.88],
      [20, -28, 0.25, 0.88]
    ];
    const showCount = Math.min(peekPositions.length, caughtVisualCount);
    for (let i = 0; i < showCount; i++) {
      const [bx, by, brot, bsc] = peekPositions[i];
      if (spriteReady) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(brot);
        const s = 26 * bsc;
        ctx.drawImage(spriteImg, -s / 2, -s / 2, s, s);
        ctx.restore();
      } else {
        drawStargazerLily(ctx, bx, by, 10 * bsc, 1, brot, false);
      }
    }

    // Woven rattan basket body
    const bodyGrad = ctx.createLinearGradient(-48, -15, 48, 25);
    bodyGrad.addColorStop(0, "#e4c5a8");
    bodyGrad.addColorStop(0.5, "#cca27e");
    bodyGrad.addColorStop(1, "#ac7e5b");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-48, -15);
    ctx.lineTo(48, -15);
    ctx.quadraticCurveTo(40, 26, 0, 26);
    ctx.quadraticCurveTo(-40, 26, -48, -15);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(92, 56, 34, 0.22)";
    ctx.lineWidth = 1.6;
    for (let i = -58; i <= 58; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i, -16);
      ctx.lineTo(i + 26, 28);
      ctx.moveTo(i + 26, -16);
      ctx.lineTo(i, 28);
      ctx.stroke();
    }
    ctx.restore();

    // Woven rim
    ctx.fillStyle = "#ebd0b5";
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(-51, -19, 102, 10.5, 5.2);
    else ctx.rect(-51, -19, 102, 10.5);
    ctx.fill();
    ctx.strokeStyle = "rgba(122, 82, 52, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Dusty-rose satin ribbon & bow
    ctx.fillStyle = "#b83d6e";
    ctx.fillRect(-44, -6, 88, 6.5);
    ctx.beginPath();
    ctx.ellipse(-10, -2.5, 10, 5.5, -0.25, 0, Math.PI * 2);
    ctx.ellipse(10, -2.5, 10, 5.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6d7b0";
    ctx.beginPath();
    ctx.arc(0, -2.5, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // =========================================================================
  // GAME 1: TAMAN LILY CATCHER — PRO ARCADE STANDARD (Zero Bugs)
  // =========================================================================

  function initCatchGame(hooks) {
    const STORAGE_BEST = "atelier_lily_catch_best_v3";
    const canvas = document.getElementById("catch-canvas");
    const ctx = canvas.getContext("2d", { alpha: false });
    // Pre-fill opaque canvas with soft blush immediately so it is NEVER black before first resize!
    ctx.fillStyle = document.body.classList.contains("is-dim") ? "#1c1018" : "#faf0f4";
    ctx.fillRect(0, 0, canvas.width || 300, canvas.height || 150);
    const bgCache = document.createElement("canvas");
    const bgCtx = bgCache.getContext("2d", { alpha: false });
    let bgCacheBuilt = false;
    let bgCacheDim = null;
    const heartsEl = document.getElementById("catch-hearts");
    const timeEl = document.getElementById("catch-time");
    const comboEl = document.getElementById("catch-combo");
    const comboPill = document.getElementById("catch-combo-pill");
    const shieldPill = document.getElementById("catch-shield-pill");
    const scoreEl = document.getElementById("catch-score");
    const bestEl = document.getElementById("catch-best");
    const msgEl = document.getElementById("catch-msg");
    const pauseBtn = document.getElementById("catch-pause-btn");
    const overlayEl = document.getElementById("catch-overlay");
    const startCard = document.getElementById("catch-start-card");
    const endCard = document.getElementById("catch-end-card");
    const startBtn = document.getElementById("catch-start-btn");
    const replayBtn = document.getElementById("catch-replay-btn");
    const gotoBouquetBtn = document.getElementById("catch-goto-bouquet");
    const rankTagEl = document.getElementById("catch-rank-tag");
    const endTitleEl = document.getElementById("catch-end-title");
    const endNoteEl = document.getElementById("catch-end-note");
    const resScoreEl = document.getElementById("res-score");
    const resComboEl = document.getElementById("res-combo");
    const resLiliesEl = document.getElementById("res-lilies");

    let bestScore = 0;
    try {
      bestScore = Number(localStorage.getItem(STORAGE_BEST) || "0") || 0;
    } catch {
      // Ignore
    }
    bestEl.textContent = String(bestScore);

    // Preload real Blender 5.3.1 Cycles 3D Lily sprites
    const lilySprite = new Image();
    let lilySpriteReady = false;
    lilySprite.onload = () => {
      lilySpriteReady = true;
      if (!running && W > 10 && H > 10) drawIdlePreview();
    };
    lilySprite.src = "assets/stargazer-sprite.png?v=13";

    const goldLilySprite = new Image();
    let goldSpriteReady = false;
    goldLilySprite.onload = () => {
      goldSpriteReady = true;
    };
    goldLilySprite.src = "assets/gold-lily-sprite.png?v=13";

    // Ambient sunlit pollen motes & swaying meadow lilies for living background
    const ambientMotes = Array.from({ length: 22 }, () => ({
      rx: Math.random(),
      ry: Math.random() * 0.85,
      r: 1.5 + Math.random() * 2.2,
      sp: 0.3 + Math.random() * 0.7,
      ph: Math.random() * Math.PI * 2
    }));
    const meadowBlooms = Array.from({ length: 9 }, (_, i) => ({
      rx: (i + 0.5) / 9 + (Math.random() - 0.5) * 0.05,
      h: 20 + Math.random() * 20,
      ph: Math.random() * Math.PI * 2,
      sc: 0.75 + Math.random() * 0.35
    }));

    const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

    let W = 680;
    let H = 400;
    let running = false;
    let paused = false;
    let rafId = null;
    let lastTs = 0;
    let elapsed = 0;

    let hearts = 3;
    let timeLeft = 60;
    let score = 0;
    let combo = 0;
    let maxMult = 1;
    let liliesCaught = 0;
    let shieldActive = false;
    let currentWave = 1;
    let bannerText = "";
    let bannerSub = "";
    let bannerTimer = 0;

    let basketX = 340;
    let targetX = 340;
    let basketVx = 0;
    let basketSquash = 0;
    let shakeTimer = 0;
    let hurtFlash = 0;
    let feverBlend = 0;
    let spawnAcc = 0;
    let lastStormElapsed = -99;
    let lastGoodItemX = null;
    let trailQueue = [];

    // Cached HUD values so updateHud() NEVER thrashes DOM 60 times/sec!
    let hudPrevScore = -1;
    let hudPrevBest = -1;
    let hudPrevSec = -1;
    let hudPrevMult = -1;
    let hudPrevShield = null;

    let items = [];
    let particles = [];
    let popups = [];
    const keys = { left: false, right: false };

    function getCatchDpr() {
      const raw = window.devicePixelRatio || 1;
      const isCompact = window.innerWidth <= 768 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
      return Math.min(raw, isCompact ? 1.5 : 1.75);
    }

    const HEART_SVG =
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 20.4l-1.35-1.23C5.4 14.36 2 11.27 2 7.5 2 4.42 4.42 2 7.5 2c1.74 0 3.41.81 4.5 2.09C13.09 2.81 14.76 2 16.5 2 19.58 2 22 4.42 22 7.5c0 3.77-3.4 6.86-8.65 11.68L12 20.4z"/></svg>';

    function renderHearts() {
      heartsEl.innerHTML = "";
      for (let i = 0; i < 3; i++) {
        const s = document.createElement("span");
        s.className = `hud-heart${i >= hearts ? " is-lost" : ""}`;
        s.innerHTML = HEART_SVG;
        heartsEl.appendChild(s);
      }
    }
    renderHearts();

    function getMultiplier() {
      if (combo >= 12) return 4;
      if (combo >= 7) return 3;
      if (combo >= 3) return 2;
      return 1;
    }

    function updateHud(force = false) {
      const mult = getMultiplier();
      maxMult = Math.max(maxMult, mult);
      const sec = Math.ceil(timeLeft);
      if (force || score !== hudPrevScore) {
        scoreEl.textContent = String(score);
        hudPrevScore = score;
      }
      if (force || bestScore !== hudPrevBest) {
        bestEl.textContent = String(bestScore);
        hudPrevBest = bestScore;
      }
      if (force || sec !== hudPrevSec) {
        timeEl.textContent = `${sec}d`;
        hudPrevSec = sec;
      }
      if (force || mult !== hudPrevMult) {
        comboEl.textContent = `x${mult}`;
        comboPill.classList.toggle("is-fever", mult >= 3);
        hudPrevMult = mult;
      }
      if (shieldPill && (force || shieldActive !== hudPrevShield)) {
        shieldPill.classList.toggle("is-active", shieldActive);
        shieldPill.setAttribute("aria-hidden", String(!shieldActive));
        hudPrevShield = shieldActive;
      }
    }

    function showWaveBanner(title, sub) {
      bannerText = title;
      bannerSub = sub;
      bannerTimer = 2.2;
    }

    // Cache static sky, glasshouse arches & garden hills ONCE (rebuilt only on resize/theme change!)
    function rebuildStaticBackdrop() {
      const isDim = document.body.classList.contains("is-dim");
      bgCacheDim = isDim;
      const dpr = getCatchDpr();
      const pxW = Math.max(1, Math.floor(W * dpr));
      const pxH = Math.max(1, Math.floor(H * dpr));
      if (bgCache.width !== pxW || bgCache.height !== pxH) {
        bgCache.width = pxW;
        bgCache.height = pxH;
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const sky = bgCtx.createLinearGradient(0, 0, 0, H);
      if (isDim) {
        sky.addColorStop(0, "#261622");
        sky.addColorStop(0.58, "#1c1018");
        sky.addColorStop(1, "#150c13");
      } else {
        sky.addColorStop(0, "#fae9f0");
        sky.addColorStop(0.58, "#fdf8fa");
        sky.addColorStop(1, "#f3e6ec");
      }
      bgCtx.fillStyle = sky;
      bgCtx.fillRect(0, 0, W, H);

      // Subtle glasshouse botanical conservatory arches
      bgCtx.save();
      bgCtx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.14)" : "rgba(198, 151, 108, 0.14)";
      bgCtx.lineWidth = 1.4;
      const archCount = Math.max(3, Math.floor(W / 180));
      const archW = W / archCount;
      for (let i = 0; i < archCount; i++) {
        const ax = i * archW + archW / 2;
        bgCtx.beginPath();
        bgCtx.arc(ax, H * 0.44, archW * 0.46, Math.PI, 0);
        bgCtx.lineTo(ax + archW * 0.46, H);
        bgCtx.moveTo(ax - archW * 0.46, H * 0.44);
        bgCtx.lineTo(ax - archW * 0.46, H);
        bgCtx.stroke();
      }
      bgCtx.restore();

      // Back botanical sage hill
      bgCtx.fillStyle = isDim ? "rgba(42, 34, 48, 0.82)" : "rgba(218, 232, 220, 0.72)";
      bgCtx.beginPath();
      bgCtx.moveTo(0, H);
      bgCtx.quadraticCurveTo(W * 0.28, H - 78, W * 0.56, H - 44);
      bgCtx.quadraticCurveTo(W * 0.82, H - 18, W, H - 56);
      bgCtx.lineTo(W, H);
      bgCtx.closePath();
      bgCtx.fill();

      // Foreground blush-cream / velvet-plum garden terrace
      bgCtx.fillStyle = isDim ? "rgba(56, 34, 48, 0.86)" : "rgba(244, 224, 233, 0.72)";
      bgCtx.beginPath();
      bgCtx.moveTo(0, H);
      bgCtx.quadraticCurveTo(W * 0.36, H - 28, W * 0.72, H - 42);
      bgCtx.quadraticCurveTo(W * 0.9, H - 48, W, H - 30);
      bgCtx.lineTo(W, H);
      bgCtx.closePath();
      bgCtx.fill();

      bgCacheBuilt = true;
    }

    function drawConservatoryBackdrop(t, fBlend) {
      const isDim = document.body.classList.contains("is-dim");
      if (!bgCacheBuilt || bgCacheDim !== isDim) rebuildStaticBackdrop();

      // 1 single GPU blit for sky + conservatory arches + hills!
      ctx.drawImage(bgCache, 0, 0, bgCache.width, bgCache.height, 0, 0, W, H);

      // Smooth warm golden tint when Fever glides in/out (zero sudden flashing!)
      if (fBlend > 0.01) {
        ctx.fillStyle = isDim
          ? `rgba(235, 186, 120, ${(fBlend * 0.11).toFixed(3)})`
          : `rgba(255, 224, 156, ${(fBlend * 0.18).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Diagonal golden sunlit / warm moonlight rays from upper-right
      ctx.save();
      const rayGrad = ctx.createLinearGradient(W * 0.85, 0, W * 0.3, H * 0.85);
      if (isDim) {
        rayGrad.addColorStop(0, `rgba(235, 178, 170, ${(0.11 + fBlend * 0.06).toFixed(3)})`);
        rayGrad.addColorStop(1, "rgba(235, 168, 195, 0)");
      } else {
        rayGrad.addColorStop(0, `rgba(255, 234, 194, ${(0.34 + fBlend * 0.10).toFixed(3)})`);
        rayGrad.addColorStop(1, "rgba(255, 240, 212, 0)");
      }
      ctx.fillStyle = rayGrad;
      for (let r = 0; r < 3; r++) {
        const rx = W * (0.58 + r * 0.16) + Math.sin(t * 0.4 + r) * 14;
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + 68, 0);
        ctx.lineTo(rx - 140, H);
        ctx.lineTo(rx - 220, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Soft drifting watercolor clouds
      ctx.fillStyle = isDim ? "rgba(74, 46, 66, 0.36)" : "rgba(255, 255, 255, 0.74)";
      for (let i = 0; i < 4; i++) {
        const cx = ((t * (8 + i * 3.5) + i * (W * 0.28)) % (W + 160)) - 80;
        const cy = 42 + (i % 3) * 28;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 6, 25, 0, Math.PI * 2);
        ctx.arc(cx + 46, cy, 19, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating warm sunlit dust motes / twilight fireflies
      ctx.fillStyle = isDim
        ? fBlend > 0.5
          ? "rgba(246, 204, 128, 0.44)"
          : "rgba(236, 178, 202, 0.28)"
        : fBlend > 0.5
        ? "rgba(235, 186, 102, 0.42)"
        : "rgba(222, 168, 134, 0.30)";
      for (let i = 0; i < ambientMotes.length; i++) {
        const m = ambientMotes[i];
        const mx = (m.rx * W + Math.sin(t * m.sp + m.ph) * 16 + W) % W;
        const my = (m.ry * H - (t * 8 * m.sp) % (H * 0.85) + H * 0.85) % (H * 0.85);
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lightweight swaying miniature meadow blossoms (zero per-frame gradient thrash!)
      ctx.strokeStyle = isDim ? "rgba(128, 162, 136, 0.42)" : "rgba(116, 152, 122, 0.55)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < meadowBlooms.length; i++) {
        const b = meadowBlooms[i];
        const bx = b.rx * W;
        const sway = Math.sin(t * 1.8 + b.ph) * 4.5;
        const tipX = bx + sway;
        const tipY = H - 14 - b.h;
        ctx.beginPath();
        ctx.moveTo(bx, H - 14);
        ctx.quadraticCurveTo(bx + sway * 0.5, H - 14 - b.h * 0.5, tipX, tipY);
        ctx.stroke();

        const r = 4.6 * b.sc;
        ctx.fillStyle = isDim ? "rgba(232, 158, 188, 0.55)" : "rgba(230, 136, 174, 0.65)";
        ctx.beginPath();
        ctx.arc(tipX - r * 0.65, tipY, r * 0.72, 0, Math.PI * 2);
        ctx.arc(tipX + r * 0.65, tipY, r * 0.72, 0, Math.PI * 2);
        ctx.arc(tipX, tipY - r * 0.55, r * 0.76, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 246, 214, 0.85)";
        ctx.beginPath();
        ctx.arc(tipX, tipY - r * 0.1, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Smooth Fever mode warm golden edge vignette (fades in gently!)
      if (fBlend > 0.02) {
        ctx.strokeStyle = isDim
          ? `rgba(232, 186, 108, ${(fBlend * 0.38).toFixed(3)})`
          : `rgba(232, 186, 108, ${(fBlend * 0.48).toFixed(3)})`;
        ctx.lineWidth = 5;
        ctx.strokeRect(2.5, 2.5, W - 5, H - 5);
      }
    }

    function drawBlenderLilySprite(x, y, radius, rot, golden = false) {
      const img = golden ? goldLilySprite : lilySprite;
      const ready = golden ? goldSpriteReady : lilySpriteReady;
      if (!ready) {
        drawStargazerLily(ctx, x, y, radius, 1, rot, golden);
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      if (golden) {
        const pulse = 1 + Math.sin(elapsed * 4.5) * 0.06;
        const halo = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 1.6 * pulse);
        halo.addColorStop(0, "rgba(246, 204, 112, 0.72)");
        halo.addColorStop(0.55, "rgba(238, 186, 92, 0.28)");
        halo.addColorStop(1, "rgba(238, 186, 92, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.6 * pulse, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Lightweight contact halo (ZERO expensive shadowBlur per frame!)
        ctx.fillStyle = "rgba(128, 34, 72, 0.10)";
        ctx.beginPath();
        ctx.ellipse(0, 5, radius * 0.9, radius * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(rot);
      const sz = radius * 2.7;
      ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }

    function spawnBurst(x, y, color, count = 14) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 60 + Math.random() * 130;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 42,
          r: 2.2 + Math.random() * 3.0,
          color,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.28
        });
      }
    }

    function pushFallingItem(kind, x = null, vyOverride = null) {
      const progress = 1 - timeLeft / 60;
      let safeX = x !== null ? Math.max(40, Math.min(W - 40, x)) : 42 + Math.random() * Math.max(40, W - 84);
      // Keep storm clouds fair: never spawn directly on top of the latest good item!
      if (kind === "storm" && lastGoodItemX !== null && Math.abs(safeX - lastGoodItemX) < 96 && W > 220) {
        safeX = lastGoodItemX > W * 0.5
          ? 44 + Math.random() * Math.max(24, W * 0.36)
          : W * 0.62 + Math.random() * Math.max(24, W * 0.32 - 44);
      }
      if (kind === "storm") {
        lastStormElapsed = elapsed;
      } else {
        lastGoodItemX = safeX;
      }
      const baseSp = 136 + progress * 92;
      const mult = kind === "gold" ? 1.2 : kind === "storm" ? 1.06 : 1;
      items.push({
        kind,
        x: safeX,
        y: -32,
        vy: vyOverride || (baseSp + Math.random() * 44) * mult,
        swayAmp: kind === "lily" || kind === "gold" ? 16 + Math.random() * 16 : 0,
        swayPhase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 2.1
      });
    }

    function spawnWavePattern() {
      const roll = Math.random();
      // Occasional rhythmic 3-lily diagonal cascade for super satisfying combos!
      if (roll < 0.24 && trailQueue.length === 0) {
        const startX = 90 + Math.random() * Math.max(40, W - 180);
        const dir = startX > W * 0.5 ? -1 : 1;
        for (let k = 0; k < 3; k++) {
          trailQueue.push({
            delay: k * 0.22,
            kind: k === 2 && currentWave === 3 ? "gold" : "lily",
            x: startX + dir * k * 56
          });
        }
        return;
      }

      const stormAllowed = trailQueue.length === 0 && elapsed - lastStormElapsed >= 2.2;
      if (roll < 0.56) pushFallingItem("lily");
      else if (roll < 0.70) pushFallingItem("choco");
      else if (roll < (currentWave === 3 ? 0.84 : 0.78)) pushFallingItem("gold");
      else if (roll < 0.86) pushFallingItem("shield");
      else if (stormAllowed) pushFallingItem("storm");
      else pushFallingItem("lily");
    }

    function drawIdlePreview() {
      drawConservatoryBackdrop(0, 0);
      drawWovenBasket(ctx, W / 2, H - 46, 0, 0, false, false, 3, lilySprite, lilySpriteReady);
    }

    function cancelLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function finishRound(reason) {
      running = false;
      paused = false;
      keys.left = false;
      keys.right = false;
      cancelLoop();
      pauseBtn.hidden = true;

      const isNewBest = score > bestScore;
      if (isNewBest) {
        bestScore = score;
        try {
          localStorage.setItem(STORAGE_BEST, String(bestScore));
        } catch {
          // Ignore
        }
      }
      updateHud();

      let rank = "Sayangku Paling Lucu";
      if (score >= 700) rank = "Ratu Lily · Princessskkuuuu";
      else if (score >= 400) rank = "Jagoan Lily · Cantikku";

      rankTagEl.textContent = isNewBest ? `Rekor Baru · ${rank}` : rank;
      endTitleEl.textContent = reason === "time" ? "Selesai — Jago Banget Ayy!" : "Istirahat Dulu Ya Sayang";
      endNoteEl.textContent =
        reason === "time"
          ? `Keren banget tayangnyaaa acuuu, dapet ${liliesCaught} bunga lily dalam 60 detik!`
          : "Awan kramnya emang nyebelin ya sayang, tapi princessskkuuuu tetep jago kok! Mau coba lagi?";

      resScoreEl.textContent = String(score);
      resComboEl.textContent = `x${maxMult}`;
      resLiliesEl.textContent = String(liliesCaught);

      startCard.hidden = true;
      endCard.hidden = false;
      overlayEl.classList.remove("is-hidden");

      if (reason === "time") hooks.onCelebrate?.();
    }

    function startRound() {
      cancelLoop();
      hearts = 3;
      timeLeft = 60;
      score = 0;
      combo = 0;
      maxMult = 1;
      liliesCaught = 0;
      shieldActive = false;
      currentWave = 1;
      items = [];
      particles = [];
      popups = [];
      trailQueue = [];
      spawnAcc = 0.55;
      basketX = W / 2;
      targetX = W / 2;
      basketVx = 0;
      basketSquash = 0;
      shakeTimer = 0;
      hurtFlash = 0;
      feverBlend = 0;
      lastStormElapsed = -99;
      lastGoodItemX = null;
      keys.left = false;
      keys.right = false;
      paused = false;
      running = true;
      lastTs = 0;

      renderHearts();
      updateHud(true);
      showWaveBanner("Ronde 1 · Taman Lily", "Tangkap lily pink-nya ya, sayang!");
      pauseBtn.hidden = false;
      pauseBtn.textContent = "Jeda";
      overlayEl.classList.add("is-hidden");
      msgEl.textContent = "Geser keranjangnya buat tangkap lily sama coklat hangat, hindarin awan kram ya ayy!";
      hooks.onTone?.(523.25, 0.5, 0.03);
      rafId = window.requestAnimationFrame(loop);
    }

    function renderCurrentFrame() {
      const mult = getMultiplier();
      const fever = mult >= 3;
      const basketY = H - 46;
      const isDim = document.body.classList.contains("is-dim");

      ctx.save();
      if (shakeTimer > 0) {
        // Fill full canvas BEFORE shake translate so opaque edges NEVER flash black bars!
        ctx.fillStyle = isDim ? "#1c1018" : "#fae9f0";
        ctx.fillRect(0, 0, W, H);
        const amp = (shakeTimer / 0.22) * 4.5;
        ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
      }

      drawConservatoryBackdrop(elapsed, feverBlend);

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const drawX = Math.max(28, Math.min(W - 28, it.x + Math.sin(it.swayPhase) * it.swayAmp));
        if (it.kind === "lily") drawBlenderLilySprite(drawX, it.y, 24, it.rot, false);
        else if (it.kind === "gold") drawBlenderLilySprite(drawX, it.y, 26, it.rot, true);
        else if (it.kind === "choco") drawHotCocoaCup(ctx, drawX, it.y, 1.15, elapsed);
        else if (it.kind === "shield") drawWarmCushion(ctx, drawX, it.y, 1.15, elapsed);
        else drawStormCloud(ctx, drawX, it.y, 1.15, elapsed);
      }

      const tilt = Math.max(-0.22, Math.min(0.22, basketVx * 0.00038));
      drawWovenBasket(ctx, basketX, basketY, tilt, basketSquash, shieldActive, fever, liliesCaught, lilySprite, lilySpriteReady);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = 0; i < popups.length; i++) {
        const pop = popups[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - pop.age * 1.2);
        ctx.fillStyle = pop.color;
        ctx.font = '700 14.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      if (bannerTimer > 0) {
        const alpha = bannerTimer > 1.85 ? (2.2 - bannerTimer) / 0.35 : Math.min(1, bannerTimer / 0.45);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        const bw = Math.min(340, W - 36);
        const bh = 54;
        const bx = (W - bw) / 2;
        const by = 22;
        ctx.fillStyle = "rgba(255, 253, 254, 0.92)";
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") ctx.roundRect(bx, by, bw, bh, 16);
        else ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.strokeStyle = "rgba(198, 151, 108, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#8f2650";
        ctx.font = 'italic 600 16px "Fraunces", Georgia, serif';
        ctx.textAlign = "center";
        ctx.fillText(bannerText, W / 2, by + 23);
        ctx.fillStyle = "#684b59";
        ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(bannerSub, W / 2, by + 42);
        ctx.restore();
      }

      if (hurtFlash > 0) {
        ctx.fillStyle = `rgba(155, 44, 89, ${(hurtFlash * 0.14).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }

      if (running && paused) {
        ctx.fillStyle = "rgba(253, 247, 249, 0.48)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#8f2650";
        const fSize = Math.min(22, Math.max(15, Math.round(W * 0.052)));
        ctx.font = `italic 600 ${fSize}px "Fraunces", Georgia, serif`;
        ctx.textAlign = "center";
        ctx.fillText("Jeda Sebentar — Klik Lanjut", W / 2, H / 2);
      }

      ctx.restore();
    }

    function loop(ts) {
      if (!running || paused) {
        rafId = null;
        return;
      }
      rafId = window.requestAnimationFrame(loop);
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      if (timeLeft <= 0) {
        finishRound("time");
        return;
      }

      // Escalate waves smoothly
      if (currentWave === 1 && timeLeft <= 38) {
        currentWave = 2;
        showWaveBanner("Ronde 2 · Hujan Lily", "Makin seru — rangkai combo x3 ya, ayy!");
        hooks.onChord?.();
      } else if (currentWave === 2 && timeLeft <= 18) {
        currentWave = 3;
        showWaveBanner("Ronde 3 · Lily Emas!", "Lily emasnya keluar semua — tangkap ya, cantik!");
        hooks.onChord?.();
      }

      if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

      const keySpeed = 520;
      if (keys.left) targetX -= keySpeed * dt;
      if (keys.right) targetX += keySpeed * dt;
      targetX = Math.max(54, Math.min(W - 54, targetX));

      const prevX = basketX;
      basketX += (targetX - basketX) * Math.min(1, dt * 19);
      basketVx = (basketX - prevX) / Math.max(0.001, dt);
      basketSquash = Math.max(0, basketSquash - dt * 5.8);
      shakeTimer = Math.max(0, shakeTimer - dt);
      hurtFlash = Math.max(0, hurtFlash - dt * 2.6);

      for (let q = trailQueue.length - 1; q >= 0; q--) {
        trailQueue[q].delay -= dt;
        if (trailQueue[q].delay <= 0) {
          pushFallingItem(trailQueue[q].kind, trailQueue[q].x);
          trailQueue.splice(q, 1);
        }
      }

      const interval = currentWave === 3 ? 0.56 : currentWave === 2 ? 0.68 : 0.78;
      spawnAcc += dt;
      if (spawnAcc >= interval) {
        spawnAcc = 0;
        spawnWavePattern();
      }

      const mult = getMultiplier();
      const fever = mult >= 3;
      const feverTarget = fever ? 1 : 0;
      feverBlend += (feverTarget - feverBlend) * Math.min(1, dt * 4.5);
      const basketY = H - 46;

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt;
        it.rot += it.vRot * dt;
        it.swayPhase += dt * 2.5;

        if (fever && (it.kind === "lily" || it.kind === "gold") && it.y > H * 0.42 && it.y < basketY) {
          const dx = basketX - it.x;
          if (Math.abs(dx) < 130) it.x += dx * dt * 2.8;
        }

        const drawX = Math.max(28, Math.min(W - 28, it.x + Math.sin(it.swayPhase) * it.swayAmp));
        const hitX = it.kind === "storm" ? 42 : 58;
        const hitY = it.kind === "storm" ? 26 : 36;

        if (Math.abs(drawX - basketX) < hitX && Math.abs(it.y - (basketY - 10)) < hitY) {
          basketSquash = 1;
          if (it.kind === "storm") {
            if (shieldActive) {
              shieldActive = false;
              spawnBurst(drawX, basketY - 14, "#dfb476", 16);
              popups.push({ x: drawX, y: basketY - 28, text: "Perisai Menahan!", color: "#9b6d31", age: 0 });
              msgEl.textContent = "Aman ayy! Bantal hangatnya nahan awan kram.";
              hooks.onTone?.(392, 0.4, 0.03);
            } else {
              hearts = Math.max(0, hearts - 1);
              combo = 0;
              shakeTimer = 0.22;
              hurtFlash = 0.72;
              renderHearts();
              spawnBurst(drawX, basketY - 14, "#6c557a", 14);
              popups.push({ x: drawX, y: basketY - 28, text: "-1 Nyawa", color: "#6c4868", age: 0 });
              msgEl.textContent = "Aduh kena awan kram! Cari coklat panas buat balikin nyawa ya.";
              hooks.onTone?.(196, 0.35, 0.04);
              hooks.onVibrate?.(35);
              if (hearts <= 0) {
                items.splice(i, 1);
                renderCurrentFrame();
                finishRound("hearts");
                return;
              }
            }
          } else {
            combo += 1;
            const mNow = getMultiplier();
            let pts = 10;
            let burstCol = "#df6e9c";
            let label = "";

            if (it.kind === "lily") {
              pts = 10 * mNow;
              liliesCaught += 1;
              label = mNow > 1 ? `+${pts} · x${mNow}` : `+${pts}`;
              hooks.onTone?.(COMBO_SCALE[Math.min(COMBO_SCALE.length - 1, (combo - 1) % COMBO_SCALE.length)], 0.42, 0.028);
            } else if (it.kind === "gold") {
              pts = 35 * mNow;
              liliesCaught += 1;
              burstCol = "#dfb476";
              label = `+${pts} Lily Emas!`;
              msgEl.textContent = "Yeay dapet Lily Emas! Keren banget sayang!";
              hooks.onChord?.();
            } else if (it.kind === "choco") {
              pts = 20 * mNow;
              burstCol = "#a87058";
              if (hearts < 3) {
                hearts += 1;
                renderHearts();
                label = `+${pts} · +1 Nyawa`;
                msgEl.textContent = "Coklat hangatnya balikin +1 nyawa!";
              } else {
                label = `+${pts} Hangat!`;
              }
              hooks.onTone?.(659.25, 0.48, 0.032);
            } else if (it.kind === "shield") {
              pts = 15 * mNow;
              shieldActive = true;
              burstCol = "#e59ab8";
              label = "Perisai Hangat Aktif!";
              msgEl.textContent = "Perisai bantal hangat aktif — aman dari 1 awan kram ya ayy.";
              hooks.onChord?.();
            }

            score += pts;
            if (score > bestScore) bestScore = score;
            spawnBurst(drawX, basketY - 14, burstCol, it.kind === "gold" ? 20 : 12);
            popups.push({ x: drawX, y: basketY - 28, text: label, color: it.kind === "gold" ? "#9b6d31" : "#962955", age: 0 });
          }

          items.splice(i, 1);
          continue;
        }

        if (it.y > H + 34) {
          if (it.kind === "lily" || it.kind === "gold") combo = 0;
          items.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        p.vy += 240 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life >= p.maxLife) particles.splice(i, 1);
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.age += dt;
        pop.y -= 50 * dt;
        if (pop.age > 0.84) popups.splice(i, 1);
      }

      renderCurrentFrame();
      updateHud();
    }

    function resize() {
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const nextW = Math.floor(rect.width);
      const nextH = Math.floor(rect.height);
      cachedCanvasLeft = rect.left;
      const widthChanged = Math.abs(nextW - W) > 2;
      const heightDiff = Math.abs(nextH - H);

      // Ignore mobile URL-bar scroll jitter (small height-only changes) so canvas NEVER blinks blank!
      if (bgCacheBuilt && !widthChanged && heightDiff < 28) {
        return;
      }

      const dpr = getCatchDpr();
      const prevW = W || nextW;
      const ratio = prevW > 0 ? basketX / prevW : 0.5;
      W = nextW;
      H = nextH;
      const targetPxW = Math.floor(W * dpr);
      const targetPxH = Math.floor(H * dpr);
      if (canvas.width !== targetPxW || canvas.height !== targetPxH) {
        canvas.width = targetPxW;
        canvas.height = targetPxH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildStaticBackdrop();

      basketX = Math.max(54, Math.min(W - 54, ratio * W));
      targetX = basketX;
      if (prevW > 0 && prevW !== W) {
        const scaleX = W / prevW;
        items.forEach((it) => {
          it.x = Math.max(32, Math.min(W - 32, it.x * scaleX));
        });
      }
      if (running) {
        renderCurrentFrame();
      } else {
        drawIdlePreview();
      }
    }

    function togglePause(forceState = null) {
      if (!running) return;
      const nextPaused = forceState !== null ? Boolean(forceState) : !paused;
      if (nextPaused === paused) return;
      paused = nextPaused;
      lastTs = 0;
      keys.left = false;
      keys.right = false;
      pauseBtn.textContent = paused ? "Lanjut" : "Jeda";
      msgEl.textContent = paused ? "Istirahat bentar — tap layar atau pencet Lanjut buat main lagi ya, sayang." : "Lanjut tangkap lily-nya ya, ayy!";
      if (paused) {
        cancelLoop();
        renderCurrentFrame();
      } else {
        cancelLoop();
        rafId = window.requestAnimationFrame(loop);
      }
    }

    let cachedCanvasLeft = 0;
    function syncCanvasLeft() {
      cachedCanvasLeft = canvas.getBoundingClientRect().left;
    }

    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (!running || paused) return;
        targetX = Math.max(54, Math.min(W - 54, e.clientX - cachedCanvasLeft));
      },
      { passive: true }
    );
    canvas.addEventListener("pointerdown", (e) => {
      if (!running) return;
      e.preventDefault();
      canvas.setPointerCapture?.(e.pointerId);
      syncCanvasLeft();
      targetX = Math.max(54, Math.min(W - 54, e.clientX - cachedCanvasLeft));
      if (paused) {
        togglePause(false);
      }
    });
    canvas.addEventListener("pointerenter", syncCanvasLeft, { passive: true });
    window.addEventListener("resize", syncCanvasLeft, { passive: true });

    window.addEventListener("keydown", (e) => {
      if (!running || paused) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    });
    window.addEventListener("keyup", (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
    });
    window.addEventListener("blur", () => {
      keys.left = false;
      keys.right = false;
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && running && !paused) {
        togglePause(true);
      }
    });

    startBtn.addEventListener("click", startRound);
    replayBtn.addEventListener("click", startRound);
    pauseBtn.addEventListener("click", () => togglePause());
    gotoBouquetBtn.addEventListener("click", () => {
      hooks.onOpenBouquet?.();
    });

    window.addEventListener("atelier-theme-change", () => {
      if (W > 10 && H > 10) {
        rebuildStaticBackdrop();
        if (running) renderCurrentFrame();
        else drawIdlePreview();
      }
    });

    return {
      resize,
      stop() {
        keys.left = false;
        keys.right = false;
        if (running && !paused) {
          togglePause(true);
        }
      }
    };
  }

  window.LilyGames = {
    drawStargazerLily,
    initCatchGame
  };
})();
