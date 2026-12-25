/**
 * Atelier Lily Pink — Authentic Real-World Open-Tabletop Jigsaw Engine ("Puzzle Kenangan")
 * Mobile-first 60fps architecture:
 * - Single shared GPU Sprite Atlas (1 texture for up to 200 pieces — zero canvas exhaustion / OOM!)
 * - Pre-scaled artwork cache + cached static tabletop mat (zero per-frame 4K rescaling or 500-dot loops)
 * - Zero ctx.shadowBlur inside the render loop (pre-baked die-cut cardboard shadow in atlas)
 * - Coalesced requestAnimationFrame rendering + separate 1s timer interval (0% idle CPU/GPU!)
 * - Incremental locked-board cache + O(1) edge-group visibility + mobile scroll-jitter guard
 * - 9 up to 200 pieces (3×3..10×10, 15×10 = 150, 20×10 = 200) with smooth zoom up to 280%
 * - True neighbor-to-neighbor cluster snapping anywhere on the open table (upright, zero rotation)
 * - Silky native vertical scrolling on empty tabletop space at 100% zoom
 */
(() => {
  const PUZZLE_ARTWORKS = [
    {
      id: "princess",
      title: "Princessskkuuuu",
      subtitle: "Si paling gemes pakai topi stroberi",
      src: "assets/yuwi-center.jpg",
      focusX: 0.5,
      focusY: 0.34,
      winNote: "Selesai! Princessskkuuuu emang paling gemes sekaligus paling jago."
    },
    {
      id: "stargazer",
      title: "Stargazer Lily",
      subtitle: "Bunga pink kesukaan kamu",
      src: "assets/hero-lily-4k.jpg",
      focusX: 0.66,
      focusY: 0.48,
      winNote: "Cakep banget! Bunga lily pink-nya udah utuh lagi buat tayangnyaaa acuuu."
    },
    {
      id: "bouquet",
      title: "Buket Pagi",
      subtitle: "Buket lily cantik buat sayang",
      src: "assets/polaroid-left.jpg?v=103",
      focusX: 0.5,
      focusY: 0.5,
      winNote: "Jago banget ayy! Buket lily-nya udah rapi banget nih."
    },
    {
      id: "cozy",
      title: "Coklat & Stroberi",
      subtitle: "Janji manis kita pas ketemu nanti",
      src: "assets/polaroid-right.jpg?v=103",
      focusX: 0.5,
      focusY: 0.5,
      winNote: "Hebat banget, sayang! Mau langsung aku kirimin coklat hangat sama stroberi hari ini, atau kita makan bareng nanti pas ketemu?"
    }
  ];

  const COMBO_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  const PUZZLE_LEVELS = [
    { key: "3", cols: 3, rows: 3, label: "3×3" },
    { key: "4", cols: 4, rows: 4, label: "4×4" },
    { key: "5", cols: 5, rows: 5, label: "5×5" },
    { key: "6", cols: 6, rows: 6, label: "6×6" },
    { key: "7", cols: 7, rows: 7, label: "7×7" },
    { key: "8", cols: 8, rows: 8, label: "8×8" },
    { key: "9", cols: 9, rows: 9, label: "9×9" },
    { key: "10", cols: 10, rows: 10, label: "10×10" },
    { key: "150", cols: 15, rows: 10, label: "15×10" },
    { key: "200", cols: 20, rows: 10, label: "20×10" }
  ];
  const STORAGE_BEST_PREFIX = "atelier_lily_jigsaw_best_v3_";
  const STORAGE_SOLVED_KEY = "atelier_lily_puzzle_solved_v1";
  const TAB_PAD_RATIO = 0.30;
  const MAX_ATLAS_PX = 2048;

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  /**
   * Trace one authentic jigsaw edge from (x1, y1) to (x2, y2).
   * dir = 0 (flat border), +1 (protruding tab to left-normal), -1 (indented blank).
   */
  function traceJigsawEdge(ctx, x1, y1, x2, y2, dir) {
    if (dir === 0) {
      ctx.lineTo(x2, y2);
      return;
    }
    const dx = x2 - x1;
    const dy = y2 - y1;
    const nx = -dy * dir;
    const ny = dx * dir;
    const pt = (t, n) => [x1 + dx * t + nx * n, y1 + dy * t + ny * n];

    ctx.bezierCurveTo(...pt(0.32, 0.0), ...pt(0.41, -0.04), ...pt(0.38, 0.09));
    ctx.bezierCurveTo(...pt(0.33, 0.22), ...pt(0.67, 0.22), ...pt(0.62, 0.09));
    ctx.bezierCurveTo(...pt(0.59, -0.04), ...pt(0.68, 0.0), ...pt(1.0, 0.0));
  }

  /**
   * Build closed jigsaw piece Path2D with core cell at (ox, oy, cell, cell).
   * edges = { top, right, bottom, left } in {-1, 0, +1} (+1 = protruding outward).
   */
  function buildPiecePath(ox, oy, cell, edges) {
    const path = new Path2D();
    path.moveTo(ox, oy);
    traceJigsawEdge(path, ox, oy, ox + cell, oy, -edges.top);
    traceJigsawEdge(path, ox + cell, oy, ox + cell, oy + cell, -edges.right);
    traceJigsawEdge(path, ox + cell, oy + cell, ox, oy + cell, -edges.bottom);
    traceJigsawEdge(path, ox, oy + cell, ox, oy, -edges.left);
    path.closePath();
    return path;
  }

  function initPuzzleGame(hooks = {}) {
    const canvas = document.getElementById("puzzle-canvas");
    if (!canvas) return null;
    const ctx = canvas.getContext("2d", { alpha: false });
    // Pre-fill opaque canvas with soft blush linen so it NEVER flashes black before first resize!
    ctx.fillStyle = document.body.classList.contains("is-dim") ? "#22161e" : "#faf0f4";
    ctx.fillRect(0, 0, canvas.width || 300, canvas.height || 150);

    const movesEl = document.getElementById("puzzle-moves");
    const matchedEl = document.getElementById("puzzle-matched");
    const timeEl = document.getElementById("puzzle-time");
    const bestEl = document.getElementById("puzzle-best");
    const looseCountEl = document.getElementById("puzzle-loose-count");
    const statusEl = document.getElementById("puzzle-status");
    const refImgEl = document.getElementById("puzzle-ref-img");
    const refTitleEl = document.getElementById("puzzle-ref-title");
    const refSubEl = document.getElementById("puzzle-ref-sub");
    const refCardEl = refImgEl ? refImgEl.closest(".puzzle-ref-card") : null;
    const artGridEl = document.getElementById("puzzle-art-grid");
    const solvedCountEl = document.getElementById("puzzle-solved-count");
    const sizeBtns = document.querySelectorAll("[data-puzzle-size]");
    const sizeSlider = document.getElementById("puzzle-size-slider");
    const sizeBadge = document.getElementById("puzzle-size-badge");
    const filterBtns = document.querySelectorAll("[data-tray-filter]");
    const tidyBtn = document.getElementById("puzzle-tidy-btn");
    const zoomInBtn = document.getElementById("puzzle-zoom-in");
    const zoomOutBtn = document.getElementById("puzzle-zoom-out");
    const zoomResetBtn = document.getElementById("puzzle-zoom-reset");
    const peekBtn = document.getElementById("puzzle-peek-btn");
    const hintBtn = document.getElementById("puzzle-hint-btn");
    const shuffleBtn = document.getElementById("puzzle-shuffle-btn");
    const winOverlay = document.getElementById("puzzle-win-overlay");
    const winTitleEl = document.getElementById("puzzle-win-title");
    const winNoteEl = document.getElementById("puzzle-win-note");
    const winTimeEl = document.getElementById("puzzle-win-time");
    const winMovesEl = document.getElementById("puzzle-win-moves");
    const winReplayBtn = document.getElementById("puzzle-win-replay");
    const winNextBtn = document.getElementById("puzzle-win-next");

    // Fixed, reusable offscreen caches (TOTAL 4 small GPU canvases even at 200 pieces!)
    const bgCache = document.createElement("canvas");
    const bgCtx = bgCache.getContext("2d", { alpha: false });

    const artCache = document.createElement("canvas");
    const artCtx = artCache.getContext("2d", { alpha: false });

    const atlasCanvas = document.createElement("canvas");
    const atlasCtx = atlasCanvas.getContext("2d");

    const lockedCache = document.createElement("canvas");
    const lockedCtx = lockedCache.getContext("2d");

    // Preload all 4 artwork images
    const imgCache = {};
    const imgReady = {};
    PUZZLE_ARTWORKS.forEach((art) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        imgReady[art.id] = true;
        if (PUZZLE_ARTWORKS[activeArtIdx].id === art.id && visible) {
          rebuildArtCache();
          rebuildSpriteAtlas();
          rebuildLockedCache();
          scheduleRender();
        }
      };
      im.src = art.src;
      imgCache[art.id] = im;
    });

    let activeArtIdx = 0;
    let levelIdx = 1; // Default: 4×4 (16 keping), up to 15×10 (150 keping) & 20×10 (200 keping)
    let gridCols = PUZZLE_LEVELS[levelIdx].cols;
    let gridRows = PUZZLE_LEVELS[levelIdx].rows;
    let activeFilter = "all"; // "all" | "edges"

    // Open tabletop geometry (CSS px)
    let tableW = 920;
    let tableH = 440;
    let isLandscape = true;
    let boardX = 270;
    let boardY = 34;
    let boardW = 380;
    let boardH = 380;
    let cachesBuilt = false;
    let cachesDimState = null;

    // Atlas metrics (shared across all pieces)
    let atlasTileCss = 64;
    let atlasTilePx = 64;
    let atlasOx = 16;
    let atlasOy = 16;
    let atlasCols = 4;

    // Camera zoom & pan
    let zoom = 1;
    let panX = 0;
    let panY = 0;

    // Piece state & O(1) edge-group lookup
    let pieces = [];
    let looseOrder = []; // Z-order of loose piece IDs (last = topmost)
    let edgeGroupIds = new Set();
    let lockedCount = 0;
    let moves = 0;
    let elapsedSec = 0;
    let timerRunning = false;
    let timerAnchorMs = 0;
    let timerIntervalId = null;
    let started = false;
    let solved = false;
    let visible = false;

    let selectedGroupId = null;
    let dragState = null;
    let scatterAnims = []; // [{ pieceId, fromX, fromY, toX, toY, t }]
    let hintState = null; // { pieceIds: [id1, id2?], ttl }
    let peekActive = false;
    let winSweepT = 0;
    let sparkles = [];
    let lockFlashes = [];
    let lockStreak = 0;

    let rafId = null;
    let lastTs = 0;
    let renderDirty = false;
    let winOverlayTimer = null;

    let solvedArtSet = new Set();
    try {
      const savedSolved = JSON.parse(localStorage.getItem(STORAGE_SOLVED_KEY) || "[]");
      if (Array.isArray(savedSolved)) solvedArtSet = new Set(savedSolved);
    } catch {
      // Ignore
    }

    function getCanvasDpr() {
      const raw = window.devicePixelRatio || 1;
      const isCompact = window.innerWidth <= 768 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
      return Math.min(raw, isCompact ? 1.5 : 1.75);
    }

    function bestStorageKey() {
      return `${STORAGE_BEST_PREFIX}${PUZZLE_ARTWORKS[activeArtIdx].id}_${gridCols}x${gridRows}_flat`;
    }

    function readBest() {
      try {
        const raw = localStorage.getItem(bestStorageKey());
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }

    function writeBest(newMoves, newSec) {
      const prev = readBest();
      const better = !prev || newSec < prev.sec || (newSec === prev.sec && newMoves < prev.moves);
      if (better) {
        try {
          localStorage.setItem(bestStorageKey(), JSON.stringify({ moves: newMoves, sec: Math.round(newSec) }));
        } catch {
          // Ignore
        }
        return true;
      }
      return false;
    }

    function markArtworkSolved(artId) {
      if (solvedArtSet.has(artId)) return;
      solvedArtSet.add(artId);
      try {
        localStorage.setItem(STORAGE_SOLVED_KEY, JSON.stringify([...solvedArtSet]));
      } catch {
        // Ignore
      }
      renderArtButtons();
    }

    // Separate lightweight 1s wall-clock timer (NEVER wakes up canvas rAF when idle!)
    function startClock() {
      if (timerRunning || solved) return;
      timerRunning = true;
      timerAnchorMs = Date.now() - elapsedSec * 1000;
      if (timerIntervalId === null) {
        timerIntervalId = window.setInterval(() => {
          if (!timerRunning || !visible || solved) return;
          elapsedSec = Math.max(0, (Date.now() - timerAnchorMs) / 1000);
          if (timeEl) timeEl.textContent = formatDuration(elapsedSec);
        }, 500);
      }
    }

    function stopClock() {
      if (timerRunning) {
        elapsedSec = Math.max(0, (Date.now() - timerAnchorMs) / 1000);
        timerRunning = false;
      }
      if (timerIntervalId !== null) {
        window.clearInterval(timerIntervalId);
        timerIntervalId = null;
      }
    }

    function rebuildEdgeGroupSet() {
      edgeGroupIds.clear();
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        if (p.state === "loose" && p.isEdge) {
          edgeGroupIds.add(p.groupId);
        }
      }
    }

    function computeTableLayout() {
      isLandscape = tableW / Math.max(1, tableH) >= 1.16;
      const ratio = gridCols / Math.max(1, gridRows);
      if (isLandscape) {
        const maxH = Math.max(150, tableH - 46);
        const maxW = Math.max(180, tableW * (ratio > 1.25 ? 0.54 : 0.44));
        const cell = Math.min(maxW / gridCols, maxH / gridRows);
        boardW = Math.max(120, Math.round(cell * gridCols));
        boardH = Math.max(120, Math.round(cell * gridRows));
        boardX = Math.round((tableW - boardW) / 2);
        boardY = Math.round((tableH - boardH) / 2 + 8);
      } else {
        const topClear = 42;
        const availH = Math.max(180, tableH - topClear - 16);
        const maxW = Math.max(180, tableW - 28);
        const maxH = availH * (ratio > 1.25 ? 0.46 : 0.53);
        const cell = Math.min(maxW / gridCols, maxH / gridRows);
        boardW = Math.max(120, Math.round(cell * gridCols));
        boardH = Math.max(90, Math.round(cell * gridRows));
        boardX = Math.round((tableW - boardW) / 2);
        boardY = topClear;
      }
    }

    function getCellMetrics() {
      const cell = boardW / gridCols;
      const tabPad = cell * TAB_PAD_RATIO;
      return { cell, tabPad };
    }

    function pieceHomeOrigin(p) {
      const { cell } = getCellMetrics();
      return {
        x: boardX + p.col * cell,
        y: boardY + p.row * cell
      };
    }

    function getGroupMembers(groupId) {
      const out = [];
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        if (p.state === "loose" && p.groupId === groupId) out.push(p);
      }
      return out;
    }

    // O(1) visibility check — zero inner loops!
    function isPieceVisibleOnTable(p) {
      if (!p || p.state !== "loose") return false;
      if (activeFilter === "edges") return edgeGroupIds.has(p.groupId);
      return true;
    }

    function getCropRect(img, art) {
      const iw = img.naturalWidth || 1;
      const ih = img.naturalHeight || 1;
      const targetAspect = boardW / Math.max(1, boardH);
      const imgAspect = iw / ih;
      let sw = iw;
      let sh = ih;
      if (imgAspect > targetAspect) {
        sw = ih * targetAspect;
      } else {
        sh = iw / targetAspect;
      }
      const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * art.focusX));
      const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * art.focusY));
      return { sx, sy, sw, sh };
    }

    function countVisibleLoose() {
      if (activeFilter !== "edges") return pieces.length - lockedCount;
      let c = 0;
      for (let i = 0; i < pieces.length; i++) {
        if (isPieceVisibleOnTable(pieces[i])) c += 1;
      }
      return c;
    }

    function clampPan() {
      if (zoom <= 1.001) {
        zoom = 1;
        panX = 0;
        panY = 0;
        return;
      }
      const maxX = ((zoom - 1) * tableW) / 2 + 40;
      const maxY = ((zoom - 1) * tableH) / 2 + 40;
      panX = Math.max(-maxX, Math.min(maxX, panX));
      panY = Math.max(-maxY, Math.min(maxY, panY));
    }

    function updateZoomUi() {
      if (zoomResetBtn) zoomResetBtn.textContent = `${Math.round(zoom * 100)}%`;
      canvas.style.touchAction = zoom > 1.01 ? "none" : "pan-y";
    }

    function setZoom(nextZoom, anchorScreenX = tableW / 2, anchorScreenY = tableH / 2) {
      const prevZoom = zoom;
      const clamped = Math.max(1, Math.min(2.8, Math.round(nextZoom * 20) / 20));
      if (Math.abs(clamped - prevZoom) < 0.001) return;

      const worldX = (anchorScreenX - tableW / 2 - panX) / prevZoom + tableW / 2;
      const worldY = (anchorScreenY - tableH / 2 - panY) / prevZoom + tableH / 2;
      zoom = clamped;
      panX = anchorScreenX - tableW / 2 - (worldX - tableW / 2) * zoom;
      panY = anchorScreenY - tableH / 2 - (worldY - tableH / 2) * zoom;
      clampPan();
      updateZoomUi();
      scheduleRender();
    }

    function clientToWorld(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * tableW;
      const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * tableH;
      return {
        sx,
        sy,
        x: (sx - tableW / 2 - panX) / zoom + tableW / 2,
        y: (sy - tableH / 2 - panY) / zoom + tableH / 2
      };
    }

    function clampPieceToTable(tx, ty) {
      const { cell, tabPad } = getCellMetrics();
      const minX = Math.max(6, tabPad * 0.55);
      const minY = Math.max(6, tabPad * 0.55);
      const maxX = Math.max(minX, tableW - cell - tabPad * 0.55 - 6);
      const maxY = Math.max(minY, tableH - cell - tabPad * 0.55 - 6);
      return {
        x: Math.max(minX, Math.min(maxX, tx)),
        y: Math.max(minY, Math.min(maxY, ty))
      };
    }

    function clampGroupToTable(members) {
      if (!members.length) return;
      const { cell, tabPad } = getCellMetrics();
      const margin = Math.max(6, tabPad * 0.5);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < members.length; i++) {
        const m = members[i];
        if (m.tx < minX) minX = m.tx;
        if (m.ty < minY) minY = m.ty;
        if (m.tx + cell > maxX) maxX = m.tx + cell;
        if (m.ty + cell > maxY) maxY = m.ty + cell;
      }
      let shiftX = 0;
      let shiftY = 0;
      if (minX < margin) shiftX = margin - minX;
      else if (maxX > tableW - margin) shiftX = tableW - margin - maxX;
      if (minY < margin) shiftY = margin - minY;
      else if (maxY > tableH - margin) shiftY = tableH - margin - maxY;

      if (shiftX !== 0 || shiftY !== 0) {
        for (let i = 0; i < members.length; i++) {
          members[i].tx += shiftX;
          members[i].ty += shiftY;
        }
      }
    }

    function bringGroupToFront(groupId) {
      const set = new Set();
      for (let i = 0; i < pieces.length; i++) {
        if (pieces[i].state === "loose" && pieces[i].groupId === groupId) set.add(pieces[i].id);
      }
      if (!set.size) return;
      const kept = [];
      const moved = [];
      for (let i = 0; i < looseOrder.length; i++) {
        const id = looseOrder[i];
        if (set.has(id)) moved.push(id);
        else kept.push(id);
      }
      looseOrder = kept.concat(moved);
    }

    function normalizeGroupGeometry(groupId) {
      const members = getGroupMembers(groupId);
      if (members.length <= 1) return;
      const { cell } = getCellMetrics();
      const anchor = members[0];
      for (let i = 1; i < members.length; i++) {
        const m = members[i];
        m.tx = anchor.tx + (m.col - anchor.col) * cell;
        m.ty = anchor.ty + (m.row - anchor.row) * cell;
      }
      clampGroupToTable(members);
    }

    /**
     * Scatter loose groups/pieces cleanly into open tabletop zones outside the board.
     * Connected clusters stay intact as single units.
     */
    function scatterLoosePieces(animate = false) {
      const seenGroups = new Set();
      const groupList = [];
      for (let i = 0; i < looseOrder.length; i++) {
        const p = pieces[looseOrder[i]];
        if (!isPieceVisibleOnTable(p) || seenGroups.has(p.groupId)) continue;
        seenGroups.add(p.groupId);
        groupList.push(getGroupMembers(p.groupId));
      }
      if (!groupList.length) return;

      const { cell, tabPad } = getCellMetrics();
      const pad = Math.max(8, tabPad * 0.85);
      const zones = [];

      if (isLandscape) {
        const leftW = Math.max(cell + pad, boardX - 14 - pad * 2);
        const rightX = boardX + boardW + 14 + pad;
        const rightW = Math.max(cell + pad, tableW - rightX - pad);
        zones.push({
          x: pad,
          y: pad + 6,
          w: leftW,
          h: Math.max(cell + 10, tableH - pad * 2 - 12)
        });
        zones.push({
          x: rightX,
          y: Math.max(pad + 42, 46),
          w: rightW,
          h: Math.max(cell + 10, tableH - Math.max(pad + 42, 46) - pad - 6)
        });
      } else {
        const topY = boardY + boardH + 14 + tabPad * 0.35;
        zones.push({
          x: pad,
          y: topY,
          w: Math.max(cell + 10, tableW - pad * 2),
          h: Math.max(cell + 10, tableH - topY - pad - 4)
        });
      }

      const perZone = zones.map(() => []);
      groupList.forEach((grp, idx) => {
        perZone[idx % zones.length].push(grp);
      });

      scatterAnims = [];
      perZone.forEach((list, zIdx) => {
        if (!list.length) return;
        const z = zones[zIdx];
        const count = list.length;
        const aspect = z.w / Math.max(1, z.h);
        const idealCols = Math.max(1, Math.ceil(Math.sqrt(count * aspect)));
        const maxComfortableCols = Math.max(1, Math.floor((z.w + cell * 0.16) / (cell * 1.02)));
        const cols = !isLandscape && count <= 25
          ? Math.max(4, Math.min(idealCols, Math.max(4, maxComfortableCols)))
          : count <= 16
          ? Math.min(idealCols, maxComfortableCols)
          : idealCols;
        const rows = Math.max(1, Math.ceil(count / cols));
        const usableW = Math.max(1, z.w - cell);
        const usableH = Math.max(1, z.h - cell);
        const stepX = cols > 1 ? usableW / (cols - 1) : 0;
        const stepY = rows > 1 ? usableH / (rows - 1) : 0;
        const jitterFactor = !isLandscape ? 0.04 : count > 80 ? 0.12 : 0.22;
        const jitterX = Math.min(cell * jitterFactor, stepX * jitterFactor);
        const jitterY = Math.min(cell * jitterFactor, stepY * jitterFactor);

        list.forEach((grp, i) => {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const baseX = cols === 1 ? z.x + usableW * 0.5 : z.x + c * stepX;
          const baseY = rows === 1 ? z.y + usableH * 0.5 : z.y + r * stepY;
          const jx = (Math.random() - 0.5) * 2 * jitterX;
          const jy = (Math.random() - 0.5) * 2 * jitterY;
          const targetAnchor = clampPieceToTable(
            Math.max(z.x, Math.min(z.x + usableW, baseX + jx)),
            Math.max(z.y, Math.min(z.y + usableH, baseY + jy))
          );
          const anchor = grp[0];
          const dx = targetAnchor.x - anchor.tx;
          const dy = targetAnchor.y - anchor.ty;

          const nextPos = grp.map((m) => ({ m, x: m.tx + dx, y: m.ty + dy }));
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          for (const np of nextPos) {
            if (np.x < minX) minX = np.x;
            if (np.y < minY) minY = np.y;
            if (np.x + cell > maxX) maxX = np.x + cell;
            if (np.y + cell > maxY) maxY = np.y + cell;
          }
          let fixX = 0, fixY = 0;
          if (minX < pad) fixX = pad - minX;
          else if (maxX > tableW - pad) fixX = tableW - pad - maxX;
          if (minY < pad) fixY = pad - minY;
          else if (maxY > tableH - pad) fixY = tableH - pad - maxY;

          for (const np of nextPos) {
            const fx = np.x + fixX;
            const fy = np.y + fixY;
            if (animate) {
              scatterAnims.push({ pieceId: np.m.id, fromX: np.m.tx, fromY: np.m.ty, toX: fx, toY: fy, t: 0 });
            } else {
              np.m.tx = fx;
              np.m.ty = fy;
            }
          }
        });
      });

      if (animate && scatterAnims.length) {
        ensureLoop();
      } else {
        scheduleRender();
      }
    }

    function updateSizeUi() {
      const lv = PUZZLE_LEVELS[levelIdx] || PUZZLE_LEVELS[1];
      const total = gridCols * gridRows;
      if (sizeSlider) sizeSlider.value = String(levelIdx);
      if (sizeBadge) sizeBadge.textContent = `${lv.label} · ${total} keping`;
      sizeBtns.forEach((b) => {
        const act = String(b.getAttribute("data-puzzle-size")) === lv.key;
        b.classList.toggle("is-active", act);
        b.setAttribute("aria-pressed", String(act));
      });
    }

    function updateHud() {
      const total = gridCols * gridRows;
      const looseVis = countVisibleLoose();
      if (movesEl) movesEl.textContent = String(moves);
      if (matchedEl) matchedEl.textContent = `${lockedCount}/${total}`;
      if (timeEl) timeEl.textContent = formatDuration(elapsedSec);
      const best = readBest();
      if (bestEl) bestEl.textContent = best ? formatDuration(best.sec) : "—";
      if (looseCountEl) {
        looseCountEl.textContent =
          activeFilter === "edges"
            ? `${looseVis} pinggir di meja`
            : `${total - lockedCount} di meja`;
      }
    }

    function updateRefCard() {
      const art = PUZZLE_ARTWORKS[activeArtIdx];
      if (refImgEl) {
        refImgEl.src = art.src;
        refImgEl.style.objectPosition = `${Math.round(art.focusX * 100)}% ${Math.round(art.focusY * 100)}%`;
      }
      if (refTitleEl) refTitleEl.textContent = art.title;
      if (refSubEl) refSubEl.textContent = art.subtitle;
    }

    function renderArtButtons() {
      if (solvedCountEl) {
        solvedCountEl.textContent =
          solvedArtSet.size >= PUZZLE_ARTWORKS.length
            ? `${PUZZLE_ARTWORKS.length}/${PUZZLE_ARTWORKS.length} semua selesai!`
            : `${solvedArtSet.size}/${PUZZLE_ARTWORKS.length} selesai`;
      }
      if (!artGridEl) return;
      artGridEl.innerHTML = "";
      PUZZLE_ARTWORKS.forEach((art, idx) => {
        const isDone = solvedArtSet.has(art.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `puzzle-art-btn${idx === activeArtIdx ? " is-active" : ""}${isDone ? " is-solved" : ""}`;
        btn.setAttribute("data-art-id", art.id);
        btn.setAttribute("aria-pressed", String(idx === activeArtIdx));
        btn.innerHTML = `
          <img src="${art.src}" alt="" style="object-position:${Math.round(art.focusX * 100)}% ${Math.round(art.focusY * 100)}%" />
          <span>${art.title}</span>
          ${isDone ? '<em class="puzzle-done-badge" aria-label="Sudah selesai">✓</em>' : ""}
        `;
        btn.addEventListener("click", () => {
          if (idx === activeArtIdx && !solved) return;
          activeArtIdx = idx;
          renderArtButtons();
          resetBoard(true);
          hooks.onTone?.(587.33 + idx * 55, 0.55, 0.022);
        });
        artGridEl.appendChild(btn);
      });
    }

    // -------------------------------------------------------------------------
    // High-Performance Offscreen Caches (4 Fixed Canvases Total — Zero OOM!)
    // -------------------------------------------------------------------------

    function rebuildBgCache() {
      const isDim = document.body.classList.contains("is-dim");
      cachesDimState = isDim;
      const dpr = getCanvasDpr();
      const pxW = Math.max(1, Math.round(tableW * dpr));
      const pxH = Math.max(1, Math.round(tableH * dpr));
      if (bgCache.width !== pxW || bgCache.height !== pxH) {
        bgCache.width = pxW;
        bgCache.height = pxH;
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Soft luxury felt/linen craft tabletop
      const bgGrad = bgCtx.createRadialGradient(
        tableW * 0.5,
        tableH * 0.45,
        Math.min(tableW, tableH) * 0.1,
        tableW * 0.5,
        tableH * 0.5,
        Math.max(tableW, tableH) * 0.72
      );
      if (isDim) {
        bgGrad.addColorStop(0, "#2b1d26");
        bgGrad.addColorStop(0.65, "#22161e");
        bgGrad.addColorStop(1, "#191016");
      } else {
        bgGrad.addColorStop(0, "#fffcfd");
        bgGrad.addColorStop(0.65, "#f9edf2");
        bgGrad.addColorStop(1, "#efe0e7");
      }
      bgCtx.fillStyle = bgGrad;
      bgCtx.fillRect(0, 0, tableW, tableH);

      // Subtle dotted craft mat grid (drawn ONCE into cache, never per frame!)
      const dotStep = 26;
      bgCtx.fillStyle = isDim ? "rgba(235, 168, 195, 0.11)" : "rgba(184, 128, 152, 0.14)";
      for (let gx = 16; gx < tableW; gx += dotStep) {
        for (let gy = 16; gy < tableH; gy += dotStep) {
          bgCtx.fillRect(gx, gy, 1.4, 1.4);
        }
      }

      // Outer frame soft shadow (drawn ONCE into cache!)
      bgCtx.save();
      bgCtx.shadowColor = isDim ? "rgba(0, 0, 0, 0.36)" : "rgba(102, 34, 64, 0.10)";
      bgCtx.shadowBlur = 16;
      bgCtx.shadowOffsetY = 5;
      bgCtx.fillStyle = isDim ? "rgba(44, 30, 39, 0.94)" : "rgba(255, 253, 254, 0.88)";
      bgCtx.beginPath();
      if (bgCtx.roundRect) {
        bgCtx.roundRect(boardX - 8, boardY - 8, boardW + 16, boardH + 16, 16);
      } else {
        bgCtx.rect(boardX - 8, boardY - 8, boardW + 16, boardH + 16);
      }
      bgCtx.fill();
      bgCtx.restore();

      bgCtx.save();
      bgCtx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.38)" : "rgba(198, 151, 108, 0.48)";
      bgCtx.lineWidth = 1.4;
      bgCtx.beginPath();
      if (bgCtx.roundRect) {
        bgCtx.roundRect(boardX - 8, boardY - 8, boardW + 16, boardH + 16, 16);
      } else {
        bgCtx.rect(boardX - 8, boardY - 8, boardW + 16, boardH + 16);
      }
      bgCtx.stroke();

      bgCtx.fillStyle = isDim ? "rgba(32, 21, 28, 0.94)" : "rgba(253, 247, 250, 0.92)";
      bgCtx.fillRect(boardX, boardY, boardW, boardH);
      bgCtx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.28)" : "rgba(198, 151, 108, 0.34)";
      bgCtx.lineWidth = 1.1;
      bgCtx.strokeRect(boardX, boardY, boardW, boardH);
      bgCtx.restore();
    }

    // Pre-crop & pre-scale the source photo ONCE to board resolution (instead of 200× 4K draws!)
    function rebuildArtCache() {
      const dpr = getCanvasDpr();
      const pxW = Math.max(1, Math.round(boardW * dpr));
      const pxH = Math.max(1, Math.round(boardH * dpr));
      if (artCache.width !== pxW || artCache.height !== pxH) {
        artCache.width = pxW;
        artCache.height = pxH;
      }
      artCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const art = PUZZLE_ARTWORKS[activeArtIdx];
      const img = imgCache[art.id];
      const ready = imgReady[art.id];
      if (ready && img.naturalWidth > 0) {
        const { sx, sy, sw, sh } = getCropRect(img, art);
        artCtx.drawImage(img, sx, sy, sw, sh, 0, 0, boardW, boardH);
      } else {
        const g = artCtx.createLinearGradient(0, 0, boardW, boardH);
        g.addColorStop(0, "#fae6ee");
        g.addColorStop(1, "#f2d2e0");
        artCtx.fillStyle = g;
        artCtx.fillRect(0, 0, boardW, boardH);
      }
    }

    function drawPieceIntoContext(targetCtx, piece, ox, oy, cell, opts = {}) {
      const { withBevel = true, withBakedShadow = false, isDim = false } = opts;
      const path = buildPiecePath(ox, oy, cell, piece.edges);

      if (withBakedShadow) {
        // Fast dual-pass die-cut cardboard shadow (ZERO shadowBlur — instant on mobile!)
        targetCtx.save();
        targetCtx.translate(0, 2.6);
        targetCtx.fillStyle = isDim ? "rgba(0, 0, 0, 0.22)" : "rgba(74, 24, 48, 0.11)";
        targetCtx.fill(path);
        targetCtx.translate(0, -1.3);
        targetCtx.fillStyle = isDim ? "rgba(0, 0, 0, 0.34)" : "rgba(74, 24, 48, 0.17)";
        targetCtx.fill(path);
        targetCtx.restore();
      }

      targetCtx.save();
      targetCtx.clip(path);

      // Blit from pre-scaled artCache (fast GPU copy, never resamples raw 4K photo!)
      const fullX = ox - piece.col * cell;
      const fullY = oy - piece.row * cell;
      targetCtx.drawImage(artCache, 0, 0, artCache.width, artCache.height, fullX, fullY, boardW, boardH);

      if (withBevel) {
        const bev = targetCtx.createLinearGradient(ox, oy, ox + cell, oy + cell);
        bev.addColorStop(0, "rgba(255, 255, 255, 0.20)");
        bev.addColorStop(0.36, "rgba(255, 255, 255, 0)");
        bev.addColorStop(0.74, "rgba(44, 21, 33, 0)");
        bev.addColorStop(1, "rgba(44, 21, 33, 0.15)");
        targetCtx.fillStyle = bev;
        targetCtx.fillRect(ox - cell * 0.35, oy - cell * 0.35, cell * 1.7, cell * 1.7);
      }
      targetCtx.restore();

      if (withBevel) {
        targetCtx.save();
        targetCtx.strokeStyle = "rgba(255, 253, 254, 0.76)";
        targetCtx.lineWidth = Math.max(0.75, Math.min(1.5, cell * 0.028));
        targetCtx.stroke(path);
        targetCtx.strokeStyle = "rgba(92, 34, 58, 0.34)";
        targetCtx.lineWidth = Math.max(0.55, Math.min(1.1, cell * 0.018));
        targetCtx.stroke(path);
        targetCtx.restore();
      }
    }

    // Bake ALL pieces (9..200) into ONE single GPU Sprite Atlas (max 2048×2048 px)!
    function rebuildSpriteAtlas() {
      if (!pieces.length) return;
      const isDim = document.body.classList.contains("is-dim");
      const { cell, tabPad } = getCellMetrics();
      const shadowPad = 4;
      const tileCss = Math.ceil(cell + tabPad * 2 + shadowPad * 2);
      const count = pieces.length;
      const cols = Math.max(1, Math.ceil(Math.sqrt(count)));
      const rows = Math.max(1, Math.ceil(count / cols));

      const maxDpr = getCanvasDpr();
      const fitDpr = MAX_ATLAS_PX / Math.max(1, cols * tileCss, rows * tileCss);
      const atlasDpr = Math.max(0.75, Math.min(maxDpr, fitDpr));
      const tilePx = Math.max(12, Math.floor(tileCss * atlasDpr));
      const scale = tilePx / tileCss;

      const totalW = cols * tilePx;
      const totalH = rows * tilePx;
      if (atlasCanvas.width !== totalW || atlasCanvas.height !== totalH) {
        atlasCanvas.width = totalW;
        atlasCanvas.height = totalH;
      }

      atlasCtx.setTransform(1, 0, 0, 1, 0, 0);
      atlasCtx.clearRect(0, 0, totalW, totalH);

      atlasTileCss = tileCss;
      atlasTilePx = tilePx;
      atlasOx = tabPad + shadowPad;
      atlasOy = tabPad + shadowPad - 1;
      atlasCols = cols;

      for (let i = 0; i < count; i++) {
        const p = pieces[i];
        const ac = i % cols;
        const ar = Math.floor(i / cols);
        const sx = ac * tilePx;
        const sy = ar * tilePx;
        p.ax = sx;
        p.ay = sy;
        // Cache centered Path2D once per resize for O(1) drag-shadow / selection / hint outlines
        p.localPath = buildPiecePath(-cell / 2, -cell / 2, cell, p.edges);

        atlasCtx.save();
        atlasCtx.translate(sx, sy);
        atlasCtx.scale(scale, scale);
        drawPieceIntoContext(atlasCtx, p, atlasOx, atlasOy, cell, {
          withBevel: true,
          withBakedShadow: true,
          isDim
        });
        atlasCtx.restore();
      }
      cachesBuilt = true;
    }

    function rebuildLockedCache() {
      const dpr = getCanvasDpr();
      const pxW = Math.max(1, Math.round(boardW * dpr));
      const pxH = Math.max(1, Math.round(boardH * dpr));
      if (lockedCache.width !== pxW || lockedCache.height !== pxH) {
        lockedCache.width = pxW;
        lockedCache.height = pxH;
      }
      lockedCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lockedCtx.clearRect(0, 0, boardW, boardH);

      if (lockedCount === 0) return;
      const { cell } = getCellMetrics();
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        if (p.state !== "locked") continue;
        drawPieceIntoContext(lockedCtx, p, p.col * cell, p.row * cell, cell, {
          withBevel: !solved,
          withBakedShadow: false
        });
      }
    }

    // Fast O(k) incremental update when locking 1+ newly matched pieces onto board!
    function stampLockedPieces(newlyLocked) {
      const { cell } = getCellMetrics();
      const dpr = getCanvasDpr();
      lockedCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = 0; i < newlyLocked.length; i++) {
        const p = newlyLocked[i];
        drawPieceIntoContext(lockedCtx, p, p.col * cell, p.row * cell, cell, {
          withBevel: true,
          withBakedShadow: false
        });
      }
    }

    function rebuildAllCaches() {
      rebuildBgCache();
      rebuildArtCache();
      rebuildSpriteAtlas();
      rebuildLockedCache();
    }

    function spawnSparklesAt(cx, cy, count = 12) {
      const { cell } = getCellMetrics();
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 34 + Math.random() * 88;
        sparkles.push({
          x: cx + (Math.random() - 0.5) * cell * 0.35,
          y: cy + (Math.random() - 0.5) * cell * 0.35,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 22,
          r: Math.max(1.5, Math.min(3.4, cell * 0.048)) + Math.random() * 1.2,
          color: i % 2 === 0 ? "#dfb476" : "#d96c98",
          life: 0,
          maxLife: 0.46 + Math.random() * 0.24
        });
      }
    }

    /**
     * Lock an entire loose group cleanly into the board!
     */
    function lockGroupIntoHome(groupId) {
      const members = getGroupMembers(groupId);
      if (!members.length) return;
      if (!started) {
        started = true;
        startClock();
      }
      const { cell } = getCellMetrics();
      const idSet = new Set();

      for (let i = 0; i < members.length; i++) {
        const p = members[i];
        p.state = "locked";
        const home = pieceHomeOrigin(p);
        p.tx = home.x;
        p.ty = home.y;
        idSet.add(p.id);
        lockFlashes.push({ pieceId: p.id, t: 0 });
      }

      lockedCount += members.length;
      edgeGroupIds.delete(groupId);
      looseOrder = looseOrder.filter((id) => !idSet.has(id));
      if (selectedGroupId === groupId) selectedGroupId = null;
      if (hintState && hintState.pieceIds.some((id) => idSet.has(id))) hintState = null;

      const mid = members[0];
      const homeMid = pieceHomeOrigin(mid);
      spawnSparklesAt(homeMid.x + cell / 2, homeMid.y + cell / 2, Math.min(20, 10 + members.length * 2));

      moves += 1;
      lockStreak += 1;
      const hz = COMBO_NOTES[Math.min(COMBO_NOTES.length - 1, (lockStreak - 1) % COMBO_NOTES.length)];
      hooks.onTone?.(hz, 0.52, 0.03);
      hooks.onVibrate?.(14);

      const total = pieces.length;

      if (lockedCount >= total) {
        solved = true;
        stopClock();
        peekActive = false;
        hintState = null;
        selectedGroupId = null;
        winSweepT = 0;
        zoom = 1;
        panX = 0;
        panY = 0;
        updateZoomUi();
        if (peekBtn) {
          peekBtn.classList.remove("is-active");
          peekBtn.setAttribute("aria-pressed", "false");
        }
        const isRecord = writeBest(moves, elapsedSec);
        const art = PUZZLE_ARTWORKS[activeArtIdx];
        markArtworkSolved(art.id);

        if (winTitleEl) winTitleEl.textContent = isRecord ? "Rekor Baru — Jago Banget!" : "Yeay, Puzzle Selesai!";
        if (winNoteEl) winNoteEl.textContent = art.winNote;
        if (winTimeEl) winTimeEl.textContent = formatDuration(elapsedSec);
        if (winMovesEl) winMovesEl.textContent = `${gridCols}×${gridRows} (${total} keping) · ${moves} langkah`;
        if (statusEl) statusEl.textContent = "Yeay selesai! Jago banget sih cantik aku!";
        hooks.onCelebrate?.();
        hooks.onVibrate?.([20, 40, 30]);

        if (winOverlayTimer) window.clearTimeout(winOverlayTimer);
        winOverlayTimer = window.setTimeout(() => {
          winOverlayTimer = null;
          if (solved && winOverlay) winOverlay.classList.remove("is-hidden");
        }, 720);
      } else {
        stampLockedPieces(members);
        if (activeFilter === "edges" && countVisibleLoose() === 0) {
          activeFilter = "all";
          filterBtns.forEach((b) => {
            const act = b.getAttribute("data-tray-filter") === "all";
            b.classList.toggle("is-active", act);
            b.setAttribute("aria-pressed", String(act));
          });
          window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
          if (statusEl) {
            statusEl.textContent = `Pinggirannya udah beres semua! Sekarang sisa bagian tengahnya ya ayy (${lockedCount}/${total}).`;
          }
        } else if (statusEl) {
          statusEl.textContent =
            members.length > 1
              ? `Mantap ayy! ${members.length} keping langsung pas di papan (${lockedCount}/${total}).`
              : `Pas banget! ${lockedCount}/${total} keping udah kepasang, sayang.`;
        }
      }

      updateHud();
      scheduleRender();
    }

    /**
     * Check if a dropped loose group connects with any matching 4-connected neighbor cluster
     * anywhere on the open table.
     */
    function trySnapGroupToNeighbors(groupId) {
      const { cell } = getCellMetrics();
      const tol = Math.max(10, cell * 0.27);
      let currentGroupId = groupId;
      let mergedCount = 0;

      for (let pass = 0; pass < 4; pass++) {
        const members = getGroupMembers(currentGroupId);
        if (!members.length) break;
        let foundMatch = null;

        for (let i = 0; i < members.length; i++) {
          const a = members[i];
          const dirs = [
            [a.row - 1, a.col],
            [a.row + 1, a.col],
            [a.row, a.col - 1],
            [a.row, a.col + 1]
          ];
          for (let d = 0; d < 4; d++) {
            const nr = dirs[d][0];
            const nc = dirs[d][1];
            if (nr < 0 || nr >= gridRows || nc < 0 || nc >= gridCols) continue;
            const b = pieces[nr * gridCols + nc];
            if (!b || b.state !== "loose" || b.groupId === currentGroupId) continue;
            if (!isPieceVisibleOnTable(b)) continue;

            const expX = b.tx + (a.col - b.col) * cell;
            const expY = b.ty + (a.row - b.row) * cell;
            const dist = Math.hypot(a.tx - expX, a.ty - expY);
            if (dist <= tol) {
              foundMatch = { b, shiftX: expX - a.tx, shiftY: expY - a.ty };
              break;
            }
          }
          if (foundMatch) break;
        }

        if (!foundMatch) break;

        const targetGroupId = foundMatch.b.groupId;
        const hadEdge = edgeGroupIds.has(currentGroupId);
        for (let i = 0; i < members.length; i++) {
          const m = members[i];
          m.tx += foundMatch.shiftX;
          m.ty += foundMatch.shiftY;
          m.groupId = targetGroupId;
        }
        if (hadEdge) {
          edgeGroupIds.delete(currentGroupId);
          edgeGroupIds.add(targetGroupId);
        }
        currentGroupId = targetGroupId;
        mergedCount += 1;
      }

      if (mergedCount > 0) {
        const mergedMembers = getGroupMembers(currentGroupId);
        clampGroupToTable(mergedMembers);
        bringGroupToFront(currentGroupId);
        selectedGroupId = currentGroupId;
        const sample = mergedMembers[0];
        spawnSparklesAt(sample.tx + cell / 2, sample.ty + cell / 2, 10);
        hooks.onTone?.(659.25, 0.32, 0.024);
        hooks.onVibrate?.(10);
        if (statusEl) {
          statusEl.textContent = `Pas! ${mergedMembers.length} keping udah nyambung — bisa digeser bareng ya sayang!`;
        }
        scheduleRender();
      }
      return { groupId: currentGroupId, merged: mergedCount > 0 };
    }

    function isGroupAlignedWithBoard(groupId) {
      const members = getGroupMembers(groupId);
      if (!members.length) return false;
      const { cell } = getCellMetrics();
      const tol = Math.max(11, cell * 0.27);
      const a = members[0];
      const home = pieceHomeOrigin(a);
      return Math.hypot(a.tx - home.x, a.ty - home.y) <= tol;
    }

    // -------------------------------------------------------------------------
    // Ultra-Fast 60fps Renderer (ZERO shadowBlur, ZERO per-frame Path2D builds!)
    // -------------------------------------------------------------------------
    function renderFrame(nowTs = 0) {
      if (!cachesBuilt) rebuildAllCaches();
      const isDim = document.body.classList.contains("is-dim");
      if (cachesDimState !== isDim) {
        rebuildBgCache();
        rebuildSpriteAtlas();
      }

      const isZoomed = zoom > 1.001 || Math.abs(panX) > 0.5 || Math.abs(panY) > 0.5;
      if (isZoomed) {
        ctx.fillStyle = isDim ? "#191016" : "#efe0e7";
        ctx.fillRect(0, 0, tableW, tableH);
        ctx.save();
        ctx.translate(tableW / 2 + panX, tableH / 2 + panY);
        ctx.scale(zoom, zoom);
        ctx.translate(-tableW / 2, -tableH / 2);
      }

      // 1 single GPU blit for the entire tabletop gradient + 500 dots + frame!
      ctx.drawImage(bgCache, 0, 0, bgCache.width, bgCache.height, 0, 0, tableW, tableH);

      const { cell } = getCellMetrics();

      // Optional faint reference ONLY when "Intip Gambar" is toggled — zero cutout outlines!
      if (!solved && peekActive) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.drawImage(artCache, 0, 0, artCache.width, artCache.height, boardX, boardY, boardW, boardH);
        ctx.restore();
      } else if (!solved && lockedCount === 0) {
        ctx.save();
        ctx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.36)" : "rgba(198, 151, 108, 0.45)";
        ctx.lineWidth = 1.4;
        const tk = 14;
        const x0 = boardX + 10;
        const y0 = boardY + 10;
        const x1 = boardX + boardW - 10;
        const y1 = boardY + boardH - 10;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + tk); ctx.lineTo(x0, y0); ctx.lineTo(x0 + tk, y0);
        ctx.moveTo(x1 - tk, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + tk);
        ctx.moveTo(x0, y1 - tk); ctx.lineTo(x0, y1); ctx.lineTo(x0 + tk, y1);
        ctx.moveTo(x1 - tk, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - tk);
        ctx.stroke();

        ctx.fillStyle = isDim ? "rgba(214, 188, 199, 0.5)" : "rgba(152, 122, 137, 0.56)";
        const minSide = Math.min(boardW, boardH);
        const titleSize = Math.max(11, Math.min(14, Math.round(minSide * 0.055)));
        const subSize = Math.max(9.5, Math.min(11, Math.round(minSide * 0.04)));
        ctx.font = `italic 500 ${titleSize}px "Fraunces", Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Susun keping di sini", boardX + boardW / 2, boardY + boardH / 2 - 8);
        ctx.font = `600 ${subSize}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(
          "Geser & sambungin keping di sini",
          boardX + boardW / 2,
          boardY + boardH / 2 + 10
        );
        ctx.restore();
      }

      // Single fast blit of all locked pieces (or crisp completed artwork)
      if (solved) {
        ctx.drawImage(artCache, 0, 0, artCache.width, artCache.height, boardX, boardY, boardW, boardH);
      } else if (lockedCount > 0) {
        ctx.drawImage(lockedCache, 0, 0, lockedCache.width, lockedCache.height, boardX, boardY, boardW, boardH);
      }

      // Draw ALL loose visible pieces from ONE shared Sprite Atlas (ZERO shadowBlur!)
      const activeDragGroup = dragState && dragState.mode === "group" && dragState.moved ? dragState.groupId : null;
      const hasHint = Boolean(hintState && hintState.ttl > 0 && !solved);
      const hintIds = hasHint ? hintState.pieceIds : null;
      const hintPulse = hasHint ? 0.55 + 0.45 * Math.sin(nowTs * 0.011) : 0;
      const halfCell = cell * 0.5;

      for (let i = 0; i < looseOrder.length; i++) {
        const id = looseOrder[i];
        const p = pieces[id];
        if (!isPieceVisibleOnTable(p)) continue;

        const isDraggingThis = activeDragGroup !== null && p.groupId === activeDragGroup;
        const isSelectedThis = selectedGroupId !== null && p.groupId === selectedGroupId;
        const isHintedThis = Boolean(
          hintIds && (hintIds[0] === id || (hintIds.length > 1 && hintIds[1] === id))
        );

        if (!isDraggingThis && !isSelectedThis && !isHintedThis) {
          // Ultra-fast hot path: ZERO save/restore/translate/shadow!
          ctx.drawImage(
            atlasCanvas,
            p.ax,
            p.ay,
            atlasTilePx,
            atlasTilePx,
            p.tx - atlasOx,
            p.ty - atlasOy,
            atlasTileCss,
            atlasTileCss
          );
          continue;
        }

        const cx = p.tx + halfCell;
        const cy = p.ty + halfCell;
        ctx.save();
        ctx.translate(cx, cy);
        if (isDraggingThis) {
          // Lightweight lifted shadow without Gaussian shadowBlur
          if (p.localPath) {
            ctx.save();
            ctx.translate(0, 6);
            ctx.scale(1.04, 1.04);
            ctx.fillStyle = isDim ? "rgba(0, 0, 0, 0.34)" : "rgba(44, 12, 28, 0.22)";
            ctx.fill(p.localPath);
            ctx.restore();
          }
          ctx.scale(1.04, 1.04);
        }

        ctx.drawImage(
          atlasCanvas,
          p.ax,
          p.ay,
          atlasTilePx,
          atlasTilePx,
          -atlasOx - halfCell,
          -atlasOy - halfCell,
          atlasTileCss,
          atlasTileCss
        );

        if ((isSelectedThis || isHintedThis) && p.localPath) {
          ctx.strokeStyle = isHintedThis
            ? `rgba(224, 166, 92, ${(0.72 + hintPulse * 0.28).toFixed(3)})`
            : "rgba(206, 78, 130, 0.72)";
          ctx.lineWidth = (isHintedThis ? 2.6 : 1.7) / zoom;
          ctx.stroke(p.localPath);
        }
        ctx.restore();
      }

      // Golden lock-in flashes
      for (let i = 0; i < lockFlashes.length; i++) {
        const lf = lockFlashes[i];
        const p = pieces[lf.pieceId];
        if (!p || !p.localPath) continue;
        const home = pieceHomeOrigin(p);
        const alpha = Math.max(0, 1 - lf.t);
        ctx.save();
        ctx.translate(home.x + halfCell, home.y + halfCell);
        ctx.fillStyle = `rgba(246, 224, 178, ${(alpha * 0.45).toFixed(3)})`;
        ctx.fill(p.localPath);
        ctx.strokeStyle = `rgba(218, 166, 98, ${(alpha * 0.9).toFixed(3)})`;
        ctx.lineWidth = 2.2 / zoom;
        ctx.stroke(p.localPath);
        ctx.restore();
      }

      // Victory golden shimmer sweep
      if (solved && winSweepT < 1.25) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(boardX, boardY, boardW, boardH);
        ctx.clip();
        const sweepX = boardX - boardW * 0.4 + winSweepT * boardW * 1.8;
        const grad = ctx.createLinearGradient(sweepX - 70, boardY, sweepX + 70, boardY + boardH);
        grad.addColorStop(0, "rgba(255, 250, 238, 0)");
        grad.addColorStop(0.5, "rgba(255, 246, 224, 0.55)");
        grad.addColorStop(1, "rgba(255, 250, 238, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(boardX, boardY, boardW, boardH);
        ctx.restore();
      }

      // Sparkle particles
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (isZoomed) ctx.restore();
    }

    function hasActiveAnimations() {
      return (
        scatterAnims.length > 0 ||
        Boolean(hintState && hintState.ttl > 0) ||
        sparkles.length > 0 ||
        lockFlashes.length > 0 ||
        (solved && winSweepT < 1.25)
      );
    }

    function tick(ts) {
      if (!visible) {
        rafId = null;
        lastTs = 0;
        renderDirty = false;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (scatterAnims.length > 0) {
        for (let i = scatterAnims.length - 1; i >= 0; i--) {
          const sa = scatterAnims[i];
          sa.t += dt / 0.28;
          const p = pieces[sa.pieceId];
          if (sa.t >= 1) {
            if (p && p.state === "loose") {
              p.tx = sa.toX;
              p.ty = sa.toY;
            }
            scatterAnims.splice(i, 1);
          } else if (p && p.state === "loose") {
            const ease = 1 - Math.pow(1 - sa.t, 3);
            p.tx = sa.fromX + (sa.toX - sa.fromX) * ease;
            p.ty = sa.fromY + (sa.toY - sa.fromY) * ease;
          }
        }
      }

      if (hintState) {
        hintState.ttl -= dt;
        if (hintState.ttl <= 0) hintState = null;
      }

      for (let i = lockFlashes.length - 1; i >= 0; i--) {
        lockFlashes[i].t += dt * 2.2;
        if (lockFlashes[i].t >= 1) lockFlashes.splice(i, 1);
      }

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.life += dt;
        sp.vy += 180 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.life >= sp.maxLife) sparkles.splice(i, 1);
      }

      if (solved && winSweepT < 1.25) {
        winSweepT += dt * 1.15;
      }

      renderDirty = false;
      renderFrame(ts);

      if (hasActiveAnimations() || renderDirty) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastTs = 0;
      }
    }

    function ensureLoop() {
      if (visible && rafId === null) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    // Coalesces 120Hz/240Hz mobile touchmove events into at most 1 draw per vsync!
    function scheduleRender() {
      if (!visible) return;
      renderDirty = true;
      ensureLoop();
    }

    function generateJigsawPieces() {
      const hEdges = Array.from({ length: gridRows - 1 }, () =>
        Array.from({ length: gridCols }, () => (Math.random() < 0.5 ? 1 : -1))
      );
      const vEdges = Array.from({ length: gridRows }, () =>
        Array.from({ length: gridCols - 1 }, () => (Math.random() < 0.5 ? 1 : -1))
      );

      pieces = [];
      for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
          const id = r * gridCols + c;
          const top = r === 0 ? 0 : -hEdges[r - 1][c];
          const bottom = r === gridRows - 1 ? 0 : hEdges[r][c];
          const left = c === 0 ? 0 : -vEdges[r][c - 1];
          const right = c === gridCols - 1 ? 0 : vEdges[r][c];
          const isEdge = r === 0 || r === gridRows - 1 || c === 0 || c === gridCols - 1;
          pieces.push({
            id,
            groupId: id,
            row: r,
            col: c,
            edges: { top, right, bottom, left },
            isEdge,
            state: "loose",
            tx: 0,
            ty: 0,
            ax: 0,
            ay: 0,
            localPath: null
          });
        }
      }

      lockedCount = 0;
      rebuildEdgeGroupSet();

      looseOrder = pieces.map((p) => p.id);
      for (let i = looseOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [looseOrder[i], looseOrder[j]] = [looseOrder[j], looseOrder[i]];
      }
    }

    function resetBoard(announce = false) {
      if (winOverlayTimer) {
        window.clearTimeout(winOverlayTimer);
        winOverlayTimer = null;
      }
      stopClock();
      dragState = null;
      scatterAnims = [];
      hintState = null;
      selectedGroupId = null;
      moves = 0;
      elapsedSec = 0;
      started = false;
      solved = false;
      sparkles = [];
      lockFlashes = [];
      lockStreak = 0;
      winSweepT = 0;
      peekActive = false;
      activeFilter = "all";
      zoom = 1;
      panX = 0;
      panY = 0;
      cachesBuilt = false;
      updateZoomUi();

      filterBtns.forEach((b) => {
        const act = b.getAttribute("data-tray-filter") === "all";
        b.classList.toggle("is-active", act);
        b.setAttribute("aria-pressed", String(act));
      });
      window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
      if (peekBtn) {
        peekBtn.classList.remove("is-active");
        peekBtn.setAttribute("aria-pressed", "false");
      }
      if (winOverlay) winOverlay.classList.add("is-hidden");

      computeTableLayout();
      generateJigsawPieces();
      scatterLoosePieces(false);
      updateSizeUi();
      updateRefCard();
      updateHud();

      if (statusEl) {
        const total = gridCols * gridRows;
        statusEl.textContent = announce
          ? `Puzzle ${gridCols}×${gridRows} (${total} keping) siap — pakai zoom (+/−) atau filter Pinggiran biar makin gampang ya, sayang!`
          : "Geser kepingannya bebas di meja, terus susun pelan-pelan ke bingkai tengah ya, sayang.";
      }
      // Only allocate & bake GPU caches if Puzzle tab is currently visible!
      if (visible) {
        rebuildAllCaches();
        scheduleRender();
      }
    }

    function hitTestLoosePiece(wx, wy, isTouch) {
      const { cell } = getCellMetrics();
      const pad = isTouch ? Math.max(10 / zoom, cell * 0.22) : Math.max(5 / zoom, cell * 0.12);
      for (let i = looseOrder.length - 1; i >= 0; i--) {
        const id = looseOrder[i];
        const p = pieces[id];
        if (!isPieceVisibleOnTable(p)) continue;
        if (
          wx >= p.tx - pad &&
          wx <= p.tx + cell + pad &&
          wy >= p.ty - pad &&
          wy <= p.ty + cell + pad
        ) {
          return { piece: p, index: i };
        }
      }
      return null;
    }

    // Mobile touch: ONLY lock scrolling when finger actually grabs a piece (or while zoomed in)!
    canvas.addEventListener(
      "touchstart",
      (e) => {
        if (solved || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const wpt = clientToWorld(touch.clientX, touch.clientY);
        const hit = hitTestLoosePiece(wpt.x, wpt.y, true);
        if (hit || zoom > 1.01) {
          e.preventDefault();
        }
      },
      { passive: false }
    );

    canvas.addEventListener("pointerdown", (e) => {
      if (solved) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const isTouch = e.pointerType === "touch";
      const wpt = clientToWorld(e.clientX, e.clientY);
      const hit = hitTestLoosePiece(wpt.x, wpt.y, isTouch);

      if (hit) {
        e.preventDefault();
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        }
        const { piece } = hit;
        const members = getGroupMembers(piece.groupId);
        const memberSet = new Set(members.map((m) => m.id));
        scatterAnims = scatterAnims.filter((sa) => !memberSet.has(sa.pieceId));
        bringGroupToFront(piece.groupId);

        dragState = {
          mode: "group",
          pointerId: e.pointerId,
          pointerType: e.pointerType,
          groupId: piece.groupId,
          anchorId: piece.id,
          grabOx: wpt.x - piece.tx,
          grabOy: wpt.y - piece.ty,
          offsets: members.map((m) => ({
            id: m.id,
            dx: m.tx - piece.tx,
            dy: m.ty - piece.ty
          })),
          startClientX: e.clientX,
          startClientY: e.clientY,
          moved: false
        };
        selectedGroupId = piece.groupId;
        canvas.classList.add("is-dragging");
        scheduleRender();
        return;
      }

      selectedGroupId = null;
      if (zoom > 1.01) {
        e.preventDefault();
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        }
        dragState = {
          mode: "pan",
          pointerId: e.pointerId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          startPanX: panX,
          startPanY: panY,
          moved: false
        };
        canvas.classList.add("is-dragging");
        scheduleRender();
      } else {
        scheduleRender();
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const dx = e.clientX - dragState.startClientX;
      const dy = e.clientY - dragState.startClientY;

      if (dragState.mode === "pan") {
        const rect = canvas.getBoundingClientRect();
        const scaleX = tableW / Math.max(1, rect.width);
        const scaleY = tableH / Math.max(1, rect.height);
        panX = dragState.startPanX + dx * scaleX;
        panY = dragState.startPanY + dy * scaleY;
        clampPan();
        dragState.moved = true;
        scheduleRender();
        return;
      }

      if (dragState.mode === "group") {
        const anchor = pieces[dragState.anchorId];
        if (!anchor || anchor.state !== "loose") return;
        if (!dragState.moved && Math.hypot(dx, dy) > 5) {
          dragState.moved = true;
          if (!started) {
            started = true;
            startClock();
          }
        }
        if (dragState.moved) {
          const wpt = clientToWorld(e.clientX, e.clientY);
          const touchLift = dragState.pointerType === "touch" ? -24 / zoom : 0;
          const nextAnchorX = wpt.x - dragState.grabOx;
          const nextAnchorY = wpt.y - dragState.grabOy + touchLift;
          const members = [];
          for (let i = 0; i < dragState.offsets.length; i++) {
            const off = dragState.offsets[i];
            const m = pieces[off.id];
            if (m && m.state === "loose") {
              m.tx = nextAnchorX + off.dx;
              m.ty = nextAnchorY + off.dy;
              members.push(m);
            }
          }
          clampGroupToTable(members);
          scheduleRender();
        }
      }
    });

    function finishPointer(e, cancelled = false) {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const ds = dragState;
      dragState = null;
      canvas.classList.remove("is-dragging");

      if (cancelled || ds.mode === "pan") {
        scheduleRender();
        return;
      }

      const anchor = pieces[ds.anchorId];
      if (!anchor || anchor.state !== "loose") {
        scheduleRender();
        return;
      }

      if (!ds.moved) {
        hooks.onTone?.(523.25, 0.18, 0.014);
        scheduleRender();
        return;
      }

      const snapRes = trySnapGroupToNeighbors(ds.groupId);
      if (isGroupAlignedWithBoard(snapRes.groupId)) {
        lockGroupIntoHome(snapRes.groupId);
      } else {
        if (!snapRes.merged) {
          const { cell } = getCellMetrics();
          const overBoard =
            anchor.tx + cell / 2 >= boardX &&
            anchor.tx + cell / 2 <= boardX + boardW &&
            anchor.ty + cell / 2 >= boardY &&
            anchor.ty + cell / 2 <= boardY + boardH;
          if (overBoard) {
            moves += 1;
            lockStreak = 0;
            updateHud();
          }
          hooks.onTone?.(400, 0.14, 0.011);
        }
        scheduleRender();
      }
    }

    canvas.addEventListener("pointerup", (e) => finishPointer(e, false));
    canvas.addEventListener("pointercancel", (e) => finishPointer(e, true));

    // Ctrl+Wheel zooms smoothly; normal wheel scrolls page
    canvas.addEventListener(
      "wheel",
      (e) => {
        if (solved) return;
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * tableW;
        const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * tableH;
        const delta = e.deltaY < 0 ? 0.15 : -0.15;
        setZoom(zoom + delta, sx, sy);
      },
      { passive: false }
    );

    if (tidyBtn) {
      tidyBtn.addEventListener("click", () => {
        if (solved) return;
        scatterLoosePieces(true);
        hooks.onTone?.(587.33, 0.3, 0.018);
        if (statusEl) statusEl.textContent = "Kepingannya udah dirapiin lagi di pinggir papan ya, ayy!";
      });
    }

    if (zoomInBtn) zoomInBtn.addEventListener("click", () => setZoom(zoom + 0.25));
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => setZoom(zoom - 0.25));
    if (zoomResetBtn) {
      zoomResetBtn.addEventListener("click", () => {
        zoom = 1;
        panX = 0;
        panY = 0;
        updateZoomUi();
        scheduleRender();
      });
    }

    if (refCardEl) {
      refCardEl.addEventListener("click", () => {
        peekBtn?.click();
      });
    }

    // Difficulty controls (9 .. 200 keping via PUZZLE_LEVELS)
    function setLevelByIndex(nextIdx) {
      const clamped = Math.max(0, Math.min(PUZZLE_LEVELS.length - 1, Math.round(nextIdx)));
      if (clamped === levelIdx && !solved) {
        updateSizeUi();
        return;
      }
      levelIdx = clamped;
      gridCols = PUZZLE_LEVELS[levelIdx].cols;
      gridRows = PUZZLE_LEVELS[levelIdx].rows;
      resetBoard(true);
      hooks.onTone?.(659.25, 0.45, 0.022);
    }

    sizeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = String(btn.getAttribute("data-puzzle-size") || "4");
        const foundIdx = PUZZLE_LEVELS.findIndex((lv) => lv.key === key);
        setLevelByIndex(foundIdx >= 0 ? foundIdx : 1);
      });
    });

    if (sizeSlider) {
      sizeSlider.addEventListener("input", () => {
        const idx = Math.max(0, Math.min(PUZZLE_LEVELS.length - 1, Number(sizeSlider.value) || 0));
        const lv = PUZZLE_LEVELS[idx];
        if (sizeBadge && lv) sizeBadge.textContent = `${lv.label} · ${lv.cols * lv.rows} keping`;
      });
      sizeSlider.addEventListener("change", () => {
        setLevelByIndex(Number(sizeSlider.value) || 0);
      });
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextFilter = btn.getAttribute("data-tray-filter") === "edges" ? "edges" : "all";
        if (nextFilter === activeFilter) return;
        activeFilter = nextFilter;
        filterBtns.forEach((b) => {
          const act = b === btn;
          b.classList.toggle("is-active", act);
          b.setAttribute("aria-pressed", String(act));
        });
        if (selectedGroupId !== null) {
          const members = getGroupMembers(selectedGroupId);
          if (!members.length || !isPieceVisibleOnTable(members[0])) selectedGroupId = null;
        }
        updateHud();
        window.AtelierGlass?.ripple(canvas.parentElement);
        scatterLoosePieces(true);
        if (statusEl) {
          statusEl.textContent =
            activeFilter === "edges"
              ? "Cuma keping pinggiran yang muncul dulu ya ayy, biar gampang nyusun bingkainya!"
              : "Semua kepingannya udah muncul lagi di meja ya, sayang.";
        }
      });
    });

    if (peekBtn) {
      peekBtn.addEventListener("click", () => {
        if (solved) return;
        peekActive = !peekActive;
        peekBtn.classList.toggle("is-active", peekActive);
        peekBtn.setAttribute("aria-pressed", String(peekActive));
        if (statusEl) {
          statusEl.textContent = peekActive
            ? "Bayangan gambarnya udah nyala samar ya ayy — pencet Intip Gambar lagi buat matiin."
            : "Bayangannya udah dimatiin lagi ya, sayang.";
        }
        scheduleRender();
      });
    }

    // Non-spoiler Smart Petunjuk
    if (hintBtn) {
      hintBtn.addEventListener("click", () => {
        if (solved) return;
        const visibleLoose = pieces.filter((p) => isPieceVisibleOnTable(p));
        if (!visibleLoose.length) return;

        const pairs = [];
        for (let i = 0; i < visibleLoose.length; i++) {
          const a = visibleLoose[i];
          const neighbors = [
            [a.row, a.col + 1],
            [a.row + 1, a.col]
          ];
          for (let d = 0; d < 2; d++) {
            const nr = neighbors[d][0];
            const nc = neighbors[d][1];
            if (nr >= gridRows || nc >= gridCols) continue;
            const b = pieces[nr * gridCols + nc];
            if (b && b.state === "loose" && b.groupId !== a.groupId && isPieceVisibleOnTable(b)) {
              pairs.push([a, b]);
            }
          }
        }

        if (pairs.length > 0) {
          const [p1, p2] = pairs[Math.floor(Math.random() * pairs.length)];
          bringGroupToFront(p1.groupId);
          bringGroupToFront(p2.groupId);
          hintState = { pieceIds: [p1.id, p2.id], ttl: 4.5 };
          if (statusEl) {
            statusEl.textContent = "Petunjuk: 2 keping yang nyala emas ini cocok nyambung — coba deketin ya, sayang!";
          }
        } else {
          const pick = visibleLoose[Math.floor(Math.random() * visibleLoose.length)];
          bringGroupToFront(pick.groupId);
          hintState = { pieceIds: [pick.id], ttl: 4.5 };
          if (statusEl) {
            statusEl.textContent = "Petunjuk: keping yang nyala emas ini nyambung ke yang udah kepasang di papan, ayy!";
          }
        }
        hooks.onTone?.(783.99, 0.45, 0.022);
        scheduleRender();
      });
    }

    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", () => {
        resetBoard(true);
        hooks.onTone?.(523.25, 0.4, 0.022);
      });
    }

    if (winReplayBtn) {
      winReplayBtn.addEventListener("click", () => resetBoard(true));
    }

    if (winNextBtn) {
      winNextBtn.addEventListener("click", () => {
        activeArtIdx = (activeArtIdx + 1) % PUZZLE_ARTWORKS.length;
        renderArtButtons();
        resetBoard(true);
        hooks.onTone?.(659.25, 0.5, 0.024);
      });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopClock();
      } else if (visible && started && !solved) {
        startClock();
      }
    });

    window.addEventListener("atelier-theme-change", () => {
      if (!visible) {
        cachesBuilt = false;
        return;
      }
      rebuildBgCache();
      rebuildSpriteAtlas();
      scheduleRender();
    });

    function resize() {
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const wasVisible = visible;
      visible = true;

      const prevW = tableW;
      const prevH = tableH;
      const prevLandscape = isLandscape;
      const nextW = Math.max(260, Math.floor(rect.width));
      const nextH = Math.max(300, Math.floor(rect.height));

      // Guard against mobile browser URL-bar scroll jitter (tiny height-only shifts)
      const widthChanged = Math.abs(nextW - prevW) > 2;
      const heightChanged = Math.abs(nextH - prevH) > 2;
      if (wasVisible && cachesBuilt && !widthChanged && Math.abs(nextH - prevH) < 28) {
        return;
      }

      const sizeChanged = widthChanged || heightChanged;
      const dpr = getCanvasDpr();
      const targetPxW = Math.floor(nextW * dpr);
      const targetPxH = Math.floor(nextH * dpr);
      const canvasSizeChanged = canvas.width !== targetPxW || canvas.height !== targetPxH;

      tableW = nextW;
      tableH = nextH;
      computeTableLayout();

      if (canvasSizeChanged) {
        canvas.width = targetPxW;
        canvas.height = targetPxH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (sizeChanged || !cachesBuilt) {
        rebuildAllCaches();
      }

      if (sizeChanged && pieces.length > 0) {
        if (prevLandscape !== isLandscape || !started) {
          scatterLoosePieces(false);
        } else {
          const rx = tableW / Math.max(1, prevW);
          const ry = tableH / Math.max(1, prevH);
          const seenGroups = new Set();
          for (let i = 0; i < pieces.length; i++) {
            const p = pieces[i];
            if (p.state !== "loose" || seenGroups.has(p.groupId)) continue;
            seenGroups.add(p.groupId);
            const members = getGroupMembers(p.groupId);
            const anchor = members[0];
            anchor.tx *= rx;
            anchor.ty *= ry;
            normalizeGroupGeometry(p.groupId);
          }
        }
      }

      clampPan();
      updateZoomUi();
      if (started && !solved) startClock();
      renderFrame(performance.now());
    }

    function stop() {
      visible = false;
      stopClock();
      dragState = null;
      canvas.classList.remove("is-dragging");
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      renderDirty = false;
    }

    renderArtButtons();
    resetBoard(false);

    return { resize, stop };
  }

  window.LilyPuzzle = { initPuzzleGame };
})();
