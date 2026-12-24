/**
 * Atelier Lily Pink — Authentic Real-World Open-Tabletop Jigsaw Engine ("Puzzle Kenangan")
 * Built for genuine jigsaw difficulty & tactile satisfaction:
 * - Zero "hot/cold" drag spoiler silhouettes & zero piece-cutout outlines on the board!
 * - True 90° piece rotation (pieces spawn randomly rotated 0°/90°/180°/270°; tap/click, right-click, or press R/Space to rotate 90° CW)
 * - True neighbor-to-neighbor cluster snapping ANYWHERE on the open table (connected clusters drag & rotate together as one unit!)
 * - Tight, realistic alignment tolerance (requires true visual matching + upright 0° orientation to lock onto the board)
 * - Smooth Table Zoom (100% – 220%) & Drag-to-Pan for comfortable 4x4 up to 10x10 (100 pieces!) play
 * - Non-spoiler Smart "Petunjuk" (highlights a matching pair on the table instead of spoiling the board slot!)
 * - Mode Redup (dark velvet craft mat) aware + 60fps offscreen sprite & locked-board caching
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
      subtitle: "Bunga gradasi pink favorit sayang",
      src: "assets/hero-lily-4k.jpg",
      focusX: 0.66,
      focusY: 0.48,
      winNote: "Cakep banget! Bunga Stargazer lily pink udah mekar utuh buat tayangggnyaaa acuuu."
    },
    {
      id: "bouquet",
      title: "Buket Pagi",
      subtitle: "Buket lily lembut bermandikan cahaya",
      src: "assets/polaroid-left.jpg",
      focusX: 0.5,
      focusY: 0.5,
      winNote: "Keren banget ayy! Buket lily-nya udah tersusun rapi tanpa celah."
    },
    {
      id: "cozy",
      title: "Coklat & Stroberi",
      subtitle: "Janji hangat buat sayang dari jauh",
      src: "assets/polaroid-right.jpg",
      focusX: 0.5,
      focusY: 0.5,
      winNote: "Hebat banget, sayang! Mau langsung aku kirimin coklat hangat & stroberinya hari ini, atau kita tabung buat dinikmati berdua nanti?"
    }
  ];

  const COMBO_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  const STORAGE_BEST_PREFIX = "atelier_lily_jigsaw_best_v3_";
  const STORAGE_SOLVED_KEY = "atelier_lily_puzzle_solved_v1";
  const TAB_PAD_RATIO = 0.30;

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

  /**
   * Exact table offset (dx, dy) for a grid delta (dc, dr) rotated clockwise by rot * 90°.
   */
  function rotatedGridOffset(dc, dr, rot, cell) {
    const r = ((rot % 4) + 4) % 4;
    if (r === 1) return { dx: -dr * cell, dy: dc * cell };
    if (r === 2) return { dx: -dc * cell, dy: -dr * cell };
    if (r === 3) return { dx: dr * cell, dy: -dc * cell };
    return { dx: dc * cell, dy: dr * cell };
  }

  function initPuzzleGame(hooks = {}) {
    const canvas = document.getElementById("puzzle-canvas");
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");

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
    const rotateToggleBtn = document.getElementById("puzzle-rotate-toggle");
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

    // Offscreen cache of locked board pieces (fast single blit per frame even at 10x10!)
    const lockedCache = document.createElement("canvas");
    const lockedCtx = lockedCache.getContext("2d");

    // Preload all 4 artwork images
    const imgCache = {};
    const imgReady = {};
    PUZZLE_ARTWORKS.forEach((art) => {
      const im = new Image();
      im.onload = () => {
        imgReady[art.id] = true;
        if (PUZZLE_ARTWORKS[activeArtIdx].id === art.id) {
          rebuildPieceSprites();
          rebuildLockedCache();
          requestRender();
        }
      };
      im.src = art.src;
      imgCache[art.id] = im;
    });

    let activeArtIdx = 0;
    let gridN = 4; // Real jigsaw default: 4x4 (16 keping), customizable 3x3..10x10 (9..100 keping)
    let rotationEnabled = true; // True 90° piece rotation ON by default!
    let activeFilter = "all"; // "all" | "edges"

    // Open tabletop geometry (CSS px)
    let tableW = 920;
    let tableH = 440;
    let isLandscape = true;
    let boardX = 270;
    let boardY = 34;
    let boardSize = 380;

    // Camera zoom & pan
    let zoom = 1;
    let panX = 0;
    let panY = 0;

    // Piece state: loose pieces can connect into clusters via `groupId` & share exact `rot` (0..3)
    let pieces = [];
    let looseOrder = []; // Z-order of loose piece IDs (last = topmost)
    let moves = 0;
    let elapsedSec = 0;
    let timerRunning = false;
    let started = false;
    let solved = false;
    let visible = false;

    let selectedGroupId = null;
    let dragState = null;
    // dragState = { mode: 'group'|'pan', pointerId, pointerType, groupId, anchorId, offsets: [{id, dx, dy}], startClientX, startClientY, moved, startPanX, startPanY }
    let scatterAnims = []; // [{ pieceId, fromX, fromY, toX, toY, t }]
    let hintState = null; // { pieceIds: [id1, id2?], ttl }
    let peekActive = false;
    let winSweepT = 0;
    let sparkles = [];
    let lockFlashes = [];
    let lockStreak = 0;

    let rafId = null;
    let lastTs = 0;
    let winOverlayTimer = null;

    let solvedArtSet = new Set();
    try {
      const savedSolved = JSON.parse(localStorage.getItem(STORAGE_SOLVED_KEY) || "[]");
      if (Array.isArray(savedSolved)) solvedArtSet = new Set(savedSolved);
    } catch {
      // Ignore
    }

    function bestStorageKey() {
      return `${STORAGE_BEST_PREFIX}${PUZZLE_ARTWORKS[activeArtIdx].id}_${gridN}_${rotationEnabled ? "rot" : "flat"}`;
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

    function computeTableLayout() {
      isLandscape = tableW / Math.max(1, tableH) >= 1.16;
      if (isLandscape) {
        const maxH = Math.max(180, tableH - 46);
        const maxW = Math.max(180, tableW * 0.44);
        boardSize = Math.floor(Math.min(maxH, maxW));
        boardX = Math.round((tableW - boardSize) / 2);
        boardY = Math.round((tableH - boardSize) / 2 + 8);
      } else {
        const topClear = 44;
        const availH = Math.max(200, tableH - topClear - 18);
        boardSize = Math.floor(Math.min(tableW - 34, availH * 0.56));
        boardX = Math.round((tableW - boardSize) / 2);
        boardY = topClear;
      }
    }

    function getCellMetrics() {
      const cell = boardSize / gridN;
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

    function isPieceVisibleOnTable(p) {
      if (!p || p.state !== "loose") return false;
      if (activeFilter === "edges") {
        // Keep a cluster visible if ANY piece inside it is an edge piece
        const grp = getGroupMembers(p.groupId);
        return grp.some((m) => m.isEdge);
      }
      return true;
    }

    function getCropRect(img, art) {
      const iw = img.naturalWidth || 1;
      const ih = img.naturalHeight || 1;
      const side = Math.min(iw, ih);
      const sx = Math.max(0, Math.min(iw - side, (iw - side) * art.focusX));
      const sy = Math.max(0, Math.min(ih - side, (ih - side) * art.focusY));
      return { sx, sy, side };
    }

    function countLocked() {
      let c = 0;
      for (let i = 0; i < pieces.length; i++) {
        if (pieces[i].state === "locked") c += 1;
      }
      return c;
    }

    function countVisibleLoose() {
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
    }

    function updateRotateUi() {
      if (!rotateToggleBtn) return;
      rotateToggleBtn.textContent = rotationEnabled ? "Rotasi 90°: Aktif" : "Rotasi: Mati";
      rotateToggleBtn.classList.toggle("is-active", rotationEnabled);
      rotateToggleBtn.setAttribute("aria-pressed", String(rotationEnabled));
    }

    function setZoom(nextZoom, anchorScreenX = tableW / 2, anchorScreenY = tableH / 2) {
      const prevZoom = zoom;
      const clamped = Math.max(1, Math.min(2.2, Math.round(nextZoom * 20) / 20));
      if (Math.abs(clamped - prevZoom) < 0.001) return;

      const worldX = (anchorScreenX - tableW / 2 - panX) / prevZoom + tableW / 2;
      const worldY = (anchorScreenY - tableH / 2 - panY) / prevZoom + tableH / 2;
      zoom = clamped;
      panX = anchorScreenX - tableW / 2 - (worldX - tableW / 2) * zoom;
      panY = anchorScreenY - tableH / 2 - (worldY - tableH / 2) * zoom;
      clampPan();
      updateZoomUi();
      requestRender();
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
      for (const m of members) {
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
        for (const m of members) {
          m.tx += shiftX;
          m.ty += shiftY;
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

    /**
     * Rotate an entire loose group 90° clockwise around `pivotPiece` (maintains exact grid offsets!).
     */
    function rotateGroupClockwise(groupId, pivotPiece) {
      const members = getGroupMembers(groupId);
      if (!members.length) return;
      const { cell } = getCellMetrics();
      const pivot = pivotPiece || members[0];
      const nextRot = (pivot.rot + 1) % 4;
      const px = pivot.tx;
      const py = pivot.ty;

      for (const m of members) {
        m.rot = nextRot;
        const off = rotatedGridOffset(m.col - pivot.col, m.row - pivot.row, nextRot, cell);
        m.tx = px + off.dx;
        m.ty = py + off.dy;
      }
      clampGroupToTable(members);
      hooks.onTone?.(540 + nextRot * 36, 0.14, 0.015);
      hooks.onVibrate?.(8);
    }

    /**
     * Re-align every member of a group from its first member using exact rotated offsets (prevents drift on resize).
     */
    function normalizeGroupGeometry(groupId) {
      const members = getGroupMembers(groupId);
      if (members.length <= 1) return;
      const { cell } = getCellMetrics();
      const anchor = members[0];
      for (let i = 1; i < members.length; i++) {
        const m = members[i];
        m.rot = anchor.rot;
        const off = rotatedGridOffset(m.col - anchor.col, m.row - anchor.row, anchor.rot, cell);
        m.tx = anchor.tx + off.dx;
        m.ty = anchor.ty + off.dy;
      }
      clampGroupToTable(members);
    }

    /**
     * Scatter loose groups/pieces cleanly into open tabletop zones outside the board!
     * Already-connected clusters stay completely intact as units.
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
        const leftW = Math.max(cell + pad, boardX - 16 - pad * 2);
        const rightX = boardX + boardSize + 16 + pad;
        const rightW = Math.max(cell + pad, tableW - rightX - pad);
        zones.push({
          x: pad,
          y: pad + 6,
          w: leftW,
          h: Math.max(cell + 10, tableH - pad * 2 - 12)
        });
        zones.push({
          x: rightX,
          y: Math.max(pad + 44, 48),
          w: rightW,
          h: Math.max(cell + 10, tableH - Math.max(pad + 44, 48) - pad - 6)
        });
      } else {
        const topY = boardY + boardSize + 16 + tabPad * 0.45;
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
        const maxComfortableCols = Math.max(1, Math.floor((z.w + cell * 0.12) / (cell * 1.02)));
        const cols = count <= 16 ? Math.min(idealCols, maxComfortableCols) : idealCols;
        const rows = Math.max(1, Math.ceil(count / cols));
        const usableW = Math.max(1, z.w - cell);
        const usableH = Math.max(1, z.h - cell);
        const stepX = cols > 1 ? usableW / (cols - 1) : 0;
        const stepY = rows > 1 ? usableH / (rows - 1) : 0;
        const jitterX = Math.min(cell * 0.24, stepX * 0.24);
        const jitterY = Math.min(cell * 0.24, stepY * 0.24);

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

          // Compute shifted target positions and keep entire cluster within table bounds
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
        requestRender();
      }
    }

    function updateSizeUi() {
      const total = gridN * gridN;
      if (sizeSlider) sizeSlider.value = String(gridN);
      if (sizeBadge) sizeBadge.textContent = `${gridN}×${gridN} · ${total} keping`;
      sizeBtns.forEach((b) => {
        const act = Number(b.getAttribute("data-puzzle-size")) === gridN;
        b.classList.toggle("is-active", act);
        b.setAttribute("aria-pressed", String(act));
      });
    }

    function updateHud() {
      const total = gridN * gridN;
      const locked = countLocked();
      const looseVis = countVisibleLoose();
      if (movesEl) movesEl.textContent = String(moves);
      if (matchedEl) matchedEl.textContent = `${locked}/${total}`;
      if (timeEl) timeEl.textContent = formatDuration(elapsedSec);
      const best = readBest();
      if (bestEl) bestEl.textContent = best ? formatDuration(best.sec) : "—";
      if (looseCountEl) {
        looseCountEl.textContent =
          activeFilter === "edges"
            ? `${looseVis} pinggir di meja`
            : `${total - locked} di meja`;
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

    function renderPieceToContext(targetCtx, piece, ox, oy, cell, withBevel = true) {
      const art = PUZZLE_ARTWORKS[activeArtIdx];
      const img = imgCache[art.id];
      const ready = imgReady[art.id];
      const path = buildPiecePath(ox, oy, cell, piece.edges);

      targetCtx.save();
      targetCtx.clip(path);

      if (ready && img.naturalWidth > 0) {
        const { sx, sy, side } = getCropRect(img, art);
        const fullX = ox - piece.col * cell;
        const fullY = oy - piece.row * cell;
        const fullW = cell * gridN;
        targetCtx.drawImage(img, sx, sy, side, side, fullX, fullY, fullW, fullW);
      } else {
        const g = targetCtx.createLinearGradient(ox, oy, ox + cell, oy + cell);
        g.addColorStop(0, "#fae6ee");
        g.addColorStop(1, "#f2d2e0");
        targetCtx.fillStyle = g;
        targetCtx.fillRect(ox - cell * 0.35, oy - cell * 0.35, cell * 1.7, cell * 1.7);
      }

      if (withBevel) {
        const bev = targetCtx.createLinearGradient(ox, oy, ox + cell, oy + cell);
        bev.addColorStop(0, "rgba(255, 255, 255, 0.22)");
        bev.addColorStop(0.36, "rgba(255, 255, 255, 0)");
        bev.addColorStop(0.74, "rgba(44, 21, 33, 0)");
        bev.addColorStop(1, "rgba(44, 21, 33, 0.16)");
        targetCtx.fillStyle = bev;
        targetCtx.fillRect(ox - cell * 0.35, oy - cell * 0.35, cell * 1.7, cell * 1.7);
      }
      targetCtx.restore();

      if (withBevel) {
        targetCtx.save();
        targetCtx.strokeStyle = "rgba(255, 253, 254, 0.78)";
        targetCtx.lineWidth = Math.max(0.85, Math.min(1.6, cell * 0.028));
        targetCtx.stroke(path);
        targetCtx.strokeStyle = "rgba(92, 34, 58, 0.34)";
        targetCtx.lineWidth = Math.max(0.65, Math.min(1.15, cell * 0.018));
        targetCtx.stroke(path);
        targetCtx.restore();
      }
    }

    function rebuildPieceSprites() {
      const { cell, tabPad } = getCellMetrics();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssSize = Math.ceil(cell + tabPad * 2 + 4);
      const pxSize = Math.max(16, Math.round(cssSize * dpr));
      const ox = tabPad + 2;
      const oy = tabPad + 2;

      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        const sp = document.createElement("canvas");
        sp.width = pxSize;
        sp.height = pxSize;
        const sCtx = sp.getContext("2d");
        sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderPieceToContext(sCtx, p, ox, oy, cell, true);
        p.spriteCanvas = sp;
        p.spriteCssSize = cssSize;
        p.spriteOffset = ox;
      }
    }

    function rebuildLockedCache() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const px = Math.max(1, Math.round(boardSize * dpr));
      if (lockedCache.width !== px || lockedCache.height !== px) {
        lockedCache.width = px;
        lockedCache.height = px;
      }
      lockedCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lockedCtx.clearRect(0, 0, boardSize, boardSize);

      const { cell } = getCellMetrics();
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        if (p.state !== "locked") continue;
        renderPieceToContext(lockedCtx, p, p.col * cell, p.row * cell, cell, !solved);
      }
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
     * Lock an entire loose group (1 or more connected pieces) cleanly into the board!
     */
    function lockGroupIntoHome(groupId) {
      const members = getGroupMembers(groupId);
      if (!members.length) return;
      if (!started) {
        started = true;
        timerRunning = true;
      }
      const { cell } = getCellMetrics();
      const idSet = new Set();

      for (const p of members) {
        p.state = "locked";
        p.rot = 0;
        const home = pieceHomeOrigin(p);
        p.tx = home.x;
        p.ty = home.y;
        idSet.add(p.id);
        lockFlashes.push({ pieceId: p.id, t: 0 });
      }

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
      const done = countLocked();

      if (done >= total) {
        solved = true;
        timerRunning = false;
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

        if (winTitleEl) winTitleEl.textContent = isRecord ? "Rekor Baru — Sempurna!" : "Puzzle Selesai!";
        if (winNoteEl) winNoteEl.textContent = art.winNote;
        if (winTimeEl) winTimeEl.textContent = formatDuration(elapsedSec);
        if (winMovesEl) winMovesEl.textContent = `${gridN}×${gridN} · ${moves} langkah`;
        if (statusEl) statusEl.textContent = "Semua keping kenangan udah menyatu sempurna, cantik!";
        hooks.onCelebrate?.();
        hooks.onVibrate?.([20, 40, 30]);

        if (winOverlayTimer) window.clearTimeout(winOverlayTimer);
        winOverlayTimer = window.setTimeout(() => {
          winOverlayTimer = null;
          if (solved && winOverlay) winOverlay.classList.remove("is-hidden");
        }, 720);
      } else {
        if (activeFilter === "edges" && countVisibleLoose() === 0) {
          activeFilter = "all";
          filterBtns.forEach((b) => {
            const act = b.getAttribute("data-tray-filter") === "all";
            b.classList.toggle("is-active", act);
            b.setAttribute("aria-pressed", String(act));
          });
          window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
          if (statusEl) {
            statusEl.textContent = `Semua pinggiran udah terkunci! Sisa keping tengah langsung muncul di meja (${done}/${total}).`;
          }
        } else if (statusEl) {
          statusEl.textContent =
            members.length > 1
              ? `Keren banget! Blok ${members.length} keping langsung terkunci pas di papan (${done}/${total}).`
              : `Pas banget! ${done}/${total} keping udah terkunci di papan.`;
        }
      }

      rebuildLockedCache();
      updateHud();
      ensureLoop();
    }

    /**
     * Check if a dropped loose group connects with any matching 4-connected neighbor cluster
     * anywhere on the open table (same rotation + tight real-jigsaw alignment!).
     */
    function trySnapGroupToNeighbors(groupId) {
      const { cell } = getCellMetrics();
      const tol = Math.max(10, cell * 0.27);
      let currentGroupId = groupId;
      let mergedCount = 0;

      // Loop to handle bridging 2+ clusters in one drop!
      for (let pass = 0; pass < 4; pass++) {
        const members = getGroupMembers(currentGroupId);
        if (!members.length) break;
        const rot = members[0].rot;
        let foundMatch = null;

        for (const a of members) {
          const dirs = [
            [a.row - 1, a.col],
            [a.row + 1, a.col],
            [a.row, a.col - 1],
            [a.row, a.col + 1]
          ];
          for (const [nr, nc] of dirs) {
            if (nr < 0 || nr >= gridN || nc < 0 || nc >= gridN) continue;
            const b = pieces[nr * gridN + nc];
            if (!b || b.state !== "loose" || b.groupId === currentGroupId) continue;
            if (!isPieceVisibleOnTable(b)) continue;
            if (b.rot !== rot) continue;

            const off = rotatedGridOffset(a.col - b.col, a.row - b.row, rot, cell);
            const expX = b.tx + off.dx;
            const expY = b.ty + off.dy;
            const dist = Math.hypot(a.tx - expX, a.ty - expY);
            if (dist <= tol) {
              foundMatch = { b, shiftX: expX - a.tx, shiftY: expY - a.ty };
              break;
            }
          }
          if (foundMatch) break;
        }

        if (!foundMatch) break;

        // Shift dragged group into exact seamless lock with neighbor cluster `b`
        const targetGroupId = foundMatch.b.groupId;
        for (const m of members) {
          m.tx += foundMatch.shiftX;
          m.ty += foundMatch.shiftY;
          m.groupId = targetGroupId;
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
          statusEl.textContent = `Klik! ${mergedMembers.length} keping tersambung jadi 1 blok — bisa digeser & diputar bareng!`;
        }
        ensureLoop();
      }
      return { groupId: currentGroupId, merged: mergedCount > 0 };
    }

    /**
     * Check if a loose group (must be upright `rot === 0`!) aligns tightly with its true board slot.
     * Zero glowing spoiler beforehand!
     */
    function isGroupAlignedWithBoard(groupId) {
      const members = getGroupMembers(groupId);
      if (!members.length) return false;
      if (members[0].rot !== 0) return false;

      const { cell } = getCellMetrics();
      const tol = Math.max(11, cell * 0.27);
      const a = members[0];
      const home = pieceHomeOrigin(a);
      return Math.hypot(a.tx - home.x, a.ty - home.y) <= tol;
    }

    function renderFrame(nowTs = 0) {
      const isDim = document.body.classList.contains("is-dim");
      ctx.save();
      ctx.clearRect(0, 0, tableW, tableH);

      // Soft luxury felt/linen craft tabletop (adapts automatically to Mode Redup!)
      const bgGrad = ctx.createRadialGradient(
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
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, tableW, tableH);

      // Camera transform
      ctx.save();
      ctx.translate(tableW / 2 + panX, tableH / 2 + panY);
      ctx.scale(zoom, zoom);
      ctx.translate(-tableW / 2, -tableH / 2);

      // Subtle dotted craft mat grid
      const dotStep = 26;
      ctx.fillStyle = isDim ? "rgba(235, 168, 195, 0.11)" : "rgba(184, 128, 152, 0.14)";
      for (let gx = 16; gx < tableW; gx += dotStep) {
        for (let gy = 16; gy < tableH; gy += dotStep) {
          ctx.fillRect(gx, gy, 1.4, 1.4);
        }
      }

      const { cell } = getCellMetrics();
      const art = PUZZLE_ARTWORKS[activeArtIdx];
      const img = imgCache[art.id];
      const ready = imgReady[art.id];

      // Central Puzzle Frame Mat (pure blank frame — NO cutout outlines!)
      ctx.save();
      ctx.shadowColor = isDim ? "rgba(0, 0, 0, 0.36)" : "rgba(102, 34, 64, 0.10)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = isDim ? "rgba(44, 30, 39, 0.94)" : "rgba(255, 253, 254, 0.88)";
      ctx.beginPath();
      ctx.roundRect(boardX - 8, boardY - 8, boardSize + 16, boardSize + 16, 16);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.38)" : "rgba(198, 151, 108, 0.48)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(boardX - 8, boardY - 8, boardSize + 16, boardSize + 16, 16);
      ctx.stroke();

      ctx.fillStyle = isDim ? "rgba(32, 21, 28, 0.94)" : "rgba(253, 247, 250, 0.92)";
      ctx.fillRect(boardX, boardY, boardSize, boardSize);
      ctx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.28)" : "rgba(198, 151, 108, 0.34)";
      ctx.lineWidth = 1.1;
      ctx.strokeRect(boardX, boardY, boardSize, boardSize);
      ctx.restore();

      // Optional faint photo reference ONLY when "Intip Gambar" is toggled — NEVER draw piece cutout outlines!
      if (!solved && peekActive && ready && img.naturalWidth > 0) {
        const { sx, sy, side } = getCropRect(img, art);
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.drawImage(img, sx, sy, side, side, boardX, boardY, boardSize, boardSize);
        ctx.restore();
      } else if (!solved && countLocked() === 0) {
        // Minimal editorial corner registration marks only
        ctx.save();
        ctx.strokeStyle = isDim ? "rgba(217, 174, 132, 0.36)" : "rgba(198, 151, 108, 0.45)";
        ctx.lineWidth = 1.4;
        const tk = 14;
        const x0 = boardX + 10;
        const y0 = boardY + 10;
        const x1 = boardX + boardSize - 10;
        const y1 = boardY + boardSize - 10;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + tk); ctx.lineTo(x0, y0); ctx.lineTo(x0 + tk, y0);
        ctx.moveTo(x1 - tk, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + tk);
        ctx.moveTo(x0, y1 - tk); ctx.lineTo(x0, y1); ctx.lineTo(x0 + tk, y1);
        ctx.moveTo(x1 - tk, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - tk);
        ctx.stroke();

        ctx.fillStyle = isDim ? "rgba(214, 188, 199, 0.5)" : "rgba(152, 122, 137, 0.56)";
        const titleSize = Math.max(11, Math.min(14, Math.round(boardSize * 0.044)));
        const subSize = Math.max(9.5, Math.min(11, Math.round(boardSize * 0.032)));
        ctx.font = `italic 500 ${titleSize}px "Fraunces", Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Susun keping di sini", boardX + boardSize / 2, boardY + boardSize / 2 - 8);
        ctx.font = `600 ${subSize}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(
          rotationEnabled ? "Ketuk keping untuk putar 90°" : "Sambungkan keping di meja & bingkai",
          boardX + boardSize / 2,
          boardY + boardSize / 2 + 10
        );
        ctx.restore();
      }

      // Single fast blit of all locked pieces on board
      if (solved && ready && img.naturalWidth > 0) {
        const { sx, sy, side } = getCropRect(img, art);
        ctx.drawImage(img, sx, sy, side, side, boardX, boardY, boardSize, boardSize);
      } else {
        ctx.drawImage(lockedCache, boardX, boardY, boardSize, boardSize);
      }

      // Draw ALL loose visible pieces freely scattered on the open tabletop (rotated by p.rot * 90°!)
      const activeDragGroup = dragState && dragState.mode === "group" && dragState.moved ? dragState.groupId : null;
      const hintSet = hintState && hintState.ttl > 0 && !solved ? new Set(hintState.pieceIds) : null;
      const hintPulse = hintSet ? 0.55 + 0.45 * Math.sin(nowTs * 0.011) : 0;

      for (let i = 0; i < looseOrder.length; i++) {
        const id = looseOrder[i];
        const p = pieces[id];
        if (!isPieceVisibleOnTable(p) || !p.spriteCanvas) continue;

        const isDraggingThis = activeDragGroup !== null && p.groupId === activeDragGroup;
        const isSelectedThis = selectedGroupId !== null && p.groupId === selectedGroupId;
        const isHintedThis = Boolean(hintSet && hintSet.has(id));
        const cx = p.tx + cell / 2;
        const cy = p.ty + cell / 2;

        ctx.save();
        ctx.translate(cx, cy);
        if (isDraggingThis) {
          ctx.scale(1.04, 1.04);
          ctx.shadowColor = "rgba(44, 12, 28, 0.36)";
          ctx.shadowBlur = 15;
          ctx.shadowOffsetY = 6;
        } else {
          ctx.shadowColor = isDim ? "rgba(0, 0, 0, 0.42)" : "rgba(102, 34, 64, 0.20)";
          ctx.shadowBlur = 7;
          ctx.shadowOffsetY = 2.5;
        }
        if (p.rot) {
          ctx.rotate((p.rot * Math.PI) / 2);
        }

        ctx.drawImage(
          p.spriteCanvas,
          -p.spriteOffset - cell / 2,
          -p.spriteOffset - cell / 2,
          p.spriteCssSize,
          p.spriteCssSize
        );

        if (isSelectedThis || isHintedThis) {
          const path = buildPiecePath(-cell / 2, -cell / 2, cell, p.edges);
          ctx.shadowColor = "transparent";
          ctx.strokeStyle = isHintedThis
            ? `rgba(224, 166, 92, ${(0.72 + hintPulse * 0.28).toFixed(3)})`
            : "rgba(206, 78, 130, 0.72)";
          ctx.lineWidth = (isHintedThis ? 2.6 : 1.7) / zoom;
          ctx.stroke(path);
        }
        ctx.restore();
      }

      // Golden lock-in flashes
      for (let i = 0; i < lockFlashes.length; i++) {
        const lf = lockFlashes[i];
        const p = pieces[lf.pieceId];
        if (!p) continue;
        const home = pieceHomeOrigin(p);
        const path = buildPiecePath(home.x, home.y, cell, p.edges);
        const alpha = Math.max(0, 1 - lf.t);
        ctx.save();
        ctx.fillStyle = `rgba(246, 224, 178, ${(alpha * 0.45).toFixed(3)})`;
        ctx.fill(path);
        ctx.strokeStyle = `rgba(218, 166, 98, ${(alpha * 0.9).toFixed(3)})`;
        ctx.lineWidth = 2.2 / zoom;
        ctx.stroke(path);
        ctx.restore();
      }

      // Victory golden shimmer sweep
      if (solved && winSweepT < 1.25) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(boardX, boardY, boardSize, boardSize);
        ctx.clip();
        const sweepX = boardX - boardSize * 0.4 + winSweepT * boardSize * 1.8;
        const grad = ctx.createLinearGradient(sweepX - 70, boardY, sweepX + 70, boardY + boardSize);
        grad.addColorStop(0, "rgba(255, 250, 238, 0)");
        grad.addColorStop(0.5, "rgba(255, 246, 224, 0.55)");
        grad.addColorStop(1, "rgba(255, 250, 238, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(boardX, boardY, boardSize, boardSize);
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

      ctx.restore();
      ctx.restore();
    }

    function needsAnimation() {
      return (
        timerRunning ||
        scatterAnims.length > 0 ||
        Boolean(dragState) ||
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
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (timerRunning && !solved) {
        const prevSec = Math.floor(elapsedSec);
        elapsedSec += dt;
        if (Math.floor(elapsedSec) !== prevSec && timeEl) {
          timeEl.textContent = formatDuration(elapsedSec);
        }
      }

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

      renderFrame(ts);

      if (needsAnimation()) {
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

    function requestRender() {
      if (visible) renderFrame(performance.now());
    }

    function generateJigsawPieces() {
      const hEdges = Array.from({ length: gridN - 1 }, () =>
        Array.from({ length: gridN }, () => (Math.random() < 0.5 ? 1 : -1))
      );
      const vEdges = Array.from({ length: gridN }, () =>
        Array.from({ length: gridN - 1 }, () => (Math.random() < 0.5 ? 1 : -1))
      );

      pieces = [];
      let nonZeroCount = 0;
      for (let r = 0; r < gridN; r++) {
        for (let c = 0; c < gridN; c++) {
          const id = r * gridN + c;
          const top = r === 0 ? 0 : -hEdges[r - 1][c];
          const bottom = r === gridN - 1 ? 0 : hEdges[r][c];
          const left = c === 0 ? 0 : -vEdges[r][c - 1];
          const right = c === gridN - 1 ? 0 : vEdges[r][c];
          const isEdge = r === 0 || r === gridN - 1 || c === 0 || c === gridN - 1;
          const rot = rotationEnabled ? Math.floor(Math.random() * 4) : 0;
          if (rot !== 0) nonZeroCount += 1;
          pieces.push({
            id,
            groupId: id,
            row: r,
            col: c,
            edges: { top, right, bottom, left },
            isEdge,
            rot,
            state: "loose",
            tx: 0,
            ty: 0,
            spriteCanvas: null,
            spriteCssSize: 0,
            spriteOffset: 0
          });
        }
      }
      // Guarantee real rotation mix when rotationEnabled is ON
      if (rotationEnabled && nonZeroCount === 0 && pieces.length > 0) {
        pieces[0].rot = 1;
      }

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
      dragState = null;
      scatterAnims = [];
      hintState = null;
      selectedGroupId = null;
      moves = 0;
      elapsedSec = 0;
      timerRunning = false;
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
      updateZoomUi();
      updateRotateUi();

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
      rebuildPieceSprites();
      rebuildLockedCache();
      scatterLoosePieces(false);
      updateSizeUi();
      updateRefCard();
      updateHud();

      if (statusEl) {
        statusEl.textContent = rotationEnabled
          ? announce
            ? `Mode asli ${gridN}×${gridN} (${gridN * gridN} keping) siap — ketuk keping untuk putar 90°, sambungkan di meja, lalu pasang ke bingkai!`
            : "Mode puzzle asli — tanpa garis bantu & arah acak! Ketuk keping untuk putar 90°, seret & sambungkan sesama keping di meja."
          : `Puzzle ${gridN}×${gridN} (${gridN * gridN} keping) siap — sambungkan keping di meja lalu pasang pas di bingkai tanpa petunjuk lokasi!`;
      }
      requestRender();
    }

    /**
     * Find topmost visible loose piece under world point (wx, wy).
     */
    function hitTestLoosePiece(wx, wy, isTouch) {
      const { cell } = getCellMetrics();
      const pad = isTouch ? Math.max(11 / zoom, cell * 0.22) : Math.max(5 / zoom, cell * 0.12);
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

    // Right-click on a loose piece rotates its cluster 90° CW!
    canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (solved || !rotationEnabled) return;
      const wpt = clientToWorld(e.clientX, e.clientY);
      const hit = hitTestLoosePiece(wpt.x, wpt.y, false);
      if (hit) {
        if (!started) {
          started = true;
          timerRunning = true;
        }
        bringGroupToFront(hit.piece.groupId);
        rotateGroupClockwise(hit.piece.groupId, hit.piece);
        selectedGroupId = hit.piece.groupId;
        const snapRes = trySnapGroupToNeighbors(hit.piece.groupId);
        if (isGroupAlignedWithBoard(snapRes.groupId)) {
          lockGroupIntoHome(snapRes.groupId);
        } else {
          ensureLoop();
          requestRender();
        }
      }
    });

    // Keyboard R or Space rotates dragged or selected group 90° CW!
    window.addEventListener("keydown", (e) => {
      if (!visible || solved || !rotationEnabled) return;
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.key !== "r" && e.key !== "R" && e.key !== " ") return;
      const targetGroup = dragState?.mode === "group" ? dragState.groupId : selectedGroupId;
      if (targetGroup === null) return;
      e.preventDefault();
      const members = getGroupMembers(targetGroup);
      if (!members.length) return;
      const anchor = dragState?.mode === "group" ? pieces[dragState.anchorId] || members[0] : members[0];
      rotateGroupClockwise(targetGroup, anchor);
      // Refresh drag offsets after mid-drag rotation
      if (dragState?.mode === "group") {
        dragState.offsets = getGroupMembers(targetGroup).map((m) => ({
          id: m.id,
          dx: m.tx - anchor.tx,
          dy: m.ty - anchor.ty
        }));
      }
      requestRender();
    });

    // Unified Pointer Events: Drag cluster freely, Tap to Rotate 90°, Pan when zoomed
    canvas.addEventListener("pointerdown", (e) => {
      if (solved) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }

      const isTouch = e.pointerType === "touch";
      const wpt = clientToWorld(e.clientX, e.clientY);
      const hit = hitTestLoosePiece(wpt.x, wpt.y, isTouch);

      if (hit) {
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
        ensureLoop();
        return;
      }

      selectedGroupId = null;
      if (zoom > 1.01) {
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
        ensureLoop();
      } else {
        requestRender();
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
        requestRender();
        return;
      }

      if (dragState.mode === "group") {
        const anchor = pieces[dragState.anchorId];
        if (!anchor || anchor.state !== "loose") return;
        if (!dragState.moved && Math.hypot(dx, dy) > 5) {
          dragState.moved = true;
          if (!started) {
            started = true;
            timerRunning = true;
          }
        }
        if (dragState.moved) {
          const wpt = clientToWorld(e.clientX, e.clientY);
          const touchLift = dragState.pointerType === "touch" ? -24 / zoom : 0;
          const nextAnchorX = wpt.x - dragState.grabOx;
          const nextAnchorY = wpt.y - dragState.grabOy + touchLift;
          const members = [];
          for (const off of dragState.offsets) {
            const m = pieces[off.id];
            if (m && m.state === "loose") {
              m.tx = nextAnchorX + off.dx;
              m.ty = nextAnchorY + off.dy;
              members.push(m);
            }
          }
          clampGroupToTable(members);
          requestRender();
        }
      }
    });

    function finishPointer(e, cancelled = false) {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const ds = dragState;
      dragState = null;
      canvas.classList.remove("is-dragging");

      if (cancelled || ds.mode === "pan") {
        requestRender();
        return;
      }

      const anchor = pieces[ds.anchorId];
      if (!anchor || anchor.state !== "loose") {
        requestRender();
        return;
      }

      // Clean tap (no drag): Rotate 90° clockwise when rotation is enabled!
      if (!ds.moved) {
        if (rotationEnabled) {
          if (!started) {
            started = true;
            timerRunning = true;
          }
          rotateGroupClockwise(ds.groupId, anchor);
          const snapRes = trySnapGroupToNeighbors(ds.groupId);
          if (isGroupAlignedWithBoard(snapRes.groupId)) {
            lockGroupIntoHome(snapRes.groupId);
            return;
          }
          if (statusEl) {
            const deg = (anchor.rot * 90) % 360;
            statusEl.textContent =
              deg === 0
                ? "Diputar 90° — sekarang posisinya tegak, coba cocokkan bentuk & gambarnya!"
                : "Diputar 90° — ketuk lagi kalau arahnya belum pas, atau seret langsung di meja.";
          }
        } else {
          hooks.onTone?.(523.25, 0.18, 0.014);
        }
        requestRender();
        return;
      }

      // Dropped after dragging:
      // 1) Try neighbor-to-neighbor cluster snap anywhere on the open table!
      const snapRes = trySnapGroupToNeighbors(ds.groupId);

      // 2) Check tight real-jigsaw alignment onto the board frame (ONLY when upright rot === 0!)
      if (isGroupAlignedWithBoard(snapRes.groupId)) {
        lockGroupIntoHome(snapRes.groupId);
      } else {
        if (!snapRes.merged) {
          const { cell } = getCellMetrics();
          const overBoard =
            anchor.tx + cell / 2 >= boardX &&
            anchor.tx + cell / 2 <= boardX + boardSize &&
            anchor.ty + cell / 2 >= boardY &&
            anchor.ty + cell / 2 <= boardY + boardSize;
          if (overBoard) {
            moves += 1;
            lockStreak = 0;
            updateHud();
          }
          hooks.onTone?.(400, 0.14, 0.011);
        }
        requestRender();
      }
    }

    canvas.addEventListener("pointerup", (e) => finishPointer(e, false));
    canvas.addEventListener("pointercancel", (e) => finishPointer(e, true));

    // Ctrl+Wheel zooms smoothly; normal wheel always scrolls the page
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

    // Floating tabletop buttons (Rotate 90° Toggle, Tidy & Zoom)
    if (rotateToggleBtn) {
      rotateToggleBtn.addEventListener("click", () => {
        if (solved) return;
        rotationEnabled = !rotationEnabled;
        updateRotateUi();
        const seenGroups = new Set();
        for (const p of pieces) {
          if (p.state !== "loose" || seenGroups.has(p.groupId)) continue;
          seenGroups.add(p.groupId);
          const members = getGroupMembers(p.groupId);
          const nextRot = rotationEnabled ? Math.floor(Math.random() * 4) : 0;
          const anchor = members[0];
          const { cell } = getCellMetrics();
          for (const m of members) {
            m.rot = nextRot;
            const off = rotatedGridOffset(m.col - anchor.col, m.row - anchor.row, nextRot, cell);
            m.tx = anchor.tx + off.dx;
            m.ty = anchor.ty + off.dy;
          }
          clampGroupToTable(members);
        }
        updateHud();
        hooks.onTone?.(rotationEnabled ? 659.25 : 523.25, 0.3, 0.018);
        if (statusEl) {
          statusEl.textContent = rotationEnabled
            ? "Rotasi 90° aktif — kepingan diacak arahnya, ketuk keping (atau klik kanan / R) buat memutar!"
            : "Rotasi dimatikan — semua kepingan diluruskan ke posisi tegak biar lebih santai.";
        }
        requestRender();
      });
    }

    if (tidyBtn) {
      tidyBtn.addEventListener("click", () => {
        if (solved) return;
        scatterLoosePieces(true);
        hooks.onTone?.(587.33, 0.3, 0.018);
        if (statusEl) statusEl.textContent = "Kepingan di meja dirapiin di sekeliling papan (blok yang udah tersambung tetap utuh!).";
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
        requestRender();
      });
    }

    if (refCardEl) {
      refCardEl.addEventListener("click", () => {
        peekBtn?.click();
      });
    }

    // Difficulty controls (3x3 .. 10x10)
    function setGridSize(nextN) {
      const clamped = Math.max(3, Math.min(10, Math.round(nextN)));
      if (clamped === gridN && !solved) {
        updateSizeUi();
        return;
      }
      gridN = clamped;
      resetBoard(true);
      hooks.onTone?.(659.25, 0.45, 0.022);
    }

    sizeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setGridSize(Number(btn.getAttribute("data-puzzle-size")) || 4);
      });
    });

    if (sizeSlider) {
      sizeSlider.addEventListener("input", () => {
        const val = Math.max(3, Math.min(10, Number(sizeSlider.value) || 4));
        if (sizeBadge) sizeBadge.textContent = `${val}×${val} · ${val * val} keping`;
      });
      sizeSlider.addEventListener("change", () => {
        setGridSize(Number(sizeSlider.value) || 4);
      });
    }

    // Open-table filter ("Semua" / "Pinggiran")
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
        scatterLoosePieces(true);
        if (statusEl) {
          statusEl.textContent =
            activeFilter === "edges"
              ? "Mode Pinggiran aktif — keping tepi & sudut dipisahkan di meja biar fokus nyusun bingkai dulu!"
              : "Semua kepingan terbuka di meja — bebas putar, geser, dan sambungkan sesama keping!";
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
            ? "Bayangan foto samar aktif (tanpa garis potongan) — klik Intip Gambar lagi buat matiin."
            : "Bayangan dimatikan — murni papan kosong seperti puzzle sungguhan!";
        }
        requestRender();
      });
    }

    // Non-spoiler Smart Petunjuk: highlights 2 matching loose pieces on the table (NEVER spoils board slot!)
    if (hintBtn) {
      hintBtn.addEventListener("click", () => {
        if (solved) return;
        const visibleLoose = pieces.filter((p) => isPieceVisibleOnTable(p));
        if (!visibleLoose.length) return;

        // First preference: find 2 loose visible pieces in DIFFERENT groups that are true 4-neighbors!
        const pairs = [];
        for (const a of visibleLoose) {
          const neighbors = [
            [a.row, a.col + 1],
            [a.row + 1, a.col]
          ];
          for (const [nr, nc] of neighbors) {
            if (nr >= gridN || nc >= gridN) continue;
            const b = pieces[nr * gridN + nc];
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
            statusEl.textContent = "Petunjuk: 2 keping yang nyala emas di meja ini saling nyambung — coba putar & sambungin ya, sayang!";
          }
        } else {
          // Fallback when remaining loose pieces only connect to already-locked board pieces
          const pick = visibleLoose[Math.floor(Math.random() * visibleLoose.length)];
          bringGroupToFront(pick.groupId);
          hintState = { pieceIds: [pick.id], ttl: 4.5 };
          if (statusEl) {
            statusEl.textContent = "Petunjuk: keping yang nyala emas ini cocok nyambung ke bagian yang udah terpasang di papan!";
          }
        }
        hooks.onTone?.(783.99, 0.45, 0.022);
        ensureLoop();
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
        timerRunning = false;
      } else if (visible && started && !solved) {
        timerRunning = true;
        ensureLoop();
      }
    });

    window.addEventListener("atelier-theme-change", () => requestRender());

    function resize() {
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      visible = true;

      const prevW = tableW;
      const prevH = tableH;
      const prevLandscape = isLandscape;
      const nextW = Math.max(260, Math.floor(rect.width));
      const nextH = Math.max(300, Math.floor(rect.height));
      const sizeChanged = Math.abs(nextW - prevW) > 2 || Math.abs(nextH - prevH) > 2;

      tableW = nextW;
      tableH = nextH;
      computeTableLayout();

      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(tableW * dpr);
      canvas.height = Math.floor(tableH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      rebuildPieceSprites();
      rebuildLockedCache();

      if (sizeChanged && pieces.length > 0) {
        if (prevLandscape !== isLandscape || !started) {
          scatterLoosePieces(false);
        } else {
          const rx = tableW / Math.max(1, prevW);
          const ry = tableH / Math.max(1, prevH);
          const seenGroups = new Set();
          for (const p of pieces) {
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
      updateRotateUi();
      if (started && !solved) {
        timerRunning = true;
        ensureLoop();
      }
      renderFrame(performance.now());
    }

    function stop() {
      visible = false;
      timerRunning = false;
      dragState = null;
      canvas.classList.remove("is-dragging");
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    renderArtButtons();
    resetBoard(false);

    return { resize, stop };
  }

  window.LilyPuzzle = { initPuzzleGame };
})();
