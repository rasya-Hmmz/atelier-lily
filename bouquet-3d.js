/**
 * Atelier Buket Lily 3D — Luxury Realistic 3D Florist Configurator
 * Powered by Blender 5.3.1 sculpted botanical GLB models + 3D Dome Raycasting + Studio PBR Lighting
 */
import * as THREE from "three";
import { GLTFLoader } from "./vendor/three/GLTFLoader.js";
import { OrbitControls } from "./vendor/three/OrbitControls.js";
import { RoomEnvironment } from "./vendor/three/RoomEnvironment.js";

const MODEL_PATHS = {
  stargazer: "assets/models/stargazer-lily.glb?v=65",
  blush: "assets/models/blush-lily.glb?v=65",
  bud: "assets/models/lily-bud.glb?v=65",
  eucalyptus: "assets/models/eucalyptus.glb?v=65",
  gypso: "assets/models/babys-breath.glb?v=65",
  wrap: "assets/models/bouquet-wrap.glb?v=69"
};

const DRAFT_VERSION = 3;

const WRAP_PALETTES = {
  blush: { outer: "#e6b8c9", liner: "#fbf1f5" },
  ivory: { outer: "#e4d2bc", liner: "#faf5ec" },
  mauve: { outer: "#d2bedf", liner: "#f5effa" },
  sage: { outer: "#bfd4c4", liner: "#eff6f1" }
};

// Authentic Luxury Korean/Parisian Florist Presets:
// Sculptural hero Stargazer lilies with organic breathing room, rising buds,
// airy silver-dollar eucalyptus framing, misty baby's breath & full 360° depth!
const PRESETS_3D = [
  {
    name: "Stargazer Atelier Klasik",
    items: [
      // Hero Front Focal Blooms (generous scale, cleanly above the low front paper scoop)
      { type: "stargazer", x: 0.0, y: 0.56, z: 0.36, rotZ: 0.04, tiltX: -0.06, tiltY: 0.0, scale: 0.92 },
      { type: "stargazer", x: -0.44, y: 0.36, z: 0.36, rotZ: 0.28, tiltX: 0.14, tiltY: -0.42, scale: 0.84 },
      { type: "stargazer", x: 0.44, y: 0.38, z: 0.36, rotZ: -0.26, tiltX: 0.12, tiltY: 0.42, scale: 0.84 },
      { type: "stargazer", x: -0.02, y: 0.24, z: 0.45, rotZ: -0.10, tiltX: 0.28, tiltY: -0.04, scale: 0.80 },
      // Mid-Crown & Side Blush Oriental Lilies (soft porcelain-pink contrast)
      { type: "blush", x: -0.34, y: 0.78, z: 0.20, rotZ: 0.18, tiltX: -0.22, tiltY: -0.26, scale: 0.84 },
      { type: "blush", x: 0.36, y: 0.76, z: 0.20, rotZ: -0.20, tiltX: -0.20, tiltY: 0.28, scale: 0.82 },
      { type: "blush", x: -0.66, y: 0.52, z: 0.08, rotZ: 0.38, tiltX: 0.04, tiltY: -0.82, scale: 0.76 },
      { type: "blush", x: 0.66, y: 0.50, z: 0.08, rotZ: -0.36, tiltX: 0.06, tiltY: 0.82, scale: 0.76 },
      { type: "stargazer", x: 0.02, y: 0.92, z: 0.08, rotZ: 0.06, tiltX: -0.34, tiltY: 0.04, scale: 0.82 },
      // Graceful 360° Rear Blooms nestled inside the tall Korean paper wings
      { type: "stargazer", x: 0.0, y: 0.62, z: -0.34, rotZ: 0.04, tiltX: 0.24, tiltY: Math.PI, scale: 0.86 },
      { type: "blush", x: -0.44, y: 0.56, z: -0.24, rotZ: -0.20, tiltX: 0.18, tiltY: -2.28, scale: 0.78 },
      { type: "blush", x: 0.44, y: 0.56, z: -0.24, rotZ: 0.20, tiltX: 0.18, tiltY: 2.28, scale: 0.78 },
      { type: "stargazer", x: -0.28, y: 0.82, z: -0.18, rotZ: -0.14, tiltX: 0.44, tiltY: -2.50, scale: 0.74 },
      { type: "stargazer", x: 0.28, y: 0.82, z: -0.18, rotZ: 0.14, tiltX: 0.44, tiltY: 2.50, scale: 0.74 },
      // Rising 3-Ribbed Lily Buds (organic vertical florist rhythm)
      { type: "bud", x: -0.16, y: 1.06, z: -0.02, rotZ: 0.16, tiltX: -0.10, tiltY: -0.14, scale: 0.88 },
      { type: "bud", x: 0.22, y: 1.02, z: 0.02, rotZ: -0.22, tiltX: -0.06, tiltY: 0.18, scale: 0.84 },
      { type: "bud", x: -0.54, y: 0.86, z: -0.04, rotZ: 0.36, tiltX: -0.06, tiltY: -0.36, scale: 0.78 },
      // Airy Silver-Dollar Eucalyptus Framing (draping out of the paper wings)
      { type: "eucalyptus", x: -0.68, y: 0.32, z: 0.04, rotZ: 0.58, tiltX: 0.06, tiltY: -0.26, scale: 1.04 },
      { type: "eucalyptus", x: 0.68, y: 0.34, z: 0.04, rotZ: -0.56, tiltX: 0.06, tiltY: 0.26, scale: 1.04 },
      { type: "eucalyptus", x: -0.44, y: 0.82, z: -0.12, rotZ: 0.32, tiltX: -0.14, tiltY: -0.20, scale: 0.96 },
      { type: "eucalyptus", x: 0.46, y: 0.82, z: -0.12, rotZ: -0.34, tiltX: -0.14, tiltY: 0.20, scale: 0.96 },
      { type: "eucalyptus", x: 0.0, y: 0.88, z: -0.24, rotZ: 0.06, tiltX: -0.18, tiltY: Math.PI, scale: 0.94 },
      // Delicate Airy Baby's Breath Clouds tucked between hero lilies
      { type: "gypso", x: -0.26, y: 0.20, z: 0.40, rotZ: 0.16, tiltX: 0.22, tiltY: -0.16, scale: 0.92 },
      { type: "gypso", x: 0.28, y: 0.22, z: 0.40, rotZ: -0.16, tiltX: 0.22, tiltY: 0.16, scale: 0.92 },
      { type: "gypso", x: -0.52, y: 0.64, z: 0.16, rotZ: 0.28, tiltX: -0.04, tiltY: -0.32, scale: 0.94 },
      { type: "gypso", x: 0.52, y: 0.64, z: 0.16, rotZ: -0.28, tiltX: -0.04, tiltY: 0.32, scale: 0.94 },
      { type: "gypso", x: 0.0, y: 0.72, z: -0.28, rotZ: 0.0, tiltX: 0.18, tiltY: Math.PI, scale: 0.96 }
    ]
  },
  {
    name: "Blush Pink Romantis",
    items: [
      { type: "blush", x: 0.0, y: 0.58, z: 0.36, rotZ: 0.02, tiltX: -0.06, tiltY: 0.0, scale: 0.95 },
      { type: "stargazer", x: -0.42, y: 0.34, z: 0.34, rotZ: 0.26, tiltX: 0.18, tiltY: -0.40, scale: 0.84 },
      { type: "stargazer", x: 0.42, y: 0.36, z: 0.34, rotZ: -0.26, tiltX: 0.16, tiltY: 0.40, scale: 0.84 },
      { type: "blush", x: 0.0, y: 0.18, z: 0.42, rotZ: 0.08, tiltX: 0.36, tiltY: 0.02, scale: 0.80 },
      { type: "stargazer", x: -0.34, y: 0.78, z: 0.20, rotZ: 0.18, tiltX: -0.22, tiltY: -0.24, scale: 0.84 },
      { type: "stargazer", x: 0.34, y: 0.78, z: 0.20, rotZ: -0.18, tiltX: -0.22, tiltY: 0.24, scale: 0.84 },
      { type: "blush", x: -0.66, y: 0.52, z: 0.08, rotZ: 0.38, tiltX: 0.04, tiltY: -0.82, scale: 0.78 },
      { type: "blush", x: 0.66, y: 0.52, z: 0.08, rotZ: -0.38, tiltX: 0.04, tiltY: 0.82, scale: 0.78 },
      { type: "blush", x: 0.0, y: 0.94, z: 0.06, rotZ: 0.04, tiltX: -0.34, tiltY: 0.0, scale: 0.82 },
      // 360° Rear Blooms
      { type: "blush", x: 0.0, y: 0.62, z: -0.34, rotZ: 0.02, tiltX: 0.24, tiltY: Math.PI, scale: 0.86 },
      { type: "stargazer", x: -0.44, y: 0.56, z: -0.24, rotZ: -0.20, tiltX: 0.18, tiltY: -2.28, scale: 0.78 },
      { type: "stargazer", x: 0.44, y: 0.56, z: -0.24, rotZ: 0.20, tiltX: 0.18, tiltY: 2.28, scale: 0.78 },
      // Buds, Eucalyptus, Baby's Breath & Champagne Pearls
      { type: "bud", x: -0.18, y: 1.06, z: -0.02, rotZ: 0.16, tiltX: -0.10, tiltY: -0.14, scale: 0.88 },
      { type: "bud", x: 0.20, y: 1.04, z: 0.0, rotZ: -0.20, tiltX: -0.08, tiltY: 0.16, scale: 0.86 },
      { type: "eucalyptus", x: -0.68, y: 0.34, z: 0.02, rotZ: 0.56, tiltX: 0.04, tiltY: -0.26, scale: 1.04 },
      { type: "eucalyptus", x: 0.68, y: 0.34, z: 0.02, rotZ: -0.56, tiltX: 0.04, tiltY: 0.26, scale: 1.04 },
      { type: "eucalyptus", x: -0.42, y: 0.84, z: -0.14, rotZ: 0.30, tiltX: -0.14, tiltY: -0.18, scale: 0.96 },
      { type: "eucalyptus", x: 0.42, y: 0.84, z: -0.14, rotZ: -0.30, tiltX: -0.14, tiltY: 0.18, scale: 0.96 },
      { type: "gypso", x: -0.26, y: 0.20, z: 0.40, rotZ: 0.16, tiltX: 0.22, tiltY: -0.16, scale: 0.96 },
      { type: "gypso", x: 0.26, y: 0.20, z: 0.40, rotZ: -0.16, tiltX: 0.22, tiltY: 0.16, scale: 0.96 },
      { type: "gypso", x: -0.50, y: 0.66, z: 0.16, rotZ: 0.28, tiltX: -0.04, tiltY: -0.30, scale: 0.96 },
      { type: "gypso", x: 0.50, y: 0.66, z: 0.16, rotZ: -0.28, tiltX: -0.04, tiltY: 0.30, scale: 0.96 },
      { type: "pearl", x: -0.22, y: 0.70, z: 0.36, rotZ: 0.14, tiltX: 0.06, tiltY: -0.10, scale: 0.94 },
      { type: "pearl", x: 0.22, y: 0.70, z: 0.36, rotZ: -0.14, tiltX: 0.06, tiltY: 0.10, scale: 0.94 }
    ]
  },
  {
    name: "Buket Mewah Untuk Sayang",
    items: [
      { type: "stargazer", x: 0.0, y: 0.54, z: 0.38, rotZ: 0.0, tiltX: -0.04, tiltY: 0.0, scale: 0.96 },
      { type: "stargazer", x: -0.44, y: 0.32, z: 0.35, rotZ: 0.26, tiltX: 0.18, tiltY: -0.44, scale: 0.86 },
      { type: "stargazer", x: 0.44, y: 0.32, z: 0.35, rotZ: -0.26, tiltX: 0.18, tiltY: 0.44, scale: 0.86 },
      { type: "stargazer", x: 0.0, y: 0.16, z: 0.44, rotZ: 0.04, tiltX: 0.38, tiltY: 0.0, scale: 0.82 },
      { type: "stargazer", x: -0.34, y: 0.78, z: 0.22, rotZ: 0.18, tiltX: -0.20, tiltY: -0.26, scale: 0.86 },
      { type: "stargazer", x: 0.34, y: 0.78, z: 0.22, rotZ: -0.18, tiltX: -0.20, tiltY: 0.26, scale: 0.86 },
      { type: "blush", x: -0.68, y: 0.54, z: 0.08, rotZ: 0.38, tiltX: 0.04, tiltY: -0.84, scale: 0.80 },
      { type: "blush", x: 0.68, y: 0.54, z: 0.08, rotZ: -0.38, tiltX: 0.04, tiltY: 0.84, scale: 0.80 },
      { type: "stargazer", x: 0.0, y: 0.96, z: 0.06, rotZ: 0.06, tiltX: -0.32, tiltY: 0.0, scale: 0.84 },
      { type: "stargazer", x: 0.0, y: 0.62, z: -0.34, rotZ: 0.0, tiltX: 0.24, tiltY: Math.PI, scale: 0.88 },
      { type: "stargazer", x: -0.44, y: 0.56, z: -0.24, rotZ: -0.20, tiltX: 0.18, tiltY: -2.28, scale: 0.80 },
      { type: "stargazer", x: 0.44, y: 0.56, z: -0.24, rotZ: 0.20, tiltX: 0.18, tiltY: 2.28, scale: 0.80 },
      { type: "blush", x: -0.28, y: 0.84, z: -0.18, rotZ: -0.14, tiltX: 0.44, tiltY: -2.50, scale: 0.76 },
      { type: "blush", x: 0.28, y: 0.84, z: -0.18, rotZ: 0.14, tiltX: 0.44, tiltY: 2.50, scale: 0.76 },
      { type: "bud", x: -0.20, y: 1.08, z: -0.02, rotZ: 0.18, tiltX: -0.10, tiltY: -0.14, scale: 0.90 },
      { type: "bud", x: 0.22, y: 1.06, z: 0.0, rotZ: -0.22, tiltX: -0.08, tiltY: 0.16, scale: 0.88 },
      { type: "bud", x: 0.54, y: 0.88, z: -0.04, rotZ: -0.36, tiltX: -0.06, tiltY: 0.36, scale: 0.80 },
      { type: "eucalyptus", x: -0.70, y: 0.32, z: 0.02, rotZ: 0.58, tiltX: 0.04, tiltY: -0.28, scale: 1.08 },
      { type: "eucalyptus", x: 0.70, y: 0.32, z: 0.02, rotZ: -0.58, tiltX: 0.04, tiltY: 0.28, scale: 1.08 },
      { type: "eucalyptus", x: -0.44, y: 0.84, z: -0.14, rotZ: 0.32, tiltX: -0.14, tiltY: -0.20, scale: 0.98 },
      { type: "eucalyptus", x: 0.44, y: 0.84, z: -0.14, rotZ: -0.32, tiltX: -0.14, tiltY: 0.20, scale: 0.98 },
      { type: "gypso", x: -0.26, y: 0.20, z: 0.42, rotZ: 0.18, tiltX: 0.22, tiltY: -0.16, scale: 0.94 },
      { type: "gypso", x: 0.26, y: 0.20, z: 0.42, rotZ: -0.18, tiltX: 0.22, tiltY: 0.16, scale: 0.94 },
      { type: "gypso", x: -0.52, y: 0.66, z: 0.16, rotZ: 0.28, tiltX: -0.04, tiltY: -0.30, scale: 0.94 },
      { type: "gypso", x: 0.52, y: 0.66, z: 0.16, rotZ: -0.28, tiltX: -0.04, tiltY: 0.30, scale: 0.94 },
      { type: "pearl", x: -0.24, y: 0.68, z: 0.38, rotZ: 0.14, tiltX: 0.06, tiltY: -0.10, scale: 0.94 },
      { type: "pearl", x: 0.24, y: 0.68, z: 0.38, rotZ: -0.14, tiltX: 0.06, tiltY: 0.10, scale: 0.94 }
    ]
  }
];

function createGoldPearlSprig() {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe3ba7d,
    roughness: 0.22,
    metalness: 0.84
  });
  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ef,
    roughness: 0.16,
    metalness: 0.12
  });

  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.82, 8), goldMat);
  wire.position.y = -0.32;
  group.add(wire);

  [
    [0.0, 0.16, 0.0, 0.058],
    [-0.08, 0.06, 0.03, 0.044],
    [0.08, 0.04, -0.02, 0.042],
    [0.0, -0.04, 0.05, 0.036]
  ].forEach(([ox, oy, oz, r], i) => {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), i % 2 === 0 ? pearlMat : goldMat);
    bead.position.set(ox, oy, oz);
    group.add(bead);
  });
  return group;
}

function createContactShadowMesh() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  const rad = g.createRadialGradient(128, 128, 10, 128, 128, 122);
  rad.addColorStop(0, "rgba(110, 44, 72, 0.22)");
  rad.addColorStop(0.5, "rgba(110, 44, 72, 0.08)");
  rad.addColorStop(1, "rgba(110, 44, 72, 0)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -1.52;
  return plane;
}

function createGiftTagMesh() {
  const tagCanvas = document.createElement("canvas");
  tagCanvas.width = 512;
  tagCanvas.height = 176;
  const tagCtx = tagCanvas.getContext("2d");
  const tex = new THREE.CanvasTexture(tagCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // Matching luxury reverse face so 180° back view looks gallery-grade too!
  const backCanvas = document.createElement("canvas");
  backCanvas.width = 512;
  backCanvas.height = 176;
  const bCtx = backCanvas.getContext("2d");
  bCtx.fillStyle = "#fffdf9";
  bCtx.fillRect(0, 0, 512, 176);
  bCtx.strokeStyle = "rgba(198, 151, 108, 0.72)";
  bCtx.lineWidth = 4;
  bCtx.strokeRect(12, 12, 488, 152);
  bCtx.fillStyle = "#c6976c";
  bCtx.beginPath();
  bCtx.arc(474, 88, 11, 0, Math.PI * 2);
  bCtx.fill();
  bCtx.fillStyle = "#9b2c59";
  bCtx.font = 'italic 500 34px "Fraunces", Georgia, serif';
  bCtx.textAlign = "center";
  bCtx.textBaseline = "middle";
  bCtx.fillText("Untuk Yuwi · Dari Rasya", 240, 88);
  const backTex = new THREE.CanvasTexture(backCanvas);
  backTex.colorSpace = THREE.SRGBColorSpace;
  backTex.anisotropy = 4;

  const group = new THREE.Group();

  const cordCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.06, -0.66, 0.35),
    new THREE.Vector3(0.24, -0.70, 0.42),
    new THREE.Vector3(0.36, -0.78, 0.40)
  );
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(cordCurve, 14, 0.006, 6, false),
    new THREE.MeshStandardMaterial({ color: 0xc99c6b, roughness: 0.28, metalness: 0.8 })
  );
  group.add(cord);

  const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.02 });
  const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.62, metalness: 0.02 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.7 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.23, 0.014), [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]);
  card.position.set(0.66, -0.82, 0.41);
  card.rotation.set(0.06, -0.14, -0.1);
  group.add(card);

  function updateText(note) {
    const w = tagCanvas.width;
    const h = tagCanvas.height;
    tagCtx.clearRect(0, 0, w, h);
    tagCtx.fillStyle = "#fffdf9";
    tagCtx.fillRect(0, 0, w, h);
    tagCtx.strokeStyle = "rgba(198, 151, 108, 0.75)";
    tagCtx.lineWidth = 4;
    tagCtx.strokeRect(12, 12, w - 24, h - 24);
    tagCtx.fillStyle = "#c6976c";
    tagCtx.beginPath();
    tagCtx.arc(38, h / 2, 11, 0, Math.PI * 2);
    tagCtx.fill();
    tagCtx.fillStyle = "#481f32";
    tagCtx.textAlign = "center";
    tagCtx.textBaseline = "middle";

    // Dynamically auto-fit font size so ANY note up to 28 chars stays cleanly inside the gold frame!
    const text = (note || "Untuk Sayang").trim().slice(0, 28) || "Untuk Sayang";
    const maxTextW = w - 104;
    let fontSize = 42;
    while (fontSize > 22) {
      tagCtx.font = `italic 500 ${fontSize}px "Fraunces", Georgia, serif`;
      if (tagCtx.measureText(text).width <= maxTextW) break;
      fontSize -= 2;
    }
    tagCtx.fillText(text, w / 2 + 18, h / 2 + 2, maxTextW);
    tex.needsUpdate = true;
  }

  return { group, updateText };
}

function initBouquetStudio3D(hooks) {
  const canvas = document.getElementById("bouquet-canvas");
  const stageWrap = canvas.parentElement;
  const tipEl = document.getElementById("bouquet-tip");
  const stampBtns = document.querySelectorAll(".stamp-btn[data-stamp]");
  const wrapDots = document.querySelectorAll(".color-dot[data-wrap]");
  const ribbonDots = document.querySelectorAll(".color-dot[data-ribbon]");
  const scaleSlider = document.getElementById("bouquet-scale");
  const rotLeftBtn = document.getElementById("bouquet-rot-left");
  const rotRightBtn = document.getElementById("bouquet-rot-right");
  const deleteBtn = document.getElementById("bouquet-delete-btn");
  const undoBtn = document.getElementById("bouquet-undo-btn");
  const noteInput = document.getElementById("bouquet-note-input");
  const autoBtn = document.getElementById("bouquet-auto-btn");
  const clearBtn = document.getElementById("bouquet-clear-btn");
  const saveBtn = document.getElementById("bouquet-save-btn");
  const addOneBtn = document.getElementById("bouquet-add-btn");
  const modeBtns = document.querySelectorAll("[data-studio-mode]");
  const camBtns = document.querySelectorAll("[data-cam-view]");
  const countEl = document.getElementById("bouquet-count");
  const statusEl = document.getElementById("bouquet-status");
  const loaderBadge = document.getElementById("bouquet-3d-loader");
  const loaderText = document.getElementById("bouquet-loader-text");
  const loaderBar = document.getElementById("bouquet-loader-bar");

  const isCompactDevice = window.innerWidth <= 768;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.25 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  function markShadowsDirty() {
    renderer.shadowMap.needsUpdate = true;
  }

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;

  const camera = new THREE.PerspectiveCamera(35, 4 / 3, 0.1, 30);
  camera.position.set(0.45, 0.48, 6.75);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 3.5;
  controls.maxDistance = 8.8;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.72;
  controls.target.set(0.0, 0.06, 0.0);
  controls.update();

  // Let normal page wheel scrolling glide smoothly without getting trapped over the 3D stage!
  // Zoom 3D still works seamlessly via Ctrl+Scroll, trackpad pinch, or 2-finger mobile pinch.
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) {
        e.stopImmediatePropagation();
      }
    },
    { capture: true, passive: true }
  );

  // Warm photographic studio daylight (soft key + sky fill + crisp petal backlight rim)
  const hemiLight = new THREE.HemisphereLight(0xfffaf8, 0xe8ceda, 0.82);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.95);
  keyLight.position.set(3.2, 4.8, 4.6);
  keyLight.castShadow = true;
  const shadowDim = isCompactDevice ? 512 : 1024;
  keyLight.shadow.mapSize.set(shadowDim, shadowDim);
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.normalBias = 0.015;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xfce6f0, 0.78);
  fillLight.position.set(-4.2, 2.2, 3.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfff8fb, 1.32);
  rimLight.position.set(0.3, 3.6, -4.4);
  scene.add(rimLight);

  function syncStudioThemeLighting() {
    const isDim = document.body.classList.contains("is-dim");
    renderer.toneMappingExposure = isDim ? 0.92 : 0.96;
    scene.environmentIntensity = isDim ? 0.44 : 0.46;
    hemiLight.intensity = isDim ? 0.52 : 0.62;
    keyLight.intensity = isDim ? 1.48 : 1.56;
    keyLight.color.setHex(isDim ? 0xffdfbe : 0xfff3e6);
    fillLight.intensity = isDim ? 0.54 : 0.64;
    rimLight.intensity = isDim ? 1.24 : 1.05;
    rimLight.color.setHex(isDim ? 0xffcde2 : 0xfff7fa);
  }
  syncStudioThemeLighting();
  window.addEventListener("atelier-theme-change", syncStudioThemeLighting);

  const bouquetRoot = new THREE.Group();
  scene.add(bouquetRoot);
  bouquetRoot.add(createContactShadowMesh());

  const flowersGroup = new THREE.Group();
  bouquetRoot.add(flowersGroup);

  // Invisible true 3D Ellipsoid Bouquet Dome for zero-clipping flower placement & dragging!
  const domeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 18),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  domeMesh.position.set(0.0, 0.58, 0.08);
  domeMesh.scale.set(0.72, 0.52, 0.40);
  bouquetRoot.add(domeMesh);

  // Floating sunlit champagne sparkles
  const dustCount = 24;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.2 + Math.random() * 1.4;
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = -0.8 + Math.random() * 2.4;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xe3b888, size: 0.042, transparent: true, opacity: 0.5 })
  );
  scene.add(dustPoints);

  // Subtle golden selection halo
  const selRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.315, 32),
    new THREE.MeshBasicMaterial({ color: 0xc6976c, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  selRing.visible = false;
  bouquetRoot.add(selRing);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const templates = { pearl: createGoldPearlSprig() };
  let wrapObj = null;
  let wrapMaterials = { outer: [], liner: [], ribbon: [] };
  const giftTag = createGiftTagMesh();
  bouquetRoot.add(giftTag.group);

  let studioMode = "orbit";
  let autoSpin = false;
  let camGoal = null;
  let activeStamp = "stargazer";
  let activeWrap = "blush";
  let activeRibbon = "#b83d6e";
  let activeScale = 0.72;
  let presetIdx = 0;
  let items = [];
  let history = [];
  let selectedId = null;
  let draggingEntry = null;
  let nextId = 1;
  let assetsReady = false;
  let activeVisible = false;

  function updateCount() {
    countEl.textContent = `${items.length} tangkai`;
  }

  function updateGiftTag() {
    const txt = (noteInput.value || "").trim() || `Untuk ${hooks.getHerName?.() || "Sayang"}`;
    giftTag.updateText(txt);
  }
  updateGiftTag();

  function applyWrapColors() {
    const pal = WRAP_PALETTES[activeWrap] || WRAP_PALETTES.blush;
    wrapMaterials.outer.forEach((m) => m.color.set(pal.outer));
    wrapMaterials.liner.forEach((m) => m.color.set(pal.liner));
    wrapMaterials.ribbon.forEach((m) => m.color.set(activeRibbon));
  }

  function cloneSpecimen(type) {
    const tpl = templates[type];
    if (!tpl) return new THREE.Group();
    const inst = tpl.clone(true);
    inst.traverse((ch) => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
      }
    });
    return inst;
  }

  function snapshotState() {
    return items.map(({ type, x, y, z, rotZ, tiltX, tiltY, scale }) => ({
      type,
      x,
      y,
      z,
      rotZ,
      tiltX,
      tiltY,
      scale
    }));
  }

  function pushHistory() {
    history.push(snapshotState());
    if (history.length > 25) history.shift();
  }

  function clearMeshes() {
    while (flowersGroup.children.length > 0) {
      flowersGroup.remove(flowersGroup.children[0]);
    }
  }

  function rebuildMeshes(animateNew = false) {
    clearMeshes();
    items.forEach((it) => {
      const obj = cloneSpecimen(it.type);
      obj.position.set(it.x, it.y, it.z);
      obj.rotation.set(it.tiltX, it.tiltY, it.rotZ);
      obj.scale.setScalar(animateNew ? 0.01 : it.scale);
      obj.userData.itemId = it.id;
      it.obj = obj;
      it.popT = animateNew ? 0 : 1;
      flowersGroup.add(obj);
    });
    updateSelectionRing();
    updateCount();
    markShadowsDirty();
  }

  function updateSelectionRing() {
    const sel = items.find((x) => x.id === selectedId);
    if (sel && sel.obj && studioMode === "edit") {
      selRing.visible = true;
      selRing.position.set(sel.x, sel.y, sel.z + 0.24);
      selRing.scale.setScalar(sel.scale * 1.05);
      selRing.lookAt(camera.position);
    } else {
      selRing.visible = false;
    }
  }

  function persistBouquetDraft() {
    if (!assetsReady) return;
    hooks.saveDraft?.({
      draftVersion: DRAFT_VERSION,
      wrap: activeWrap,
      ribbon: activeRibbon,
      note: noteInput.value || "",
      items: snapshotState()
    });
  }

  function applyPreset(idx, withPop = true) {
    if (!assetsReady) return "";
    pushHistory();
    const preset = PRESETS_3D[idx % PRESETS_3D.length];
    items = preset.items.map((spec) => ({ ...spec, id: nextId++, obj: null, popT: 0 }));
    selectedId = null;
    rebuildMeshes(withPop);
    persistBouquetDraft();
    return preset.name;
  }

  // Project any (x, y) smoothly onto the full front bouquet dome (zero Z-pop across edges!)
  function snapToDome(rawX, rawY) {
    const cx = Math.max(-0.68, Math.min(0.68, rawX));
    const cy = Math.max(0.20, Math.min(1.18, rawY));
    const nx = cx / 0.74;
    const ny = (cy - 0.58) / 0.58;
    const sq = Math.max(0.05, 1.0 - nx * nx * 0.82 - ny * ny * 0.82);
    const cz = 0.08 + Math.sqrt(sq) * 0.38;
    return {
      x: cx,
      y: cy,
      z: cz,
      rotZ: -cx * 0.48,
      tiltX: (0.60 - cy) * 0.55,
      tiltY: cx * 0.72
    };
  }

  function addSpecimenAt(x, y) {
    if (!assetsReady) return;
    pushHistory();
    const pose = snapToDome(x, y);
    const entry = {
      id: nextId++,
      type: activeStamp,
      ...pose,
      rotZ: pose.rotZ + (Math.random() - 0.5) * 0.14,
      scale: activeScale,
      obj: null,
      popT: 0
    };
    const obj = cloneSpecimen(entry.type);
    obj.position.set(entry.x, entry.y, entry.z);
    obj.rotation.set(entry.tiltX, entry.tiltY, entry.rotZ);
    obj.scale.setScalar(0.01);
    obj.userData.itemId = entry.id;
    entry.obj = obj;
    flowersGroup.add(obj);
    items.push(entry);
    selectedId = entry.id;
    updateSelectionRing();
    updateCount();
    markShadowsDirty();
    persistBouquetDraft();
    hooks.onTone?.(null, 0.8, 0.03);
  }

  function normalizeAngle(a) {
    let r = a % (Math.PI * 2);
    if (r > Math.PI) r -= Math.PI * 2;
    if (r < -Math.PI) r += Math.PI * 2;
    return r;
  }

  function setCameraPreset(view) {
    const stageW = stageWrap ? stageWrap.clientWidth : 600;
    const isCompact = stageW < 460 || camera.aspect < 0.96;
    const d = isCompact ? 8.95 : 7.65;
    autoSpin = view === "auto";
    if (!autoSpin) bouquetRoot.rotation.y = normalizeAngle(bouquetRoot.rotation.y);
    camBtns.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-cam-view") === view));
    if (view === "front") camGoal = new THREE.Vector3(0.0, 0.42, d);
    else if (view === "threeq") camGoal = new THREE.Vector3(d * 0.24, 0.46, d * 0.96);
    else if (view === "side") camGoal = new THREE.Vector3(d * 0.72, 0.44, d * 0.68);
    else if (view === "back") camGoal = new THREE.Vector3(0.0, 0.50, -d);
    else if (view === "auto") camGoal = null;
    window.AtelierGlass?.ripple(canvas.parentElement);
    window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
  }

  camBtns.forEach((b) => {
    b.addEventListener("click", () => {
      if (studioMode !== "orbit") setMode("orbit");
      setCameraPreset(b.getAttribute("data-cam-view"));
    });
  });

  controls.addEventListener("start", () => {
    camGoal = null;
    if (autoSpin) {
      autoSpin = false;
      camBtns.forEach((b) => b.classList.remove("is-active"));
      window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
    }
  });

  function setMode(mode) {
    studioMode = mode === "edit" ? "edit" : "orbit";
    controls.enabled = studioMode === "orbit";
    canvas.classList.toggle("is-edit-mode", studioMode === "edit");
    modeBtns.forEach((b) => {
      const act = b.getAttribute("data-studio-mode") === studioMode;
      b.classList.toggle("is-active", act);
      b.setAttribute("aria-pressed", String(act));
    });
    if (tipEl) {
      tipEl.textContent =
        studioMode === "orbit"
          ? "Geser buat lihat sekeliling buket"
          : "Sentuh tambah · geser atur posisi";
    }
    if (studioMode === "edit") {
      autoSpin = false;
      bouquetRoot.rotation.y = normalizeAngle(bouquetRoot.rotation.y);
      camBtns.forEach((b) => b.classList.remove("is-active"));
      const d = camera.aspect < 0.85 ? 8.35 : 7.65;
      camGoal = new THREE.Vector3(0.0, 0.42, d);
    }
    window.dispatchEvent(new CustomEvent("atelier-liquid-sync"));
    updateSelectionRing();
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-studio-mode");
      if (next !== studioMode) window.AtelierGlass?.ripple(canvas.parentElement);
      setMode(next);
    });
  });

  function setPointerNdc(e) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  function findParentItemId(obj) {
    let curr = obj;
    while (curr) {
      if (curr.userData && curr.userData.itemId) return curr.userData.itemId;
      curr = curr.parent;
    }
    return null;
  }

  function raycastDomePoint() {
    domeMesh.updateMatrixWorld();
    const domeHits = raycaster.intersectObject(domeMesh, false);
    if (domeHits.length > 0) {
      return bouquetRoot.worldToLocal(domeHits[0].point.clone());
    }
    // Fallback to front plane if user clicks slightly outside dome margin
    const fallbackPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.22);
    const pt = new THREE.Vector3();
    return raycaster.ray.intersectPlane(fallbackPlane, pt) ? bouquetRoot.worldToLocal(pt) : null;
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (studioMode !== "edit" || !assetsReady) return;
    e.preventDefault();
    setPointerNdc(e);
    raycaster.setFromCamera(pointerNdc, camera);

    const hits = raycaster.intersectObjects(flowersGroup.children, true);
    if (hits.length > 0) {
      const hitId = findParentItemId(hits[0].object);
      const entry = items.find((x) => x.id === hitId);
      if (entry) {
        pushHistory();
        draggingEntry = entry;
        selectedId = entry.id;
        scaleSlider.value = String(Math.max(0.45, Math.min(1.05, entry.scale)));
        canvas.classList.add("is-dragging");
        canvas.setPointerCapture?.(e.pointerId);
        updateSelectionRing();
        statusEl.textContent = "Geser buat atur posisi bunga, atau klik Hapus / Putar ya.";
        return;
      }
    }

    const pt = raycastDomePoint();
    if (pt) {
      addSpecimenAt(pt.x, pt.y);
      statusEl.textContent = "Bunga baru udah masuk ke buket, cantik!";
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (studioMode !== "edit" || !draggingEntry) return;
    setPointerNdc(e);
    raycaster.setFromCamera(pointerNdc, camera);
    const pt = raycastDomePoint();
    if (pt) {
      const pose = snapToDome(pt.x, pt.y);
      draggingEntry.x = pose.x;
      draggingEntry.y = pose.y;
      draggingEntry.z = pose.z;
      draggingEntry.rotZ = pose.rotZ;
      draggingEntry.tiltX = pose.tiltX;
      draggingEntry.tiltY = pose.tiltY;
      draggingEntry.obj.position.set(pose.x, pose.y, pose.z);
      draggingEntry.obj.rotation.set(pose.tiltX, pose.tiltY, pose.rotZ);
      updateSelectionRing();
    }
  });

  const endDrag = () => {
    if (!draggingEntry) return;
    draggingEntry = null;
    canvas.classList.remove("is-dragging");
    persistBouquetDraft();
    markShadowsDirty();
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  stampBtns.forEach((b) => {
    b.addEventListener("click", () => {
      activeStamp = b.getAttribute("data-stamp");
      stampBtns.forEach((x) => x.classList.toggle("is-active", x === b));
    });
  });

  if (addOneBtn) {
    addOneBtn.addEventListener("click", () => {
      const rx = (Math.random() - 0.5) * 0.96;
      const ry = 0.24 + Math.random() * 0.74;
      addSpecimenAt(rx, ry);
      statusEl.textContent =
        studioMode === "orbit"
          ? "Bunga baru masuk ke buket! Sentuh Atur Tangkai kalau mau geser posisinya."
          : "Bunga baru udah masuk ke buket, sayang!";
    });
  }

  wrapDots.forEach((d) => {
    d.addEventListener("click", () => {
      activeWrap = d.getAttribute("data-wrap");
      wrapDots.forEach((x) => x.classList.toggle("is-active", x === d));
      applyWrapColors();
      persistBouquetDraft();
    });
  });

  ribbonDots.forEach((d) => {
    d.addEventListener("click", () => {
      activeRibbon = d.getAttribute("data-ribbon");
      ribbonDots.forEach((x) => x.classList.toggle("is-active", x === d));
      applyWrapColors();
      persistBouquetDraft();
    });
  });

  scaleSlider.addEventListener("pointerdown", () => {
    if (items.length) pushHistory();
  });
  scaleSlider.addEventListener("input", () => {
    activeScale = Number(scaleSlider.value) || 0.72;
    const sel = items.find((x) => x.id === selectedId) || items[items.length - 1];
    if (sel && sel.obj) {
      sel.scale = activeScale;
      sel.obj.scale.setScalar(activeScale);
      updateSelectionRing();
      markShadowsDirty();
    }
  });

  function rotateSelected(delta) {
    const sel = items.find((x) => x.id === selectedId) || items[items.length - 1];
    if (!sel || !sel.obj) return;
    pushHistory();
    selectedId = sel.id;
    sel.rotZ += delta;
    sel.obj.rotation.z = sel.rotZ;
    updateSelectionRing();
    markShadowsDirty();
  }
  rotLeftBtn.addEventListener("click", () => rotateSelected(0.24));
  rotRightBtn.addEventListener("click", () => rotateSelected(-0.24));

  function deleteSelected() {
    if (!items.length) {
      statusEl.textContent = "Belum ada bunga yang bisa dihapus nih, ayy.";
      return;
    }
    const idx = selectedId ? items.findIndex((x) => x.id === selectedId) : items.length - 1;
    const targetIdx = idx >= 0 ? idx : items.length - 1;
    pushHistory();
    const [removed] = items.splice(targetIdx, 1);
    if (removed?.obj) flowersGroup.remove(removed.obj);
    selectedId = items.length ? items[items.length - 1].id : null;
    updateSelectionRing();
    updateCount();
    markShadowsDirty();
    persistBouquetDraft();
    hooks.onTone?.(392, 0.45, 0.022);
    statusEl.textContent = "Satu tangkai dihapus (klik Balikin kalau berubah pikiran ya, sayang).";
  }

  if (deleteBtn) deleteBtn.addEventListener("click", deleteSelected);

  window.addEventListener("keydown", (e) => {
    if (!activeVisible || studioMode !== "edit") return;
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      deleteSelected();
    }
  });

  undoBtn.addEventListener("click", () => {
    if (!history.length) {
      statusEl.textContent = "Belum ada langkah yang bisa dibalikin.";
      return;
    }
    const prev = history.pop();
    items = prev.map((spec) => ({ ...spec, id: nextId++, obj: null, popT: 1 }));
    selectedId = null;
    rebuildMeshes(false);
    persistBouquetDraft();
    statusEl.textContent = "Langkah terakhir udah dibalikin ya.";
  });

  noteInput.addEventListener("input", () => {
    updateGiftTag();
    persistBouquetDraft();
  });

  autoBtn.addEventListener("click", () => {
    const name = applyPreset(presetIdx++, true);
    hooks.onChord?.();
    statusEl.textContent = `Buket "${name}" udah mekar penuh — coba putar perlahan deh, sayang!`;
  });

  clearBtn.addEventListener("click", () => {
    pushHistory();
    items = [];
    selectedId = null;
    rebuildMeshes(false);
    persistBouquetDraft();
    statusEl.textContent = "Kertas buket siap diisi lagi — pilih bunganya terus pencet + Tambah ya, ayy.";
  });

  saveBtn.addEventListener("click", () => {
    const prevVis = selRing.visible;
    selRing.visible = false;
    renderer.render(scene, camera);

    const exp = document.createElement("canvas");
    exp.width = 1080;
    exp.height = 840;
    const eCtx = exp.getContext("2d");

    const bg = eCtx.createRadialGradient(540, 380, 40, 540, 420, 680);
    bg.addColorStop(0, "#fffdfe");
    bg.addColorStop(0.65, "#fbf1f5");
    bg.addColorStop(1, "#f2e3ea");
    eCtx.fillStyle = bg;
    eCtx.fillRect(0, 0, 1080, 840);

    const srcW = canvas.width || 1;
    const srcH = canvas.height || 1;
    const sc = Math.min(1020 / srcW, 760 / srcH);
    const dw = srcW * sc;
    const dh = srcH * sc;
    eCtx.drawImage(canvas, (1080 - dw) / 2, (840 - dh) / 2 - 12, dw, dh);

    eCtx.strokeStyle = "rgba(198, 151, 108, 0.35)";
    eCtx.lineWidth = 2;
    eCtx.strokeRect(26, 26, 1028, 788);
    eCtx.fillStyle = "rgba(120, 84, 100, 0.68)";
    eCtx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    eCtx.textAlign = "center";
    eCtx.fillText("UNTUK YUWI · BY RASYA", 540, 792);

    selRing.visible = prevVis;

    const link = document.createElement("a");
    link.download = `buket-lily-untuk-${(hooks.getHerName?.() || "sayang").toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = exp.toDataURL("image/png");
    link.click();
    hooks.onChord?.();
    const waNum = (hooks.getWhatsappNumber?.() || "").replace(/\D/g, "");
    if (waNum) {
      const noteTxt = (noteInput.value || "").trim() || "Untuk Sayangku";
      const waMsg = `Hai sayang 🌷\nAku baru bikin buket lily (*${noteTxt}*) di web dari kamu nih! Bentar aku kirim fotonya ya, cantik kaaan? 🤍`;
      statusEl.innerHTML = `Foto buket buat sayang udah kesimpan! <a class="inline-wa-link" href="https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">Kirim kabar ke WA aku ↗</a>`;
      const waLink = statusEl.querySelector(".inline-wa-link");
      if (waLink && window.AtelierWA?.openSheet) {
        waLink.addEventListener("click", (ev) => {
          ev.preventDefault();
          window.AtelierWA.openSheet({
            tag: "Kabar Buket Lily",
            title: "Kirim kabar buket ke WA",
            subtitle: "Foto buketnya udah kesimpan di galeri — habis ini tinggal kirim pesannya plus fotonya ke aku ya, ayy!",
            message: waMsg
          });
        });
      }
    } else {
      statusEl.textContent = "Foto buket udah kesimpan buat tayangnyaaa acuuu!";
    }
  });

  const loader = new GLTFLoader();
  const entries = Object.entries(MODEL_PATHS);
  const progressMap = {};
  entries.forEach(([k]) => {
    progressMap[k] = 0;
  });
  let loadStarted = false;

  function updateLoaderUi() {
    const sum = Object.values(progressMap).reduce((a, b) => a + b, 0);
    const pct = Math.min(100, Math.round((sum / entries.length) * 100));
    if (loaderText) loaderText.textContent = `Menyiapkan buket lily buat sayang... ${pct}%`;
    if (loaderBar) loaderBar.style.width = `${pct}%`;
  }

  function startModelPreload() {
    if (loadStarted) return;
    loadStarted = true;
    Promise.all(
      entries.map(
        ([key, url]) =>
          new Promise((resolve, reject) => {
            loader.load(
              url,
              (gltf) => {
                progressMap[key] = 1;
                updateLoaderUi();
                resolve([key, gltf.scene]);
              },
              (evt) => {
                if (evt && evt.total > 0) {
                  progressMap[key] = Math.min(0.95, evt.loaded / evt.total);
                  updateLoaderUi();
                }
              },
              (err) => reject(err)
            );
          })
      )
    )
      .then((loaded) => {
        loaded.forEach(([key, rootScene]) => {
          if (key === "wrap") {
            wrapObj = rootScene;
            wrapObj.traverse((ch) => {
              if (ch.isMesh && ch.material) {
                const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
                const isThinPaper = mats.some((m) => m.name === "WrapOuter" || m.name === "WrapLiner");
                // Thin single-surface translucent paper uses sculpted PBR normals & baked fold AO without grainy shadow-map bleed-through
                ch.castShadow = !isThinPaper;
                ch.receiveShadow = !isThinPaper;
                mats.forEach((m) => {
                  m.side = THREE.DoubleSide;
                  if (m.name === "WrapOuter") {
                    m.roughness = 0.72;
                    m.metalness = 0.02;
                    wrapMaterials.outer.push(m);
                  } else if (m.name === "WrapLiner") {
                    m.roughness = 0.62;
                    m.metalness = 0.0;
                    wrapMaterials.liner.push(m);
                  } else if (m.name === "SatinRibbon") {
                    m.roughness = 0.24;
                    m.metalness = 0.14;
                    wrapMaterials.ribbon.push(m);
                  }
                });
              }
            });
            bouquetRoot.add(wrapObj);
            applyWrapColors();
          } else {
            rootScene.traverse((ch) => {
              if (ch.isMesh && ch.material) {
                const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
                mats.forEach((m) => {
                  m.side = THREE.DoubleSide;
                });
              }
            });
            templates[key] = rootScene;
          }
        });

        assetsReady = true;
        if (loaderBadge) loaderBadge.hidden = true;
        const savedDraft = hooks.loadDraft?.();
        const validSavedItems =
          savedDraft &&
          savedDraft.draftVersion === DRAFT_VERSION &&
          Array.isArray(savedDraft.items) &&
          savedDraft.items.length > 0 &&
          savedDraft.items.every((spec) => Boolean(templates[spec.type]));
        if (validSavedItems) {
          if (savedDraft.wrap && WRAP_PALETTES[savedDraft.wrap]) {
            activeWrap = savedDraft.wrap;
            wrapDots.forEach((x) => x.classList.toggle("is-active", x.getAttribute("data-wrap") === activeWrap));
          }
          if (savedDraft.ribbon) {
            activeRibbon = savedDraft.ribbon;
            ribbonDots.forEach((x) => x.classList.toggle("is-active", x.getAttribute("data-ribbon") === activeRibbon));
          }
          if (typeof savedDraft.note === "string" && savedDraft.note.trim()) {
            noteInput.value = savedDraft.note;
            updateGiftTag();
          }
          applyWrapColors();
          items = savedDraft.items.map((spec) => ({ ...spec, id: nextId++, obj: null, popT: 0 }));
          rebuildMeshes(true);
        } else {
          applyPreset(0, true);
        }
        presetIdx = 1;
        history = [];
        if (activeVisible) resize();
      })
      .catch((err) => {
        console.error("Failed loading 3D bouquet models:", err);
        if (loaderBadge) loaderBadge.textContent = "Buketnya bentar ya lagi loading, coba refresh sekali lagi ya sayang.";
      });
  }

  let lastAspectWasPortrait = null;
  let isStageInView = true;
  let rafId = null;
  let spinShadowTick = 0;
  const clock = new THREE.Clock();

  // Reusable scratch math objects (ZERO per-frame GC allocations inside animate!)
  const _camOffCur = new THREE.Vector3();
  const _camOffDst = new THREE.Vector3();
  const _camSphCur = new THREE.Spherical();
  const _camSphDst = new THREE.Spherical();
  const _camVecTmp = new THREE.Vector3();

  function startLoop() {
    if (!activeVisible || !isStageInView || document.hidden || rafId !== null) return;
    clock.getDelta();
    rafId = window.requestAnimationFrame(animate);
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  if (typeof IntersectionObserver !== "undefined" && stageWrap) {
    const io = new IntersectionObserver(
      (entries) => {
        isStageInView = Boolean(entries[0]?.isIntersecting);
        if (isStageInView && activeVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(stageWrap);
  }

  let resizeRetryScheduled = false;
  function resize() {
    if (!stageWrap) return;
    const rect = stageWrap.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) {
      const parentPanel = stageWrap.closest(".game-panel");
      if (parentPanel && !parentPanel.hidden && !resizeRetryScheduled) {
        resizeRetryScheduled = true;
        window.requestAnimationFrame(() => {
          resizeRetryScheduled = false;
          resize();
        });
      }
      return;
    }
    startModelPreload();
    activeVisible = true;
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    const isCompact = rect.width < 460 || camera.aspect < 0.96;
    if (lastAspectWasPortrait !== isCompact) {
      lastAspectWasPortrait = isCompact;
      controls.target.set(0.0, isCompact ? 0.06 : 0.02, 0.0);
      camera.position.set(isCompact ? 0.36 : 0.48, isCompact ? 0.48 : 0.42, isCompact ? 8.95 : 7.65);
    }
    renderer.setSize(rect.width, rect.height, false);
    controls.update();
    renderer.render(scene, camera);
    startLoop();
  }

  if (typeof ResizeObserver !== "undefined" && stageWrap) {
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box && box.width >= 10 && box.height >= 10) {
        resize();
      }
    });
    ro.observe(stageWrap);
  }

  function animate() {
    if (!activeVisible || !isStageInView || document.hidden) {
      rafId = null;
      return;
    }
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    if (camGoal) {
      // Smooth spherical orbital transition around bouquet target (zero GC allocations!)
      const alpha = Math.min(1, dt * 7.2);
      _camOffCur.copy(camera.position).sub(controls.target);
      _camOffDst.copy(camGoal).sub(controls.target);
      _camSphCur.setFromVector3(_camOffCur);
      _camSphDst.setFromVector3(_camOffDst);
      const dTheta = normalizeAngle(_camSphDst.theta - _camSphCur.theta);
      _camSphCur.theta += dTheta * alpha;
      _camSphCur.phi += (_camSphDst.phi - _camSphCur.phi) * alpha;
      _camSphCur.radius += (_camSphDst.radius - _camSphCur.radius) * alpha;
      _camVecTmp.setFromSpherical(_camSphCur);
      camera.position.copy(controls.target).add(_camVecTmp);
      if (
        Math.abs(dTheta) < 0.008 &&
        Math.abs(_camSphDst.phi - _camSphCur.phi) < 0.008 &&
        Math.abs(_camSphDst.radius - _camSphCur.radius) < 0.02
      ) {
        camera.position.copy(camGoal);
        camGoal = null;
      }
    }

    if (studioMode === "orbit") {
      if (autoSpin) {
        bouquetRoot.rotation.y = normalizeAngle(bouquetRoot.rotation.y + dt * 0.55);
        spinShadowTick = (spinShadowTick + 1) % 6;
        if (spinShadowTick === 0) markShadowsDirty();
      } else {
        const targetRot = Math.sin(t * 0.5) * 0.06;
        const diff = normalizeAngle(targetRot - bouquetRoot.rotation.y);
        bouquetRoot.rotation.y = normalizeAngle(bouquetRoot.rotation.y + diff * Math.min(1, dt * 3.5));
      }
      bouquetRoot.position.y = Math.sin(t * 1.1) * 0.022;
    } else {
      const diff = normalizeAngle(0 - bouquetRoot.rotation.y);
      bouquetRoot.rotation.y = normalizeAngle(bouquetRoot.rotation.y + diff * Math.min(1, dt * 10));
      bouquetRoot.position.y *= 0.85;
    }

    if (selRing.visible) selRing.lookAt(camera.position);

    dustPoints.rotation.y = t * 0.06;

    let anyPopped = false;
    items.forEach((it) => {
      if (it.popT < 1 && it.obj) {
        it.popT = Math.min(1, it.popT + dt * 3.8);
        const s = it.popT < 0.75 ? (it.popT / 0.75) * 1.07 : 1.07 - ((it.popT - 0.75) / 0.25) * 0.07;
        it.obj.scale.setScalar(it.scale * s);
        if (it.popT >= 1) anyPopped = true;
      }
    });
    if (anyPopped) markShadowsDirty();

    controls.update();
    renderer.render(scene, camera);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLoop();
    else if (activeVisible) startLoop();
  });

  return {
    preload: startModelPreload,
    resize,
    stop() {
      activeVisible = false;
      draggingEntry = null;
      canvas.classList.remove("is-dragging");
      stopLoop();
    },
    render() {
      updateGiftTag();
    }
  };
}

window.LilyBouquet3D = { initBouquetStudio3D };
window.dispatchEvent(new CustomEvent("lily-bouquet-3d-ready"));
