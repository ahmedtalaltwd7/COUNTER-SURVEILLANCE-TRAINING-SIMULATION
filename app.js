import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/* =========================================================
   ARS SECURITY — Counter-Surveillance Training Simulation
   3D scene + interactive training logic
   ========================================================= */

const COLORS = {
  red: 0xff3b30,
  orange: 0xff9f1a,
  green: 0x3ef58c,
  gold: 0xffd23f,
  blue: 0x2f9bff,
  violet: 0xb46bff,
  cyan: 0x5cc8ff,
};

/* -------------------------- renderer -------------------------- */
const stage = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.42;
renderer.shadowMap.autoUpdate = true;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060a11);
scene.fog = new THREE.FogExp2(0x070c14, 0.0042);

const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.5, 500);
camera.position.set(-32, 66, 104);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(4, 2, 4);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 24;
controls.maxDistance = 155;
controls.maxPolarAngle = 1.36;
controls.minPolarAngle = 0.22;

// subtle night reflections for glass and car paint
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
scene.environmentIntensity = 0.16;

// bloom makes lamps, windows and headlights glow
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(devicePixelRatio, 2));
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.62, 0.72, 0.7);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* -------------------------- lights -------------------------- */
// moonlight is the key light: cool, soft shadows
const moon = new THREE.DirectionalLight(0xa9c9ff, 2.0);
moon.position.set(-58, 74, 46);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.camera.left = -82;
moon.shadow.camera.right = 82;
moon.shadow.camera.top = 82;
moon.shadow.camera.bottom = -82;
moon.shadow.camera.near = 1;
moon.shadow.camera.far = 260;
moon.shadow.bias = -0.0006;
moon.shadow.normalBias = 0.035;
moon.shadow.radius = 3.5;
scene.add(moon);

// sky bounce + cold fill from the opposite side
scene.add(new THREE.HemisphereLight(0x33587f, 0x080c12, 0.8));
scene.add(new THREE.AmbientLight(0x24333f, 0.55));
const fill = new THREE.DirectionalLight(0x3a6f9f, 0.45);
fill.position.set(62, 26, -48);
scene.add(fill);

// distant city glow on the road side (warm)
const cityGlow = new THREE.PointLight(0xffb277, 30, 95, 2);
cityGlow.position.set(-52, 9, 40);
scene.add(cityGlow);

/* floodlight mast: pole + warm lamp + light pool */
function floodMast(x, z, aimX, aimZ, intensity = 55, castShadow = false) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 9.2, 10), mat(0x5b666f, { metalness: 0.75, roughness: 0.45 }));
  pole.position.set(x, 4.6, z);
  pole.castShadow = true;
  scene.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.12), mat(0x5b666f, { metalness: 0.7 }));
  arm.position.set(x + 0.4, 9.1, z);
  scene.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.45), mat(0x2b3238, { metalness: 0.6, roughness: 0.5 }));
  head.position.set(x + 0.85, 9.05, z);
  scene.add(head);
  const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe3b4, emissiveIntensity: 6 }));
  bulb.rotation.x = Math.PI / 2;
  bulb.position.set(x + 0.85, 8.93, z);
  scene.add(bulb);

  const spot = new THREE.SpotLight(0xffe1b0, intensity, 42, 0.72, 0.65, 1.6);
  spot.position.set(x + 0.85, 8.9, z);
  spot.target.position.set(aimX, 0, aimZ);
  spot.castShadow = castShadow;
  if (castShadow) {
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.001;
    spot.shadow.camera.far = 45;
  }
  scene.add(spot, spot.target);
  return spot;
}

/* warm wall uplights on the command center facade */
function wallUplight(x, z, intensity = 40) {
  const spot = new THREE.SpotLight(0xffd7a1, intensity, 22, 0.55, 0.8, 1.8);
  spot.position.set(x, 0.4, z);
  spot.target.position.set(x, 8.5, z - 3.5);
  scene.add(spot, spot.target);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a8, emissiveIntensity: 5 }));
  lamp.position.set(x, 0.4, z);
  scene.add(lamp);
  return spot;
}

/* -------------------------- helpers -------------------------- */
const boxGeo = new THREE.BoxGeometry(1, 1, 1);

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.25,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

function box(w, h, d, color, x, y, z, opts = {}) {
  const m = new THREE.Mesh(boxGeo, mat(color, opts));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  scene.add(m);
  return m;
}

const glowMat = (color, opacity = 0.2) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

/** Light beam / vision cone from `from` toward `to`. */
function beam(from, to, color, radius = 3, opacity = 0.16) {
  const len = from.distanceTo(to);
  const geo = new THREE.ConeGeometry(radius, len, 24, 1, true);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, len / 2);
  const mesh = new THREE.Mesh(geo, glowMat(color, opacity));
  mesh.position.copy(from);
  mesh.lookAt(to);
  scene.add(mesh);
  return mesh;
}

const pulses = [];
function groundPulse(x, z, color, radius = 2.4, y = 0.12) {
  const geo = new THREE.RingGeometry(radius * 0.2, radius, 40);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, glowMat(color, 0.5));
  m.position.set(x, y, z);
  scene.add(m);
  pulses.push({ mesh: m, t: Math.random(), color, radius });
  return m;
}

/* -------------------------- procedural textures -------------------------- */
function canvasTexture(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function speckle(ctx, w, h, count, base, spread, alpha = 0.12) {
  for (let i = 0; i < count; i++) {
    const v = Math.max(0, Math.min(255, base + (Math.random() - 0.5) * spread)) | 0;
    ctx.fillStyle = `rgba(${v},${v},${v + 4},${alpha})`;
    const s = Math.random() * 2.6 + 0.4;
    ctx.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}

const asphaltTex = canvasTexture(512, 512, (ctx, w, h) => {
  ctx.fillStyle = "#22262c";
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, 14000, 78, 80, 0.18);
  ctx.strokeStyle = "rgba(6,8,11,0.55)";
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    let x = Math.random() * w;
    let y = Math.random() * h;
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (Math.random() - 0.5) * 70;
      y += (Math.random() - 0.5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}, { repeat: [40, 3] });

const concreteTex = canvasTexture(512, 512, (ctx, w, h) => {
  ctx.fillStyle = "#6d757e";
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, 12000, 140, 70, 0.1);
  ctx.strokeStyle = "rgba(30,34,40,0.35)";
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo((i * w) / 4, 0);
    ctx.lineTo((i * w) / 4, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, (i * h) / 4);
    ctx.lineTo(w, (i * h) / 4);
    ctx.stroke();
  }
}, { repeat: [5, 5] });

const grassTex = canvasTexture(512, 512, (ctx, w, h) => {
  ctx.fillStyle = "#1a2a1d";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    const g = 26 + Math.random() * 40;
    ctx.strokeStyle = `rgba(${g * 0.7},${g + 12},${g * 0.7},0.5)`;
    ctx.lineWidth = 1;
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y - Math.random() * 4);
    ctx.stroke();
  }
}, { repeat: [46, 38] });

const chainTex = canvasTexture(64, 64, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(205,218,228,0.95)";
  ctx.lineWidth = 2;
  for (let i = -h; i < w + h; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, h);
    ctx.lineTo(i + h, 0);
    ctx.stroke();
  }
}, { repeat: [1, 1] });

const glowTex = canvasTexture(128, 128, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.42)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}, { repeat: [1, 1], srgb: false });

const signTex = canvasTexture(256, 256, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  ctx.beginPath();
  ctx.moveTo(cx, 18);
  ctx.lineTo(214, 48);
  ctx.lineTo(214, 132);
  ctx.quadraticCurveTo(214, 196, cx, 236);
  ctx.quadraticCurveTo(42, 196, 42, 132);
  ctx.lineTo(42, 48);
  ctx.closePath();
  ctx.fillStyle = "#0b0b0c";
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#f2c73c";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, 108, 40, 0, Math.PI * 2);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = "#f2c73c";
  ctx.font = "bold 62px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.fillText("ARS", cx, 130);
  ctx.font = "bold 17px Segoe UI, Arial";
  ctx.fillText("SECURITY", cx, 190);
}, { repeat: [1, 1] });

function makeFacadeTextures(cols = 6, rows = 3) {
  const W = 1024;
  const H = 512;
  const cellW = W / cols;
  const cellH = H / rows;
  const wins = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      wins.push({ r, c, on: Math.random() < 0.62, warm: Math.random() < 0.72, bright: 0.5 + Math.random() * 0.5 });
    }
  }
  const rect = ({ r, c }) => {
    const w = cellW * 0.72;
    const h = cellH * 0.62;
    return { w, h, x: c * cellW + (cellW - w) / 2, y: r * cellH + (cellH - h) / 2 };
  };

  const map = canvasTexture(W, H, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#aab2ba");
    g.addColorStop(1, "#828a93");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    speckle(ctx, W, H, 16000, 140, 60, 0.07);
    wins.forEach((win) => {
      const { w, h, x, y } = rect(win);
      ctx.fillStyle = "#0d1a24";
      ctx.fillRect(x, y, w, h);
      const gg = ctx.createLinearGradient(x, y, x + w, y + h);
      gg.addColorStop(0, "rgba(255,228,178,0.16)");
      gg.addColorStop(1, "rgba(120,190,230,0.08)");
      ctx.fillStyle = gg;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#39424c";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, w, h);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w / 2, y + h);
      ctx.stroke();
      ctx.fillStyle = "rgba(175,186,196,0.6)";
      ctx.fillRect(x - 5, y + h, w + 10, 5);
    });
  }, { repeat: [1, 1] });

  const glow = canvasTexture(W, H, (ctx) => {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);
    wins.forEach((win) => {
      if (!win.on) return;
      const { w, h, x, y } = rect(win);
      const col = win.warm ? `rgba(255,203,138,${win.bright})` : `rgba(158,214,255,${win.bright * 0.8})`;
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, col);
      grad.addColorStop(1, "rgba(255,170,90,0.12)");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      for (let b = y + 3; b < y + h; b += 7) ctx.fillRect(x, b, w, 1.6);
    });
  }, { repeat: [1, 1] });

  return { map, glow };
}

function wallMaterial(facade, rx, ry) {
  const map = facade.map.clone();
  map.repeat.set(rx, ry);
  map.needsUpdate = true;
  const glow = facade.glow.clone();
  glow.repeat.set(rx, ry);
  glow.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map,
    emissiveMap: glow,
    emissive: 0xffffff,
    emissiveIntensity: 1.9,
    roughness: 0.88,
    metalness: 0.06,
  });
}

function lightPool(x, z, radius = 6, color = 0xffd9a0, opacity = 0.35) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.06, z);
  scene.add(m);
  return m;
}

/* -------------------------- ground -------------------------- */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 210), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.98, metalness: 0 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const road = new THREE.Mesh(new THREE.PlaneGeometry(260, 15), new THREE.MeshStandardMaterial({ map: asphaltTex, bumpMap: asphaltTex, bumpScale: 0.08, roughness: 0.82, metalness: 0.12 }));
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.02, 31);
road.receiveShadow = true;
scene.add(road);

for (let x = -120; x < 120; x += 9) {
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.42), new THREE.MeshStandardMaterial({ color: 0xb9c3cc, roughness: 0.7, emissive: 0x2a3038, emissiveIntensity: 0.4 }));
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(x, 0.05, 31);
  scene.add(dash);
}
for (const z of [24.2, 37.8]) {
  const line = new THREE.Mesh(new THREE.PlaneGeometry(260, 0.3), new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.8 }));
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.05, z);
  scene.add(line);
}

const yardTex = concreteTex.clone();
yardTex.repeat.set(14, 10);
yardTex.needsUpdate = true;
const yard = new THREE.Mesh(new THREE.PlaneGeometry(72, 52), new THREE.MeshStandardMaterial({ map: yardTex, bumpMap: yardTex, bumpScale: 0.06, roughness: 0.86, metalness: 0.06 }));
yard.rotation.x = -Math.PI / 2;
yard.position.set(0, 0.03, -1);
yard.receiveShadow = true;
scene.add(yard);

// kerbs and the apron in front of the building
box(260, 0.2, 0.4, 0x8d959d, 0, 0.1, 23.3, { roughness: 0.9, castShadow: false });
box(260, 0.2, 0.4, 0x8d959d, 0, 0.1, 38.7, { roughness: 0.9, castShadow: false });
box(26, 0.14, 7, 0x646b73, 2, 0.06, 2.2, { roughness: 0.9, castShadow: false });

// light pools under the work lights
lightPool(-26, 14, 8, 0xffd7a0, 0.3);
lightPool(28, -18, 8, 0xffd7a0, 0.28);
lightPool(-2, 1.5, 9, 0xffd2a0, 0.26);
lightPool(16, 1.5, 8, 0xffd2a0, 0.2);

// street lamps along the outer road
for (const [x, z] of [[-52, 38], [-34, 38], [-6, 38], [40, 38]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 7.6, 10), mat(0x4e5860, { metalness: 0.7, roughness: 0.5 }));
  pole.position.set(x, 3.8, z);
  pole.castShadow = true;
  scene.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.12), mat(0x4e5860, { metalness: 0.7 }));
  arm.position.set(x - 0.85, 7.5, z);
  scene.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.42), mat(0x2c343b, { metalness: 0.6 }));
  head.position.set(x - 1.7, 7.42, z);
  scene.add(head);
  const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.32), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffcf95, emissiveIntensity: 5 }));
  bulb.rotation.x = Math.PI / 2;
  bulb.position.set(x - 1.7, 7.31, z);
  scene.add(bulb);
  const pl = new THREE.PointLight(0xffc98c, 16, 26, 2);
  pl.position.set(x - 1.7, 7.1, z);
  scene.add(pl);
  lightPool(x - 1.7, z - 1.5, 6, 0xffc98c, 0.24);
}

/* -------------------------- perimeter fence -------------------------- */
const FENCE = { minX: -34, maxX: 34, minZ: -26, maxZ: 24 };
const GATE = { x1: -14, x2: -3 };

const postMat = mat(0x9aa6b0, { metalness: 0.8, roughness: 0.42 });
function fenceRun(ax, az, bx, bz) {
  const len = Math.hypot(bx - ax, bz - az);
  const dx = (bx - ax) / len;
  const dz = (bz - az) / len;
  const midX = (ax + bx) / 2;
  const midZ = (az + bz) / 2;
  const steps = Math.max(2, Math.round(len / 3));

  for (let i = 0; i <= steps; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 4.3, 10), postMat);
    p.position.set(ax + (bx - ax) * (i / steps), 2.15, az + (bz - az) * (i / steps));
    p.castShadow = true;
    scene.add(p);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), postMat);
    cap.position.set(p.position.x, 4.3, p.position.z);
    scene.add(cap);
  }

  for (const y of [4.12, 0.18]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 8), postMat);
    rail.position.set(midX, y, midZ);
    rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, 0, dz));
    scene.add(rail);
  }

  const tex = chainTex.clone();
  tex.repeat.set(len / 2.1, 2);
  tex.needsUpdate = true;
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(len, 4.1),
    new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      color: 0xc2d2dc,
      metalness: 0.7,
      roughness: 0.5,
    })
  );
  panel.position.set(midX, 2.1, midZ);
  panel.rotation.y = -Math.atan2(dz, dx);
  scene.add(panel);

  // barbed wire above the fence
  for (const y of [4.45, 4.7]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 4), mat(0x8f9aa4, { metalness: 0.9, roughness: 0.4 }));
    wire.position.set(midX, y, midZ);
    wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, 0, dz));
    scene.add(wire);
  }
}

fenceRun(FENCE.minX, FENCE.maxZ, FENCE.minX, FENCE.minZ);
fenceRun(FENCE.minX, FENCE.minZ, FENCE.maxX, FENCE.minZ);
fenceRun(FENCE.maxX, FENCE.minZ, FENCE.maxX, FENCE.maxZ);
fenceRun(FENCE.maxX, FENCE.maxZ, GATE.x2, FENCE.maxZ);
fenceRun(GATE.x1, FENCE.maxZ, FENCE.minX, FENCE.maxZ);

/* -------------------------- command center -------------------------- */
const beacons = [];
const facadeTex = makeFacadeTextures(6, 3);
const plainConcrete = new THREE.MeshStandardMaterial({ color: 0x737d87, map: concreteTex, roughness: 0.92, metalness: 0.05 });

const walls = new THREE.Mesh(new THREE.BoxGeometry(22, 9.5, 13), [
  wallMaterial(facadeTex, 1, 1),
  wallMaterial(facadeTex, 1, 1),
  plainConcrete,
  plainConcrete,
  wallMaterial(facadeTex, 2, 1),
  wallMaterial(facadeTex, 2, 1),
]);
walls.position.set(4, 5.45, -8);
walls.castShadow = true;
walls.receiveShadow = true;
scene.add(walls);

// plinth, floor bands and roof
box(22.8, 0.7, 13.8, 0x59626b, 4, 0.35, -8, { roughness: 0.92 });
for (const y of [3.86, 7.02]) box(22.26, 0.24, 13.26, 0x828b94, 4, y, -8, { roughness: 0.85 });
box(23.1, 0.34, 14.1, 0x6b747d, 4, 9.87, -8, { roughness: 0.9 });
box(23, 0.95, 0.4, 0x7e8790, 4, 10.45, -1.35, { roughness: 0.9 });
box(23, 0.95, 0.4, 0x7e8790, 4, 10.45, -14.65, { roughness: 0.9 });
box(0.4, 0.95, 14.1, 0x7e8790, -7.3, 10.45, -8, { roughness: 0.9 });
box(0.4, 0.95, 14.1, 0x7e8790, 15.3, 10.45, -8, { roughness: 0.9 });

// entrance: steps, columns, canopy, glass doors
for (let i = 0; i < 3; i++) box(9 + i * 0.4, 0.15, 0.85, 0x99a2ab, 2, 0.075 + (2 - i) * 0.15, -0.75 + i * 0.8, { roughness: 0.88 });
box(9.4, 0.34, 3.6, 0x8f98a1, 2, 3.98, 0.35, { roughness: 0.85 });
for (const x of [-1.6, 5.6]) {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.9, 14), mat(0xa2abb4, { roughness: 0.8 }));
  col.position.set(x, 1.95, 1.6);
  col.castShadow = true;
  col.receiveShadow = true;
  scene.add(col);
  box(0.72, 0.16, 0.72, 0x8f98a1, x, 3.78, 1.6);
}

const doorGlass = new THREE.MeshPhysicalMaterial({ color: 0x0b1720, metalness: 0.55, roughness: 0.08, emissive: 0x1d3f52, emissiveIntensity: 0.9 });
for (const x of [0.95, 2.65]) {
  const d = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.2, 0.1), doorGlass);
  d.position.set(x, 2.2, -1.44);
  d.castShadow = true;
  scene.add(d);
}
box(0.13, 3.4, 0.18, 0xcfd6dc, 0.1, 2.3, -1.42);
box(0.13, 3.4, 0.18, 0xcfd6dc, 3.5, 2.3, -1.42);
box(3.7, 0.14, 0.2, 0xcfd6dc, 1.8, 3.92, -1.42);

// ground-floor lobby glazing along the facade
const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(15.4, 2.25, 0.08), doorGlass);
lobbyGlass.position.set(2, 2.1, -1.45);
scene.add(lobbyGlass);
for (let x = -5.4; x <= 9.6; x += 1.9) box(0.08, 2.3, 0.14, 0xc6cdd4, x, 2.1, -1.42);
box(15.5, 0.1, 0.16, 0xc6cdd4, 2, 3.24, -1.42);
box(15.5, 0.1, 0.16, 0xc6cdd4, 2, 0.98, -1.42);

// gold ARS shield sign above the entrance
const signMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(2.9, 2.9),
  new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.55, transparent: true, roughness: 0.45, metalness: 0.3 })
);
signMesh.position.set(2, 6.5, -1.44);
scene.add(signMesh);

// roof plant: AC units, tank, stair housing, vents
for (const [x, z, w, d] of [[9, -9.5, 4, 3], [-1, -11, 3, 2.2], [12.5, -4.5, 2.4, 2]]) {
  box(w, 1.2, d, 0x7b848d, x, 10.55, z, { metalness: 0.3, roughness: 0.7 });
  box(w + 0.12, 0.12, d + 0.12, 0x9aa3ac, x, 11.2, z, { metalness: 0.2, roughness: 0.5 });
  for (let i = 0; i < 3; i++) box(w * 0.86, 0.05, 0.06, 0x454d55, x, 10.3 + i * 0.3, z + d / 2, { castShadow: false });
}
const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.9, 18), mat(0x8e97a0, { roughness: 0.6, metalness: 0.35 }));
tank.position.set(-3.4, 10.95, -4.5);
tank.castShadow = true;
scene.add(tank);
box(2.4, 0.2, 2.4, 0x6d7680, -3.4, 10.0, -4.5);
box(3.4, 2.6, 3, 0x7d858e, 12.6, 11.35, -11.2);
box(0.9, 2, 0.09, 0x39414a, 11.7, 11.15, -12.72);

// antenna mast with blinking beacon + satellite dishes
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 10, 10), mat(0xb0bac4, { metalness: 0.85, roughness: 0.3 }));
mast.position.set(1.5, 15, -6);
mast.castShadow = true;
scene.add(mast);
for (const y of [17, 18.4]) box(1.7, 0.06, 0.06, 0x9aa6b0, 1.5, y, -6, { castShadow: false });
const beaconMat = new THREE.MeshStandardMaterial({ color: 0x330404, emissive: 0xff2b20, emissiveIntensity: 3.2 });
const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), beaconMat);
beacon.position.set(1.5, 20.1, -6);
scene.add(beacon);
beacons.push(beaconMat);

for (const [x, z, rot] of [[7.5, -4.8, 0.4], [13, -11.8, -0.7]]) {
  const dishMat = mat(0xd7dee5, { metalness: 0.55, roughness: 0.45, side: THREE.DoubleSide });
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.15, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2.4), dishMat);
  dish.position.set(x, 11.35, z);
  dish.rotation.set(Math.PI / 2.35, 0, rot);
  dish.castShadow = true;
  scene.add(dish);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), mat(0x9aa6b0, { metalness: 0.7 }));
  feed.position.set(x, 11.9, z + 0.25);
  feed.rotation.x = 0.5;
  scene.add(feed);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 6), mat(0x9aa6b0, { metalness: 0.6 }));
  pole.position.set(x, 10.7, z);
  scene.add(pole);
}

// facade uplights and work lights in the yard
wallUplight(-4, 0.6, 42);
wallUplight(13, 0.6, 38);
const porchLight = new THREE.PointLight(0xffd6a0, 26, 22, 2);
porchLight.position.set(2, 4.1, 1.6);
scene.add(porchLight);
const canopyStrip = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.08, 0.16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe0b0, emissiveIntensity: 3.4 }));
canopyStrip.position.set(2, 3.78, 1.9);
scene.add(canopyStrip);
floodMast(-26, 14, 2, 4, 60, true);
floodMast(28, -18, 10, -2, 45, false);

/* -------------------------- cyber annex -------------------------- */
const annexBox = new THREE.Mesh(new THREE.BoxGeometry(7, 5.4, 7), mat(0x2a3340, { transparent: true, opacity: 0.3, roughness: 0.4, metalness: 0.4 }));
annexBox.position.set(19.5, 2.7, -5);
scene.add(annexBox);
const rackMat = new THREE.MeshStandardMaterial({ color: 0x2a1a44, emissive: COLORS.violet, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.35 });
for (let i = 0; i < 4; i++) {
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 1.5), rackMat);
  rack.position.set(17.3 + i * 1.5, 1.7, -5);
  rack.castShadow = true;
  scene.add(rack);
}
const annexGlow = new THREE.PointLight(COLORS.violet, 22, 22, 2);
annexGlow.position.set(19.5, 3, -5);
scene.add(annexGlow);

/* -------------------------- gate / access control -------------------------- */
box(4.4, 3.2, 4, 0xb3bcc4, -18, 1.6, 21, { roughness: 0.8 });
box(5, 0.3, 4.6, 0x77828d, -18, 3.3, 21);
for (const [x, z] of [[-19.6, 19.4], [-16.4, 19.4]]) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshStandardMaterial({ color: 0x0d2233, emissive: 0x9ad8ff, emissiveIntensity: 0.6 }));
  w.position.set(x, 2, z);
  scene.add(w);
}

box(0.9, 1.6, 0.9, 0x3a4450, -3.4, 0.8, 23, { metalness: 0.5 });
const boomArm = new THREE.Group();
boomArm.position.set(-3.4, 1.2, 23);
boomArm.rotation.y = 0;
scene.add(boomArm);
const armBar = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.28, 0.28), mat(0xf0f0f0, { roughness: 0.5, metalness: 0.2 }));
armBar.position.set(-5.3, 0, 0);
armBar.castShadow = true;
boomArm.add(armBar);
for (let i = 0; i < 6; i++) {
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 0.3), mat(i % 2 ? 0xd33b32 : 0xf0f0f0));
  stripe.position.set(-0.6 - i * 1.75, 0, 0);
  boomArm.add(stripe);
}

for (let i = 0; i < 4; i++) {
  const x = -13.6 + i * 1.5;
  box(1.1, 0.85, 1.1, 0x2b3138, x, 0.42, 20.5, { metalness: 0.4 });
  box(1.14, 0.16, 1.14, i % 2 ? 0x2b3138 : 0xd9a12a, x, 0.93, 20.5);
}
for (let i = 0; i < 7; i++) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.05, 10), mat(0x9aa5b0, { metalness: 0.7, roughness: 0.35 }));
  b.position.set(1.5 + i * 1.9, 0.52, 18.6);
  b.castShadow = true;
  scene.add(b);
}

/* -------------------------- guard towers -------------------------- */
const towerCones = [];
[
  [-30, 21, -0.6],
  [30, 21, 0.7],
  [30, -23, 2.4],
  [-30, -23, -2.4],
].forEach(([x, z, aim], i) => {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  for (const [ox, oz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 7.4, 6), mat(0x8b96a1, { metalness: 0.7, roughness: 0.35 }));
    leg.position.set(ox, 3.7, oz);
    leg.castShadow = true;
    g.add(leg);
  }
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 3.4), mat(0x8e99a4, { roughness: 0.8 }));
  cabin.position.y = 8.4;
  cabin.castShadow = true;
  g.add(cabin);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.1, 3.5), new THREE.MeshStandardMaterial({ color: 0x0d2233, emissive: 0x9fdcff, emissiveIntensity: 0.55 }));
  glass.position.y = 8.5;
  g.add(glass);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.1, 4), mat(0x5d6873));
  roof.position.y = 10.1;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0xdffbe8 }));
  lamp.position.set(0, 7.9, 1.6);
  g.add(lamp);

  const from = new THREE.Vector3(x, 7.8, z);
  const to = new THREE.Vector3(x + Math.cos(aim) * 16, 0.1, z + Math.sin(aim) * 16);
  const cone = beam(from, to, COLORS.green, 5.2, 0.11);
  cone.userData.sweep = { from: from.clone(), base: aim, phase: i * 1.3 };
  towerCones.push(cone);
});

// CCTV camera poles inside the yard
for (const [x, z, ry] of [[24, 14, -0.9], [-25, 8, 1.2], [13, 16, 2.6]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 8), mat(0x9aa6b0, { metalness: 0.7 }));
  pole.position.set(x, 2.6, z);
  pole.castShadow = true;
  scene.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.4), mat(0xe4e9ee, { roughness: 0.5, metalness: 0.4 }));
  head.position.set(x + Math.cos(ry) * 0.45, 5.1, z + Math.sin(ry) * 0.45);
  head.rotation.y = -ry;
  scene.add(head);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: COLORS.green }));
  l.position.set(x + Math.cos(ry) * 0.9, 5.05, z + Math.sin(ry) * 0.9);
  scene.add(l);
  beam(new THREE.Vector3(x + Math.cos(ry) * 0.9, 5.05, z + Math.sin(ry) * 0.9), new THREE.Vector3(x + Math.cos(ry) * 13, 0.1, z + Math.sin(ry) * 13), COLORS.green, 2.6, 0.075);
}

/* -------------------------- sectors -------------------------- */
const sectors = [
  {
    id: 1,
    key: "hostile",
    color: COLORS.red,
    cssColor: "#ff3b30",
    ring: { x: -45, z: 18, r: 14 },
    label: { ar: "القطاع 1 · المراقبة المعادية", en: "SECTOR 1 · HOSTILE SURVEILLANCE" },
    title: "القطاع 1 · الاستطلاع والمراقبة المعادية",
    en: "HOSTILE SURVEILLANCE",
    cam: { pos: [-72, 26, 52], target: [-42, 3, 20] },
    brief:
      "سيارة داكنة متوقفة على جانب الطريق الخارجي، وشخص بداخلها يوجه كاميرا احترافية نحو البوابة والموظفين. طائرة مسيرة تحوم فوق خط السياج، وأشخاص يتسكعون ويفحصون نقاط الضعف.",
    chips: ["Camera · عدسة تصوير", "Drone · مسيرة", "Loitering · تسكع", "Unattended bag · حقيبة"],
    q: "ما هو الإجراء الأول الصحيح عند رصد سيارة التصوير؟",
    options: [
      { t: "إبلاغ غرفة العمليات فوراً، وتوثيق الوصف والوقت واللوحة، ومتابعة السيارة بصرياً دون مواجهة مباشرة.", ok: true },
      { t: "إرسال حارس واحد لمواجهة المصور وطلب حذف الصور.", ok: false },
      { t: "تجاهل الحادث لأن السيارة على طريق عام.", ok: false },
    ],
    feedback:
      "<b>السبب:</b> أول رد هو التحويل لغرفة العمليات مع توثيق دقيق (ملاحظة ← توثيق ← إبلاغ). المواجهة المنفردة تكشف قدراتك وتسمح للعدو بتعديل أسلوبه.",
  },
  {
    id: 2,
    key: "deny",
    color: COLORS.orange,
    cssColor: "#ff9f1a",
    ring: { x: -9, z: 20, r: 10 },
    label: { ar: "القطاع 2 · الحرمان والوصول", en: "SECTOR 2 · DENY ACCESS" },
    title: "القطاع 2 · الحرمان والتحكم بالوصول",
    en: "DENY: ACCESS CONTROL",
    cam: { pos: [-36, 20, 46], target: [-10, 2, 20] },
    brief:
      "بوابات هيدروليكية، حواجز مانعة للاقتحام، وممرات تفتيش للمركبات والأفراد. الحراس يتحققون من الهويات وبطاقات المرور ويطبقون مبدأ الحرمان: منع العدو من جمع معلومات حساسة.",
    chips: ["Hydraulic gates · بوابات", "Anti-ram · حواجز", "ID checks · تحقق هوية"],
    q: "موظف يعبر البوابة، ويحاول شخص الدخول خلفه مباشرة (Tailgating). ما الإجراء؟",
    options: [
      { t: "إيقافه وطلب هويته وبطاقته بشكل مستقل، وتفتيش منفصل، ثم إبلاغ غرفة العمليات.", ok: true },
      { t: "السماح بالدخول لأن الموظف الذي أمامه معروف وموثوق.", ok: false },
      { t: "طلب إظهار البطاقة من بعيد دون توقف.", ok: false },
    ],
    feedback:
      "<b>السبب:</b> التحقق الفردي هو أساس الحرمان. الالتصاق بالغير (Tailgating) من أنجح طرق الدخول غير المصرح، وأقلها كشفاً بلا إجراء مستقل لكل فرد.",
  },
  {
    id: 3,
    key: "detect",
    color: COLORS.green,
    cssColor: "#3ef58c",
    ring: { x: 30, z: 18, r: 11 },
    label: { ar: "القطاع 3 · الكشف", en: "SECTOR 3 · DETECT" },
    title: "القطاع 3 · الكشف والمراقبة المضادة",
    en: "DETECT: COUNTER-SURVEILLANCE",
    cam: { pos: [58, 24, 48], target: [25, 4, 14] },
    brief:
      "أبراج مراقبة بكشافات حرارية وكاميرات، ومخاريط رؤية تغطي المحيط. الكشف المبكر يعطي وقتاً للاستجابة قبل أن يكتمل جمع المعلومات.",
    chips: ["Thermal · حراري", "CCTV · كاميرات", "Blind spots · زوايا ميتة", "K9 · كلاب أمنية"],
    q: "كيف تعالج الزوايا الميتة حول السور؟",
    options: [
      { t: "دمج كاميرات حرارية مع مستشعرات محيطية ومسح دوري راجل يغطي ما لا تراه الكاميرا.", ok: true },
      { t: "إضافة كاميرا واحدة عالية الدقة على السور الأمامي فقط.", ok: false },
      { t: "الاعتماد على الحراس في الأبراج فقط.", ok: false },
    ],
    feedback:
      "<b>السبب:</b> الكشف يحتاج طبقات: كاميرا + مستشعر + مسح بشري. طبقة واحدة تُخترق بسهولة، والزاوية الميتة هي نقطة الاستطلاع المفضلة للعدو.",
  },
  {
    id: 4,
    key: "deter",
    color: COLORS.gold,
    cssColor: "#ffd23f",
    ring: { x: -7, z: 1, r: 12 },
    label: { ar: "القطاع 4 · الردع", en: "SECTOR 4 · DETER" },
    title: "القطاع 4 · الردع والدوريات غير المتوقعة",
    en: "DETER: RANDOM PATROLS",
    cam: { pos: [-34, 28, 42], target: [-5, 2, 3] },
    brief:
      "مسارات دوريات متغيرة، ومركبات أمنية ARS تعمل بنمط غير منتظم مع إضاءات طوارئ. الردع النفسي يربك خطط الاستطلاع ويجعل التنبؤ بالحراسة صعباً.",
    chips: ["Random patrols · دوريات", "Deterrence · ردع", "Presence · حضور"],
    q: "لماذا تكون الدوريات غير المتوقعة أفضل من الدورية الثابتة؟",
    options: [
      { t: "لأنها تمنع العدو من التنبؤ بنمط الحراسة، فترفع خطر الكشف لديه وتُضعف دافعه للاستطلاع.", ok: true },
      { t: "لأنها تحتاج عدداً أقل من الحراس.", ok: false },
      { t: "لأنها تستبدل الحاجة إلى الكاميرات.", ok: false },
    ],
    feedback:
      "<b>السبب:</b> الدورية الثابتة تُقرأ وتُستغل: العدو يعرف أوقات الفراغ. العشوائية ترفع المخاطرة لديه وتُنشئ ردعاً نفسياً مستمراً.",
  },
  {
    id: 5,
    key: "response",
    color: COLORS.blue,
    cssColor: "#2f9bff",
    ring: { x: 17, z: 9, r: 10 },
    label: { ar: "القطاع 5 · الاستجابة", en: "SECTOR 5 · RESPONSE" },
    title: "القطاع 5 · مركز العمليات والاستجابة",
    en: "RESPONSE & COMMAND",
    cam: { pos: [46, 26, 42], target: [16, 3, 7] },
    brief:
      "مركز العمليات ARS مع شاشات المراقبة والاتصالات اللاسلكية، وفريق التدخل السريع الذي يوقف ويستجوب المشتبه به ويوثق الحادث ميدانياً.",
    chips: ["Command center · غرفة عمليات", "QRT · فريق تدخل", "Reporting · تبليغ", "Cyber · سيبراني"],
    q: "بعد إيقاف شخص مشتبه به قرب السور، ما التسلسل الصحيح؟",
    options: [
      { t: "تأمين المنطقة، استجواب وتوثيق، ثم رفع تقرير كامل لغرفة العمليات وتقييم الثغرة.", ok: true },
      { t: "طرد الشخص من الموقع وإنهاء الحادث.", ok: false },
      { t: "تصوير الشخص ونشر صورته على وسائل التواصل للتحذير.", ok: false },
    ],
    feedback:
      "<b>السبب:</b> الاستجابة تنتهي بتقرير وتقييم للثغرة. الطرد بلا توثيق يخفي نمط الاستطلاع، والنشر على وسائل التواصل يسرّب المعلومات (Info Leak).",
  },
];

const overlayObjects = [];
const sectorMeshes = [];
sectors.forEach((s) => {
  const ringGeo = new THREE.RingGeometry(s.ring.r - 0.5, s.ring.r, 72);
  const discGeo = new THREE.CircleGeometry(s.ring.r, 72);
  ringGeo.rotateX(-Math.PI / 2);
  discGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.55, depthWrite: false }));
  const disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.05, depthWrite: false }));
  ring.position.set(s.ring.x, 0.08, s.ring.z);
  disc.position.set(s.ring.x, 0.075, s.ring.z);
  scene.add(ring, disc);
  overlayObjects.push(ring, disc);
  s.ringMesh = ring;

  const hit = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(s.ring.x, 0.25, s.ring.z);
  hit.userData.sector = s;
  scene.add(hit);
  sectorMeshes.push(hit);
});

/* -------------------------- vehicles -------------------------- */
let policeDecalTex = null;
function policeDecal() {
  if (!policeDecalTex) {
    policeDecalTex = canvasTexture(512, 96, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#f2c73c";
      ctx.font = "bold 52px Segoe UI, Arial";
      ctx.textAlign = "center";
      ctx.fillText("ARS SECURITY", w / 2, 64);
      ctx.fillRect(40, 78, w - 80, 6);
    }, { repeat: [1, 1] });
  }
  return policeDecalTex;
}

function buildCar({ color = 0x1a1d22, police = false, scale = 1, lights = false } = {}) {
  const g = new THREE.Group();

  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.7, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x14181d, metalness: 0.55, roughness: 0.5 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc9d3db, metalness: 0.95, roughness: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a1219, metalness: 0.65, roughness: 0.06 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.95, metalness: 0.04 });
  const lamp = (hex, power = 2.6) => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: hex, emissiveIntensity: power, roughness: 0.25, metalness: 0.3 });

  // body: side silhouette extruded across the car width
  const profile = new THREE.Shape();
  profile.moveTo(-2.2, 0.34);
  profile.lineTo(-2.3, 0.72);
  profile.quadraticCurveTo(-2.26, 1.0, -1.85, 1.05);
  profile.lineTo(1.9, 1.05);
  profile.quadraticCurveTo(2.26, 1.02, 2.32, 0.72);
  profile.lineTo(2.34, 0.34);
  profile.lineTo(2.0, 0.22);
  profile.lineTo(-2.0, 0.22);
  profile.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(profile, { depth: 1.86, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, steps: 1 });
  bodyGeo.translate(0, 0, -0.93);
  const body = new THREE.Mesh(bodyGeo, paint);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // greenhouse: tapered glass volume + painted roof
  const cab = new THREE.Shape();
  cab.moveTo(-1.18, 0);
  cab.lineTo(1.1, 0);
  cab.lineTo(0.62, 0.5);
  cab.lineTo(-0.58, 0.5);
  cab.closePath();
  const cabGeo = new THREE.ExtrudeGeometry(cab, { depth: 1.74, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, steps: 1 });
  cabGeo.translate(0, 1.05, -0.87);
  const cabin = new THREE.Mesh(cabGeo, glass);
  cabin.castShadow = true;
  g.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 1.7), paint);
  roof.position.set(0.02, 1.57, 0);
  roof.castShadow = true;
  g.add(roof);

  // wheels: tyre + rim + hub
  for (const [x, z] of [[1.46, 0.9], [1.46, -0.9], [-1.46, 0.9], [-1.46, -0.9]]) {
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.3, 24), rubber);
    tyre.rotation.x = Math.PI / 2;
    tyre.position.set(x, 0.44, z);
    tyre.castShadow = true;
    g.add(tyre);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.32, 18), chrome);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, 0.44, z);
    g.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 10), trim);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(x, 0.44, z);
    g.add(hub);
  }

  // bumpers, grille, lights, mirrors, plates
  for (const x of [2.2, -2.2]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 1.88), trim);
    bumper.position.set(x, 0.5, 0);
    bumper.castShadow = true;
    g.add(bumper);
  }
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 1.16), trim);
  grille.position.set(2.3, 0.76, 0);
  g.add(grille);
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 1.1), chrome);
    slat.position.set(2.33, 0.7 + i * 0.08, 0);
    g.add(slat);
  }
  for (const z of [0.62, -0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.19, 0.44), lamp(0xfff2d2, 3.2));
    hl.position.set(2.32, 0.87, z);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.17, 0.5), lamp(0xff2a1a, 2.6));
    tl.position.set(-2.32, 0.9, z);
    g.add(tl);
  }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 0.44), new THREE.MeshStandardMaterial({ color: 0xdfe6ec, roughness: 0.6 }));
  plate.position.set(2.34, 0.56, 0);
  g.add(plate);
  for (const z of [0.98, -0.98]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.2), trim);
    mirror.position.set(0.72, 1.07, z);
    g.add(mirror);
  }

  if (police) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.13, 0.03), new THREE.MeshStandardMaterial({ color: 0xf2c73c, roughness: 0.45, metalness: 0.35, emissive: 0x5a4200, emissiveIntensity: 0.35 }));
    stripe.position.set(-0.35, 0.86, 0.95);
    g.add(stripe);
    const stripe2 = stripe.clone();
    stripe2.position.z = -0.95;
    g.add(stripe2);
    for (const z of [0.96, -0.96]) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.36), new THREE.MeshStandardMaterial({ map: policeDecal(), transparent: true, emissive: 0xffffff, emissiveMap: policeDecal(), emissiveIntensity: 0.35, roughness: 0.5 }));
      decal.position.set(-0.15, 1.16, z);
      if (z < 0) decal.rotation.y = Math.PI;
      g.add(decal);
    }
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 0.36), trim);
    barBase.position.set(0.1, 1.62, 0);
    g.add(barBase);
    const red = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.13, 0.3), lamp(0xff2a1f, 4));
    red.position.set(-0.25, 1.7, 0);
    g.add(red);
    const blue = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.13, 0.3), lamp(0x2f9bff, 4));
    blue.position.set(0.45, 1.7, 0);
    g.add(blue);
    const glow = new THREE.PointLight(0x5166ff, 7, 14, 2);
    glow.position.set(0.1, 1.95, 0);
    g.add(glow);
    g.userData.strobes = [red, blue];
  }

  if (lights) {
    const spot = new THREE.SpotLight(0xfff0cf, 26, 26, 0.6, 0.6, 1.4);
    spot.position.set(2.3, 0.8, 0);
    spot.target.position.set(16, 0.1, 0.6);
    g.add(spot, spot.target);
  }

  g.scale.setScalar(scale);
  return g;
}

function buildPerson({ uniform = 0x1c2430, vest = null, skin = 0x8a6a52, cap = 0x11161c, scale = 1 } = {}) {
  const g = new THREE.Group();
  const cloth = mat(uniform, { roughness: 0.88, metalness: 0.04 });
  const trouser = mat(0x171d25, { roughness: 0.9 });
  const skinMat = mat(skin, { roughness: 0.72 });
  const gear = mat(0x232a31, { roughness: 0.78 });
  const boot = mat(0x0d1013, { roughness: 0.92 });
  const parts = {};

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.205, 0.4, 6, 12), cloth);
  torso.position.y = 1.17;
  torso.scale.set(1.05, 1, 0.78);
  torso.castShadow = true;
  g.add(torso);

  const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.12, 6, 12), trouser);
  hips.position.y = 0.9;
  hips.scale.set(1.05, 1, 0.8);
  hips.castShadow = true;
  g.add(hips);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.32), gear);
  belt.position.y = 0.95;
  g.add(belt);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8), skinMat);
  neck.position.y = 1.47;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), skinMat);
  head.position.y = 1.61;
  head.scale.set(0.95, 1.08, 1);
  head.castShadow = true;
  g.add(head);

  if (cap !== null) {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.153, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(cap, { roughness: 0.85 }));
    crown.position.y = 1.63;
    crown.castShadow = true;
    g.add(crown);
    const brim = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16, -Math.PI / 2, Math.PI), mat(cap, { roughness: 0.85, side: THREE.DoubleSide }));
    brim.rotation.x = -Math.PI / 2;
    brim.position.set(0, 1.635, 0.06);
    g.add(brim);
  }

  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.26, 1.38, 0);
    arm.rotation.z = side * 0.06;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.067, 0.25, 4, 10), cloth);
    upper.position.y = -0.16;
    upper.castShadow = true;
    arm.add(upper);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.23, 4, 10), cloth);
    fore.position.y = -0.44;
    fore.castShadow = true;
    arm.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), gear);
    hand.position.y = -0.6;
    arm.add(hand);
    g.add(arm);
    parts[side < 0 ? "armR" : "armL"] = arm;
  }

  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.1, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 4, 10), trouser);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.26, 4, 10), trouser);
    shin.position.y = -0.53;
    shin.castShadow = true;
    leg.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.27), boot);
    foot.position.set(0, -0.75, 0.04);
    foot.castShadow = true;
    leg.add(foot);
    g.add(leg);
    parts[side < 0 ? "legR" : "legL"] = leg;
  }

  if (vest !== null) {
    const vestMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.215, 0.28, 6, 14), mat(vest, { roughness: 0.72 }));
    vestMesh.position.y = 1.22;
    vestMesh.scale.set(1.06, 1, 0.8);
    vestMesh.castShadow = true;
    g.add(vestMesh);
    for (const x of [-0.09, 0.09]) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.07), gear);
      pouch.position.set(x, 1.15, 0.16);
      g.add(pouch);
    }
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.11), mat(0xf2c73c, { roughness: 0.6 }));
    patch.position.set(-0.16, 1.3, 0.19);
    patch.rotation.y = -0.5;
    g.add(patch);
  }

  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.05), gear);
  radio.position.set(0.19, 1.35, 0.14);
  g.add(radio);

  g.userData.parts = parts;
  g.scale.setScalar(scale);
  return g;
}

/* -------------------------- hostile elements -------------------------- */
const spyCar = buildCar({ color: 0x14161b });
spyCar.position.set(-45, 0.02, 26.5);
spyCar.rotation.y = -0.32;
scene.add(spyCar);

const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.7, 14), mat(0x090c10, { metalness: 0.8, roughness: 0.3 }));
lens.rotation.set(0, -0.32, Math.PI / 2);
lens.position.set(-43.3, 1.62, 26.9);
scene.add(lens);
const spyCone = beam(new THREE.Vector3(-43.2, 1.6, 26.7), new THREE.Vector3(-9, 0.4, 20), COLORS.red, 4.2, 0.1);
groundPulse(-45, 26.5, COLORS.red, 6, 0.06);

const drone = new THREE.Group();
scene.add(drone);
const droneBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 1.5), mat(0x2a3038, { metalness: 0.7, roughness: 0.35 }));
droneBody.castShadow = true;
drone.add(droneBody);
const droneTop = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), mat(0x3b444e, { metalness: 0.6, roughness: 0.4 }));
droneTop.scale.set(1, 0.55, 1);
droneTop.position.y = 0.16;
drone.add(droneTop);
const rotors = [];
for (const [x, z] of [[1.1, 1.1], [1.1, -1.1], [-1.1, 1.1], [-1.1, -1.1]]) {
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 8), mat(0x8a97a3, { metalness: 0.8 }));
  hub.position.set(x, 0.02, z);
  drone.add(hub);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, 0.12), new THREE.MeshStandardMaterial({ color: 0xbfd6e6, transparent: true, opacity: 0.42 }));
  blade.position.set(x, 0.1, z);
  drone.add(blade);
  rotors.push(blade);
  const rod = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.06), mat(0x6b7783));
  rod.position.set(x / 2, 0, z / 2);
  rod.rotation.y = Math.atan2(z, x);
  drone.add(rod);
}
const droneLamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5b4d }));
droneLamp.position.set(0, -0.2, 0);
drone.add(droneLamp);
const droneHalo = new THREE.Mesh(new THREE.SphereGeometry(2.1, 18, 14), new THREE.MeshBasicMaterial({ color: COLORS.red, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }));
drone.add(droneHalo);
drone.position.set(-27, 13.5, 21);
const droneCone = beam(new THREE.Vector3(-27, 13.2, 21), new THREE.Vector3(-12, 0.3, 21.5), COLORS.red, 3.4, 0.13);

const loiterers = [
  [-30.5, 27.5, 0.2],
  [-27.5, 30.5, -0.6],
  [-25, 25.5, 1.4],
];
const swayers = [];
loiterers.forEach(([x, z, r], i) => {
  const p = buildPerson({ uniform: 0x181b21 });
  p.position.set(x, 0, z);
  p.rotation.y = r + Math.PI;
  scene.add(p);
  groundPulse(x, z, COLORS.red, 2.6);
  swayers.push({ obj: p, base: r + Math.PI, amp: 0.35 + i * 0.08, speed: 0.5 + i * 0.18 });
});

const bag = box(1.0, 0.8, 0.6, 0x2c2620, -21.5, 0.4, 26.5, { roughness: 0.9 });
bag.rotation.y = 0.4;
groundPulse(-21.5, 26.5, 0xff6b3d, 3);

/* -------------------------- ARS patrols -------------------------- */
const pathLines = [];
const patrolCars = [
  { route: [[-14, 12], [-6, 5], [4, 10], [12, 4], [16, 14], [4, 16]], t: 0.15, speed: 0.1 },
  { route: [[-20, 16], [22, 18], [26, 6], [-18, 4]], t: 0.5, speed: 0.08 },
  { route: [[12, -18], [26, -18], [26, 16], [8, 16]], t: 0.8, speed: 0.09 },
];

patrolCars.forEach((p, idx) => {
  const car = buildCar({ color: 0xeef2f5, police: true, scale: 0.92, lights: true });
  car.position.set(p.route[0][0], 0.02, p.route[0][1]);
  scene.add(car);
  p.car = car;
  p.seg = 0;

  const pts = p.route.map(([x, z]) => new THREE.Vector3(x, 0.1, z));
  pts.push(pts[0].clone());
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: COLORS.gold, dashSize: 1.3, gapSize: 1, transparent: true, opacity: 0.8 }));
  line.computeLineDistances();
  scene.add(line);
  pathLines.push(line);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), new THREE.MeshBasicMaterial({ color: COLORS.gold }));
  dot.position.copy(pts[0]);
  scene.add(dot);
  p.dot = dot;
  p.pt = pts;
});

// walking ARS guards on foot (perimeter sweep)
const walkers = [];
function addWalker(points, { speed = 3, offset = 0, uniform = 0x1b2634, vest = 0xf2c73c } = {}) {
  const person = buildPerson({ uniform, vest });
  scene.add(person);
  const pts = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = a.distanceTo(b);
    segs.push({ a, b, len, start: totalLen });
    totalLen += len;
  }
  walkers.push({ person, segs, totalLen, speed, dist: offset });
  return { person, pts, speed, offset };
}
addWalker([[-24, 18], [-24, 4], [-14, 4], [-14, 18]], { offset: 2 });
addWalker([[-14, 18], [-14, 4], [-24, 4], [-24, 18]], { offset: 9 });
addWalker([[10, 20], [22, 20], [22, 8], [10, 8]], { offset: 5 });
addWalker([[22, 8], [22, 20], [10, 20], [10, 8]], { offset: 14 });

// K9 unit
const handler = buildPerson({ uniform: 0x1b2634, vest: 0x2f9bff });
handler.position.set(7, 0, 12.5);
scene.add(handler);
const dog = new THREE.Group();
const dogBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.7, 4, 8), mat(0x2b2620, { roughness: 0.9 }));
dogBody.rotation.z = Math.PI / 2;
dogBody.position.y = 0.62;
dogBody.castShadow = true;
dog.add(dogBody);
const dogHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat(0x2b2620, { roughness: 0.9 }));
dogHead.position.set(0.62, 0.78, 0);
dog.add(dogHead);
dog.position.set(8.4, 0, 12.6);
scene.add(dog);
const leash = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xd8c58a }));
scene.add(leash);

// quick response team + suspect (sector 5)
const qrt = new THREE.Group();
qrt.position.set(16.5, 0, 8);
scene.add(qrt);
const suspect = buildPerson({ uniform: 0x101216 });
suspect.position.set(-1.1, 0, 0.7);
suspect.rotation.y = 0.7;
qrt.add(suspect);
const q1 = buildPerson({ uniform: 0x172033, vest: 0x2f9bff });
q1.position.set(0.9, 0, -0.4);
q1.rotation.y = -1.9;
qrt.add(q1);
const q2 = buildPerson({ uniform: 0x172033, vest: 0x2f9bff });
q2.position.set(0.6, 0, 1.4);
q2.rotation.y = -2.3;
qrt.add(q2);
groundPulse(16.5, 8, COLORS.blue, 4.4, 0.1);

// gate guards
const g1 = buildPerson({ uniform: 0x1b2634, vest: 0xf2c73c });
g1.position.set(-11.5, 0, 18.8);
g1.rotation.y = 2.7;
scene.add(g1);
const g2 = buildPerson({ uniform: 0x1b2634, vest: 0xf2c73c });
g2.position.set(-12.6, 0, 17.6);
g2.rotation.y = -0.5;
scene.add(g2);

/* -------------------------- floating labels -------------------------- */
const labelLayer = document.getElementById("labels");
const labels = [];
function addLabel(pos, en, ar, color, cls = "") {
  const el = document.createElement("div");
  el.className = "lbl " + cls;
  el.style.color = color;
  el.innerHTML = `${en}<span>${ar}</span>`;
  labelLayer.appendChild(el);
  const item = { el, pos: new THREE.Vector3(...pos), sector: cls === "sector" };
  labels.push(item);
  return item;
}

addLabel([-27, 16.6, 21], "DRONE RECONNAISSANCE", "الاستطلاع الجوي", "#ff6b5e");
addLabel([-45, 3.6, 30.5], "SECRET PHOTOGRAPHY", "تصوير سري للموقع", "#ff6b5e");
addLabel([-28.5, 3.4, 33], "LOITERING SUSPICIOUS ACTORS", "أشخاص مشتبه بهم", "#ff6b5e");
addLabel([-21.5, 2.4, 28.6], "UNATTENDED BAG", "حقيبة مشتبه بها", "#ff8a5c");
addLabel([-8.6, 3.6, 26], "TAILGATING ATTEMPT", "محاولة التسلل", "#ffb347");
addLabel([-10, 5.2, 18], "DENY ACCESS", "منع الوصول", "#ffb347");
addLabel([30, 12.6, 21], "EARLY DETECTION", "الكشف المبكر", "#5cf5a6");
addLabel([20, 6.4, 13.5], "CCTV & SENSORS", "الكاميرات والحساسات", "#5cf5a6");
addLabel([32, 4.2, -2], "SECURITY PATROLS", "دوريات أمنية راجلة", "#8ef2b6");
addLabel([-6, 4.4, 9], "UNPREDICTABLE PATROLS", "دوريات غير متوقعة", "#ffe066");
addLabel([12, 3.2, 21], "IMMEDIATE RESPONSE", "الاستجابة الفورية", "#6fbcff");
addLabel([20, 3.4, 12], "INCIDENT REPORTING", "التبليغ والتوثيق", "#6fbcff");
addLabel([0, 14.4, -9], "ARS COMMAND & CONTROL CENTER", "غرفة العمليات والتحكم", "#7fdcff");
addLabel([19.5, 6.4, -5], "CYBER RECONNAISSANCE", "التهديد السيبراني", "#c89bff");
addLabel([33, 8.2, -13], "INFO LEAKS & SOCIAL MEDIA", "تسريب معلومات ووسائل التواصل", "#c89bff");

const sectorLabelItems = sectors.map((s) =>
  addLabel([s.ring.x, 6.5, s.ring.z], s.label.en, s.label.ar, s.cssColor, "sector")
);

/* -------------------------- training content -------------------------- */
const MODULES = {
  m1: `
    <h4>طبيعة التهديد</h4>
    <ul>
      <li><b>الاستطلاع العدائي:</b> جمع معلومات قبل أي عمل ضد المنشأة.</li>
      <li><b>مراحل الاستطلاع:</b> تحديد الموقع ← مراقبة روتينية ← مراقبة مسلحة ← تنفيذ.</li>
      <li><b>المراقبة الطبيعية:</b> استخدام أعمال يومية عادية كغطاء.</li>
      <li><b>المراقبة التقنية:</b> مسيّرات، كاميرات طويلة المدى، تنصت.</li>
      <li><b>التهديد السيبراني:</b> استطلاع رقمي، تسريب معلومات، منصات التواصل.</li>
    </ul>
    <div class="note">العدو يجمع: أوقات تغيير الحراسة، أنماط الدوريات، أسماء الموظفين، نقاط الدخول.</div>`,
  m2: `
    <h4>مؤشرات المراقبة</h4>
    <ul>
      <li>سيارة متوقفة وقتاً طويلاً بزجاج مظلل أو شخص بداخلها.</li>
      <li>تكرار ظهور نفس الشخص أو المركبة في أوقات مختلفة.</li>
      <li>تصوير البوابة أو الموظفين أو السور بكاميرا أو هاتف.</li>
      <li>مسيّرة تحوم فوق المحيط أو بطيئة الحركة.</li>
      <li>أسئلة غير مبررة عن الحراسة والمواعيد والدخول.</li>
      <li>حقيبة أو جسم متروك قرب السور والبوابة.</li>
    </ul>
    <div class="note">قاعدة: أي مؤشرين معاً = بلاغ فوري، لا تفسير شخصي.</div>`,
  m3: `
    <h4>الحرمان · DENY</h4>
    <ul><li>تحكم كامل بالوصول، تحقق فردي من الهوية.</li><li>حواجز مانعة للاقتحام ومنع التصوير من خارج السور.</li></ul>
    <h4>الكشف · DETECT</h4>
    <ul><li>كاميرات، مستشعرات، مسح راجل، ومراقبة مضادة للسيارات.</li></ul>
    <h4>الردع · DETER</h4>
    <ul><li>دوريات غير متوقعة، حضور مرئي، إضاءة، وعلامات تحذير.</li></ul>
    <div class="note">الطبقات الثلاث تعمل معاً: الحرمان يمنع، الكشف يعطي الوقت، الردع يمنع المحاولة أصلاً.</div>`,
  m4: `
    <h4>تسلسل الاستجابة</h4>
    <ul>
      <li><b>1. ملاحظة:</b> المؤشر + الوقت + الموقع.</li>
      <li><b>2. توثيق:</b> وصف، لوحة، صور، فيديو.</li>
      <li><b>3. إبلاغ:</b> غرفة العمليات فوراً.</li>
      <li><b>4. تقييم:</b> هل التهديد مباشر أم استطلاع؟</li>
      <li><b>5. استجابة:</b> فريق التدخل، تأمين، استجواب.</li>
    </ul>
    <div class="note">لا مواجهة منفردة. الحادث يُدار من غرفة العمليات.</div>`,
  m5: `
    <h4>إجراءات الحماية</h4>
    <ul>
      <li>تحديث أنظمة الدخول والتحقق كل فترة.</li>
      <li>تقطيع معلومات الحراسة: لا أحد يعرف الجدول كاملاً.</li>
      <li>منع الانعكاسات والزوايا الميتة حول المنشأة.</li>
      <li>توعية الموظفين: لا معلومات عن الحراسة عبر الهاتف.</li>
      <li>فحص محيطي دوري (بما في ذلك الجسم المتروك).</li>
      <li>سياسة وسائل التواصل: منع نشر صور الموقع والزي.</li>
    </ul>`,
};

const leftBody = document.getElementById("leftBody");
const rightBody = document.getElementById("rightBody");
const leftTabs = document.getElementById("leftTabs");
const rightTabs = document.getElementById("rightTabs");

function setModule(host, bodyEl, id) {
  host.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.module === id));
  bodyEl.innerHTML = MODULES[id];
}
leftTabs.addEventListener("click", (e) => {
  const b = e.target.closest(".tab");
  if (b) setModule(leftTabs, leftBody, b.dataset.module);
});
rightTabs.addEventListener("click", (e) => {
  const b = e.target.closest(".tab");
  if (b) setModule(rightTabs, rightBody, b.dataset.module);
});
leftBody.innerHTML = MODULES.m1;
rightBody.innerHTML = MODULES.m4;

/* -------------------------- scenario card -------------------------- */
const scEl = document.getElementById("scenario");
const scBadge = document.getElementById("scBadge");
const scTitle = document.getElementById("scTitle");
const scEn = document.getElementById("scEn");
const scBrief = document.getElementById("scBrief");
const scChips = document.getElementById("scChips");
const scQuestion = document.getElementById("scQuestion");
const scOptions = document.getElementById("scOptions");
const scFeedback = document.getElementById("scFeedback");
const scoreVal = document.getElementById("scoreVal");
const scoreBar = document.getElementById("scoreBar");
const solvedVal = document.getElementById("solvedVal");

const solved = new Map();
let activeSector = null;

function updateScore() {
  let correct = 0;
  solved.forEach((v) => (v && correct++));
  scoreVal.textContent = `${correct} / ${sectors.length}`;
  scoreBar.style.width = `${(correct / sectors.length) * 100}%`;
  solvedVal.textContent = `${solved.size} / ${sectors.length}`;
}

function openScenario(s) {
  activeSector = s;
  scBadge.textContent = `SECTOR ${s.id} · ${s.key.toUpperCase()}`;
  scBadge.style.color = s.cssColor;
  scTitle.textContent = s.title;
  scEn.textContent = s.en;
  scBrief.textContent = s.brief;
  scChips.innerHTML = s.chips.map((c) => `<span class="chip">${c}</span>`).join("");
  scQuestion.textContent = s.q;
  scFeedback.classList.add("hidden");
  scFeedback.innerHTML = "";
  scOptions.innerHTML = "";

  s.options.forEach((opt, i) => {
    const b = document.createElement("button");
    b.className = "opt";
    b.textContent = opt.t;
    b.addEventListener("click", () => {
      if (scOptions.dataset.locked === "1") return;
      scOptions.dataset.locked = "1";
      scOptions.querySelectorAll(".opt").forEach((el, j) => {
        el.disabled = true;
        if (s.options[j].ok) el.classList.add("correct");
        else if (j === i) el.classList.add("wrong");
      });
      const prev = solved.get(s.id);
      if (opt.ok) solved.set(s.id, true);
      else if (prev !== true) solved.set(s.id, false);
      updateScore();
      scFeedback.innerHTML = (opt.ok ? "<b>إجراء صحيح.</b> " : "<b>إجراء غير صحيح.</b> ") + s.feedback;
      scFeedback.classList.remove("hidden");
    });
    scOptions.appendChild(b);
  });
  scOptions.dataset.locked = "0";
  scEl.classList.remove("hidden");

  flyTo(s.cam);
  s.ringMesh.material.opacity = 1;
  highlightSector(s);
}

function closeScenario() {
  scEl.classList.add("hidden");
  activeSector = null;
  sectors.forEach((s) => (s.ringMesh.material.opacity = 0.55));
}

document.getElementById("closeScenario").addEventListener("click", closeScenario);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeScenario();
});

function highlightSector(s) {
  pulseRing = s;
}
let pulseRing = null;

/* -------------------------- camera fly -------------------------- */
let flight = null;
function flyTo({ pos, target }) {
  flight = {
    fromPos: camera.position.clone(),
    toPos: new THREE.Vector3(...pos),
    fromTarget: controls.target.clone(),
    toTarget: new THREE.Vector3(...target),
    t: 0,
  };
}

/* -------------------------- picking -------------------------- */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;

function pick(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(sectorMeshes, false);
  return hits.length ? hits[0].object.userData.sector : null;
}

renderer.domElement.addEventListener("pointerdown", (e) => {
  downAt = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 6) return;
  const s = pick(e);
  if (s) openScenario(s);
});
renderer.domElement.addEventListener("pointermove", (e) => {
  const s = pick(e);
  renderer.domElement.style.cursor = s ? "pointer" : "grab";
  sectors.forEach((sec) => {
    if (sec === activeSector) return;
    const target = s === sec ? 0.95 : 0.55;
    sec.ringMesh.material.opacity += (target - sec.ringMesh.material.opacity) * 0.2;
  });
});

/* -------------------------- layer toggles -------------------------- */
let overlayOn = true;
let pathsOn = true;
let labelsOn = true;

document.getElementById("tglOverlay").addEventListener("change", (e) => {
  overlayOn = e.target.checked;
  overlayObjects.forEach((o) => (o.visible = overlayOn));
});
document.getElementById("tglPaths").addEventListener("change", (e) => {
  pathsOn = e.target.checked;
  pathLines.forEach((l) => (l.visible = pathsOn));
  patrolCars.forEach((p) => (p.dot.visible = pathsOn));
});
document.getElementById("tglLabels").addEventListener("change", (e) => {
  labelsOn = e.target.checked;
  labelLayer.style.display = labelsOn ? "block" : "none";
});

document.querySelectorAll("[data-jump]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const s = sectors.find((x) => x.id === Number(btn.dataset.jump));
    if (s) openScenario(s);
  });
});

/* -------------------------- animation -------------------------- */
const clock = new THREE.Clock();

function updateWalkers(dt) {
  walkers.forEach((w) => {
    w.dist = (w.dist + w.speed * dt) % w.totalLen;
    let seg = w.segs[w.segs.length - 1];
    for (const s of w.segs) {
      if (w.dist >= s.start && w.dist < s.start + s.len) {
        seg = s;
        break;
      }
    }
    const f = seg.len > 0 ? (w.dist - seg.start) / seg.len : 0;
    const x = seg.a.x + (seg.b.x - seg.a.x) * f;
    const z = seg.a.z + (seg.b.z - seg.a.z) * f;
    w.person.position.set(x, 0, z);
    w.person.rotation.y = Math.atan2(seg.b.x - seg.a.x, seg.b.z - seg.a.z);

    // walk cycle
    w.phase = (w.phase || 0) + dt * 5.4;
    const sw = Math.sin(w.phase) * 0.5;
    const p = w.person.userData.parts;
    if (p) {
      p.legL.rotation.x = sw;
      p.legR.rotation.x = -sw;
      p.armL.rotation.x = -sw * 0.8;
      p.armR.rotation.x = sw * 0.8;
    }
  });
}

function updateCars(dt, time) {
  patrolCars.forEach((p) => {
    p.t += dt * p.speed;
    if (p.t > 1) p.t -= 1;
    const n = p.pt.length;
    const f = p.t * n;
    const i = Math.floor(f) % n;
    const frac = f - Math.floor(f);
    const a = p.pt[i];
    const b = p.pt[(i + 1) % n];
    const pos = a.clone().lerp(b, frac);
    p.car.position.set(pos.x, 0.02, pos.z);
    p.car.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2;
    p.dot.position.set(pos.x, 0.22, pos.z);
    const [r, bl] = p.car.userData.strobes;
    r.material.color.setHex(Math.sin(time * 9) > 0 ? 0xff2a1f : 0x3a0b08);
    bl.material.color.setHex(Math.sin(time * 9) > 0 ? 0x0a1a3a : 0x2f9bff);
  });
}

const tmp = new THREE.Vector3();
function updateLabels() {
  const w = innerWidth;
  const h = innerHeight;
  labels.forEach((l) => {
    tmp.copy(l.pos).project(camera);
    const behind = tmp.z > 1;
    const x = (tmp.x * 0.5 + 0.5) * w;
    const y = (-tmp.y * 0.5 + 0.5) * h;
    const near = l.sector || camera.position.distanceTo(l.pos) < 96;
    const onScreen = !behind && near && x > -140 && x < w + 140 && y > -60 && y < h + 60;
    l.el.style.opacity = onScreen ? "1" : "0";
    if (onScreen) l.el.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`;
  });
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  // drone hover + rotors
  drone.position.y = 13.5 + Math.sin(time * 1.4) * 0.5;
  drone.position.x = -27 + Math.sin(time * 0.35) * 1.6;
  drone.rotation.y = Math.sin(time * 0.4) * 0.35;
  rotors.forEach((r, i) => (r.rotation.y += dt * (26 + i)));
  droneLamp.material.color.setHex(Math.sin(time * 6) > 0 ? 0xff5b4d : 0x551410);
  droneCone.material.opacity = 0.11 + Math.sin(time * 2.4) * 0.035;

  // hostile camera pulse
  spyCone.material.opacity = 0.09 + Math.sin(time * 1.8) * 0.03;

  // loiterers sway
  swayers.forEach((s) => {
    s.obj.rotation.y = s.base + Math.sin(time * s.speed) * s.amp;
  });

  // K9 handler patrol (small loop) + leash
  const hx = 7 + Math.sin(time * 0.42) * 3.2;
  const hz = 12.5 + Math.cos(time * 0.42) * 2.1;
  handler.position.set(hx, 0, hz);
  dog.position.set(hx + 1.3, 0, hz + 0.4);
  handler.rotation.y = Math.atan2(Math.cos(time * 0.42) * 2.1, Math.cos(time * 0.42)) - 0.4;
  if (handler.userData.parts) {
    const hp = handler.userData.parts;
    const hs = Math.sin(time * 2.4) * 0.4;
    hp.legL.rotation.x = hs;
    hp.legR.rotation.x = -hs;
    hp.armL.rotation.x = -hs * 0.6;
    hp.armR.rotation.x = hs * 0.6;
  }
  const leashGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(hx + 0.25, 1.1, hz),
    new THREE.Vector3(dog.position.x, 0.95, dog.position.z),
  ]);
  leash.geometry.dispose();
  leash.geometry = leashGeo;

  // tower spotlights sweep
  towerCones.forEach((c) => {
    const { from, base, phase } = c.userData.sweep;
    const a = base + Math.sin(time * 0.32 + phase) * 0.85;
    c.lookAt(from.x + Math.cos(a) * 17, 0.1, from.z + Math.sin(a) * 17);
  });

  // ground pulses
  pulses.forEach((p) => {
    p.t += dt * 0.5;
    if (p.t > 1) p.t -= 1;
    const k = p.t;
    p.mesh.scale.setScalar(0.5 + k * 0.9);
    p.mesh.material.opacity = 0.5 * (1 - k);
  });

  // blinking roof beacon
  beacons.forEach((b) => (b.emissiveIntensity = Math.sin(time * 2.2) > 0.2 ? 3.4 : 0.12));

  // active sector ring breathing
  if (pulseRing) pulseRing.ringMesh.material.opacity = 0.75 + Math.sin(time * 3) * 0.2;

  // dashed patrol paths drift
  pathLines.forEach((l) => {
    if (l.material.dashOffset !== undefined) l.material.dashOffset -= dt * 0.35;
  });

  updateCars(dt, time);
  updateWalkers(dt);

  if (flight) {
    flight.t = Math.min(1, flight.t + dt * 1.6);
    const e = 1 - Math.pow(1 - flight.t, 3);
    camera.position.lerpVectors(flight.fromPos, flight.toPos, e);
    controls.target.lerpVectors(flight.fromTarget, flight.toTarget, e);
    if (flight.t >= 1) flight = null;
  }

  controls.update();
  composer.render();
  updateLabels();
}

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth, innerHeight);
});

updateScore();
animate();
