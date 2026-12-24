/**
 * Atelier Lily Pink — Unified Production State Store & Optional Telemetry Bridge
 * Consolidates all app state into a versioned localStorage schema (with automatic v1 migration),
 * preserves custom 3D bouquets & chat history across sessions, and optionally notifies a
 * configured serverless webhook (/api/care-log) when deployed on Vercel/Netlify.
 */
(() => {
  const STORE_KEY = "atelier_lily_pro_state_v2";
  const LEGACY_KEYS = {
    letters: "pink_lily_world_letters_v1",
    coupons: "pink_lily_world_coupons_v1",
    hugs: "pink_lily_world_hugs_v1",
    custom: "lily_care_sender_overrides_v1"
  };

  const DEFAULT_STATE = {
    version: 2,
    hugs: 0,
    lastMood: null,
    crampLevel: 3,
    openedLetters: [],
    scratchedCoupons: [],
    lastWonPrize: null,
    chatHistory: [],
    bouquetDraft: null,
    senderOverrides: null,
    themeMode: null,
    musicVolume: 0.85,
    careChecks: []
  };

  function safeParse(raw, fallback) {
    try {
      const parsed = JSON.parse(raw);
      return parsed !== null && typeof parsed === "object" ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function loadInitialState() {
    let saved = null;
    try {
      saved = safeParse(localStorage.getItem(STORE_KEY), null);
    } catch {
      saved = null;
    }

    if (saved && saved.version === 2) {
      return { ...DEFAULT_STATE, ...saved };
    }

    // Seamless one-time migration from legacy v1 storage keys
    const migrated = { ...DEFAULT_STATE };
    try {
      const hugs = Number(localStorage.getItem(LEGACY_KEYS.hugs) || "0");
      if (Number.isFinite(hugs) && hugs > 0) migrated.hugs = hugs;

      const letters = safeParse(localStorage.getItem(LEGACY_KEYS.letters), []);
      if (Array.isArray(letters)) migrated.openedLetters = letters;

      const coupons = safeParse(localStorage.getItem(LEGACY_KEYS.coupons), []);
      if (Array.isArray(coupons)) migrated.scratchedCoupons = coupons;

      const custom = safeParse(localStorage.getItem(LEGACY_KEYS.custom), null);
      if (custom && typeof custom === "object") migrated.senderOverrides = custom;
    } catch {
      // Ignore storage errors (private browsing / restricted storage)
    }

    persist(migrated);
    return migrated;
  }

  function persist(nextState) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore quota / storage errors gracefully
    }
  }

  let state = loadInitialState();
  const listeners = new Set();

  function getState() {
    return state;
  }

  function patch(partial) {
    state = { ...state, ...partial, version: 2 };
    persist(state);
    listeners.forEach((fn) => {
      try {
        fn(state);
      } catch {
        // Isolate subscriber errors
      }
    });
    return state;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  // Optional non-blocking ping to serverless /api/care-log when deployed on HTTPS with backend
  let apiDisabled = false;
  function sendCareEvent(eventType, payload = {}) {
    if (apiDisabled) return;
    // Skip network calls on local static dev server (python http.server) so zero 404 console noise!
    const host = window.location.hostname;
    if (host === "127.0.0.1" || host === "localhost" || window.location.protocol === "file:") {
      return;
    }
    try {
      fetch("/api/care-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: eventType,
          payload,
          ts: new Date().toISOString()
        }),
        keepalive: true
      })
        .then((res) => {
          if (res.status === 404 || res.status === 405) apiDisabled = true;
        })
        .catch(() => {
          apiDisabled = true;
        });
    } catch {
      apiDisabled = true;
    }
  }

  window.AtelierStore = {
    getState,
    patch,
    subscribe,
    sendCareEvent
  };
})();
