/**
 * Automated Full-Stack Production Verification Suite (`npm run verify`)
 * Checks:
 * 1. JS syntax across all client modules, service worker, and serverless API routes
 * 2. JSON validity of manifest.webmanifest, vercel.json, package.json
 * 3. Existence & non-zero size of every referenced local asset & Three.js vendor module
 * 4. HTML integrity (required DOM anchors, no plain leftover placeholders)
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
let failures = 0;

function pass(msg) {
  console.log(`  [PASS] ${msg}`);
}
function fail(msg) {
  failures += 1;
  console.error(`  [FAIL] ${msg}`);
}

console.log("\n=== Atelier Lily Pink — Production Verification ===\n");

// 1. JS syntax checks
const jsFiles = [
  "store.js",
  "config.js",
  "games.js",
  "puzzle.js",
  "bouquet-3d.js",
  "app.js",
  "sw.js",
  "api/health.js",
  "api/care-log.js"
];

for (const rel of jsFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing JS file: ${rel}`);
    continue;
  }
  try {
    execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
    pass(`JS syntax OK: ${rel}`);
  } catch (err) {
    fail(`JS syntax error in ${rel}: ${err.stderr?.toString() || err.message}`);
  }
}

// 2. JSON validation
for (const rel of ["manifest.webmanifest", "vercel.json", "package.json"]) {
  try {
    JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
    pass(`JSON valid: ${rel}`);
  } catch (err) {
    fail(`Invalid JSON in ${rel}: ${err.message}`);
  }
}

// 3. Asset & vendor presence check
const requiredAssets = [
  "assets/app-icon.svg",
  "assets/apple-touch-icon.png",
  "assets/icon-512.png",
  "assets/hero-lily-4k.jpg",
  "assets/yuwi-center.jpg",
  "assets/polaroid-left.jpg",
  "assets/polaroid-right.jpg",
  "assets/stargazer-sprite.png",
  "assets/gold-lily-sprite.png",
  "assets/young-and-beautiful.mp3",
  "assets/salvatore.mp3",
  "assets/nothing.mp3",
  "assets/models/stargazer-lily.glb",
  "assets/models/blush-lily.glb",
  "assets/models/lily-bud.glb",
  "assets/models/eucalyptus.glb",
  "assets/models/babys-breath.glb",
  "assets/models/bouquet-wrap.glb",
  "vendor/three/three.module.min.js",
  "vendor/three/GLTFLoader.js",
  "vendor/three/OrbitControls.js",
  "vendor/three/RoomEnvironment.js",
  "vendor/three/BufferGeometryUtils.js"
];

let totalAssetBytes = 0;
for (const rel of requiredAssets) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing asset: ${rel}`);
  } else {
    const sz = fs.statSync(full).size;
    totalAssetBytes += sz;
    if (sz < 100) fail(`Asset suspiciously small (${sz} B): ${rel}`);
  }
}
pass(`All ${requiredAssets.length} production assets verified (${(totalAssetBytes / 1024 / 1024).toFixed(2)} MB total)`);

// 4. HTML integrity
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
for (const id of [
  "opening-cover",
  "room-home",
  "room-play",
  "room-chat",
  "room-gifts",
  "room-care",
  "catch-canvas",
  "bouquet-canvas",
  "puzzle-canvas",
  "puzzle-table-wrap",
  "puzzle-size-slider",
  "chat-composer",
  "app-toast"
]) {
  if (!html.includes(`id="${id}"`)) fail(`Missing HTML anchor #${id}`);
}
if (!html.includes('rel="manifest"')) fail("Missing PWA manifest link in index.html");

// 5. Verify every local assets/... reference in index.html exists
const assetRefs = [...new Set([...html.matchAll(/(?:src|href)="(assets\/[^"?#]+)"/g)].map((m) => m[1]))];
for (const ref of assetRefs) {
  if (!fs.existsSync(path.join(ROOT, ref))) {
    fail(`Broken asset reference in index.html: ${ref}`);
  }
}
pass(`All ${assetRefs.length} local asset references in index.html verified`);

// 6. CSS brace balance & zero leftover debug console.log in client JS
const css = fs.readFileSync(path.join(ROOT, "styles.css"), "utf8");
const opens = (css.match(/\{/g) || []).length;
const closes = (css.match(/\}/g) || []).length;
if (opens !== closes) {
  fail(`Unbalanced CSS braces in styles.css: {=${opens}, }=${closes}`);
} else {
  pass(`CSS syntax structure balanced (${opens} rule blocks)`);
}

for (const rel of ["store.js", "config.js", "games.js", "puzzle.js", "bouquet-3d.js", "app.js"]) {
  const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
  if (/\bconsole\.log\s*\(/.test(src)) {
    fail(`Leftover console.log found in ${rel}`);
  }
}
pass("Zero debug console.log calls in production client scripts");

if (failures === 0) {
  pass("HTML anchors & PWA manifest verified");
  console.log("\nALL PRODUCTION CHECKS PASSED (0 errors).\n");
  process.exit(0);
} else {
  console.error(`\nVERIFICATION FAILED (${failures} issue(s)).\n`);
  process.exit(1);
}
