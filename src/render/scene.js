import * as pc from 'playcanvas';

const TAU = Math.PI * 2;

const FLOOR = [0.07, 0.13, 0.17];
const WALL = [0.11, 0.16, 0.19];
const WOOD = [0.24, 0.16, 0.1];
const WOOD_LIGHT = [0.42, 0.29, 0.17];
const METAL = [0.16, 0.2, 0.22];
const METAL_LIGHT = [0.38, 0.44, 0.44];
const GOLD = [0.68, 0.48, 0.22];
const AMBER = [0.91, 0.62, 0.3];
const TEAL = [0.4, 0.76, 0.72];
const RED = [0.82, 0.32, 0.24];
const PAPER = [0.76, 0.72, 0.6];

export const HOTSPOTS = Object.freeze([
  { id: 'clock', center: [0, 4.05, -5.78], radius: 1.55, markerOffset: [0, 1.05, 0.15] },
  { id: 'patrol', center: [-3.0, 2.5, -5.72], radius: 1.15, markerOffset: [0, 1.05, 0.15] },
  { id: 'case', center: [0, 1.7, -0.4], radius: 1.5, markerOffset: [0, 1.25, 0] },
  { id: 'safe', center: [-6.4, 1.4, -2.35], radius: 1.15, markerOffset: [0, 1.1, 0.2] },
  { id: 'access', center: [4.6, 1.75, 3.3], radius: 1.05, markerOffset: [0, 0.85, 0.2] },
  { id: 'key', center: [6.1, 2.8, -5.7], radius: 0.95, markerOffset: [0, 0.9, 0.15] },
  { id: 'roster', center: [-4.85, 1.5, 3.0], radius: 1.0, markerOffset: [0, 0.8, 0.2] },
  { id: 'bench', center: [5.0, 1.55, -2.9], radius: 1.2, markerOffset: [0, 0.95, 0.2] }
]);

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function makeRng(seed = 15673) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function canvasTexture(app, canvas) {
  const texture = new pc.Texture(app.graphicsDevice, {
    width: canvas.width,
    height: canvas.height,
    format: pc.PIXELFORMAT_RGBA8,
    mipmaps: true,
    minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR,
    magFilter: pc.FILTER_LINEAR,
    addressU: pc.ADDRESS_CLAMP_TO_EDGE,
    addressV: pc.ADDRESS_CLAMP_TO_EDGE,
    anisotropy: 4,
    srgb: true
  });
  texture.setSource(canvas);
  return texture;
}

function standardMaterial(color, options = {}) {
  const material = new pc.StandardMaterial();
  material.diffuse = new pc.Color(color[0], color[1], color[2]);
  material.useMetalness = false;
  material.gloss = options.gloss ?? 0.35;
  if (options.emissive) {
    material.emissive = new pc.Color(
      options.emissive[0],
      options.emissive[1],
      options.emissive[2]
    );
  }
  if (options.opacity !== undefined) {
    material.opacity = options.opacity;
    material.blendType = pc.BLEND_NORMAL;
    material.depthWrite = false;
    material.cull = pc.CULLFACE_NONE;
  }
  if (options.unlit) material.useLighting = false;
  if (options.texture) {
    material.diffuseMap = options.texture;
    material.emissiveMap = options.texture;
    material.emissive = new pc.Color(0.62, 0.62, 0.62);
    material.diffuse = new pc.Color(0.82, 0.82, 0.82);
    material.gloss = 0.05;
  }
  material.update();
  return material;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fitText(ctx, text, x, y, maxWidth, font, color, align = 'left') {
  let size = Number(font.match(/(\d+)px/)?.[1] ?? 30);
  const family = font.replace(/^.*?\d+px\s*/, '');
  const weightMatch = font.match(/^(\d+|bold)\s/);
  const weight = weightMatch ? weightMatch[1] : '400';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  while (size > 12) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.fillText(text, x, y);
}

function grain(ctx, width, height, count, seed = 91) {
  const rand = makeRng(seed);
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const alpha = 0.012 + rand() * 0.03;
    ctx.fillStyle = `rgba(180, 210, 205, ${alpha})`;
    ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 2);
  }
}

function makeFloorCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#071117';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const [x, y, radius, color] of [
    [320, 220, 380, 'rgba(38, 80, 90, 0.24)'],
    [740, 300, 330, 'rgba(92, 67, 40, 0.16)'],
    [520, 640, 360, 'rgba(38, 79, 100, 0.18)']
  ]) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Wide floorboards with a few seams.
  for (let y = 0; y <= 768; y += 96) {
    ctx.strokeStyle = 'rgba(125, 170, 172, 0.10)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : 128;
    for (let x = offset; x <= 1024; x += 256) {
      ctx.strokeStyle = 'rgba(105, 146, 152, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, row * 96);
      ctx.lineTo(x, row * 96 + 96);
      ctx.stroke();
    }
  }
  grain(ctx, canvas.width, canvas.height, 3800, 3107);
  return canvas;
}

function makeWallCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0c171c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Deep teal wall panels with a faint brass reveal.
  for (let x = 0; x < 1024; x += 128) {
    ctx.fillStyle = x % 256 === 0 ? 'rgba(17, 32, 38, 0.6)' : 'rgba(9, 20, 25, 0.55)';
    ctx.fillRect(x, 0, 127, 512);
    ctx.strokeStyle = 'rgba(110, 150, 150, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 127.5, 0);
    ctx.lineTo(x + 127.5, 512);
    ctx.stroke();
  }
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, 'rgba(0,0,0,0.28)');
  gradient.addColorStop(0.45, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 512);
  grain(ctx, 1024, 512, 1600, 1203);
  return canvas;
}

function makeRugCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#30171a';
  ctx.fillRect(0, 0, 768, 512);
  ctx.strokeStyle = 'rgba(224, 172, 96, 0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 732, 476);
  ctx.strokeStyle = 'rgba(224, 172, 96, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 696, 440);
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(384, 256, 70 + i * 22, 0, TAU);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(120, 205, 190, 0.14)' : 'rgba(224, 172, 96, 0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  grain(ctx, 768, 512, 1200, 711);
  return canvas;
}

function makeBoardCanvas({
  title,
  subtitle = '',
  lines = [],
  footer = '',
  accent = '#e9b56d',
  base = '#071016',
  titleSize = 46
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const gradient = ctx.createLinearGradient(0, 0, 1024, 640);
  gradient.addColorStop(0, 'rgba(58, 96, 96, 0.2)');
  gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, 'rgba(87, 51, 28, 0.18)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 640);

  ctx.strokeStyle = 'rgba(190, 157, 101, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 976, 592);
  ctx.strokeStyle = 'rgba(112, 172, 171, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, 940, 556);

  fitText(ctx, title, 72, 104, 880, `bold ${titleSize}px "Microsoft YaHei", sans-serif`, accent);
  if (subtitle) {
    fitText(ctx, subtitle, 74, 152, 870, '22px "Cascadia Mono", Consolas, monospace', '#9bb3ae');
  }
  ctx.strokeStyle = 'rgba(233, 181, 109, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 180);
  ctx.lineTo(952, 180);
  ctx.stroke();

  const count = lines.length;
  const startY = 234;
  const endY = 548;
  const step = count > 1 ? (endY - startY) / (count - 1) : 0;
  lines.forEach((line, index) => {
    const y = startY + step * index;
    if (typeof line === 'string') {
      fitText(ctx, line, 76, y, 870, '29px "Microsoft YaHei", sans-serif', '#d5ded7');
      return;
    }
    fitText(
      ctx,
      line.text,
      line.indent ? 96 : 76,
      y,
      line.maxWidth ?? 860,
      line.font ?? '29px "Microsoft YaHei", sans-serif',
      line.color ?? '#d5ded7'
    );
  });

  if (footer) {
    ctx.strokeStyle = 'rgba(112, 172, 171, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(72, 566);
    ctx.lineTo(952, 566);
    ctx.stroke();
    fitText(ctx, footer, 76, 596, 870, '19px "Cascadia Mono", Consolas, monospace', '#829b98');
  }
  grain(ctx, 1024, 640, 1500, 5123);
  return canvas;
}

function makeClockCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#081116';
  ctx.fillRect(0, 0, 1024, 1024);

  const cx = 512;
  const cy = 512;
  const outer = ctx.createRadialGradient(cx, cy, 120, cx, cy, 480);
  outer.addColorStop(0, 'rgba(36, 58, 60, 0.75)');
  outer.addColorStop(0.7, 'rgba(18, 32, 36, 0.95)');
  outer.addColorStop(1, 'rgba(4, 9, 12, 0.98)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(cx, cy, 470, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = 'rgba(233, 181, 109, 0.75)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, 460, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(127, 212, 200, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 430, 0, TAU);
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * TAU - Math.PI / 2;
    const major = i % 5 === 0;
    const inner = major ? 356 : 392;
    ctx.strokeStyle = major ? 'rgba(238, 211, 166, 0.85)' : 'rgba(160, 183, 178, 0.4)';
    ctx.lineWidth = major ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * 425, cy + Math.sin(angle) * 425);
    ctx.stroke();
  }

  const numerals = [
    ['XII', 0],
    ['III', 90],
    ['VI', 180],
    ['IX', 270]
  ];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(240, 218, 176, 0.9)';
  ctx.font = 'bold 86px "SimSun", "Songti SC", serif';
  for (const [label, deg] of numerals) {
    const angle = (deg * Math.PI) / 180 - Math.PI / 2;
    ctx.fillText(label, cx + Math.cos(angle) * 300, cy + Math.sin(angle) * 300);
  }

  // 22:40 — hour hand between X and XI, minute hand at VIII.
  const drawHand = (degrees, length, width, color) => {
    const angle = (degrees * Math.PI) / 180 - Math.PI / 2;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(angle) * 26, cy - Math.sin(angle) * 26);
    ctx.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
    ctx.stroke();
  };
  drawHand(320, 210, 20, 'rgba(245, 219, 176, 0.94)');
  drawHand(240, 315, 13, 'rgba(238, 203, 149, 0.94)');
  ctx.fillStyle = 'rgba(233, 181, 109, 0.95)';
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#0a1317';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, TAU);
  ctx.fill();

  // A hairline crack and a small digital plate: the clue is readable at a glance.
  ctx.strokeStyle = 'rgba(210, 226, 219, 0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(600, 310);
  ctx.lineTo(642, 362);
  ctx.lineTo(620, 386);
  ctx.lineTo(674, 426);
  ctx.stroke();

  roundRect(ctx, 332, 838, 360, 74, 18);
  ctx.fillStyle = 'rgba(5, 11, 15, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(233, 181, 109, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd08b';
  ctx.font = 'bold 48px "Cascadia Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('22:40', cx, 876);

  ctx.fillStyle = 'rgba(196, 209, 202, 0.72)';
  ctx.font = '22px "Cascadia Mono", Consolas, monospace';
  ctx.fillText('ZERO HOUR  /  FOG HARBOR', cx, 84);

  grain(ctx, 1024, 1024, 1900, 9001);
  return canvas;
}

function makePlaqueCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14110c';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = 'rgba(233, 181, 109, 0.7)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 140);
  fitText(ctx, 'EXHIBIT 07', 256, 55, 430, 'bold 28px "Cascadia Mono", Consolas, monospace', '#e9b56d', 'center');
  fitText(ctx, 'ZERO HOUR CLOCK', 256, 100, 430, '22px "Cascadia Mono", Consolas, monospace', '#d8cdbb', 'center');
  return canvas;
}

export class ArchiveScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.app = new pc.Application(canvas, {});
    this.app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    this.app.setCanvasResolution(pc.RESOLUTION_AUTO);
    this.app.scene.ambientLight = new pc.Color(0.2, 0.26, 0.3);
    this.app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.hotspots = new Map();
    this.time = 0;
    this.reducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    );
    this.autoOrbit = !this.reducedMotion;
    this.cameraState = { yaw: 0, pitch: 0.56, distance: 16.4 };
    this.safePivot = null;
    this.safeAngle = 0;
    this.safeDoorTarget = 0;
    this.safeLedMaterial = null;

    this.buildCamera();
    this.buildLights();
    this.buildRoom();
    this.buildDisplayCase();
    this.buildWallClock();
    this.buildPatrolBoard();
    this.buildKeyCabinet();
    this.buildSafe();
    this.buildAccessTerminal();
    this.buildRosterDesk();
    this.buildRestorationBench();
    this.buildDecor();
    this.buildMarkers();
    this.applyCamera();
    this.app.start();
  }

  /* ---------------------------------------------------------------------- */
  /* Camera                                                                 */
  /* ---------------------------------------------------------------------- */

  buildCamera() {
    this.target = new pc.Vec3(0, 1.25, 0);
    this.camera = new pc.Entity('camera');
    this.camera.addComponent('camera', {
      clearColor: new pc.Color(0.012, 0.018, 0.025),
      fov: 45,
      nearClip: 0.1,
      farClip: 120
    });
    this.app.root.addChild(this.camera);
  }

  applyCamera() {
    const { yaw, pitch, distance } = this.cameraState;
    const cp = Math.cos(pitch);
    const position = new pc.Vec3(
      this.target.x + Math.sin(yaw) * cp * distance,
      this.target.y + Math.sin(pitch) * distance,
      this.target.z + Math.cos(yaw) * cp * distance
    );
    this.camera.setPosition(position);
    this.camera.lookAt(this.target);
  }

  resetCamera() {
    this.cameraState.yaw = 0;
    this.cameraState.pitch = 0.56;
    this.cameraState.distance = 16.4;
    this.autoOrbit = false;
    this.applyCamera();
  }

  setMode(mode) {
    if (mode === 'title') {
      this.autoOrbit = true;
    } else if (mode === 'investigating') {
      this.autoOrbit = false;
      this.resetCamera();
    } else {
      this.autoOrbit = false;
    }
  }

  orbit(dx, dy) {
    if (this.autoOrbit) return;
    this.cameraState.yaw = clamp(this.cameraState.yaw - dx * 0.005, -0.85, 0.85);
    this.cameraState.pitch = clamp(this.cameraState.pitch + dy * 0.0035, 0.28, 0.98);
    this.applyCamera();
  }

  zoom(delta) {
    if (this.autoOrbit) return;
    this.cameraState.distance = clamp(this.cameraState.distance + delta * 0.012, 11.5, 20.5);
    this.applyCamera();
  }

  /* ---------------------------------------------------------------------- */
  /* Lighting                                                                */
  /* ---------------------------------------------------------------------- */

  buildLights() {
    const moon = new pc.Entity('moon');
    moon.addComponent('light', {
      type: 'directional',
      color: new pc.Color(0.48, 0.62, 0.86),
      intensity: 0.72
    });
    moon.setEulerAngles(54, -32, 0);
    this.app.root.addChild(moon);

    const addPoint = (name, position, color, intensity, range) => {
      const entity = new pc.Entity(name);
      entity.addComponent('light', {
        type: 'omni',
        color: new pc.Color(color[0], color[1], color[2]),
        intensity,
        range,
        falloff: 1.1
      });
      entity.setLocalPosition(position[0], position[1], position[2]);
      this.app.root.addChild(entity);
      return entity;
    };

    addPoint('lamp-main', [0, 5.3, 0.2], [1.0, 0.72, 0.44], 1.05, 18);
    addPoint('case-spot', [0, 4.1, -0.4], [1.0, 0.76, 0.46], 1.35, 8);
    addPoint('lamp-left', [-3.5, 3.8, 0.6], [1.0, 0.7, 0.42], 0.62, 9);
    addPoint('lamp-right', [3.5, 3.8, 0.6], [1.0, 0.7, 0.42], 0.62, 9);
    addPoint('terminal-lamp', [5.45, 2.1, 3.15], [1.0, 0.68, 0.38], 0.58, 5.5);
    addPoint('bench-lamp', [5.9, 2.0, -2.85], [1.0, 0.6, 0.32], 0.72, 5.5);
    addPoint('safe-glow', [-6.2, 2.2, -2.6], [0.5, 0.72, 0.86], 0.34, 5);
  }

  /* ---------------------------------------------------------------------- */
  /* Helpers                                                                 */
  /* ---------------------------------------------------------------------- */

  addBox(parent, size, position, material, name = 'box', euler = null) {
    const entity = new pc.Entity(name);
    entity.addComponent('render', { type: 'box', material });
    entity.setLocalScale(size[0], size[1], size[2]);
    entity.setLocalPosition(position[0], position[1], position[2]);
    if (euler) entity.setLocalEulerAngles(euler[0], euler[1], euler[2]);
    parent.addChild(entity);
    return entity;
  }

  addCylinder(parent, size, position, material, name = 'cylinder', euler = null) {
    const entity = new pc.Entity(name);
    entity.addComponent('render', { type: 'cylinder', material });
    entity.setLocalScale(size[0], size[1], size[2]);
    entity.setLocalPosition(position[0], position[1], position[2]);
    if (euler) entity.setLocalEulerAngles(euler[0], euler[1], euler[2]);
    parent.addChild(entity);
    return entity;
  }

  addSphere(parent, size, position, material, name = 'sphere') {
    const entity = new pc.Entity(name);
    entity.addComponent('render', { type: 'sphere', material });
    entity.setLocalScale(size[0], size[1], size[2]);
    entity.setLocalPosition(position[0], position[1], position[2]);
    parent.addChild(entity);
    return entity;
  }

  addPlane(parent, size, position, material, name = 'plane', euler = null) {
    const entity = new pc.Entity(name);
    entity.addComponent('render', { type: 'plane', material });
    entity.setLocalScale(size[0], size[1], size[2]);
    entity.setLocalPosition(position[0], position[1], position[2]);
    if (euler) entity.setLocalEulerAngles(euler[0], euler[1], euler[2]);
    parent.addChild(entity);
    return entity;
  }

  /* ---------------------------------------------------------------------- */
  /* Room                                                                    */
  /* ---------------------------------------------------------------------- */

  buildRoom() {
    this.world = new pc.Entity('world');
    this.app.root.addChild(this.world);

    const floorMat = standardMaterial(FLOOR, {
      gloss: 0.22,
      texture: canvasTexture(this.app, makeFloorCanvas())
    });
    this.addBox(this.world, [18, 0.1, 12], [0, -0.05, 0], floorMat, 'floor');

    const wallTex = canvasTexture(this.app, makeWallCanvas());
    const backWallMat = standardMaterial(WALL, { gloss: 0.18, texture: wallTex });
    this.addBox(this.world, [18, 6.2, 0.2], [0, 3.1, -6.1], backWallMat, 'back-wall');

    const sideWallMat = standardMaterial([0.075, 0.11, 0.135], { gloss: 0.16 });
    this.addBox(this.world, [0.2, 6.2, 12], [-9.1, 3.1, 0], sideWallMat, 'left-wall');
    this.addBox(this.world, [0.2, 6.2, 12], [9.1, 3.1, 0], sideWallMat, 'right-wall');

    // Dado rail, skirting and ceiling shadows.
    const railMat = standardMaterial(WOOD_LIGHT, { gloss: 0.22 });
    this.addBox(this.world, [18, 0.13, 0.18], [0, 1.08, -5.93], railMat, 'dado-rail');
    this.addBox(this.world, [18, 0.22, 0.14], [0, 0.11, -5.95], standardMaterial(WOOD, { gloss: 0.2 }), 'skirting');

    const beamMat = standardMaterial([0.09, 0.12, 0.14], { gloss: 0.1 });
    for (const x of [-6.6, 6.6]) {
      this.addBox(this.world, [0.22, 5.9, 0.28], [x, 2.95, -5.78], beamMat, 'wall-pilaster');
    }

    // Rug under the central case.
    const rugMat = standardMaterial([0.3, 0.18, 0.16], {
      gloss: 0.05,
      texture: canvasTexture(this.app, makeRugCanvas())
    });
    this.addBox(this.world, [8.4, 0.012, 5.4], [0, 0.011, 0.35], rugMat, 'rug');

    // A few crates by the freight lift.
    const crateMat = standardMaterial(WOOD, { gloss: 0.15 });
    this.addBox(this.world, [1.2, 1.1, 1.0], [-7.75, 0.55, -4.15], crateMat, 'crate-a');
    this.addBox(this.world, [0.9, 0.8, 0.85], [-7.85, 1.5, -4.1], crateMat, 'crate-b');
    this.addBox(this.world, [1.0, 0.9, 0.9], [-7.65, 0.45, -2.95], crateMat, 'crate-c');
  }

  /* ---------------------------------------------------------------------- */
  /* Display case                                                            */
  /* ---------------------------------------------------------------------- */

  buildDisplayCase() {
    const caseRoot = new pc.Entity('display-case');
    caseRoot.setLocalPosition(0, 0, -0.4);
    this.world.addChild(caseRoot);

    const pedestalMat = standardMaterial([0.11, 0.14, 0.15], { gloss: 0.3 });
    const trimMat = standardMaterial([0.46, 0.34, 0.2], { gloss: 0.34 });
    this.addBox(caseRoot, [2.7, 0.95, 2.05], [0, 0.48, 0], pedestalMat, 'pedestal');
    this.addBox(caseRoot, [2.8, 0.08, 2.14], [0, 0.99, 0], trimMat, 'case-trim-top');
    this.addBox(caseRoot, [2.8, 0.1, 2.14], [0, 0.16, 0], trimMat, 'case-trim-bottom', [0, 0, 0]);

    const glassMat = standardMaterial([0.45, 0.72, 0.78], {
      opacity: 0.13,
      gloss: 0.9,
      unlit: true,
      emissive: [0.1, 0.17, 0.19]
    });
    this.addBox(caseRoot, [2.42, 2.15, 1.82], [0, 2.05, 0], glassMat, 'glass-case');

    const frameMat = standardMaterial([0.2, 0.25, 0.26], { gloss: 0.45 });
    for (const x of [-1.2, 1.2]) {
      for (const z of [-0.9, 0.9]) {
        this.addBox(caseRoot, [0.07, 2.2, 0.07], [x, 2.05, z], frameMat, 'case-post');
      }
    }
    this.addBox(caseRoot, [2.48, 0.07, 0.07], [0, 3.15, -0.9], frameMat, 'case-top-front');
    this.addBox(caseRoot, [2.48, 0.07, 0.07], [0, 3.15, 0.9], frameMat, 'case-top-back');
    for (const x of [-1.2, 1.2]) {
      this.addBox(caseRoot, [0.07, 0.07, 1.9], [x, 3.15, 0], frameMat, 'case-top-side');
    }

    // An empty cushion and stand where the zero-hour clock used to sit.
    this.addBox(caseRoot, [1.35, 0.18, 0.95], [0, 1.14, 0], standardMaterial([0.27, 0.1, 0.11], { gloss: 0.12 }), 'cushion');
    this.addCylinder(caseRoot, [0.36, 0.16, 0.36], [0, 1.3, 0], standardMaterial([0.54, 0.41, 0.2], { gloss: 0.5 }), 'clock-stand');
    this.addCylinder(caseRoot, [0.24, 0.06, 0.24], [0, 1.39, 0], standardMaterial([0.12, 0.16, 0.17], { gloss: 0.45 }), 'clock-stand-top');

    // Broken wax seal and a small scattering of shards.
    const waxMat = standardMaterial([0.62, 0.2, 0.13], { gloss: 0.25, emissive: [0.08, 0.02, 0.01] });
    this.addCylinder(caseRoot, [0.17, 0.05, 0.17], [0.82, 1.03, 0.12], waxMat, 'seal-main');
    this.addSphere(caseRoot, [0.1, 0.07, 0.08], [0.64, 1.02, 0.28], waxMat, 'seal-shard-a');
    this.addSphere(caseRoot, [0.08, 0.05, 0.09], [0.98, 1.02, 0.3], waxMat, 'seal-shard-b');
    this.addCylinder(caseRoot, [0.06, 0.08, 0.06], [0.7, 1.02, 0.46], waxMat, 'seal-shard-c');

    const plaqueMat = standardMaterial([0.1, 0.09, 0.07], {
      gloss: 0.4,
      texture: canvasTexture(this.app, makePlaqueCanvas()),
      unlit: true
    });
    this.addBox(caseRoot, [0.95, 0.3, 0.03], [0, 0.68, 1.035], plaqueMat, 'case-plaque');
  }

  /* ---------------------------------------------------------------------- */
  /* Wall clock                                                              */
  /* ---------------------------------------------------------------------- */

  buildWallClock() {
    const root = new pc.Entity('wall-clock');
    root.setLocalPosition(0, 4.05, -5.84);
    this.world.addChild(root);

    const frameMat = standardMaterial([0.15, 0.11, 0.08], { gloss: 0.3 });
    this.addBox(root, [3.15, 3.15, 0.18], [0, 0, -0.09], frameMat, 'clock-back');
    this.addCylinder(root, [3.55, 0.1, 3.55], [0, 0, -0.11], standardMaterial([0.3, 0.22, 0.13], { gloss: 0.4 }), 'clock-ring', [90, 0, 0]);

    const faceMat = standardMaterial([0.25, 0.25, 0.25], {
      gloss: 0.1,
      texture: canvasTexture(this.app, makeClockCanvas()),
      unlit: true
    });
    this.addBox(root, [2.82, 2.82, 0.07], [0, 0, 0.04], faceMat, 'clock-face');

    this.addBox(root, [0.12, 1.15, 0.12], [0, -2.1, 0.05], standardMaterial([0.55, 0.42, 0.22], { gloss: 0.45 }), 'pendulum-rod');
    this.addCylinder(root, [0.46, 0.16, 0.46], [0, -2.65, 0.06], standardMaterial([0.66, 0.5, 0.24], { gloss: 0.55 }), 'pendulum-bob', [90, 0, 0]);

    // Small brass plaque under the clock.
    const plaqueMat = standardMaterial([0.13, 0.11, 0.08], {
      gloss: 0.32,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: 'ZERO HOUR',
          subtitle: '停摆于 22:40 / 展柜开启信号',
          lines: ['挂钟在 22:40 停止。'],
          footer: 'FOG HARBOR / EVIDENCE 01',
          titleSize: 58,
          accent: '#e9b56d'
        })
      ),
      unlit: true
    });
    this.addBox(root, [1.4, 0.5, 0.04], [0, -1.6, 0.09], plaqueMat, 'clock-plaque');
  }

  /* ---------------------------------------------------------------------- */
  /* Patrol board                                                            */
  /* ---------------------------------------------------------------------- */

  buildPatrolBoard() {
    const root = new pc.Entity('patrol-board');
    root.setLocalPosition(-3.0, 2.5, -5.84);
    this.world.addChild(root);

    const frameMat = standardMaterial([0.2, 0.14, 0.09], { gloss: 0.26 });
    this.addBox(root, [2.5, 1.72, 0.1], [0, 0, -0.05], frameMat, 'patrol-frame');

    const boardMat = standardMaterial([0.15, 0.15, 0.15], {
      gloss: 0.08,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: '夜间巡检 / PATROL',
          subtitle: 'FOG HARBOR CLOCK MUSEUM · NIGHT LOG',
          lines: [
            { text: '21:40   例行巡视 · 正常', color: '#9fb9b2' },
            { text: '22:10   最后有效巡检 ✔', color: '#e9b56d', font: 'bold 31px "Microsoft YaHei", sans-serif' },
            { text: '22:40   ——（记录空白）——', color: '#617775' },
            { text: '23:10   换岗，发现展柜异常 !', color: '#e87a66', font: 'bold 31px "Microsoft YaHei", sans-serif' }
          ],
          footer: '铅笔字：保险箱密码 = 最后一次有效巡检时间（24h）',
          titleSize: 42
        })
      ),
      unlit: true
    });
    this.addBox(root, [2.2, 1.45, 0.05], [0, 0, 0.02], boardMat, 'patrol-face');

    // The pencil note is physically pinned below the board.
    const noteMat = standardMaterial([0.2, 0.18, 0.13], {
      gloss: 0.05,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: 'SAFE = LAST VALID PATROL',
          subtitle: '保险箱密码 = 最后一次有效巡检时间',
          lines: ['24 小时制 · 四位数字'],
          footer: '— 值班员铅笔注记 —',
          titleSize: 34,
          accent: '#ffd08b',
          base: '#15120d'
        })
      ),
      unlit: true
    });
    this.addBox(root, [1.55, 0.52, 0.03], [0.0, -1.02, 0.06], noteMat, 'patrol-note');
  }

  /* ---------------------------------------------------------------------- */
  /* Key cabinet                                                             */
  /* ---------------------------------------------------------------------- */

  buildKeyCabinet() {
    const root = new pc.Entity('key-cabinet');
    root.setLocalPosition(6.1, 2.8, -5.84);
    this.world.addChild(root);

    this.addBox(root, [1.85, 1.3, 0.28], [0, 0, 0], standardMaterial(WOOD, { gloss: 0.22 }), 'key-cabinet-body');
    const labelMat = standardMaterial([0.16, 0.14, 0.11], {
      gloss: 0.08,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: 'SPARE KEY',
          subtitle: '展柜备用钥匙 / 封存',
          lines: [
            { text: 'SEALED 20:00', color: '#e9b56d', font: 'bold 34px "Cascadia Mono", monospace' },
            { text: '封蜡完整 · 无第二次开启记录', color: '#d5ded7' }
          ],
          footer: 'FOG HARBOR / EVIDENCE 05',
          titleSize: 52
        })
      ),
      unlit: true
    });
    this.addBox(root, [1.58, 1.04, 0.05], [0, 0, 0.155], labelMat, 'key-cabinet-label');

    const keyMat = standardMaterial([0.75, 0.56, 0.26], { gloss: 0.55, emissive: [0.07, 0.05, 0.02] });
    for (const x of [-0.45, 0.0, 0.45]) {
      this.addBox(root, [0.05, 0.3, 0.04], [x, -0.3, 0.19], keyMat, 'hanging-key');
      this.addCylinder(root, [0.14, 0.04, 0.14], [x, -0.15, 0.19], keyMat, 'key-ring', [90, 0, 0]);
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Safe                                                                    */
  /* ---------------------------------------------------------------------- */

  buildSafe() {
    const root = new pc.Entity('safe');
    root.setLocalPosition(-6.4, 1.4, -3.0);
    this.world.addChild(root);

    const bodyMat = standardMaterial([0.13, 0.17, 0.18], { gloss: 0.38 });
    const innerMat = standardMaterial([0.055, 0.07, 0.075], { gloss: 0.1 });
    this.addBox(root, [2.0, 2.4, 0.12], [0, 0, -0.64], bodyMat, 'safe-back');
    this.addBox(root, [2.0, 0.12, 1.4], [0, 1.14, 0], bodyMat, 'safe-top');
    this.addBox(root, [2.0, 0.12, 1.4], [0, -1.14, 0], bodyMat, 'safe-bottom');
    this.addBox(root, [0.12, 2.4, 1.4], [-0.94, 0, 0], bodyMat, 'safe-left');
    this.addBox(root, [0.12, 2.4, 1.4], [0.94, 0, 0], bodyMat, 'safe-right');
    this.addBox(root, [1.75, 2.15, 0.05], [0, 0, -0.56], innerMat, 'safe-inner-back');
    this.addBox(root, [1.72, 0.07, 0.8], [0, -0.35, -0.18], innerMat, 'safe-shelf');

    // A small brass stamp in the safe: only visible once the door opens.
    this.addCylinder(root, [0.2, 0.24, 0.2], [0.18, -0.19, -0.1], standardMaterial([0.78, 0.58, 0.25], { gloss: 0.6, emissive: [0.13, 0.09, 0.03] }), 'safe-stamp');
    this.addCylinder(root, [0.28, 0.05, 0.28], [0.18, -0.3, -0.1], standardMaterial([0.2, 0.14, 0.08], { gloss: 0.25 }), 'safe-stamp-base');

    const pivot = new pc.Entity('safe-door-pivot');
    pivot.setLocalPosition(-0.94, 0, 0.73);
    root.addChild(pivot);
    this.safePivot = pivot;

    const doorMat = standardMaterial([0.19, 0.24, 0.25], { gloss: 0.52 });
    this.addBox(pivot, [1.5, 1.75, 0.14], [0.75, 0, 0], doorMat, 'safe-door');
    this.addBox(pivot, [1.28, 1.5, 0.05], [0.75, 0, 0.09], standardMaterial([0.09, 0.12, 0.13], { gloss: 0.35 }), 'safe-door-inset');

    const dialMat = standardMaterial([0.7, 0.53, 0.25], { gloss: 0.62 });
    const dial = this.addCylinder(pivot, [0.42, 0.14, 0.42], [0.75, 0.2, 0.18], dialMat, 'safe-dial', [90, 0, 0]);
    this.addCylinder(pivot, [0.1, 0.16, 0.1], [0.75, 0.2, 0.22], standardMaterial([0.12, 0.14, 0.14], { gloss: 0.4 }), 'safe-dial-center', [90, 0, 0]);
    this.addBox(pivot, [0.32, 0.05, 0.08], [1.06, -0.34, 0.18], dialMat, 'safe-handle');

    this.safeLedMaterial = standardMaterial([0.75, 0.22, 0.16], { unlit: true, emissive: [0.55, 0.1, 0.06] });
    this.addSphere(pivot, [0.1, 0.1, 0.1], [0.15, 0.64, 0.17], this.safeLedMaterial, 'safe-led');
  }

  /* ---------------------------------------------------------------------- */
  /* Access terminal                                                         */
  /* ---------------------------------------------------------------------- */

  buildAccessTerminal() {
    const root = new pc.Entity('access-terminal');
    root.setLocalPosition(4.6, 0, 3.35);
    this.world.addChild(root);

    const deskMat = standardMaterial(WOOD, { gloss: 0.2 });
    this.addBox(root, [2.9, 0.14, 1.25], [0, 1.02, 0], deskMat, 'terminal-desk');
    for (const x of [-1.25, 1.25]) {
      for (const z of [-0.48, 0.48]) {
        this.addBox(root, [0.1, 1.0, 0.1], [x, 0.52, z], deskMat, 'terminal-leg');
      }
    }

    const screenMat = standardMaterial([0.1, 0.16, 0.15], {
      gloss: 0.05,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: 'ACCESS / LIFT LOG',
          subtitle: 'FOG HARBOR CLOCK MUSEUM · 20:00—23:20',
          lines: [
            '20:00  ARCHIVE      SEALED',
            '20:00  CLOCK LOFT   SEALED',
            '22:00  LIFT POWER   OFF -> 23:20',
            '22:10  BADGE B-07   NORTH GATE',
            '         CAM: S.HE ONLY'
          ],
          footer: '电子锁日志：展柜 22:40 无刷卡 / 无异常开启',
          titleSize: 42,
          accent: '#8fe0d2',
          base: '#04100d'
        })
      ),
      unlit: true
    });
    this.addBox(root, [1.85, 1.08, 0.09], [0, 1.76, 0.05], standardMaterial([0.07, 0.09, 0.1], { gloss: 0.2 }), 'monitor-body');
    this.addBox(root, [1.65, 0.9, 0.03], [0, 1.76, 0.11], screenMat, 'monitor-screen', [-8, 0, 0]);
    this.addCylinder(root, [0.16, 0.45, 0.16], [0, 1.28, 0.02], standardMaterial([0.14, 0.17, 0.18], { gloss: 0.3 }), 'monitor-stand');
    this.addBox(root, [1.3, 0.05, 0.38], [0, 1.11, 0.35], standardMaterial([0.08, 0.1, 0.11], { gloss: 0.2 }), 'keyboard');

    // Desk lamp.
    this.addCylinder(root, [0.24, 0.08, 0.24], [1.1, 1.12, -0.18], standardMaterial([0.16, 0.18, 0.18], { gloss: 0.3 }), 'lamp-base');
    this.addCylinder(root, [0.06, 0.7, 0.06], [1.1, 1.5, -0.18], standardMaterial([0.2, 0.22, 0.22], { gloss: 0.35 }), 'lamp-arm', [0, 0, 16]);
    this.addCylinder(root, [0.48, 0.26, 0.48], [1.05, 1.9, -0.18], standardMaterial([0.2, 0.22, 0.22], { gloss: 0.35 }), 'lamp-shade', [0, 0, 16]);
    this.addSphere(root, [0.28, 0.2, 0.28], [1.0, 1.78, -0.17], standardMaterial([1.0, 0.75, 0.42], {
      unlit: true,
      emissive: [1.0, 0.62, 0.3]
    }), 'lamp-bulb');
  }

  /* ---------------------------------------------------------------------- */
  /* Duty roster desk                                                        */
  /* ---------------------------------------------------------------------- */

  buildRosterDesk() {
    const root = new pc.Entity('roster-desk');
    root.setLocalPosition(-4.85, 0, 3.2);
    this.world.addChild(root);

    const deskMat = standardMaterial(WOOD, { gloss: 0.2 });
    this.addBox(root, [2.7, 0.14, 1.2], [0, 0.93, 0], deskMat, 'roster-desk');
    for (const x of [-1.15, 1.15]) {
      for (const z of [-0.46, 0.46]) {
        this.addBox(root, [0.1, 0.9, 0.1], [x, 0.47, z], deskMat, 'roster-leg');
      }
    }

    const boardMat = standardMaterial([0.15, 0.14, 0.12], {
      gloss: 0.05,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: 'DUTY / PHONE LOG',
          subtitle: '22:20—22:50 CALL  ·  22:30—23:00 GATE',
          lines: [
            { text: '22:20—22:50   岑罗 / 馆长', color: '#e9b56d', font: 'bold 30px "Microsoft YaHei", sans-serif' },
            { text: '保险公司总机通话 · 办公室', color: '#c7d2cc' },
            { text: '22:30—23:00   邵临 / 守卫', color: '#e9b56d', font: 'bold 30px "Microsoft YaHei", sans-serif' },
            { text: '北门值守 · 双机位监控', color: '#c7d2cc' }
          ],
          footer: '苏禾 / 实习档案员：22:10 北门刷卡经过（监控确认）',
          titleSize: 42
        })
      ),
      unlit: true
    });
    this.addBox(root, [1.32, 0.92, 0.06], [-0.15, 1.52, -0.34], boardMat, 'roster-board', [-14, 0, 0]);
    this.addBox(root, [0.3, 0.08, 0.03], [-0.15, 1.98, -0.43], standardMaterial([0.4, 0.3, 0.18], { gloss: 0.4 }), 'board-clip', [-14, 0, 0]);

    const phoneMat = standardMaterial([0.1, 0.12, 0.13], { gloss: 0.35 });
    this.addBox(root, [0.58, 0.13, 0.4], [0.78, 1.05, 0.12], phoneMat, 'phone-base');
    this.addBox(root, [0.68, 0.12, 0.16], [0.78, 1.18, 0.12], standardMaterial([0.2, 0.22, 0.22], { gloss: 0.3 }), 'phone-handset');
  }

  /* ---------------------------------------------------------------------- */
  /* Restoration bench                                                       */
  /* ---------------------------------------------------------------------- */

  buildRestorationBench() {
    const root = new pc.Entity('restoration-bench');
    root.setLocalPosition(5.0, 0, -3.0);
    this.world.addChild(root);

    const tableMat = standardMaterial(WOOD, { gloss: 0.2 });
    this.addBox(root, [3.1, 0.15, 1.45], [0, 1.02, 0], tableMat, 'bench-top');
    for (const x of [-1.35, 1.35]) {
      for (const z of [-0.55, 0.55]) {
        this.addBox(root, [0.12, 1.0, 0.12], [x, 0.51, z], tableMat, 'bench-leg');
      }
    }

    // Back tool rack.
    this.addBox(root, [3.1, 1.35, 0.1], [0, 2.08, -0.68], standardMaterial([0.12, 0.1, 0.08], { gloss: 0.2 }), 'tool-rack');
    const toolMat = standardMaterial(METAL_LIGHT, { gloss: 0.45 });
    for (let i = 0; i < 6; i++) {
      const x = -1.15 + i * 0.42;
      this.addBox(root, [0.07, 0.46 + (i % 2) * 0.12, 0.05], [x, 2.2, -0.6], toolMat, 'hanging-tool');
      this.addCylinder(root, [0.1, 0.05, 0.1], [x, 1.88, -0.59], standardMaterial([0.4, 0.36, 0.25], { gloss: 0.4 }), 'tool-handle', [90, 0, 0]);
    }

    // Seal press and wax furnace.
    this.addBox(root, [0.55, 0.1, 0.42], [0.35, 1.14, 0.05], standardMaterial([0.18, 0.2, 0.21], { gloss: 0.4 }), 'press-base');
    this.addBox(root, [0.1, 0.62, 0.1], [0.35, 1.46, -0.12], standardMaterial([0.2, 0.22, 0.22], { gloss: 0.4 }), 'press-column');
    this.addBox(root, [0.62, 0.1, 0.2], [0.35, 1.8, 0.0], standardMaterial([0.2, 0.22, 0.22], { gloss: 0.4 }), 'press-arm');
    this.addCylinder(root, [0.18, 0.2, 0.18], [0.35, 1.65, 0.0], standardMaterial([0.74, 0.56, 0.24], { gloss: 0.55 }), 'press-stamp');

    const furnaceMat = standardMaterial([0.2, 0.15, 0.11], {
      gloss: 0.35,
      emissive: [0.28, 0.11, 0.03]
    });
    this.addCylinder(root, [0.52, 0.55, 0.52], [1.1, 1.38, -0.16], furnaceMat, 'wax-furnace');
    this.addCylinder(root, [0.4, 0.12, 0.4], [1.1, 1.69, -0.16], standardMaterial([0.08, 0.09, 0.09], { gloss: 0.3 }), 'furnace-lid');
    this.addSphere(root, [0.22, 0.14, 0.22], [1.1, 1.62, -0.16], standardMaterial([1.0, 0.58, 0.24], {
      unlit: true,
      emissive: [1.0, 0.42, 0.16]
    }), 'furnace-glow');

    const logMat = standardMaterial([0.17, 0.15, 0.12], {
      gloss: 0.05,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: 'RESTORATION LOG',
          subtitle: '修复台 · 22:00—23:00',
          lines: [
            { text: 'NO POWER CUT', color: '#8fe0a4', font: 'bold 34px "Cascadia Mono", monospace' },
            'WAX FURNACE   CONSTANT',
            '7-Λ STAMP SLOT   EMPTY',
            { text: '—— 印章不在槽内 ——', color: '#e87a66' }
          ],
          footer: '台面温度正常 · 无灯光/电源中断',
          titleSize: 44,
          accent: '#8fe0d2',
          base: '#07100f'
        })
      ),
      unlit: true
    });
    this.addBox(root, [1.3, 0.9, 0.06], [-0.8, 1.54, -0.35], logMat, 'restoration-log', [-14, 0, 0]);

    // Empty stamp recess.
    const recessMat = standardMaterial([0.045, 0.06, 0.06], { gloss: 0.1 });
    this.addBox(root, [0.34, 0.02, 0.34], [-0.25, 1.1, 0.35], recessMat, 'stamp-recess');
    this.addBox(root, [0.38, 0.025, 0.05], [-0.25, 1.11, 0.18], standardMaterial([0.62, 0.47, 0.23], { gloss: 0.5 }), 'stamp-recess-lip');
  }

  /* ---------------------------------------------------------------------- */
  /* Decor                                                                   */
  /* ---------------------------------------------------------------------- */

  buildDecor() {
    // Archive shelves on the left of the back wall.
    const shelfRoot = new pc.Entity('archive-shelves');
    shelfRoot.setLocalPosition(-8.0, 0, -5.35);
    this.world.addChild(shelfRoot);
    this.addBox(shelfRoot, [1.55, 3.35, 0.62], [0, 1.7, 0], standardMaterial(WOOD, { gloss: 0.18 }), 'shelf-body');
    const binderColors = [
      [0.22, 0.3, 0.32],
      [0.34, 0.22, 0.18],
      [0.2, 0.26, 0.2],
      [0.3, 0.3, 0.24],
      [0.16, 0.22, 0.28]
    ];
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 7; i++) {
        const color = binderColors[(row * 3 + i) % binderColors.length];
        const height = 0.42 + ((row + i) % 3) * 0.06;
        this.addBox(
          shelfRoot,
          [0.13, height, 0.34],
          [-0.64 + i * 0.21, 0.38 + row * 0.64 + height / 2, 0.27],
          standardMaterial(color, { gloss: 0.16 }),
          'binder'
        );
      }
    }

    // A small framed tide table on the back wall.
    const chartMat = standardMaterial([0.15, 0.14, 0.12], {
      gloss: 0.05,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: 'TIDE TABLE',
          subtitle: 'FOG HARBOR · NIGHT WATCH',
          lines: [
            '21:40   2.1 m  rising',
            '22:40   3.4 m  HIGH',
            '23:10   3.2 m  falling',
            '00:00   2.8 m  falling'
          ],
          footer: 'NOT TO SCALE / 修复台封蜡炉 恒温',
          titleSize: 48,
          accent: '#8fe0d2',
          base: '#071112'
        })
      ),
      unlit: true
    });
    this.addBox(this.world, [2.15, 1.35, 0.1], [3.2, 4.05, -5.96], standardMaterial([0.16, 0.12, 0.08], { gloss: 0.3 }), 'tide-chart-frame');
    this.addBox(this.world, [1.92, 1.14, 0.04], [3.2, 4.05, -5.88], chartMat, 'tide-chart', [0, 0, 0]);

    // Freight lift doorway on the back wall.
    const liftRoot = new pc.Entity('freight-lift');
    liftRoot.setLocalPosition(-8.15, 1.55, -5.95);
    this.world.addChild(liftRoot);
    this.addBox(liftRoot, [1.55, 2.95, 0.12], [0, 0, 0], standardMaterial([0.08, 0.1, 0.11], { gloss: 0.2 }), 'lift-door');
    for (let i = 0; i < 7; i++) {
      this.addBox(liftRoot, [0.08, 2.65, 0.06], [-0.57 + i * 0.19, 0, 0.08], standardMaterial([0.34, 0.27, 0.16], { gloss: 0.25 }), 'lift-slat');
    }
    const liftMat = standardMaterial([0.15, 0.12, 0.08], {
      gloss: 0.05,
      texture: canvasTexture(
        this.app,
        makeBoardCanvas({
          title: 'LIFT',
          subtitle: '货运梯 · POWER OFF',
          lines: ['22:00—23:20 停电', '22:00—23:20 不可用'],
          footer: '货运梯控制箱 / EVIDENCE 03',
          titleSize: 50
        })
      ),
      unlit: true
    });
    this.addBox(liftRoot, [1.25, 0.55, 0.04], [0, 1.8, 0.1], liftMat, 'lift-sign');

    // Hanging lamps.
    for (const x of [-3.5, 3.5]) {
      const lampRoot = new pc.Entity('pendant-lamp');
      lampRoot.setLocalPosition(x, 0, 0.6);
      this.world.addChild(lampRoot);
      this.addBox(lampRoot, [0.05, 1.65, 0.05], [0, 5.1, 0], standardMaterial([0.12, 0.1, 0.08], { gloss: 0.2 }), 'lamp-cord');
      this.addCylinder(lampRoot, [0.78, 0.3, 0.78], [0, 4.22, 0], standardMaterial([0.19, 0.17, 0.14], { gloss: 0.4 }), 'lamp-shade');
      this.addSphere(lampRoot, [0.25, 0.18, 0.25], [0, 4.05, 0], standardMaterial([1.0, 0.72, 0.4], {
        unlit: true,
        emissive: [1.0, 0.58, 0.26]
      }), 'lamp-bulb');
    }

    // A low filing cabinet near the left wall.
    this.addBox(this.world, [0.85, 1.8, 1.1], [-8.45, 0.9, 0.8], standardMaterial([0.13, 0.17, 0.18], { gloss: 0.25 }), 'filing-cabinet');
    for (let i = 0; i < 4; i++) {
      this.addBox(this.world, [0.7, 0.03, 0.04], [-8.45, 0.5 + i * 0.35, 1.36], standardMaterial([0.32, 0.3, 0.22], { gloss: 0.35 }), 'drawer-pull');
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Markers                                                                 */
  /* ---------------------------------------------------------------------- */

  buildMarkers() {
    HOTSPOTS.forEach((hotspot, index) => {
      const center = new pc.Vec3(...hotspot.center);
      const markerMat = standardMaterial(hotspot.id === 'safe' ? RED : AMBER, {
        unlit: true,
        gloss: 0.1,
        emissive: hotspot.id === 'safe' ? [0.9, 0.25, 0.18] : [0.9, 0.6, 0.28]
      });
      const marker = this.addSphere(
        this.world,
        [0.2, 0.2, 0.2],
        [
          center.x + hotspot.markerOffset[0],
          center.y + hotspot.markerOffset[1],
          center.z + hotspot.markerOffset[2]
        ],
        markerMat,
        `marker-${hotspot.id}`
      );
      this.hotspots.set(hotspot.id, {
        ...hotspot,
        center,
        index,
        marker,
        markerMat,
        collected: false
      });
    });
  }

  setCollected(id, collected) {
    const hotspot = this.hotspots.get(id);
    if (!hotspot || hotspot.collected === collected) return;
    hotspot.collected = collected;
    const baseColor = collected ? TEAL : id === 'safe' ? RED : AMBER;
    const emissive = collected ? [0.25, 0.8, 0.72] : id === 'safe' ? [0.9, 0.25, 0.18] : [0.9, 0.6, 0.28];
    hotspot.markerMat.diffuse = new pc.Color(baseColor[0], baseColor[1], baseColor[2]);
    hotspot.markerMat.emissive = new pc.Color(emissive[0], emissive[1], emissive[2]);
    hotspot.markerMat.update();
  }

  syncState(game) {
    for (const [id] of this.hotspots) this.setCollected(id, game.hasEvidence(id));
    this.setSafeUnlocked(game.safeUnlocked);
  }

  setSafeUnlocked(unlocked, immediate = false) {
    this.safeDoorTarget = unlocked ? -1.74 : 0;
    if (immediate || !unlocked) {
      this.safeAngle = this.safeDoorTarget;
      if (this.safePivot) this.safePivot.setLocalEulerAngles(0, this.safeAngle, 0);
    }
    if (this.safeLedMaterial) {
      this.safeLedMaterial.diffuse = unlocked ? new pc.Color(0.4, 0.82, 0.55) : new pc.Color(0.75, 0.22, 0.16);
      this.safeLedMaterial.emissive = unlocked ? new pc.Color(0.22, 0.65, 0.35) : new pc.Color(0.55, 0.1, 0.06);
      this.safeLedMaterial.update();
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Picking and projection                                                  */
  /* ---------------------------------------------------------------------- */

  pick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const near = this.camera.camera.screenToWorld(x, y, this.camera.camera.nearClip);
    const far = this.camera.camera.screenToWorld(x, y, this.camera.camera.farClip);
    const direction = new pc.Vec3(far.x - near.x, far.y - near.y, far.z - near.z).normalize();
    const ray = new pc.Ray(near, direction);

    let best = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const [id, hotspot] of this.hotspots) {
      const sphere = new pc.BoundingSphere(hotspot.center, hotspot.radius);
      if (!sphere.intersectsRay(ray)) continue;
      const distance = near.distance(hotspot.center);
      if (distance < bestDistance) {
        best = id;
        bestDistance = distance;
      }
    }
    return best;
  }

  getHotspotScreen(id) {
    const hotspot = this.hotspots.get(id);
    if (!hotspot) return { x: 0, y: 0, visible: false };
    const screen = this.camera.camera.worldToScreen(hotspot.center);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + screen.x,
      y: rect.top + screen.y,
      visible:
        screen.x >= -40 &&
        screen.x <= rect.width + 40 &&
        screen.y >= -40 &&
        screen.y <= rect.height + 40
    };
  }

  getInfo() {
    return {
      playcanvas: pc.version,
      deviceType: this.app.graphicsDevice.deviceType,
      entities: this.app.root.children.length,
      hotspots: [...this.hotspots.keys()],
      camera: { ...this.cameraState },
      autoOrbit: this.autoOrbit
    };
  }

  /* ---------------------------------------------------------------------- */
  /* Frame update                                                            */
  /* ---------------------------------------------------------------------- */

  update(dt) {
    this.time += dt;
    if (this.autoOrbit && !this.reducedMotion) {
      this.cameraState.yaw += dt * 0.07;
      this.applyCamera();
    }

    for (const hotspot of this.hotspots.values()) {
      const base = hotspot.collected ? 0.13 : 0.2;
      const pulse = 0.86 + 0.14 * Math.sin(this.time * 3.2 + hotspot.index * 0.9);
      hotspot.marker.setLocalScale(base * pulse, base * pulse, base * pulse);
    }

    if (this.safePivot) {
      const difference = this.safeDoorTarget - this.safeAngle;
      if (Math.abs(difference) > 0.002) {
        this.safeAngle += Math.sign(difference) * Math.min(Math.abs(difference), dt * 2.4);
        this.safePivot.setLocalEulerAngles(0, this.safeAngle, 0);
      }
    }
  }
}
