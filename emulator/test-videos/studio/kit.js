// Building blocks of the test clips: materials, furniture, people, streets.
// Everything is made here with code. Sizes are in metres.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 1;
export const reseed = (n) => { seed = n; };
export const rnd = (a = 1, b) => { // the same clip always looks the same
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  const r = seed / 4294967296;
  return b === undefined ? r * a : a + r * (b - a);
};
export const pick = (list) => list[Math.floor(rnd(list.length))];
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };

// ---- Materials ----
export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
const shade = (hex, k) => `#${new T.Color(hex).multiplyScalar(k).getHexString()}`;
function speckle(g, w, h, n, a, dark = true) {
  for (let i = 0; i < n; i += 1) { g.fillStyle = `rgba(${dark && rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd(a)})`; g.fillRect(rnd(w), rnd(h), rnd(1, 3), rnd(1, 3)); }
}
const tiled = (t, x, y) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); return t; };
export const wood = (color = '#a8743f', x = 1, y = 1, planks = 5) => mat('#ffffff', {
  roughness: 0.55,
  map: tiled(canvas(512, 512, (g, w, h) => {
    for (let p = 0; p < planks; p += 1) {
      const top = (p * h) / planks;
      g.fillStyle = shade(color, rnd(0.86, 1.1)); g.fillRect(0, top, w, h / planks);
      for (let i = 0; i < 34; i += 1) {
        g.strokeStyle = `rgba(50,25,5,${rnd(0.03, 0.13)})`; g.lineWidth = rnd(0.6, 2.4); g.beginPath();
        const y0 = top + rnd(h / planks); g.moveTo(0, y0); g.bezierCurveTo(w * 0.3, y0 + rnd(-7, 7), w * 0.6, y0 + rnd(-7, 7), w, y0); g.stroke();
      }
      if (planks > 1) { g.fillStyle = 'rgba(30,15,5,.45)'; g.fillRect(0, top, w, 2); g.fillRect(rnd(w), top, 2, h / planks); }
    }
  }), x, y),
});
export const plaster = (color, x = 2, y = 1) => mat('#ffffff', { roughness: 0.95, map: tiled(canvas(256, 256, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); speckle(g, w, h, 1600, 0.035); }), x, y) });
export const tiles = (color, line, x, y, n = 4) => mat('#ffffff', { roughness: 0.3, map: tiled(canvas(256, 256, (g, w, h) => {
  g.fillStyle = line; g.fillRect(0, 0, w, h); const s = w / n;
  for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) { g.fillStyle = shade(color, rnd(0.93, 1.05)); g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
  speckle(g, w, h, 500, 0.04);
}), x, y) });
export const brick = (color = '#a5583f', x = 4, y = 3) => mat('#ffffff', { roughness: 0.9, map: tiled(canvas(256, 256, (g, w, h) => {
  g.fillStyle = '#c9b9a6'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 12; r += 1) for (let c = -1; c < 5; c += 1) { g.fillStyle = shade(color, rnd(0.78, 1.12)); g.fillRect(c * 60 + (r % 2) * 30 + 2, (r * h) / 12 + 2, 56, h / 12 - 4); }
  speckle(g, w, h, 1500, 0.07);
}), x, y) });
export const paving = (color = '#b9b3a8', x = 8, y = 20) => mat('#ffffff', { roughness: 0.92, map: tiled(canvas(256, 256, (g, w, h) => {
  g.fillStyle = shade(color, 0.7); g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r += 1) for (let c = -1; c < 3; c += 1) { g.fillStyle = shade(color, rnd(0.88, 1.08)); g.fillRect(c * 128 + (r % 2) * 64 + 2, r * 64 + 2, 124, 60); }
  speckle(g, w, h, 2600, 0.09);
}), x, y) });
export const ground = (color, x = 10, y = 10, rough = 0.12) => mat('#ffffff', { roughness: 0.95, map: tiled(canvas(512, 512, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i += 1) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd(0.05)})`; g.beginPath(); g.ellipse(rnd(w), rnd(h), rnd(10, 70), rnd(10, 40), rnd(3), 0, 7); g.fill(); }
  speckle(g, w, h, 5000, rough);
}), x, y) });
export const fabric = (color, x = 3, y = 3) => mat('#ffffff', { roughness: 1, map: tiled(canvas(128, 128, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 128; i += 4) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(i, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, i, w, 2); }
  speckle(g, w, h, 500, 0.06);
}), x, y) });

// ---- Shapes ----
function solid(geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, typeof material === 'string' ? mat(material) : material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
export const box = (w, h, d, m, x, y, z, r = Math.min(w, h, d) * 0.12) => solid(r > 0.0005 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) * 0.49)) : new T.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (r1, r2, h, m, x, y, z, n = 28) => solid(new T.CylinderGeometry(r1, r2, h, n), m, x, y, z);
export const ball = (r, m, x, y, z, n = 28) => solid(new T.SphereGeometry(r, n, Math.ceil(n * 0.7)), m, x, y, z);
export const lathe = (points, m, x, y, z, n = 36) => solid(new T.LatheGeometry(points.map(([a, b]) => new T.Vector2(a, b)), n), m, x, y, z);
export const plane = (w, h, m, x, y, z) => solid(new T.PlaneGeometry(w, h), m, x, y, z);
export const group = (...parts) => { const g = new T.Group(); if (parts.length) g.add(...parts); return g; };
export const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };
export function floor(w, d, m, y = 0) { const p = plane(w, d, m, 0, y, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false; return p; }
/** A rounded stick from a to b. */
export function limb(a, b, r1, r2, m) {
  const from = new T.Vector3(...a); const to = new T.Vector3(...b); const length = from.distanceTo(to);
  const stick = cyl(r2, r1, length, m, 0, 0, 0, 18);
  const g = group(stick, ball(r1, m, 0, -length / 2, 0, 18), ball(r2, m, 0, length / 2, 0, 18));
  g.position.copy(from).add(to).multiplyScalar(0.5);
  g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize());
  return g;
}
let glowTexture;
/** Light that spills around a lamp, a window or the sun. */
export function glow(size, color, x, y, z, opacity = 0.6) {
  glowTexture ??= canvas(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(0.6, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTexture, color, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  s.position.set(x, y, z); s.scale.setScalar(size);
  return s;
}
export const text = (lines, { w = 512, h = 256, color = '#222', back = '#fff', size = 60, font = 'Georgia, serif', align = 'center', weight = 'bold', extra } = {}) => canvas(w, h, (g) => {
  g.fillStyle = back; g.fillRect(0, 0, w, h); extra?.(g, w, h);
  g.textAlign = align; g.textBaseline = 'middle';
  lines.forEach((line, i) => { const l = typeof line === 'string' ? { text: line } : line; g.fillStyle = l.color ?? color; g.font = `${l.weight ?? weight} ${l.size ?? size}px ${font}`; g.fillText(l.text, l.x ?? (align === 'center' ? w / 2 : 40), l.y ?? ((i + 0.5) * h) / lines.length); });
});

// ---- Things ----
export function cup(color = '#c93a2e', { r = 0.042, h = 0.095, coffee = true, label } = {}) {
  const m = mat(color, { roughness: 0.25 });
  const body = lathe([[0, 0], [r * 0.86, 0], [r * 0.95, h * 0.06], [r, h * 0.3], [r, h], [r * 0.9, h], [r * 0.88, h * 0.12], [0, h * 0.1]], m, 0, 0, 0);
  const handle = solid(new T.TorusGeometry(h * 0.29, r * 0.17, 14, 28), m, r * 1.12, h * 0.5, 0);
  const g = group(body, handle);
  if (coffee) { const c = cyl(r * 0.89, r * 0.89, 0.002, mat('#3b2114', { roughness: 0.15 }), 0, h * 0.84, 0); g.add(c); }
  if (label) { const s = solid(new T.CylinderGeometry(r * 1.005, r * 1.005, h * 0.5, 30, 1, true, -0.7, 1.4), mat('#fff', { map: label, roughness: 0.3 }), 0, h * 0.55, 0); g.add(s); }
  return g;
}
export function bottle(color = '#2f7d4a', { label = '#f3ead2', h = 0.3 } = {}) {
  const r = h * 0.125;
  const g = group(lathe([[0, 0], [r * 0.95, 0], [r, h * 0.03], [r, h * 0.56], [r * 0.85, h * 0.66], [r * 0.38, h * 0.78], [r * 0.36, h * 0.95], [r * 0.44, h * 0.955], [r * 0.44, h], [0, h]], new T.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1 }), 0, 0, 0));
  g.add(solid(new T.CylinderGeometry(r * 1.01, r * 1.01, h * 0.26, 30, 1, true), mat(label), 0, h * 0.33, 0), cyl(r * 0.46, r * 0.46, h * 0.05, '#c9a24a', 0, h * 1.0, 0));
  return g;
}
export function laptop(screenTexture) {
  const grey = mat('#b9bec6', { roughness: 0.35, metalness: 0.6 });
  const keys = canvas(512, 320, (g, w, h) => { g.fillStyle = '#aeb3bb'; g.fillRect(0, 0, w, h); g.fillStyle = '#24262b'; for (let r = 0; r < 5; r += 1) for (let c = 0; c < 13; c += 1) g.fillRect(24 + c * 36, 16 + r * 34, 31, 29); g.fillRect(150, 186, 210, 0); g.fillStyle = '#9ca1a9'; g.fillRect(170, 200, 172, 100); });
  const top = plane(0.33, 0.215, mat('#fff', { map: keys, roughness: 0.5 }), 0, 0.0145, 0); top.rotation.x = -Math.PI / 2;
  const screen = screenTexture ?? canvas(512, 320, (g, w, h) => { g.fillStyle = '#f4f6fa'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f6fde'; g.fillRect(0, 0, w, 34); g.fillStyle = '#c3cad6'; for (let i = 0; i < 11; i += 1) g.fillRect(150, 60 + i * 22, rnd(160, 330), 9); g.fillStyle = '#dfe5ee'; g.fillRect(0, 34, 120, h); });
  const lid = group(box(0.34, 0.225, 0.009, grey, 0, 0.1125, 0, 0.004), box(0.332, 0.217, 0.002, mat('#111', { roughness: 0.2 }), 0, 0.1125, 0.0045, 0.0004), plane(0.312, 0.195, new T.MeshBasicMaterial({ map: screen, color: '#d9dde4' }), 0, 0.114, 0.0062));
  lid.position.set(0, 0.012, -0.11); lid.rotation.x = -0.33;
  return group(box(0.34, 0.014, 0.23, grey, 0, 0.007, 0, 0.005), top, lid);
}
export function book(w = 0.15, h = 0.03, d = 0.21, color = '#7c3b45') { return group(box(w, h, d, mat(color, { roughness: 0.6 }), 0, h / 2, 0, 0.004), box(w * 0.97, h * 0.74, d * 0.98, '#efe8d6', w * 0.03, h / 2, 0, 0.001)); }
export function plant(size = 1, pot = '#c8704b', leaf = '#3f7f4a') {
  const g = group(lathe([[0, 0], [0.1, 0], [0.14, 0.2], [0.155, 0.2], [0.155, 0.235], [0.13, 0.235], [0.12, 0.2], [0, 0.2]], mat(pot, { roughness: 0.8 }), 0, 0, 0), cyl(0.12, 0.12, 0.01, '#3a2a1e', 0, 0.2, 0));
  const shape = new T.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(0.075, 0.14, 0, 0.36); shape.quadraticCurveTo(-0.075, 0.14, 0, 0);
  for (let i = 0; i < 24; i += 1) {
    const geo = new T.ShapeGeometry(shape, 10); const p = geo.attributes.position; const bend = rnd(1.5, 4);
    for (let k = 0; k < p.count; k += 1) { const y = p.getY(k); p.setZ(k, bend * y * y * 0.6 + Math.abs(p.getX(k)) * 0.5); }
    geo.computeVertexNormals();
    const l = solid(geo, mat(shade(leaf, rnd(0.75, 1.25)), { side: T.DoubleSide, roughness: 0.55 }), 0, 0.2, 0);
    l.rotation.set(rnd(0.1, 0.55), i * 2.4, 0, 'YXZ'); l.scale.setScalar(rnd(0.7, 1.25)); g.add(l);
  }
  g.scale.setScalar(size); return g;
}
export function chair(color = '#b98150', seat = '#7f8f6a') {
  const m = mat(color, { roughness: 0.5 }); const g = group(box(0.42, 0.05, 0.42, fabric(seat), 0, 0.46, 0, 0.02), box(0.4, 0.2, 0.03, m, 0, 0.82, -0.2, 0.012));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(limb([x * 0.19, 0, z * 0.2], [x * 0.18, z < 0 ? 0.92 : 0.45, z * 0.19], 0.015, 0.017, m));
  return g;
}
export function table(w = 1.2, d = 0.8, h = 0.74, m = wood('#b07c48', 1, 1, 4), legs = '#8d6238') {
  const g = group(box(w, 0.04, d, m, 0, h - 0.02, 0, 0.012));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.05, h - 0.04, 0.05, legs, x * (w / 2 - 0.06), (h - 0.04) / 2, z * (d / 2 - 0.06), 0.008));
  return g;
}
export const roundTable = (r = 0.45, h = 0.74, m = wood('#8a5a34', 1, 1, 1)) => group(cyl(r, r, 0.035, m, 0, h - 0.018, 0, 48), cyl(0.035, 0.035, h - 0.06, mat('#2b2b2e', { metalness: 0.7, roughness: 0.4 }), 0, h / 2, 0), cyl(0.24, 0.26, 0.03, mat('#2b2b2e', { metalness: 0.7, roughness: 0.4 }), 0, 0.015, 0, 36));
const COVERS = ['#8d3b3b', '#2f4b6e', '#d0a24c', '#4b6b4f', '#e4dac3', '#6d4a72', '#b85c38', '#30343d', '#8ba3a8', '#c7b7a0'];
export function bookcase(w = 1.6, h = 2.1, { d = 0.3, rows = 5, wood: m = '#6b4529', dark = 1, full = 0.9 } = {}) {
  const material = mat(m, { roughness: 0.6 }); const g = group(box(w, h, 0.02, material, 0, h / 2, -d / 2, 0), box(0.03, h, d, material, -w / 2, h / 2, 0, 0.004), box(0.03, h, d, material, w / 2, h / 2, 0, 0.004));
  const step = (h - 0.03) / rows;
  for (let r = 0; r <= rows; r += 1) g.add(box(w, 0.03, d, material, 0, r * step + 0.015, 0, 0.004));
  for (let r = 0; r < rows; r += 1) {
    let x = -w / 2 + 0.03;
    while (x < w / 2 - 0.09) {
      if (rnd() > full) { x += rnd(0.08, 0.2); continue; }
      const t = rnd(0.02, 0.055); const bh = step * rnd(0.55, 0.85);
      const b = box(t, bh, d * rnd(0.6, 0.78), mat(shade(pick(COVERS), rnd(0.7, 1.05) * dark), { roughness: 0.6 }), x + t / 2, r * step + 0.03 + bh / 2, 0.02, 0.003);
      if (rnd() < 0.08) b.rotation.z = -0.13;
      if (rnd() < 0.6) b.add(box(t * 1.02, bh * 0.05, 0.001, '#e8d9a8', 0, bh * 0.3, d * 0.37, 0));
      g.add(b); x += t + 0.003;
    }
  }
  return bake(g);
}
export function sofa(color = '#5f7f8c', w = 1.9) {
  const m = fabric(color); const g = group(box(w, 0.28, 0.85, m, 0, 0.22, 0, 0.06), box(w, 0.55, 0.22, m, 0, 0.55, -0.33, 0.09));
  for (const s of [-1, 1]) g.add(box(0.2, 0.46, 0.85, m, s * (w / 2 - 0.08), 0.36, 0, 0.08), box(w / 2 - 0.2, 0.15, 0.6, m, s * (w / 4 - 0.05), 0.43, 0.06, 0.06));
  const p = box(0.4, 0.4, 0.13, fabric('#d8a13f'), -w / 2 + 0.36, 0.67, -0.12, 0.06); p.rotation.set(-0.25, 0.25, 0.1); g.add(p); return g;
}
export function lamp(h = 1.6, color = '#ffd9a0', on = 1) {
  const g = group(cyl(0.14, 0.15, 0.03, '#33302c', 0, 0.015, 0), cyl(0.012, 0.012, h, '#33302c', 0, h / 2, 0), solid(new T.CylinderGeometry(0.13, 0.2, 0.26, 36, 1, true), new T.MeshStandardMaterial({ color: '#f0dcb8', emissive: color, emissiveIntensity: 0.75 * on, side: T.DoubleSide }), 0, h, 0));
  if (on) { const l = new T.PointLight(color, 5 * on, 7, 1.8); l.position.set(0, h, 0); g.add(l, glow(1.5, color, 0, h, 0, 0.28 * on)); }
  return g;
}
export function pendant(h, y, color = '#ffd9a0', shadeColor = '#2f4f4a', power = 4) {
  const l = new T.PointLight(color, power, 6, 1.7); l.position.set(0, y - 0.12, 0);
  return group(cyl(0.006, 0.006, h - y, '#222', 0, (h + y) / 2, 0), solid(new T.CylinderGeometry(0.05, 0.19, 0.17, 36, 1, true), mat(shadeColor, { side: T.DoubleSide, roughness: 0.4 }), 0, y, 0), solid(new T.SphereGeometry(0.05, 18, 12), new T.MeshBasicMaterial({ color: '#fff1d6' }), 0, y - 0.05, 0), l, glow(0.9, color, 0, y - 0.07, 0, 0.35));
}
/** A picture of the world outside, for windows. */
export const outside = (kind = 'day') => canvas(512, 512, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h); const c = { day: ['#9fd0f5', '#eaf6ff', '#7ea36a'], evening: ['#27365c', '#d98a5b', '#2b3340'], rain: ['#5d6b78', '#8f9ba5', '#46524b'], white: ['#ffffff', '#ffffff', '#f2f7ee'] }[kind];
  sky.addColorStop(0, c[0]); sky.addColorStop(0.65, c[1]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  if (kind === 'white') return;
  for (let i = 0; i < 9; i += 1) { const x = rnd(-20, w); const y = h * rnd(0.42, 0.62); g.fillStyle = shade(kind === 'day' ? '#c4b5a4' : '#3b4250', rnd(0.8, 1.15)); g.fillRect(x, y, rnd(50, 110), h); g.fillStyle = kind === 'day' ? 'rgba(80,100,120,.5)' : 'rgba(255,214,130,.8)'; for (let a = 0; a < 3; a += 1) for (let b = 0; b < 5; b += 1) if (rnd() < 0.65) g.fillRect(x + 10 + a * 17, y + 12 + b * 24, 8, 12); }
  g.fillStyle = c[2]; for (let i = 0; i < 26; i += 1) { g.beginPath(); g.arc(rnd(w), h * rnd(0.86, 1), rnd(24, 60), 0, 7); g.fill(); }
});
export function windowFrame(w = 1.4, h = 1.3, kind = 'day', bright = 1.2) {
  const m = mat('#f4f1ea', { roughness: 0.5 }); const view = plane(w, h, new T.MeshBasicMaterial({ map: outside(kind), toneMapped: false, fog: false }), 0, 0, -0.03); view.material.color.setScalar(bright); view.castShadow = false;
  const g = group(view, box(w + 0.12, 0.07, 0.1, m, 0, h / 2, 0), box(w + 0.2, 0.05, 0.2, m, 0, -h / 2, 0.05), box(0.04, h, 0.05, m, 0, 0, 0), box(w, 0.035, 0.05, m, 0, h * 0.12, 0));
  for (const s of [-1, 1]) g.add(box(0.07, h, 0.1, m, (s * w) / 2, 0, 0)); return g;
}
export function picture(w, h, kind = 0, frame = '#c39a55') {
  const art = canvas(512, Math.round((512 * h) / w), (g, W, H) => {
    const p = [['#23395b', '#e8a33d', '#f3e9d2', '#b8432f'], ['#37514a', '#d9c27a', '#8fb2a0', '#efe6d0'], ['#4a2e44', '#e2725b', '#f2c9a1', '#7b9fb0']][kind % 3];
    g.fillStyle = p[2]; g.fillRect(0, 0, W, H); const s = g.createLinearGradient(0, 0, 0, H * 0.7); s.addColorStop(0, p[0]); s.addColorStop(1, p[1]); g.fillStyle = s; g.fillRect(0, 0, W, H * 0.68);
    g.fillStyle = p[3]; g.beginPath(); g.arc(W * 0.68, H * 0.3, H * 0.12, 0, 7); g.fill();
    for (let k = 0; k < 4; k += 1) { g.fillStyle = shade(p[0], 0.5 + k * 0.25); g.beginPath(); g.moveTo(0, H); let y = H * (0.5 + k * 0.12); g.lineTo(0, y); for (let i = 0; i <= 14; i += 1) { y += rnd(-H * 0.06, H * 0.057); g.lineTo((i / 14) * W, Math.max(H * 0.36, y)); } g.lineTo(W, H); g.fill(); }
    for (let i = 0; i < 2600; i += 1) { g.strokeStyle = `rgba(${rnd() < 0.5 ? '255,240,210' : '20,20,40'},${rnd(0.16)})`; g.lineWidth = rnd(1, 3); const x = rnd(W); const y = rnd(H); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-14, 14), y + rnd(-5, 5)); g.stroke(); }
  });
  const m = mat(frame, { roughness: 0.35, metalness: 0.4 }); const f = 0.05;
  return group(plane(w, h, mat('#fff', { map: art, roughness: 0.7 }), 0, 0, 0.012), box(w + f * 2, f, 0.05, m, 0, h / 2 + f / 2, 0), box(w + f * 2, f, 0.05, m, 0, -h / 2 - f / 2, 0), box(f, h, 0.05, m, -w / 2 - f / 2, 0, 0), box(f, h, 0.05, m, w / 2 + f / 2, 0, 0));
}
export function wallClock(r = 0.16) {
  const face = canvas(256, 256, (g) => { g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.fillStyle = '#222'; for (let i = 0; i < 12; i += 1) { g.save(); g.rotate((i * Math.PI) / 6); g.fillRect(-4, -112, 8, i % 3 ? 14 : 26); g.restore(); } g.lineCap = 'round'; for (const [a, l, w] of [[5.1, 58, 11], [1.1, 88, 7]]) { g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * l, -Math.cos(a) * l); g.stroke(); } });
  const back = cyl(r, r, 0.04, '#2e3238', 0, 0, 0, 48); back.rotation.x = Math.PI / 2; const f = solid(new T.CircleGeometry(r * 0.9, 48), mat('#fff', { map: face }), 0, 0, 0.022); return group(back, f);
}
export function can(color, label) {
  const t = canvas(512, 256, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, h * 0.3, w, h * 0.4); g.fillStyle = color; g.font = 'bold 74px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [0, 0.5, 1]) g.fillText(label, w * x, h * 0.51); });
  const metal = mat('#c9ccd1', { metalness: 0.8, roughness: 0.3 }); return group(solid(new T.CylinderGeometry(0.037, 0.037, 0.1, 32, 1, true), mat('#fff', { map: t, roughness: 0.25, metalness: 0.2 }), 0, 0.055, 0), cyl(0.034, 0.037, 0.006, metal, 0, 0.108, 0), cyl(0.037, 0.034, 0.006, metal, 0, 0.003, 0));
}

// ---- People ----
// A person is built once and then moved like a puppet: hips and feet are placed,
// and the knees and elbows follow. Nothing in a pose is random in time: the same second always looks the same.
const SKIN = { light: '#e3a583', tan: '#c4865c', brown: '#8a5638', dark: '#5c3827' };
const V3 = (a) => new T.Vector3(...a);
const curve = (rows, sub) => { // a smooth line through rows of numbers
  const out = []; const get = (i) => rows[Math.max(0, Math.min(rows.length - 1, i))];
  for (let i = 0; i < rows.length - 1; i += 1) for (let s = 0; s < sub; s += 1) { const t = s / sub; out.push(rows[i].map((b, c) => { const a = get(i - 1)[c]; const d = get(i + 1)[c]; const e = get(i + 2)[c]; return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); })); }
  out.push(rows.at(-1)); return out;
};
const keyed = (list, x) => { let i = list.findIndex((k) => k[0] > x); if (i < 0) return list.at(-1)[1]; if (i === 0) return list[0][1]; const [a, b] = [list[i - 1], list[i]]; return mix(a[1], b[1], smooth((x - a[0]) / (b[0] - a[0]))); };
const round2 = (v, p) => Math.sign(v) * Math.abs(v) ** (2 / p);
function grid(nu, nv, place, { closed = false } = {}) { // a skin of nu x nv points; place(u, v) gives [x, y, z]
  const pos = []; const uv = []; const index = []; const row = nu + 1;
  for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) { pos.push(...place(i / nu, j / nv, i, j)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) { const a = j * row + i; index.push(a, a + 1, a + row + 1, a, a + row + 1, a + row); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  if (closed) { const n = g.attributes.normal; const v = new T.Vector3(); for (let j = 0; j <= nv; j += 1) { const a = j * row; const b = a + nu; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
  return g;
}
/** A body made of rings [height, half width, front, back]. Angle 0 is the front. */
function loft(rings, { n = 36, p = 2.2, sub = 4, from = -Math.PI, to = Math.PI } = {}) {
  const r = curve(rings, sub);
  return grid(n, r.length - 1, (u, v, i, j) => { const [y, w, f, b] = r[j]; const a = mix(from, to, u); const c = Math.cos(a); return [w * round2(Math.sin(a), p), y, (c > 0 ? f : b) * round2(c, p)]; }, { closed: from === -Math.PI && to === Math.PI });
}
const HEAD = curve([[-0.131, 0.01, 0.042, 0.03], [-0.127, 0.033, 0.069, 0.045], [-0.113, 0.0505, 0.0855, 0.058], [-0.086, 0.068, 0.0925, 0.071], [-0.055, 0.081, 0.095, 0.083], [-0.02, 0.09, 0.0965, 0.096], [0.015, 0.0945, 0.0955, 0.104], [0.05, 0.0955, 0.0975, 0.107], [0.085, 0.088, 0.0885, 0.099], [0.112, 0.068, 0.0665, 0.078], [0.128, 0.038, 0.036, 0.045], [0.133, 0.0005, 0.0005, 0.0005]], 6);
const ring = (table, y) => { if (y <= table[0][0]) return table[0]; const i = table.findIndex((r) => r[0] > y); if (i < 0) return table.at(-1); const [a, b] = [table[i - 1], table[i]]; const k = (y - a[0]) / (b[0] - a[0]); return a.map((x, c) => mix(x, b[c], k)); };
const face = (x, y) => { const [, w, f] = ring(HEAD, y); return f * Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** 2.2) ** (1 / 2.2); };
/** A layer on the head (hair or beard): from the top line down to the bottom line, `thick` above the skin. */
function shell(top, bottom, thick, { fall = -1, from = -Math.PI, to = Math.PI, na = 72, ns = 20, drop = 1.6 } = {}) {
  return grid(na, ns, (u, v) => {
    const a = mix(from, to, u); const s = (1 - v); const y0 = top(a); const y = y0 - (y0 - bottom(a)) * s ** drop; const [, w, f, b] = ring(HEAD, Math.max(y, fall)); const c = Math.cos(a);
    const q = [w * round2(Math.sin(a), 2.2), y, (c > 0 ? f : b) * round2(c, 2.2)]; const k = new T.Vector3(q[0] / 0.009, Math.max(0, y) / 0.0165, q[2] / 0.0105).normalize().multiplyScalar(thick(a, s)); if (y < fall) k.y = 0; return [q[0] + k.x, q[1] + k.y, q[2] + k.z];
  }, { closed: from === -Math.PI });
}
const strands = (color) => mat('#ffffff', { roughness: 0.62, side: T.DoubleSide, map: canvas(256, 128, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i += 1) { g.strokeStyle = rnd() < 0.55 ? `rgba(0,0,0,${rnd(0.04, 0.2)})` : `rgba(255,235,205,${rnd(0.03, 0.13)})`; g.lineWidth = rnd(0.7, 2.6); const x = rnd(w); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rnd(-5, 5), h * 0.3, x + rnd(-8, 8), h * 0.6, x + rnd(-7, 7), h); g.stroke(); } }) });
/** A tapered stick that starts at the origin and grows along +y; `belly` makes it fuller in the middle. */
function bone(length, r1, r2, m, belly = 0, n = 18) {
  const pts = []; for (let i = 0; i <= 6; i += 1) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); pts.push([Math.max(0.0001, Math.cos(a) * r1), Math.sin(a) * r1]); }
  for (let i = 1; i < 8; i += 1) { const k = i / 8; pts.push([mix(r1, r2, k) + belly * Math.sin(Math.PI * k ** 0.75), k * length]); }
  for (let i = 0; i <= 6; i += 1) { const a = (i / 6) * (Math.PI / 2); pts.push([Math.max(0.0001, Math.cos(a) * r2), length + Math.sin(a) * r2]); }
  return lathe(pts, m, 0, 0, 0, n);
}
const UP = new T.Vector3(0, 1, 0);
const span = (part, a, b) => { part.position.copy(a); part.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); };
/** Knee or elbow: the point between a and b, on the side of `pole`. Also returns the end that can be reached. */
function bend(a, b, l1, l2, pole) {
  const d = b.clone().sub(a); const far = Math.min(d.length(), (l1 + l2) * 0.9995); const n = d.normalize(); const k = (l1 * l1 - l2 * l2 + far * far) / (2 * far); const h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); const side = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
  return { mid: a.clone().addScaledVector(n, k).addScaledVector(side, h), end: a.clone().addScaledVector(n, far) };
}
/** One hand: the wrist is at the origin, the fingers grow along +y, the palm looks to +z. side 1 = left hand. */
function hand(skin, { side = 1, nails = true, sides = 10 } = {}) {
  const g = group(solid(loft([[-0.012, 0.022, 0.017, 0.017], [0.0, 0.0245, 0.0175, 0.0165], [0.02, 0.031, 0.018, 0.0145], [0.05, 0.0385, 0.0165, 0.0135], [0.075, 0.0395, 0.0135, 0.0125], [0.09, 0.037, 0.0095, 0.0095], [0.096, 0.028, 0.004, 0.004]], { n: 22, p: 2.6, sub: 3 }), skin));
  const nail = mat(new T.Color(skin.color).lerp(new T.Color('#ffd9cc'), 0.45), { roughness: 0.3 }); const fingers = [];
  const add = (x, y, z, lengths, r, parent = g) => { const joints = []; let p = group(); p.position.set(x, y, z); parent.add(p); lengths.forEach((l, i) => { const r0 = r * (1 - i * 0.07); p.add(bone(l, r0, r0 * 0.93, skin, 0, sides)); if (nails && i === lengths.length - 1) { const n = ball(r0 * 0.72, nail, 0, l * 0.98, -r0 * 0.42, 10); n.scale.set(0.95, 1.05, 0.6); p.add(n); } joints.push(p); if (i < lengths.length - 1) { const q = group(); q.position.y = l; p.add(q); p = q; } }); return joints; };
  [[-0.0292, 0.082, [0.041, 0.024, 0.017], 0.0092], [-0.0098, 0.087, [0.045, 0.027, 0.019], 0.0095], [0.0102, 0.085, [0.042, 0.025, 0.018], 0.0092], [0.0285, 0.076, [0.032, 0.02, 0.015], 0.0082]].forEach(([x, y, l, r]) => fingers.push(add(x * side, y, 0, l, r)));
  const base = ball(0.0165, skin, -side * 0.0245, 0.032, 0.006, 14); base.scale.set(0.95, 1.5, 0.9); g.add(base); const thumb = add(-side * 0.029, 0.034, 0.007, [0.036, 0.029], 0.0104);
  /** curl 0 = flat, 1 = holding a bar; or 'point'. */
  g.curl = (c, spread = 0.05) => { fingers.forEach((j, i) => { const k = c === 'point' ? (i === 0 ? 0.05 : 1.15) : c * (1 + i * 0.06) + 0.06; j[0].rotation.set(k * 1.15, 0, side * (i - 1.4) * -spread * (1 - Math.min(1, k) * 0.8)); j[1].rotation.x = k * 1.35; j[2].rotation.x = k * 0.8; }); const k = c === 'point' ? 0.9 : c; thumb[0].rotation.set(0.25 + k * 0.75, side * -0.5 * k, side * (0.56 - k * 0.12)); thumb[1].rotation.set(k * 0.45, 0, side * -(0.12 + k * 0.35)); return g; };
  return g.curl(0.3);
}
const EYE = { x: 0.0365, y: 0.014, r: 0.0198 }; const EYE_Z = face(EYE.x, EYE.y) - 0.0128; const MOUTH = -0.0655;
const UPPER = 0.275; const FORE = 0.248; const THIGH = 0.4; const CALF = 0.392; const ANKLE = 0.084; const DUTY = 0.58; const STEP = 0.245;
let people = 0;
/** look: skin, hair, style: short|long|bob|bun|pony|curly|bald, wear: sweater|shirt|jacket|hoodie|tee, shirt, jacket, trousers, shorts,
 *  build: man|woman, belly, glasses, beard, extras: scarf|backpack|bag|apron|badge|vest|cap|beanie|helmet|phones|lanyard, scale, sitting */
export function person(look = {}) {
  const { skin = 'light', hair = '#3a2417', style = 'short', wear = 'sweater', shirt = '#4f7ca8', jacket = '#4a5560', trousers = '#39414f', shorts = false, build = ['long', 'bob', 'bun', 'pony'].includes(style) ? 'woman' : 'man', belly = 0, glasses = false, beard = false, extras = [], shoes = '#2c2b2f', eyes: iris = '#4a3322', scale = 1, sitting = false, detail = 1 } = look;
  const id = (people += 1) * 7.31 + rnd(50); const has = (x) => extras.includes(x); const tone = new T.Color(SKIN[skin]); const shape = build === 'woman' ? 0.93 : 1; const seg = detail < 1 ? 20 : 34;
  const s = mat(SKIN[skin], { roughness: 0.58 }); const h = strands(hair); const c = fabric(shirt, 4, 4); const outer = wear === 'jacket' ? fabric(jacket, 5, 5) : c; const p = fabric(trousers, 3, 3); const rib = fabric(shade(wear === 'jacket' ? jacket : shirt, 0.82), 9, 2); const bare = wear === 'tee';
  const root = group(); const body = group(); const chest = group(); root.add(body); body.add(chest);
  // Trunk
  const w = build === 'woman'; const b = belly; const TRUNK = [[-0.115, 0.17 + b * 0.5, 0.13 + b, 0.126], [-0.07, 0.169 + b * 0.6, 0.122 + b, 0.123], [0.0, (w ? 0.157 : 0.158) + b * 0.7, 0.108 + b * 1.2, 0.108], [0.1, (w ? 0.135 : 0.15) + b * 0.7, 0.1 + b * 1.2, 0.092], [0.2, (w ? 0.139 : 0.158) + b * 0.4, 0.107 + b * 0.7, 0.096], [0.3, w ? 0.151 : 0.172, (w ? 0.126 : 0.118) + b * 0.2, 0.106], [0.38, w ? 0.164 : 0.187, w ? 0.115 : 0.114, 0.108], [0.43, w ? 0.165 : 0.189, 0.098, 0.102], [0.465, w ? 0.15 : 0.173, 0.083, 0.092], [0.495, w ? 0.118 : 0.134, 0.071, 0.081], [0.522, 0.084, 0.061, 0.07], [0.545, 0.063, 0.054, 0.061], [0.556, 0.056, 0.05, 0.055]];
  const grow = (k, more = 0) => TRUNK.map(([y, a, f, z]) => [y, a * k + more, f * k + more, z * k + more]); const table = curve(TRUNK, 6); const front = (y) => ring(table, y)[2];
  body.add(solid(loft([[-0.16, 0.03, 0.03, 0.03], [-0.15, 0.12, 0.075, 0.09], [-0.1, 0.152, 0.095, 0.107], [0.0, 0.147, 0.095, 0.1], [0.08, 0.12, 0.08, 0.08]], { n: seg, sub: 3 }), p));
  const trunk = solid(loft(TRUNK, { n: seg, p: 2.35 }), c); chest.add(trunk);
  const neck = bone(0.13, 0.049 * shape, 0.0455 * shape, s); neck.position.set(0, 0.51, -0.004); chest.add(neck);
  if (wear !== 'jacket') chest.add(solid(loft(grow(1.012).slice(0, 2).map((r, i) => [r[0] - 0.006 + i * 0.002, r[1], r[2], r[3]]), { n: seg, p: 2.35, sub: 2 }), rib));
  const torus = (r, t, m, y, z, tilt = 0.18, sq = 1) => { const o = solid(new T.TorusGeometry(r, t, 12, 34), m, 0, y, z); o.rotation.x = Math.PI / 2 + tilt; o.scale.y = sq; chest.add(o); return o; };
  if (wear === 'sweater' || bare || wear === 'hoodie') torus(0.0585, bare ? 0.007 : 0.012, rib, 0.55, -0.002, 0.2, 0.95);
  if (wear === 'hoodie') { torus(0.075, 0.03, c, 0.525, -0.03, -0.28, 0.9); for (const k of [-1, 1]) chest.add(limb([k * 0.022, 0.5, front(0.5) + 0.004], [k * 0.026, 0.38, front(0.38) + 0.006], 0.003, 0.003, '#f1ece0')); chest.add(solid(loft([[0.01, 0.1, 0.12 + b, 0], [0.1, 0.075, 0.117 + b, 0]], { n: 16, p: 2.35, from: -0.9, to: 0.9 }), rib)); }
  if (wear === 'shirt') { for (const k of [-1, 1]) { const f = box(0.062, 0.034, 0.008, c, k * 0.034, 0.545, 0.052, 0.003); f.rotation.set(-0.5, k * 0.55, k * -0.42); chest.add(f); } const strip = shade(shirt, 0.9); chest.add(solid(grid(1, 14, (u, v) => { const y = mix(-0.1, 0.51, v); return [(u - 0.5) * 0.026, y, front(y) + 0.0015]; }), strip)); for (let y = -0.04; y < 0.5; y += 0.09) chest.add(ball(0.0048, '#f7f3ea', 0, y, front(y) + 0.003, 8)); torus(0.0565, 0.009, c, 0.551, -0.004, 0.1); }
  if (wear === 'jacket') { outer.side = T.DoubleSide; const open = 0.42; const rings = [[-0.16, 0.172 + b * 0.5, 0.12 + b, 0.125], ...grow(1.03, 0.0055).slice(0, -1)]; chest.add(solid(loft(rings, { n: seg, p: 2.35, from: open, to: Math.PI * 2 - open }), outer)); for (const k of [-1, 1]) { const lap = curve([[-0.15, 0.062], [0.1, 0.06], [0.3, 0.058], [0.42, 0.075], [0.5, 0.055]], 4).map(([y, x]) => new T.Vector3(k * x, y, front(y) * 0.93 + 0.012 + b * 0.2)); chest.add(solid(new T.TubeGeometry(new T.CatmullRomCurve3(lap), 24, 0.007, 8), rib)); } torus(0.066, 0.017, rib, 0.535, -0.012, 0.32, 0.9); torus(0.0575, 0.008, c, 0.551, -0.002, 0.15); }
  if (has('scarf')) { const m = fabric(look.scarf ?? pick(['#b8433a', '#d9a441', '#3f6b8f', '#7a8f5a']), 5, 5); torus(0.066, 0.031, m, 0.563, 0.0, 0.12, 0.95); const e = box(0.075, 0.24, 0.026, m, 0.035, 0.42, front(0.42) + 0.022, 0.012); e.rotation.set(0.06, 0, 0.06); chest.add(e); }
  if (has('backpack')) { const m = fabric(look.pack ?? pick(['#37474f', '#8a4a3a', '#4d6b52', '#c28f3a']), 5, 5); chest.add(box(0.27, 0.38, 0.14, m, 0, 0.27, -0.185, 0.05), box(0.21, 0.16, 0.06, m, 0, 0.18, -0.255, 0.025)); for (const k of [-1, 1]) chest.add(solid(new T.TubeGeometry(new T.CatmullRomCurve3([[0.105, 0.44, -0.11], [0.11, 0.497, -0.02], [0.108, 0.43, 0.105], [0.118, 0.28, 0.126], [0.158, 0.17, 0.03], [0.13, 0.12, -0.11]].map(([x, y, z]) => V3([k * x * (w ? 0.95 : 1), y, z + (z > 0 ? 0.008 : 0)]))), 30, 0.014, 8), m)); }
  if (has('bag')) { const m = mat(look.bag ?? pick(['#6b4529', '#2c2f36', '#8a3f3a']), { roughness: 0.5 }); chest.add(solid(new T.TubeGeometry(new T.CatmullRomCurve3([[-0.1, 0.5, 0.0], [-0.03, 0.4, 0.125], [0.1, 0.2, 0.125], [0.19, -0.02, 0.04], [0.12, 0.2, -0.115], [-0.03, 0.42, -0.115], [-0.1, 0.5, 0]].map(V3)), 44, 0.008, 6), m)); body.add(box(0.075, 0.18, 0.24, m, 0.215, -0.1, 0.0, 0.025)); }
  if (has('apron')) { const m = fabric(look.apron ?? '#e8e2d2', 4, 4); m.side = T.DoubleSide; chest.add(solid(loft([[-0.32, 0.175, 0.128 + b, 0.1], [-0.115, 0.17, 0.12 + b, 0.1], [0.0, 0.164, 0.119 + b * 1.2, 0.1], [0.12, 0.154, 0.111 + b * 1.2, 0.1]], { n: 20, p: 2.35, from: -1.15, to: 1.15 }), m), solid(loft([[0.1, 0.158, 0.112 + b * 1.2, 0.1], [0.24, 0.165, 0.124, 0.1], [0.36, 0.165, 0.13, 0.1]], { n: 14, p: 2.35, from: -0.62, to: 0.62 }), m), limb([0.092, 0.36, 0.112], [0.062, 0.525, 0.03], 0.005, 0.005, m), limb([-0.092, 0.36, 0.112], [-0.062, 0.525, 0.03], 0.005, 0.005, m)); }
  if (has('vest')) { const m = mat('#e8f04a', { roughness: 0.6, side: T.DoubleSide }); chest.add(solid(loft(grow(1.035, 0.004).slice(0, 10), { n: seg, p: 2.35 }), m)); for (const y of [0.05, 0.2]) chest.add(solid(loft(grow(1.045, 0.006).slice(0, 10).map((r, i, a) => { const q = ring(curve(a, 4), y + i * 0.005); return [y + i * 0.005, q[1], q[2], q[3]]; }), { n: seg, p: 2.35, sub: 1 }), mat('#d9dde0', { roughness: 0.3, metalness: 0.3 }))); }
  if (has('badge')) chest.add(box(0.055, 0.02, 0.005, mat('#e6c35a', { metalness: 0.6, roughness: 0.3 }), 0.085, 0.385, front(0.385) * 0.93 + 0.004, 0.002), box(0.02, 0.2, 0.004, '#12203a', 0, 0.42, front(0.42) + 0.006, 0.002));
  if (has('lanyard')) { for (const k of [-1, 1]) chest.add(limb([k * 0.055, 0.53, 0.045], [0, 0.29, front(0.29) + 0.008], 0.0035, 0.0035, '#b8433a')); chest.add(box(0.06, 0.08, 0.004, '#f7f4ec', 0, 0.245, front(0.24) + 0.01, 0.004), box(0.04, 0.03, 0.002, '#4f7ca8', 0, 0.255, front(0.24) + 0.013, 0)); }
  // Head
  const head = group(); const top = group(head); top.position.set(0, 0.615, 0.0); head.position.set(0, 0.112, 0.012); chest.add(top); if (w) head.scale.set(0.97, 0.98, 0.98);
  const paint = canvas(512, 256, (g, W, H) => {
    g.fillStyle = SKIN[skin]; g.fillRect(0, 0, W, H); const spot = (a, y, r, col, sq = 1) => { g.save(); g.translate(W * (0.5 + a / (Math.PI * 2)), H * (1 - (y + 0.131) / 0.264)); g.scale(1, sq); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
    for (const k of [-1, 1]) { spot(k * 0.56, -0.026, 40, skin === 'dark' || skin === 'brown' ? 'rgba(170,60,40,.2)' : 'rgba(222,84,70,.33)'); spot(k * 0.4, 0.016, 32, 'rgba(95,40,30,.17)', 0.8); } spot(0, -0.02, 18, 'rgba(210,80,60,.16)'); if (look.stubble) { spot(0, -0.1, 110, 'rgba(40,30,28,.3)', 0.42); }
  });
  const skull = solid(loft([[-0.131, 0.01, 0.042, 0.03], [-0.127, 0.033, 0.069, 0.045], [-0.113, 0.0505, 0.0855, 0.058], [-0.086, 0.068, 0.0925, 0.071], [-0.055, 0.081, 0.095, 0.083], [-0.02, 0.09, 0.0965, 0.096], [0.015, 0.0945, 0.0955, 0.104], [0.05, 0.0955, 0.0975, 0.107], [0.085, 0.088, 0.0885, 0.099], [0.112, 0.068, 0.0665, 0.078], [0.128, 0.038, 0.036, 0.045], [0.133, 0.0005, 0.0005, 0.0005]], { n: detail < 1 ? 28 : 48, sub: 5 }), mat('#ffffff', { map: paint, roughness: 0.58 })); { const q = skull.geometry.attributes; for (let i = 0; i < q.uv.count; i += 1) q.uv.setY(i, (q.position.getY(i) + 0.131) / 0.264); } head.add(skull);
  const jaw = []; const talkers = (o) => { const q = o.geometry.attributes.position; const d = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i += 1) { const k = smooth((MOUTH + 0.012 - q.getY(i)) / 0.035) * smooth((q.getZ(i) + 0.01) / 0.05); d[i * 3 + 1] = -0.0125 * k; d[i * 3 + 2] = -0.003 * k; } o.geometry.morphAttributes.position = [new T.Float32BufferAttribute(d, 3)]; o.geometry.morphTargetsRelative = true; o.updateMorphTargets(); jaw.push(o); }; talkers(skull);
  const nose = group(limb([0, 0.016, face(0, 0.016) - 0.006], [0, -0.021, 0.1015], 0.0072, 0.0118, s), ball(0.0138, s, 0, -0.0235, 0.1035, 20)); for (const k of [-1, 1]) nose.add(ball(0.0088, s, k * 0.0115, -0.0272, 0.0975, 14)); if (w) nose.scale.set(0.86, 0.96, 0.985); head.add(nose);
  const eyes = []; const lids = []; const under = []; const brows = []; const lidSkin = mat(tone.clone().multiplyScalar(0.94), { roughness: 0.6 }); const black = mat('#17110f', { roughness: 0.4 });
  for (const k of [-1, 1]) {
    const ear = ball(0.0255, s, k * 0.0955, -0.004, -0.01, 18); ear.scale.set(0.42, 1.18, 0.78); ear.rotation.set(0.12, k * 0.25, k * -0.1); const inner = ball(0.0165, mat(tone.clone().multiplyScalar(0.72)), k * 0.1035, -0.002, -0.006, 12); inner.scale.set(0.35, 1.1, 0.7); inner.rotation.copy(ear.rotation); if (!['long', 'bob'].includes(style)) head.add(ear, inner);
    const eye = group(); eye.position.set(k * EYE.x, EYE.y, EYE_Z); const cap = (r, a, m) => { const o = new T.Mesh(new T.SphereGeometry(r, 26, 10, 0, Math.PI * 2, 0, a), m); o.rotation.x = Math.PI / 2; return o; };
    eye.add(ball(EYE.r, mat('#f6f2ec', { roughness: 0.18 }), 0, 0, 0, 24)); const look2 = group(cap(EYE.r * 1.012, 0.6, mat(iris, { roughness: 0.25 })), cap(EYE.r * 1.024, 0.53, mat(shade(iris, 1.5), { roughness: 0.2 })), cap(EYE.r * 1.034, 0.31, new T.MeshBasicMaterial({ color: '#0b0706' }))); eye.add(look2); const shine = ball(0.0031, new T.MeshBasicMaterial({ color: '#ffffff' }), 0.0045, 0.0058, EYE.r * 1.0, 8); eye.add(shine); eyes.push(look2);
    const lid = group(solid(new T.SphereGeometry(EYE.r * 1.075, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidSkin)); const lash = solid(new T.TorusGeometry(EYE.r * 1.075, w ? 0.0017 : 0.0012, 6, 24, Math.PI), black); lash.rotation.x = Math.PI / 2; lid.add(lash); if (w) { const tip = ball(0.0024, black, k * EYE.r * 1.02, 0.0015, EYE.r * 0.42, 8); tip.scale.set(1.8, 0.7, 0.7); lid.add(tip); }
    const low = solid(new T.SphereGeometry(EYE.r * 1.05, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidSkin); eye.add(lid, low); lids.push(lid); under.push(low); head.add(eye);
    const brow = group(solid(new T.TubeGeometry(new T.CatmullRomCurve3([[-0.0165, -0.002], [-0.006, 0.0022], [0.006, 0.0022], [0.0175, -0.0028]].map(([x, y]) => { const X = k * EYE.x * 1.02 + k * x; const Y = 0.0475 + y; return new T.Vector3(k * x, y, face(X, Y) + 0.0015); })), 14, w ? 0.0026 : 0.0038, 8), h)); brow.position.set(k * EYE.x * 1.02, 0.0475, 0); head.add(brow); brows.push(brow);
  }
  // The mouth is one skin that is drawn again for every sound
  const lip = mat(tone.clone().lerp(new T.Color(w ? '#b03a3f' : '#a8463e'), w ? 0.5 : 0.34), { roughness: 0.42 }); const NL = 18; const flat = () => new T.BufferGeometry(); const tube = grid(NL, 6, () => [0, 0, 0]); const lips = [0, 1].map(() => { const o = solid(tube.clone(), lip); o.frustumCulled = false; o.castShadow = false; head.add(o); return o; });
  const hole = solid(grid(NL, 3, () => [0, 0, 0]), mat('#3b1012', { roughness: 0.8 })); const teeth = solid(grid(NL, 1, () => [0, 0, 0]), mat('#fbf8f2', { roughness: 0.25 })); const tongue = solid(grid(NL, 1, () => [0, 0, 0]), mat('#b2504f', { roughness: 0.5 })); for (const o of [hole, teeth, tongue]) { o.frustumCulled = false; o.castShadow = false; head.add(o); }
  function mouth(open, smile, wide) {
    const W = 0.0245 * (1 + smile * 0.2 - open * 0.12 + wide * 0.16); const line = (u, low) => { const x = (u * 2 - 1); const y = MOUTH + smile * 0.0085 * x * x - smile * 0.0026 + (low ? -(0.0008 + open * 0.0205) * Math.max(0, 1 - Math.abs(x) ** 2.4) : open * 0.0035 * (1 - x * x) + 0.0011 * Math.exp(-((Math.abs(x) - 0.28) ** 2) * 22)); return [x * W, y]; };
    lips.forEach((o, low) => { const q = o.geometry.attributes.position; for (let i = 0; i <= NL; i += 1) { const u = i / NL; const [x, y] = line(u, low); const z = face(x, y) + 0.0008; const r = (low ? 0.0037 : 0.0031) * (0.25 + 0.75 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 4))) * (w ? 1.12 : 0.95); for (let j = 0; j <= 6; j += 1) { const a = (j / 6) * Math.PI * 2; q.setXYZ(j * (NL + 1) + i, x, y - Math.cos(a) * r, z + Math.sin(a) * r * 0.95); } } q.needsUpdate = true; o.geometry.computeVertexNormals(); });
    const fill = (o, rows, up, down, dz) => { o.visible = open > 0.03; if (!o.visible) return; const q = o.geometry.attributes.position; for (let j = 0; j <= rows; j += 1) for (let i = 0; i <= NL; i += 1) { const u = i / NL; const [x, a] = line(u, 1); const [, b] = line(u, 0); const y = mix(down(a, b, u), up(a, b, u), j / rows); q.setXYZ(j * (NL + 1) + i, x, y, face(x, y) + dz); } q.needsUpdate = true; o.geometry.computeVertexNormals(); };
    fill(hole, 3, (a, z) => z, (a) => a, 0.0006); fill(teeth, 1, (a, z) => z, (a, z) => Math.max(a, z - 0.0058), 0.0012); fill(tongue, 1, (a, z, u) => Math.min(z, a + 0.006 * open * (1 - (u * 2 - 1) ** 2)), (a) => a, 0.001); jaw.forEach((o) => { o.morphTargetInfluences[0] = open; });
  }
  // Hair
  const crown = () => 0.1335; const wave = (a, k) => Math.sin(a * 13 + id) * 0.4 + Math.sin(a * 29 + id * 3) * 0.25 + Math.sin(a * 5 + k * 5 + id) * 0.35; const edge = (k) => 0.2 + 0.8 * smooth((1 - k) / 0.16); const line = (keys, off = 0) => (a) => keyed(keys, Math.abs(a - off)); const covered = has('cap') || has('beanie') || has('helmet');
  const SHORT = [[0, 0.083], [0.55, 0.078], [0.85, 0.055], [1.12, 0.03], [1.27, -0.012], [1.42, 0.026], [1.8, 0.03], [2.05, -0.03], [2.5, -0.066], [3.15, -0.072]]; const TIGHT = [[0, 0.084], [0.6, 0.074], [1.0, 0.045], [1.3, 0.012], [1.8, 0.01], [2.1, -0.045], [3.15, -0.062]];
  const LONG = [[0.1, 0.088], [0.5, 0.074], [0.86, 0.03], [1.02, -0.055], [1.2, -0.165], [2.2, -0.205], [3.15, -0.225]]; const BOB = [[0.1, 0.088], [0.5, 0.072], [0.88, 0.025], [1.05, -0.05], [1.22, -0.105], [3.15, -0.118]];
  if (style === 'short') head.add(solid(shell(crown, line(SHORT), (a, k) => edge(k) * (0.0095 + smooth(k / 0.45) * ((covered ? 0 : 0.016 * smooth(1.35 - Math.abs(a)) * (1 + 0.45 * Math.sin(a * 2 + 0.7))) + 0.0028 * wave(a, k)) + (covered ? 0 : 0.009 * (1 - k * k)))), h));
  if (style === 'curly') { head.add(solid(shell(crown, line(SHORT), (a, k) => edge(k) * 0.014), h)); const small = new T.IcosahedronGeometry(1, 2); const n = covered ? 0 : detail < 1 ? 70 : 150; const curls = new T.InstancedMesh(small, h, n); const m4 = new T.Matrix4(); for (let i = 0; i < n; i += 1) { const y0 = 1 - (i + 0.5) / n * 1.32; const a = ((i * 2.39996 + Math.PI) % (Math.PI * 2)) - Math.PI; const low = line(SHORT)(a) + 0.012; const y = Math.max(low, 0.133 * y0); const [, wx, f, z] = ring(HEAD, y); const r = rnd(0.0165, 0.024) * (y > 0.1 ? 1.1 : 1); const co = Math.cos(a); m4.compose(new T.Vector3(wx * Math.sin(a) * 1.12, y * 1.1 + 0.006, (co > 0 ? f : z) * co * 1.1), new T.Quaternion(), new T.Vector3(r, r, r)); curls.setMatrixAt(i, m4); } curls.castShadow = curls.receiveShadow = true; curls.frustumCulled = false; head.add(curls); }
  if (style === 'long' || style === 'bob') { const long = style === 'long'; head.add(solid(shell(crown, (a) => line(long ? LONG : BOB, 0.12)(a) + (Math.abs(a) > 1 ? 0.007 * wave(a, 1) : 0), (a, k) => { const y = 1 - k; return 0.009 + 0.0125 * smooth((1 - Math.abs(Math.abs(a) - 1.5) / 1.7)) + 0.0055 * wave(a, k) * smooth(k / 0.5) - 0.016 * smooth((k - 0.86) / 0.14) + (long ? 0.02 * Math.sin(k * 2.4) * smooth((Math.abs(a) - 0.95) / 0.6) : 0.016 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * smooth((Math.abs(a) - 0.9) / 0.5)) - 0.004 * Math.exp(-((a - 0.12) ** 2) * 60) * y; }, { fall: 0.0, na: 96, ns: 30, drop: 1.25 }), h)); }
  if (style === 'bun' || style === 'pony') head.add(solid(shell(crown, line(TIGHT, style === 'bun' ? 0 : 0.1), (a, k) => edge(k) * (0.0085 + 0.0035 * smooth(1.2 - Math.abs(a)) + 0.0014 * wave(a, k))), h));
  if (style === 'bun' && !covered) { const o = ball(0.046, h, 0, 0.128, -0.072, 24); o.scale.set(1.08, 0.86, 1); head.add(o, torusAt(0.028, 0.008, h, 0, 0.1, -0.055, 0.9)); }
  if (style === 'pony') head.add(torusAt(0.017, 0.0075, mat(shirt), 0, 0.035, -0.118, 1.9), solid(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.036, -0.11], [0, 0.04, -0.15], [0.006, -0.02, -0.17], [0.004, -0.1, -0.155], [0, -0.17, -0.14]].map(V3)), 24, 0.021, 12), h), ball(0.0205, h, 0, -0.17, -0.14, 12));
  if (beard) { const o = solid(shell(line([[0, -0.0845], [0.27, -0.083], [0.4, -0.06], [0.62, -0.045], [1.05, -0.03], [1.3, 0.0], [1.5, 0.012], [1.62, 0.0]]), () => -0.13, (a, k) => 0.0012 + 0.0085 * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.8)) * smooth((1.62 - Math.abs(a)) / 0.35), { from: -1.62, to: 1.62, na: 54, ns: 12, drop: 1 }), h); o.renderOrder = 1; head.add(o); talkers(o); for (const k of [-1, 1]) head.add(solid(new T.TubeGeometry(new T.CatmullRomCurve3([[0.002, -0.0505], [0.014, -0.052], [0.026, -0.0605], [0.032, -0.073]].map(([x, y]) => new T.Vector3(k * x, y, face(x, y) + 0.002))), 12, 0.0046, 8), h)); }
  if (glasses) { const m = mat(look.frame ?? '#22262b', { roughness: 0.3 }); for (const k of [-1, 1]) { const r = solid(new T.TorusGeometry(0.0262, 0.0023, 10, 36), m, k * 0.0372, 0.0125, 0.108); r.rotation.y = k * 0.16; r.scale.set(1.06, 0.92, 1); const lens = new T.Mesh(new T.CircleGeometry(0.0255, 28), new T.MeshStandardMaterial({ color: '#dfeef5', transparent: true, opacity: 0.09, roughness: 0.05, depthWrite: false })); lens.position.copy(r.position); lens.rotation.copy(r.rotation); head.add(r, lens, limb([k * 0.064, 0.016, 0.103], [k * 0.0985, 0.011, 0.0], 0.0021, 0.0021, m)); } head.add(solid(new T.TubeGeometry(new T.QuadraticBezierCurve3(V3([-0.0105, 0.0165, 0.1105]), V3([0, 0.0225, 0.113]), V3([0.0105, 0.0165, 0.1105])), 10, 0.002, 8), m)); }
  if (has('phones')) { const m = mat('#23262c', { roughness: 0.4 }); const o = solid(new T.TorusGeometry(0.119, 0.008, 10, 40, Math.PI), m, 0, 0.022, -0.008); o.scale.y = 1.14; head.add(o); for (const k of [-1, 1]) { const e = cyl(0.033, 0.033, 0.03, m, k * 0.114, -0.004, -0.008, 24); e.rotation.z = Math.PI / 2; head.add(e); } }
  const HAT = (y0, thick, rough = 0.8, m) => solid(shell(() => 0.1335, () => y0, () => thick, { drop: 1.5 }), m);
  if (has('beanie')) { const m = fabric(look.hat ?? pick(['#b8433a', '#3f6b8f', '#d9a441', '#4d6b52']), 6, 6); m.side = T.DoubleSide; head.add(HAT(0.03, 0.02, 1, m)); const r = solid(loft([[0.028, 0.115, 0.118, 0.128], [0.05, 0.119, 0.121, 0.131], [0.072, 0.116, 0.116, 0.127]], { n: 34, sub: 3 }), m); head.add(r, ball(0.027, fabric('#f1ece0'), 0, 0.168, 0, 16)); }
  if (has('cap')) { const m = mat(look.hat ?? '#1d2f52', { roughness: 0.7, side: T.DoubleSide }); head.add(solid(loft([[0.052, 0.107, 0.11, 0.12], [0.075, 0.11, 0.113, 0.123], [0.1, 0.126, 0.132, 0.138], [0.125, 0.126, 0.132, 0.138], [0.14, 0.09, 0.09, 0.1], [0.143, 0.001, 0.001, 0.001]], { n: 38, p: 2.05 }), m), solid(loft([[0.05, 0.1085, 0.1115, 0.1215], [0.072, 0.112, 0.115, 0.125]], { n: 38, p: 2.05 }), mat('#0f1a30')), solid(grid(20, 4, (u, v) => { const a = mix(-1.0, 1.0, u); const o = v * 0.05 * Math.cos(a * 1.35); return [Math.sin(a) * (0.109 + o * 0.4), 0.052 - v * 0.018, Math.cos(a) * 0.11 + o]; }), mat('#0c0f16', { roughness: 0.25, side: T.DoubleSide })), box(0.026, 0.026, 0.006, mat('#e6c35a', { metalness: 0.6, roughness: 0.3 }), 0, 0.088, 0.123, 0.004)); }
  if (has('helmet')) { const m = mat(look.hat ?? '#f0c22c', { roughness: 0.32, side: T.DoubleSide }); head.add(HAT(0.052, 0.024, 0.3, m), solid(loft([[0.046, 0.125, 0.14, 0.133], [0.052, 0.13, 0.152, 0.137], [0.058, 0.118, 0.122, 0.13]], { n: 38, sub: 3 }), m), box(0.03, 0.02, 0.24, m, 0, 0.156, -0.004, 0.009)); }
  // Arms and legs. k = 1 is the person's left side.
  const cloth = (r) => r; const LIMBS = [-1, 1].map((k) => {
    const upper = group(bone(UPPER, cloth(0.054) * shape, 0.0405 * shape, bare ? s : outer, 0.003)); if (bare) { const sleeve = solid(new T.CylinderGeometry(0.0565 * shape, 0.0565 * shape, 0.15, 22, 1, true), mat('#fff'), 0, 0.055, 0); sleeve.material = c.clone(); sleeve.material.side = T.DoubleSide; upper.add(ball(0.0565 * shape, c, 0, -0.02, 0, 18), sleeve); }
    const lower = group(bone(FORE - 0.012, 0.0405 * shape, bare ? 0.024 : 0.0315 * shape, bare ? s : outer, bare ? 0.003 : 0.0015)); if (!bare) lower.add(cyl(0.0325, 0.0325, 0.036, rib, 0, FORE - 0.022, 0, 20)); const fist = hand(s, { side: k, nails: detail >= 1, sides: detail < 1 ? 6 : 9 }); chest.add(upper, lower, fist);
    const leg = shorts ? s : p; const thigh = group(bone(THIGH, 0.076, 0.056, leg, 0.008)); if (shorts) { const m = p.clone(); m.side = T.DoubleSide; thigh.add(solid(new T.CylinderGeometry(0.08, 0.094, 0.31, 24, 1, true), m, 0, 0.15, 0)); } const calf = group(bone(CALF - 0.02, 0.0555, shorts ? 0.034 : 0.044, leg, shorts ? 0.007 : 0.003)); calf.add(shorts ? cyl(0.036, 0.038, 0.1, '#f1ede4', 0, CALF - 0.045, 0, 20) : cyl(0.0465, 0.049, 0.05, p, 0, CALF - 0.035, 0, 22));
    const shoe = group(solid(loft([[-0.07, 0.006, 0.006, 0.006], [-0.064, 0.027, 0.03, 0.03], [-0.04, 0.036, 0.033, 0.055], [0, 0.038, 0.033, 0.064], [0.04, 0.041, 0.033, 0.045], [0.09, 0.0455, 0.033, 0.027], [0.14, 0.042, 0.033, 0.017], [0.172, 0.028, 0.03, 0.009], [0.182, 0.006, 0.012, 0.004]], { n: 20, p: 2.6, sub: 3 }), mat(shoes, { roughness: 0.55 })), solid(loft([[-0.073, 0.008, 0.036, -0.02], [-0.066, 0.029, 0.036, -0.02], [-0.03, 0.038, 0.036, -0.02], [0.04, 0.043, 0.036, -0.02], [0.095, 0.0475, 0.036, -0.02], [0.145, 0.0435, 0.036, -0.02], [0.176, 0.029, 0.036, -0.02], [0.186, 0.008, 0.036, -0.02]], { n: 20, p: 3.2, sub: 3 }), mat(look.sole ?? (shorts ? '#f4f2ec' : '#57504a'))));
    shoe.children.forEach((o) => { o.rotation.x = Math.PI / 2; o.position.y = -0.047; }); root.add(thigh, calf, shoe);
    return { k, upper, lower, fist, thigh, calf, shoe, w: null, f: null, n: null, c: 0.4, pole: null };
  });
  root.hands = { right: LIMBS[0].fist, left: LIMBS[1].fist }; root.head = head; root.scale.setScalar(scale);
  /** Puts something in a hand, upright: a cup, a bottle, a telephone. */
  root.hold = (o, k = -1, y = 0) => { const f = LIMBS[k < 0 ? 0 : 1].fist; const g = group(o); o.position.y += y; g.rotation.z = (k * Math.PI) / 2; g.position.set(0, 0.068, 0.045); f.add(g); root.holds = k; return root; };

  // ---- Life: slow noise, blinks, glances, nods, gestures ----
  const chance = (a, b2) => { const x = Math.sin(a * 127.1 + b2 * 311.7 + id * 74.7) * 43758.5453; return x - Math.floor(x); };
  const noise = (t, ch) => { const i = Math.floor(t); return mix(chance(i, ch), chance(i + 1, ch), smooth(t - i)) * 2 - 1; };
  const lists = {}; const slot = (t, ch, lo, hi) => { const l = (lists[ch] ??= [-chance(0, ch) * hi]); while (l.at(-1) <= t) l.push(l.at(-1) + mix(lo, hi, chance(l.length, ch + 50))); let i = l.length - 2; while (i > 0 && l[i] > t) i -= 1; return { i, x: t - l[i], n: l[i + 1] - l[i] }; };
  const P = (x, y, z, f, n, curl, pole = [0.75, -0.55, -0.75]) => ({ at: [x, y, z], f, n, c: curl, pole });
  const G = { // where the wrist is, where the fingers go, where the palm looks, how much the fingers bend
    side: P(0.232, -0.05, 0.05, [-0.03, -1, 0.16], [-1, 0, -0.35], 0.42, [0.45, 0, -1]), open: P(0.2, 0.2, 0.27, [0.35, 0.2, 1], [-0.45, 0.85, -0.1], 0.2), beat: P(0.13, 0.24, 0.29, [-0.22, 0.3, 1], [-1, 0.15, 0], 0.3), heart: P(0.075, 0.31, 0.175, [-1, 0.35, 0.1], [0, 0, -1], 0.18, [1, -0.5, 0.1]), pinch: P(0.2, 0.36, 0.25, [-0.15, 1, 0.5], [-0.55, -0.25, 0.8], 0.62), sweep: P(0.33, 0.24, 0.22, [0.7, 0.25, 0.75], [-0.35, 0.8, 0.35], 0.14), low: P(0.115, 0.075, 0.215, [-0.85, -0.1, 0.4], [0, 0.1, -1], 0.45, [1, -0.4, -0.3]), clasp: P(0.066, 0.035, 0.205, [-0.8, -0.45, 0.35], [-0.1, 0, -1], 0.4, [1, -0.3, -0.4]), hip: P(0.176, 0.045, 0.02, [-0.35, -0.45, 0.8], [-1, 0, -0.2], 0.35, [1, 0.1, -0.7]), pocket: P(0.176, -0.055, 0.075, [-0.05, -1, 0.1], [-1, 0, -0.2], 0.3, [0.8, 0, -1]), hold: P(0.13, 0.2, 0.27, [-0.42, 0.05, 1], [-1, 0, -0.35], 0.72), phone: P(0.085, 0.3, 0.27, [-0.4, 0.75, 0.5], [-0.6, 0.35, -0.75], 0.62), cross: P(0.05, 0.215, 0.18, [-1, 0.15, 0.12], [0, 0, -1], 0.3, [1, -0.45, 0.3]), point: P(0.4, 0.37, 0.24, [0.85, 0.12, 0.35], [0, -0.4, 0.9], 'point', [0.4, -1, -0.2]), stop: P(0.165, 0.42, 0.27, [0.06, 1, 0.12], [-0.12, -0.08, 1], 0.03, [0.8, -0.9, -0.1]), dance: P(0.17, 0.18, 0.25, [-0.2, 0.45, 1], [-1, -0.2, 0], 0.85), lap: P(0.085, 0.125, 0.25, [-0.6, -0.1, 0.9], [0, -1, 0], 0.22, [1, -0.6, -0.4]), fold: P(0.1, 0.3, 0.34, [-0.86, 0.02, 0.52], [0, -1, 0.05], 0.2, [1, -0.5, -0.4]), flat: P(0.15, 0.3, 0.36, [-0.25, 0, 1], [0, -1, 0], 0.16, [1, -0.5, -0.4]) };
  const PAIRS = [['open', 'open'], ['beat', 'low'], ['low', 'open'], ['pinch', 'low'], ['low', 'sweep'], ['heart', 'low'], ['beat', 'beat'], ['open', 'beat'], ['low', 'pinch'], ['low', 'low']];
  const S = { t: null, env: 0, yaw: 0, pitch: 0, eyeX: 0, eyeY: 0, smile: 0.4, brow: 0, turn: 0, lean: 0 }; const REST = pick(['side', 'side', 'mixed', 'clasp', 'mixed']); const OTHER = pick(['pocket', 'hip', 'side']);
  /** t: seconds. open: mouth 0..1. gaze: what the eyes look at (world). pose: rest | talk | table | lap | stop | point | walk | dance | hold | phone.
   *  talking / listening change the face. dist: how far a walker has gone, in metres. body: for sports, places in the person's own space. */
  root.act = (t, { open = 0, pose = sitting ? 'table' : 'rest', gaze, talking = open > 0.02, listening = false, dist = 0, run = false, set = {}, mood = 0.35, tableY = 0.74 } = {}) => {
    const dt = S.t === null ? 9 : t - S.t; const snap = dt < 0 || dt > 0.45; S.t = t; const ease = (key, to, rate) => { S[key] = snap ? to : S[key] + (to - S[key]) * (1 - Math.exp(-dt * rate)); return S[key]; };
    const env = ease('env', open, 7); const walking = pose === 'walk'; const custom = set.hip !== undefined;
    // Hips: the weight goes from one leg to the other
    const sway = custom || sitting ? 0 : smooth(noise(t * 0.23, 1) * 1.6 + 0.5) * 2 - 1; const breath = Math.sin(t * 1.55 + id); let hipX = walking ? 0 : sway * 0.021; let hipY = (sitting ? 0.505 : 0.888) + (walking ? -0.012 : -0.004 * Math.abs(sway)); let hipZ = noise(t * 0.4, 2) * 0.004;
    const cyc = dist / ((STEP * 2) / DUTY) * (run ? 0.62 : 1) + id; const beat = t * 1.733 * Math.PI + (id % 0.3);
    if (walking) { hipY += Math.cos(cyc * Math.PI * 4 + 0.6) * (run ? 0.03 : 0.012); hipX = Math.sin(cyc * Math.PI * 2 + 1.2) * 0.014; } if (pose === 'dance') { hipY -= 0.035 * (0.5 + 0.5 * Math.cos(beat * 2)); hipX = Math.sin(beat) * 0.045; }
    if (custom) [hipX, hipY, hipZ] = set.hip; body.position.set(hipX, hipY, hipZ);
    // Trunk
    const local = gaze ? root.worldToLocal(new T.Vector3(...gaze)) : null; let yaw = 0; let pitch = 0; if (local) { yaw = Math.atan2(local.x - hipX, local.z); pitch = -Math.atan2(local.y - (hipY + 0.73), Math.hypot(local.x, local.z)); }
    const away = slot(t, 3, 1.3, 4.6); const glance = chance(away.i, 4) < (local ? (talking ? 0.4 : listening ? 0.12 : 0.28) : 0.8) && away.x < (local ? 0.95 : 9); if (glance) { yaw += (chance(away.i, 5) - 0.5) * (local ? 0.75 : 1.5); pitch += (chance(away.i, 6) - 0.4) * (local ? 0.28 : 0.35); }
    yaw = Math.max(-1.35, Math.min(1.35, yaw)); pitch = Math.max(-0.5, Math.min(0.7, pitch)); const turn = ease('turn', yaw * (walking ? 0.05 : 0.2) + (talking ? noise(t * 0.7, 7) * 0.09 : noise(t * 0.25, 7) * 0.05), 2.4); const lean = ease('lean', set.lean ?? (sitting ? 0.05 + (talking ? 0.07 : 0) : talking ? 0.035 : 0.005) + (listening ? 0.03 : 0), 2.6);
    chest.rotation.set(lean + noise(t * 0.5, 8) * 0.012, turn + (walking ? Math.sin(cyc * Math.PI * 2) * (run ? 0.16 : 0.085) : 0), -hipX * 1.5 + noise(t * 0.33, 9) * 0.014 + (pose === 'dance' ? Math.sin(beat) * 0.05 : 0), 'YXZ'); body.rotation.set(set.tilt ?? 0, walking ? -Math.sin(cyc * Math.PI * 2) * 0.05 : 0, hipX * 0.9);
    trunk.scale.set(1 + breath * 0.004, 1, 1 + breath * 0.013);
    // Head and eyes: the eyes go first, the head follows
    const nod = slot(t, 10, 2.1, 5.4); const nods = listening && chance(nod.i, 11) < 0.72 && nod.x < 1.7 ? Math.sin(nod.x * 10.4) * Math.exp(-nod.x * 1.5) * mix(0.08, 0.17, chance(nod.i, 12)) : 0; const stress = talking ? noise(t * 2.1, 13) * 0.045 + (env - 0.3) * 0.075 : 0; if (pose === 'stop') S.no ??= t; else S.no = undefined; const no = pose === 'stop' && t - S.no < 2.6 ? Math.sin((t - S.no) * 8.4) * 0.3 * smooth((2.6 - (t - S.no)) / 0.8) : 0;
    const hy = ease('yaw', (yaw - turn) * 0.78, 5.5); const hp = ease('pitch', (pitch - lean - (set.tilt ?? 0)) * (custom ? 0.92 : 0.75), 5.5); top.rotation.set(hp + nods + stress + breath * 0.006 + (walking ? Math.sin(cyc * Math.PI * 4) * 0.012 : 0) + (pose === 'dance' ? Math.cos(beat * 2) * 0.05 : 0), Math.max(-1.15, Math.min(1.15, hy + noise(t * 0.6, 14) * 0.035 + (talking ? noise(t * 1.3, 15) * 0.07 : 0))) + no, noise(t * 0.45, 16) * 0.055 + (listening ? 0.05 * Math.sign(chance(1, 17) - 0.5) : 0) + sway * 0.012, 'YXZ');
    const jump = slot(t, 18, 0.5, 2.2); const ex = ease('eyeX', Math.max(-0.42, Math.min(0.42, yaw - turn - top.rotation.y + no + (chance(jump.i, 19) - 0.5) * 0.09)), 26); const ey = ease('eyeY', Math.max(-0.24, Math.min(0.32, pitch - lean - (set.tilt ?? 0) - hp + (chance(jump.i, 20) - 0.5) * 0.05)), 26); eyes.forEach((e) => e.rotation.set(ey, ex, 0, 'YXZ'));
    const wink = slot(t, 21, 1.3, 5.6); const lidShut = (x) => (x > 0 && x < 0.2 ? Math.sin(Math.PI * Math.min(1, x / 0.2) ** 0.75) : 0); const shut = Math.max(lidShut(wink.x), chance(wink.i, 22) < 0.22 ? lidShut(wink.x - 0.32) : 0);
    const grin = slot(t, 23, 2.4, 6); const smile = ease('smile', set.smile ?? Math.min(1, mood + (chance(grin.i, 24) < 0.5 ? 0.4 : 0) + (listening ? 0.12 : 0) - (talking ? 0.25 : 0) - (pose === 'stop' ? 0.1 : 0)), 4); const brow = ease('brow', (talking ? Math.max(0, noise(t * 0.9, 25)) * 0.9 + env * 0.3 : listening && chance(nod.i, 26) < 0.35 ? 0.7 : 0.1) + (set.effort ? -0.8 : 0), 8);
    lids.forEach((l) => { l.rotation.x = mix(-0.56 - brow * 0.08 + ey * 0.55 + smile * 0.07, 0.42, shut); }); under.forEach((l) => { l.rotation.x = 0.62 - smile * 0.2 - shut * 0.28; }); brows.forEach((o, i) => { const k = i ? 1 : -1; o.position.y = 0.0475 + brow * 0.0062 - shut * 0.0015; o.rotation.z = k * (-0.05 * brow + (set.effort ? 0.12 : 0) + (pose === 'stop' ? -0.14 : 0)); });
    mouth(set.effort ? 0.12 : Math.min(1, open * 1.05), smile, talking ? noise(t * 6, 27) : 0);
    // Arms
    body.updateMatrix(); chest.updateMatrix(); const inv = body.matrix.clone().multiply(chest.matrix).invert(); const g = slot(t, 28, 0.9, 2.3); const pair = PAIRS[Math.floor(chance(g.i, 29) * PAIRS.length)]; const swap = chance(g.i, 30) < 0.5; const fid = slot(t, 31, 3, 8);
    const legs = LIMBS.map((a) => {
      const { k } = a; let name = REST === 'side' || (REST === 'mixed' && k > 0) ? 'side' : REST === 'mixed' ? OTHER : 'clasp'; let y = 0; let z = 0; let x = 0; let fixed = false;
      if (look.rest) name = k > 0 ? look.rest[0] : look.rest[1]; const holding = root.holds === k; if (holding) name = look.phone ? 'phone' : 'hold';
      if (pose === 'talk' && !holding) name = pair[swap ? +(k > 0) : +(k < 0)]; if (pose === 'dance' && !holding) name = 'dance'; if (pose === 'stop' && !holding) name = k > 0 || chance(2, 32) < 0.6 ? 'stop' : 'low'; if (pose === 'point') name = k > 0 ? 'point' : 'side'; if (pose === 'hug') name = 'cross';
      if (sitting) { if (pose === 'lap') { name = talking && (k > 0 || pair[1] === 'open') ? pair[+(k < 0)] : 'lap'; fixed = name === 'lap'; if (name === 'low') { name = 'lap'; fixed = true; } if (!fixed) { y = 0.03; z = 0.04; } } else { const up = talking && (chance(g.i, 33) < 0.75) && (swap ? k > 0 : k < 0 || pair[0] === pair[1]); name = up ? (pair[0] === 'low' ? 'open' : pair[0]) : chance(fid.i, 34) < 0.6 ? 'fold' : 'flat'; if (up) { y = 0.13; z = 0.07; } else fixed = true; } }
      const q = G[name]; let point = new T.Vector3(q.at[0] * k, q.at[1], q.at[2]); let f = V3(q.f); let n = V3(q.n); f.x *= k; n.x *= k; const pole = V3(q.pole); pole.x *= k; let cu = q.c;
      if (fixed) { if (name === 'lap') point.y = 0.505 + 0.115; else { point.y = tableY + 0.026; point.x += k * (chance(fid.i, 35) - 0.5) * 0.05 + (chance(fid.i, 36) - 0.5) * 0.06; point.z += (chance(fid.i, 37 + k) - 0.5) * 0.05 + (name === 'fold' ? k * 0.022 : 0); } point.applyMatrix4(inv); }
      else { point.x += x * k; point.y += y + (talking && name !== 'side' ? Math.sin(t * 5.1 + k) * 0.011 + (env - 0.25) * 0.075 + noise(t * 1.7, 38 + k) * 0.022 : noise(t * 0.5, 38 + k) * 0.006); point.z += z + (name === 'side' ? noise(t * 0.4, 40 + k) * 0.02 : 0); if (name === 'point') point.y += Math.sin(t * 2.4) * 0.02; }
      if (name === 'dance') point.y += Math.cos(beat * 2 + k) * 0.04; if (name === 'stop') { point.x += Math.sin(t * 7.2) * 0.018; f.x += Math.sin(t * 7.2) * 0.2; }
      if (walking && !holding && name !== 'pocket') { const sw = Math.sin(cyc * Math.PI * 2 + (k > 0 ? 0 : Math.PI)) * -1; const q2 = run ? P(0.17, 0.13, 0.13, [-0.3, 0.55, 1], [-1, 0, 0], 0.95, [0.4, -0.3, -1]) : P(0.232, -0.045, 0.06, [-0.05, -1, 0.25], [-1, 0, -0.3], 0.5, [0.35, 0, -1]); point.set(q2.at[0] * k, q2.at[1] + Math.max(0, sw) * 0.06 + (run ? sw * 0.07 : 0), q2.at[2] + sw * (run ? 0.2 : 0.17)); f = V3(q2.f); f.x *= k; f.z += sw * 0.35; n = V3(q2.n); n.x *= k; pole.set(q2.pole[0] * k, q2.pole[1], q2.pole[2]); cu = q2.c; }
      const own = set.arms?.[k > 0 ? 0 : 1]; if (own) { point = V3(own.at).applyMatrix4(inv); f = V3(own.f).transformDirection(inv); n = V3(own.n).transformDirection(inv); pole.copy(V3(own.pole)).transformDirection(inv); cu = own.c ?? 1; }
      f.normalize(); n.addScaledVector(f, -n.dot(f)).normalize(); pole.normalize(); const rate = own || walking || name === 'dance' ? 40 : 6.5; const m = snap || !a.w ? 1 : 1 - Math.exp(-dt * rate); if (!a.w) { a.w = point.clone(); a.f = f.clone(); a.n = n.clone(); a.pole = pole.clone(); } else { a.w.lerp(point, m); a.f.lerp(f, m); a.n.lerp(n, m); a.pole.lerp(pole, m); }
      if (cu === 'point') a.fist.curl(cu); else { a.c = mix(a.c, cu, m); a.fist.curl(Math.max(0, a.c + noise(t * 0.8, 42 + k) * 0.05)); }
      const shoulder = new T.Vector3(k * (w ? 0.142 : 0.163), 0.421 + breath * 0.0025 + (set.shrug ?? 0), -0.006); const e = bend(shoulder, a.w, UPPER, FORE, a.pole); span(a.upper, shoulder, e.mid); span(a.lower, e.mid, e.end); const yy = a.f.clone().normalize(); const zz = a.n.clone().addScaledVector(yy, -a.n.dot(yy)).normalize(); a.fist.position.copy(e.end); a.fist.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(yy, zz), yy, zz));
      // Legs
      const hip = new T.Vector3(k * 0.08, -0.025, 0).applyMatrix4(body.matrix); let foot = new T.Vector3(k * (w ? 0.092 : 0.112), ANKLE, k * 0.018 * Math.sign(chance(3, 44) - 0.5)); let tip = 0; let out = k * 0.2; let knee = new T.Vector3(k * 0.16, 0, 1);
      if (sitting) { foot.set(k * (w ? 0.075 : 0.13), ANKLE, 0.4 + k * 0.03); knee.set(k * 0.12, 1, 0.6); }
      if (walking) { const q = (((cyc + (k > 0 ? 0 : 0.5)) % 1) + 1) % 1; out = k * 0.08; foot.x = k * 0.075; const L = run ? STEP * 1.25 : STEP; if (q < DUTY) { const u = q / DUTY; foot.z = mix(L, -L, u); foot.y += 0.075 * smooth((u - 0.62) / 0.38) ** 1.4; tip = u < 0.14 ? mix(-0.32, 0, u / 0.14) : 0.75 * smooth((u - 0.62) / 0.38); foot.y += u < 0.14 ? 0.014 * (1 - u / 0.14) : 0; } else { const u = (q - DUTY) / (1 - DUTY); foot.z = mix(-L, L, smooth(u)); foot.y += 0.075 * (1 - u) ** 2 + (run ? 0.24 : 0.085) * Math.sin(Math.PI * u ** 0.8) + 0.014 * u; tip = mix(0.75, -0.32, smooth(u * 1.25)); } }
      if (set.feet) { const o = set.feet[k > 0 ? 0 : 1]; foot = V3(o.at); tip = o.tip ?? 0; out = o.out ?? out; if (o.knee) knee = V3(o.knee); }
      const j = bend(hip, foot, THIGH, CALF, knee); span(a.thigh, hip, j.mid); span(a.calf, j.mid, j.end); a.shoe.position.copy(j.end); a.shoe.rotation.set(tip, out, 0, 'YXZ'); return j;
    }); return legs;
  };
  root.act(0); S.t = null; return root;
}
function torusAt(r, t, m, x, y, z, tilt) { const o = solid(new T.TorusGeometry(r, t, 10, 26), m, x, y, z); o.rotation.x = tilt; return o; }
// ---- The wearer's own hands: near the camera, so one smooth skin with bones in it ----
const FINGERS = [[-0.0305, 0.084, 0.2, [0.042, 0.025, 0.02], 0.0094], [-0.0102, 0.089, 0.06, [0.046, 0.029, 0.021], 0.0097], [0.0108, 0.086, -0.07, [0.043, 0.027, 0.02], 0.0094], [0.0305, 0.077, -0.21, [0.033, 0.021, 0.018], 0.0083]]; // knuckle x, y, spread, lengths, thickness
const ARM = curve([[-0.56, 0.047, 0.043], [-0.42, 0.05, 0.045], [-0.3, 0.0505, 0.0435], [-0.2, 0.0455, 0.0375], [-0.12, 0.0375, 0.029], [-0.06, 0.0305, 0.022], [-0.02, 0.0275, 0.0185], [0.02, 0.0285, 0.0175]], 5); // y, half width, half thickness
let ownShape;
/** Builds the skin of a left hand and forearm once: distances to round bones, melted together, and a net of points on the surface. */
function ownSkin() {
  if (ownShape) return ownShape;
  const cone = (a, b, r0, r1) => { const d = b.clone().sub(a); const l2 = d.lengthSq(); return (x, y, z) => { const px = x - a.x; const py = y - a.y; const pz = z - a.z; const k = Math.max(0, Math.min(1, (px * d.x + py * d.y + pz * d.z) / l2)); return Math.hypot(px - d.x * k, py - d.y * k, pz - d.z * k) - mix(r0, r1, k); }; };
  const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const chains = FINGERS.map(([x, y, turn, long, r]) => { const dir = V3([Math.sin(-turn), Math.cos(turn), 0]); return { base: V3([x, y, 0]), dir, flex: V3([0, 0, 1]), long, r }; });
  const td = V3([-0.62, 0.74, 0.26]).normalize(); chains.push({ base: V3([-0.017, 0.016, 0.007]), dir: td, flex: V3([0.62, 0.1, 0.78]).addScaledVector(td, -V3([0.62, 0.1, 0.78]).dot(td)).normalize(), long: [0.044, 0.035, 0.028], r: 0.0118, thumb: true });
  for (const c of chains) { const p = c.base.clone(); c.at = [p.clone()]; c.parts = c.long.map((l, i) => { const a = p.clone(); p.addScaledVector(c.dir, l - (i === 2 ? c.r * 0.8 : 0)); c.at.push(p.clone()); const f = c.thumb ? [1.12, 1, 0.98, 0.84] : [1.08, 1, 0.95, 0.8]; return cone(a, p.clone(), c.r * f[i], c.r * f[i + 1]); }); c.pads = c.long.map((l, i) => { const m = c.at[i].clone().addScaledVector(c.dir, l * (i === 2 ? 0.45 : 0.5)).addScaledVector(c.flex, c.r * 0.28); return cone(m.clone().addScaledVector(c.dir, -l * 0.16), m.clone().addScaledVector(c.dir, l * 0.16), c.r * 0.84, c.r * 0.84); }); }
  const palm = [...FINGERS.map(([x, y]) => cone(V3([x * 0.62, 0.008, -0.002]), V3([x, y, -0.0005]), 0.0142, 0.0112)), cone(V3([-0.013, 0.014, 0.008]), V3([-0.03, 0.046, 0.0085]), 0.0135, 0.0125), cone(V3([0.017, 0.012, 0.006]), V3([0.0285, 0.05, 0.005]), 0.0125, 0.0115), cone(V3([-0.02, 0.077, 0.004]), V3([0.024, 0.072, 0.004]), 0.0098, 0.0092)];
  const arm = (x, y, z) => { const [, w, d] = ring(ARM, y); return (Math.hypot(x / w, z / d) - 1) * Math.min(w, d); }; const finger = (c, x, y, z) => { let d = 1; c.parts.forEach((f, i) => { d = melt(d, f(x, y, z), 0.004); if (!(c.thumb && i === 0)) d = melt(d, c.pads[i](x, y, z), 0.005); }); return d; };
  const field = (x, y, z) => { let d = y < 0.03 ? Math.max(arm(x, y, z), y - 0.012) : 1; if (y < -0.03) return d; let p = 1; for (const f of palm) p = melt(p, f(x, y, z), 0.011); d = melt(d, p, 0.022); let q = 1; for (let i = 0; i < 4; i += 1) q = Math.min(q, finger(chains[i], x, y, z)); d = melt(d, q, 0.009); return melt(d, finger(chains[4], x, y, z), 0.013); };
  // A net of points: fine on the hand, wider on the arm
  const X = []; for (let x = -0.1138; x <= 0.0861; x += 0.0018) X.push(x); const Z = []; for (let z = -0.054; z <= 0.0561; z += 0.0018) Z.push(z); const Y = []; for (let y = -0.552; y < 0.194;) { Y.push(y); y += y < -0.06 ? 0.012 : y < -0.02 ? 0.005 : 0.0018; } const [nx, ny, nz] = [X.length, Y.length, Z.length]; const at3 = (i, j, k) => (k * ny + j) * nx + i; const F = new Float32Array(nx * ny * nz); for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) F[at3(i, j, k)] = field(X[i], Y[j], Z[k]);
  const pos = []; const index = []; const cell = new Int32Array(nx * ny * nz).fill(-1); const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) { const v = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => F[at3(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]); let n = 0; const s = [0, 0, 0]; for (const [a, b] of EDGES) { if ((v[a] < 0) === (v[b] < 0)) continue; const m = v[a] / (v[a] - v[b]); n += 1; [0, 1, 2].forEach((ax) => { s[ax] += mix((a >> ax) & 1, (b >> ax) & 1, m); }); } if (!n) continue; cell[at3(i, j, k)] = pos.length / 3; pos.push(mix(X[i], X[i + 1], s[0] / n), mix(Y[j], Y[j + 1], s[1] / n), mix(Z[k], Z[k + 1], s[2] / n)); }
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) { const o = F[at3(i, j, k)] < 0; [[1, 0, 0, [0, 1, 0], [0, 0, 1]], [0, 1, 0, [0, 0, 1], [1, 0, 0]], [0, 0, 1, [1, 0, 0], [0, 1, 0]]].forEach(([a, b, c, u, w]) => { if (o === (F[at3(i + a, j + b, k + c)] < 0)) return; const q = (e, f) => cell[at3(i - u[0] * e - w[0] * f, j - u[1] * e - w[1] * f, k - u[2] * e - w[2] * f)]; const [p0, p1, p2, p3] = [q(1, 1), q(0, 1), q(0, 0), q(1, 0)]; if (o) index.push(p0, p1, p2, p0, p2, p3); else index.push(p0, p2, p1, p0, p3, p2); }); }
  // Bones: 0 hand, 1 arm, then three for each finger. Paint: x = palm side, y = fold in the skin, z = redness
  const N = pos.length / 3; const nor = []; const bones = []; const weights = []; const paint = []; const e = 0.0009; const step = (a, b, x) => smooth(Math.max(0, Math.min(1, (x - a) / (b - a)))); const lines = [[[-0.034, 0.066], [-0.016, 0.064], [-0.004, 0.05], [0.002, 0.03], [0.001, 0.014]], [[-0.034, 0.064], [-0.012, 0.058], [0.012, 0.047], [0.03, 0.036]], [[0.037, 0.064], [0.016, 0.066], [-0.002, 0.074], [-0.01, 0.084]], [[-0.022, 0.002], [0.0, 0.0045], [0.022, 0.003]]].map((l) => new T.CatmullRomCurve3(l.map(([x, y]) => V3([x, y, 0]))).getPoints(40));
  for (let n = 0; n < N; n += 1) {
    const [x, y, z] = pos.slice(n * 3, n * 3 + 3); const g = V3([field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)]).normalize(); nor.push(g.x, g.y, g.z);
    let best = 1; let who = -1; let hold = 1; if (y > -0.03) { for (const f of palm) hold = Math.min(hold, f(x, y, z)); chains.forEach((c, i) => { const d = finger(c, x, y, z); if (d < best) { best = d; who = i; } }); } const w = []; let fold = 0; let red = 0; let front = step(-0.1, 0.5, g.z);
    const onArm = 1 - step(-0.024, 0.016, y);
    if (who >= 0 && onArm < 0.5) { const c = chains[who]; const s = V3([x, y, z]).sub(c.base).dot(c.dir); const l = c.long; const t = c.thumb ? [step(0.004, 0.034, s) * step(-0.004, 0.006, hold - best), step(l[0] - 0.008, l[0] + 0.008, s), step(l[0] + l[1] - 0.006, l[0] + l[1] + 0.006, s)] : [step(-0.011, 0.013, s), step(l[0] - 0.007, l[0] + 0.007, s), step(l[0] + l[1] - 0.005, l[0] + l[1] + 0.005, s)]; t[1] *= t[0]; t[2] *= t[1]; const b = 2 + who * 3; w.push([0, 1 - t[0]], [b, t[0] - t[1]], [b + 1, t[1] - t[2]], [b + 2, t[2]]); const side = c.thumb ? step(-0.1, 0.5, g.dot(c.flex)) : front; if (c.thumb && t[0] > 0.6) front = side; for (const m of c.thumb ? [l[0], l[0] + l[1]] : [0.021, l[0], l[0] + l[1]]) fold = Math.max(fold, Math.exp(-(((s - m) / 0.0011) ** 2)) * mix(0.35, 0.9, side) * step(0.5, 0.9, t[0])); red = Math.max(step(l[0] + l[1] + l[2] * 0.3, l[0] + l[1] + l[2], s), 0.7 * (1 - side) * Math.max(Math.exp(-(((s - l[0]) / 0.007) ** 2)), Math.exp(-((s / 0.009) ** 2)))); } else w.push([0, 1 - onArm], [1, onArm], [0, 0], [0, 0]);
    if (g.z > 0.3 && y > -0.004 && y < 0.09) for (const l of lines) { let d = 1; for (const p of l) d = Math.min(d, Math.hypot(p.x - x, p.y - y)); fold = Math.max(fold, Math.exp(-((d / 0.0012) ** 2)) * 0.85); }
    for (const [b, v] of w) { bones.push(b); weights.push(v); } paint.push(front * step(-0.05, 0.01, y), fold, red);
  }
  ownShape = { pos, nor, index, bones, weights, paint, chains }; return ownShape;
}
/** The wearer's own arm, for looking at from above. The middle of the hand lies at the origin, palm down, fingers to -z, and the arm comes from +z.
 *  .hand.curl(c): 0 flat, 1 holding a bar. .place(at, fingers, palm, elbow): put it anywhere, all in the space of its parent. */
export function ownHand({ skin = 'light', sleeve = '#3e5a70', side = 1, grip = 0, bare = false, reach = [0.1, -0.02, 0.5], chalk = 0 } = {}) {
  const m = ownSkin(); const k = -side; const n = m.pos.length / 3; const flip = (a) => a.map((v, i) => (i % 3 === 0 ? v * k : v)); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(flip(m.pos), 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(flip(m.nor), 3)); geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(m.bones, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(m.weights, 4)); const index = m.index.slice(); if (k < 0) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; geo.setIndex(index);
  const tone = new T.Color(SKIN[skin]); const palmTone = tone.clone().lerp(new T.Color('#f3b9a0'), 0.4); const redTone = tone.clone().lerp(new T.Color('#d0604a'), 0.45); const white = new T.Color('#f4f1ea'); const col = []; const c = new T.Color();
  for (let i = 0; i < n; i += 1) { const [front, fold, red] = m.paint.slice(i * 3, i * 3 + 3); const [x, y, z] = m.pos.slice(i * 3, i * 3 + 3); c.copy(tone).lerp(palmTone, front).lerp(redTone, red * 0.4); if (chalk) { const patch = 0.5 + 0.3 * Math.sin(x * 230 + y * 90 + 1) * Math.sin(y * 170 - x * 60) + 0.2 * Math.sin(x * 510 + y * 140) * Math.sin(y * 430 - x * 190 + z * 300); c.lerp(white, chalk * front * (0.15 + 1.1 * patch)); } c.multiplyScalar(1 - fold * 0.3); col.push(c.r, c.g, c.b); } geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const bone0 = new T.Bone(); const armBone = new T.Bone(); bone0.add(armBone); const all = [bone0, armBone]; const joints = m.chains.map((ch) => { let p = bone0; let from = V3([0, 0, 0]); return ch.long.map((l, i) => { const b = new T.Bone(); const a = ch.at[0].clone().addScaledVector(ch.dir, ch.long.slice(0, i).reduce((q, v) => q + v, 0)); b.position.set((a.x - from.x) * k, a.y - from.y, a.z - from.z); from = a; p.add(b); p = b; all.push(b); return b; }); });
  const nail = mat(tone.clone().lerp(new T.Color('#ffd9cc'), 0.5), { roughness: 0.28 }); m.chains.forEach((ch, i) => { const d = V3([ch.dir.x * k, ch.dir.y, ch.dir.z]); const f = V3([ch.flex.x * k, ch.flex.y, ch.flex.z]); const o = ball(ch.r * 0.7, nail, 0, 0, 0, 16); o.scale.set(0.98, 1.2, 0.3); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(d, f), d, f)); o.position.copy(d).multiplyScalar(ch.long[2] * 0.68).addScaledVector(f, -ch.r * 0.73); joints[i][2].add(o); });
  const h = new T.SkinnedMesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })); h.castShadow = h.receiveShadow = true; h.frustumCulled = false; h.add(bone0); h.updateMatrixWorld(true); h.bind(new T.Skeleton(all));
  const axis = V3([0, 0, 1]); const thumb = m.chains[4]; const thumbFlex = new T.Vector3().crossVectors(V3([thumb.dir.x * k, thumb.dir.y, thumb.dir.z]), V3([thumb.flex.x * k, thumb.flex.y, thumb.flex.z])).normalize(); const Q = new T.Quaternion();
  h.curl = (g, spread = 0.75) => { for (let i = 0; i < 4; i += 1) { const j = joints[i]; const v = g * (1 + i * 0.06) + 0.08 + i * 0.015; const turn = FINGERS[i][2]; Q.setFromAxisAngle(axis, k * turn * (1 - spread * (1 - Math.min(1, v) * 0.75))); const flat = V3([Math.cos(turn), Math.sin(turn) * k, 0]).normalize(); j[0].quaternion.setFromAxisAngle(V3([1, 0, 0]), v * 1.12).multiply(Q); j[1].quaternion.setFromAxisAngle(flat, v * 1.35); j[2].quaternion.setFromAxisAngle(flat, v * 0.8); } const [a, b, c2] = joints[4]; a.quaternion.setFromAxisAngle(V3([0, 1, 0]), k * (g * 0.84 - 0.08)).multiply(Q.setFromAxisAngle(axis, k * (0.1 - g * 0.3))); b.quaternion.setFromAxisAngle(thumbFlex, 0.1 + g * 0.42); c2.quaternion.setFromAxisAngle(thumbFlex, 0.12 + g * 0.55); return h; };
  h.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(-1, 0, 0), new T.Vector3(0, 0, -1), new T.Vector3(0, -1, 0))); h.position.set(0, -0.004, 0.055); h.curl(grip);
  if (!bare) { const cloth = fabric(sleeve, 6, 6); cloth.side = T.DoubleSide; const cuff = solid(loft([[-0.55, 0.06, 0.056, 0.056], [-0.3, 0.058, 0.052, 0.052], [-0.15, 0.0475, 0.04, 0.04], [-0.066, 0.038, 0.031, 0.031]], { n: 30, sub: 5 }), cloth); const hem = solid(loft([[-0.0745, 0.0385, 0.0315, 0.0315], [-0.073, 0.0415, 0.0345, 0.0345], [-0.066, 0.0425, 0.0355, 0.0355], [-0.0585, 0.0415, 0.0345, 0.0345], [-0.057, 0.036, 0.029, 0.029]], { n: 30, sub: 4 }), fabric(shade(sleeve, 0.82), 6, 2)); hem.material.side = T.DoubleSide; armBone.add(cuff, hem); }
  const g = group(h); g.hand = h; const down = V3([0, -1, 0]); g.elbow = (p) => { const v = p.clone().sub(h.position).applyQuaternion(h.quaternion.clone().invert()).normalize(); armBone.quaternion.setFromUnitVectors(down, v); return g; }; g.elbow(V3([side * reach[0], reach[1], reach[2]]));
  g.place = (p, fingers, palmTo, elbow) => { const f = V3(fingers).normalize(); const q = V3(palmTo); q.addScaledVector(f, -q.dot(f)).normalize(); g.position.set(...p); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(q, f), q.clone().negate(), f.clone().negate())); return g.elbow(V3(elbow).sub(g.position).applyQuaternion(g.quaternion.clone().invert())); };
  return g;
}

// ---- Fewer, bigger pieces ----
/** Joins all still parts with the same finish into one, so that a street full of small things can be drawn quickly. */
export function bake(g) {
  g.updateMatrixWorld(true); const back = g.matrixWorld.clone().invert(); const kinds = new Map(); const gone = [];
  g.traverse((o) => {
    const m = o.material; if (!o.isMesh || o.isInstancedMesh || Array.isArray(m) || m.transparent || !(m.isMeshStandardMaterial) || o.morphTargetInfluences) return;
    const glowing = m.userData.lit ? 'lit' : m.emissive.getHex() ? m.uuid : ''; const key = [m.map?.uuid, m.roughness, m.metalness, m.side, m.clearcoat, glowing, o.castShadow].join('|'); if (!kinds.has(key)) kinds.set(key, { m, list: [], shadow: o.castShadow });
    let q = o.geometry; q = q.index ? q.toNonIndexed() : q.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); q.applyMatrix4(back.clone().multiply(o.matrixWorld));
    const count = q.attributes.position.count; const col = new Float32Array(count * 3); for (let i = 0; i < count; i += 1) { col[i * 3] = m.color.r; col[i * 3 + 1] = m.color.g; col[i * 3 + 2] = m.color.b; } q.setAttribute('color', new T.Float32BufferAttribute(col, 3)); kinds.get(key).list.push(q); gone.push(o);
  });
  gone.forEach((o) => o.removeFromParent());
  for (const { m, list, shadow } of kinds.values()) { const one = m.clone(); one.color.set('#ffffff'); one.vertexColors = true; if (m.userData.lit) { one.emissive.set('#000000'); one.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance = vColor.rgb * 0.3;'); }; one.customProgramCacheKey = () => 'lit'; } const o = new T.Mesh(mergeGeometries(list), one); o.castShadow = shadow; o.receiveShadow = true; g.add(o); }
  return g;
}

// ---- Outdoors ----
export function sky(top = '#5fa4e0', low = '#dcecf5') {
  const m = new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false, map: canvas(1024, 512, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h * 0.52); s.addColorStop(0, top); s.addColorStop(1, low); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i += 1) { const x = rnd(w); const y = h * rnd(0.2, 0.44); for (let k = 0; k < 14; k += 1) { const r = rnd(8, 26); const q = g.createRadialGradient(x + k * 9 - 60, y + rnd(-7, 7), 0, x + k * 9 - 60, y, r); q.addColorStop(0, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } }
  }) }); const b = new T.Mesh(new T.SphereGeometry(90, 32, 20), m); return b;
}
let leaves;
export function tree(h = 5, leaf = '#5d8f4a') {
  leaves ??= canvas(256, 256, (g, w, k) => { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, k); for (let i = 0; i < 900; i += 1) { const v = Math.round(rnd(150, 255)); g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.9)})`; g.beginPath(); g.ellipse(rnd(w), rnd(k), rnd(3, 7), rnd(2, 4), rnd(3), 0, 7); g.fill(); } }); leaves.wrapS = leaves.wrapT = T.RepeatWrapping; leaves.repeat.set(3, 2);
  const bark = mat('#6b4f38', { roughness: 1 }); const g = group(limb([0, 0, 0], [0.05, h * 0.5, 0], 0.13, 0.085, bark), limb([0.04, h * 0.42, 0], [0.7, h * 0.66, 0.2], 0.06, 0.03, bark), limb([0.04, h * 0.45, 0], [-0.6, h * 0.7, -0.2], 0.06, 0.03, bark), limb([0.04, h * 0.45, 0], [0.1, h * 0.75, 0.05], 0.07, 0.04, bark), lathe([[0.22, 0], [0.15, 0.09], [0.12, 0.25], [0, 0.26]], bark, 0, 0, 0, 14));
  for (let i = 0; i < 24; i += 1) { const a = rnd(6.28); const r = rnd(0.15, 1.15) * h * 0.2; const geo = new T.SphereGeometry(rnd(0.45, 0.78) * h * 0.17, 22, 16); const p = geo.attributes.position; const f = rnd(5); for (let k = 0; k < p.count; k += 1) { const [x, y, z] = [p.getX(k), p.getY(k), p.getZ(k)]; const n = 1 + 0.085 * Math.sin(x * 9 + f) * Math.cos(y * 8 + z * 7) + 0.055 * Math.sin(x * 21 + y * 17 + f) * Math.sin(z * 19 - y * 6); p.setXYZ(k, x * n, y * n * 0.88, z * n); } geo.computeVertexNormals(); const m = mat(shade(leaf, rnd(0.85, 1.35)), { roughness: 1, map: leaves }); g.add(solid(geo, m, Math.cos(a) * r, h * rnd(0.64, 0.95), Math.sin(a) * r)); }
  return bake(g);
}

// ---- Shops: every kind has its own window ----
const lit = (color, o = {}) => { const m = mat(color, { roughness: 0.6, ...o }); m.userData.lit = true; return m; };
const block = (w, h, d, m, x, y, z) => box(w, h, d, typeof m === 'string' ? lit(m) : m, x, y, z, 0);
const tin = (r, h, color, x, y, z, n = 14) => cyl(r, r, h, lit(color), x, y + h / 2, z, n);
const dot = (r, color, x, y, z, n = 8) => ball(r, lit(color), x, y, z, n);
const stick = (a, b, r1, r2, color) => limb(a, b, r1, r2, lit(color));
const shelfBoard = (W, y, z, color = '#c99a62', d = 0.24) => block(W, 0.03, d, color, 0, y, z);
const pot = (color, x, y, z, s = 1) => { const m = lit(color, { roughness: 0.25 }); const b = ball(0.085, m, 0, 0.078, 0, 18); b.scale.y = 0.86; const h = new T.Mesh(new T.TorusGeometry(0.045, 0.011, 8, 16), m); h.position.set(-0.095, 0.085, 0); return at(group(b, h, limb([0.07, 0.06, 0], [0.15, 0.13, 0], 0.017, 0.009, m), cyl(0.04, 0.045, 0.016, m, 0, 0.153, 0, 16), ball(0.013, m, 0, 0.17, 0, 8)), x, y, z, rnd(-0.5, 0.5), s); };
const teacup = (color, x, y, z) => { const m = lit(color, { roughness: 0.3 }); const h = new T.Mesh(new T.TorusGeometry(0.02, 0.006, 6, 12), m); h.position.set(0.046, 0.04, 0); return at(group(cyl(0.062, 0.05, 0.01, m, 0, 0.005, 0, 16), cyl(0.042, 0.026, 0.055, m, 0, 0.038, 0, 16), h), x, y, z, rnd(6)); };
const loaf = (kind, x, y, z) => { const tone = lit(pick(['#b8752f', '#a9652a', '#c98a3f'])); const cut = lit('#ecc98c'); const g = group(); if (kind === 0) { const b = ball(0.12, tone, 0, 0.075, 0, 16); b.scale.set(1.35, 0.68, 0.85); g.add(b); for (const k of [-1, 0, 1]) { const c = box(0.02, 0.012, 0.13, cut, k * 0.07, 0.15 - Math.abs(k) * 0.012, 0, 0.004); c.rotation.y = 0.5; g.add(c); } } else if (kind === 1) { const b = ball(0.105, tone, 0, 0.066, 0, 16); b.scale.y = 0.7; g.add(b, box(0.13, 0.012, 0.018, cut, 0, 0.137, 0, 0.004), box(0.018, 0.012, 0.13, cut, 0, 0.137, 0, 0.004)); } else { for (let i = 0; i < 7; i += 1) { const a = -1.1 + i * 0.37; g.add(ball(0.036 - Math.abs(i - 3) * 0.005, i % 2 ? tone : lit('#d39a4c'), Math.sin(a) * 0.075, 0.036, Math.cos(a) * 0.075 - 0.05, 10)); } } return at(g, x, y, z, rnd(-0.3, 0.3)); };
const bouquet = (color, x, y, z, s = 1, bucket = '#8fa3a8') => { const g = group(cyl(0.1, 0.075, 0.2, lit(bucket, { metalness: 0.3 }), 0, 0.1, 0, 14)); for (let i = 0; i < 9; i += 1) { const a = i * 2.4; const r = 0.035 * Math.sqrt(i) * 1.05; const h = 0.36 - r * 0.5 + rnd(0.05); g.add(stick([r * 0.4 * Math.cos(a), 0.17, r * 0.4 * Math.sin(a)], [r * Math.cos(a), h, r * Math.sin(a)], 0.005, 0.005, '#4f8a3a')); const f = shade(color, rnd(0.85, 1.12)); g.add(dot(0.034, f, r * Math.cos(a), h + 0.012, r * Math.sin(a), 9), dot(0.015, shade(color, 1.45), r * Math.cos(a), h + 0.036, r * Math.sin(a) + 0.008, 6)); } for (let i = 0; i < 7; i += 1) { const a = i * 0.9; const l = ball(0.05, lit(shade('#4f8a3a', rnd(0.8, 1.2))), Math.cos(a) * 0.1, 0.235, Math.sin(a) * 0.1, 8); l.scale.set(0.35, 1.1, 0.9); l.rotation.set(0.5 * Math.sin(a), -a, -0.5 * Math.cos(a)); g.add(l); } return at(g, x, y, z, rnd(6), s); };
const shoePair = (color, x, y, z, kind) => { const g = group(); for (const k of [-1, 1]) { const o = group(solid(loft([[-0.07, 0.006, 0.006, 0.006], [-0.062, 0.028, 0.03, 0.032], [-0.02, 0.036, 0.032, kind === 1 ? 0.05 : 0.062], [0.04, 0.04, 0.032, 0.042], [0.1, 0.044, 0.032, 0.026], [0.15, 0.036, 0.032, 0.016], [0.182, 0.006, 0.012, 0.004]], { n: 14, p: 2.6, sub: 2 }), lit(color, { roughness: 0.35 })), box(0.086, 0.02, 0.245, lit(kind === 1 ? color : '#f1ece0'), 0, 0.038, 0.055, 0.008)); o.children[0].rotation.x = Math.PI / 2; if (kind === 2) o.add(cyl(0.05, 0.041, 0.24, lit(color, { roughness: 0.35 }), 0, -0.16, -0.022, 14)); if (kind === 1) o.add(box(0.02, 0.05, 0.02, lit(color), 0, 0.055, -0.055, 0.003)); if (kind === 0) for (let i = 0; i < 3; i += 1) o.add(box(0.045, 0.006, 0.008, lit('#ffffff'), 0, -0.052 + i * 0.011, 0.02 + i * 0.025, 0)); o.children.forEach((q, i) => { if (i) { q.position.y *= -1; q.position.y += 0.004; } }); o.position.set(k * 0.055, 0.05, k * 0.02); g.add(o); } return at(g, x, y, z, rnd(0.2, 0.8)); };
const bookUp = (x, y, z, s = 1) => { const c = pick(COVERS); const other = pick(['#f4e9cd', '#ffd34a', '#ffffff', '#e2725b']); const g = group(block(0.17, 0.24, 0.028, c, 0, 0.12, 0), block(0.12, 0.035, 0.002, other, 0, 0.19, 0.0155), block(0.08, 0.012, 0.002, other, 0, 0.155, 0.0155)); const k = rnd(); if (k < 0.4) { const o = cyl(0.036, 0.036, 0.002, lit(other), 0, 0.085, 0.0155, 16); o.rotation.x = Math.PI / 2; g.add(o); } else if (k < 0.75) g.add(block(0.12, 0.05, 0.002, shade(c, 1.5), 0, 0.07, 0.0155), block(0.03, 0.08, 0.002, other, 0.02, 0.085, 0.016)); g.rotation.x = -0.16; return at(group(g), x, y, z, rnd(-0.12, 0.12), s); };
const WINDOWS = {
  Books: (g, W) => { for (const [i, y] of [0.62, 0.98, 1.34].entries()) { g.add(shelfBoard(W, y, -0.82, '#8a5a34')); let x = -W / 2 + 0.06; while (x < W / 2 - 0.08) { const t = rnd(0.028, 0.06); const h = rnd(0.2, 0.3); g.add(block(t, h, 0.17, shade(pick(COVERS), rnd(0.8, 1.1)), x + t / 2, y + 0.015 + h / 2, -0.82)); if (rnd() < 0.5) g.add(block(t * 1.01, 0.012, 0.004, '#e8d9a8', x + t / 2, y + h * 0.75, -0.734)); x += t + 0.003 + (rnd() < 0.07 ? 0.12 : 0); if (i < 0) break; } } g.add(block(W, 0.2, 0.3, '#6f4526', 0, 0.1, -0.52)); const n = Math.floor(W / 0.27); for (let i = 0; i < n; i += 1) g.add(bookUp(-W / 2 + (i + 0.5) * (W / n), 0.2, -0.5, 1.15)); for (let i = 0; i < n - 1; i += 1) { if (i % 3 === 2) { for (let k = 0; k < 4; k += 1) { const b = block(0.2, 0.035, 0.15, pick(COVERS), -W / 2 + (i + 1) * (W / n), 0.02 + k * 0.036, -0.2); b.rotation.y = rnd(-0.3, 0.3); g.add(b); } } else g.add(bookUp(-W / 2 + (i + 1) * (W / n), 0, -0.2, 1.05)); } },
  Flowers: (g, W) => { const F = ['#d8456a', '#f0b93a', '#f3efe6', '#9a5fc0', '#ef7f4a', '#e88fb0', '#c92f3f']; for (const [y, z, h] of [[0.72, -0.78, 0.72], [0.36, -0.5, 0.36], [0, -0.2, 0]]) { if (h) g.add(block(W, h, 0.28, '#a97c4c', 0, h / 2, z)); const n = Math.floor(W / 0.3); for (let i = 0; i < n; i += 1) g.add(bouquet(pick(F), -W / 2 + (i + 0.5) * (W / n), y, z, rnd(1.05, 1.25), pick(['#8fa3a8', '#c9b48a', '#6f8f86']))); } for (const x of [-0.32, 0.05, 0.36]) { g.add(stick([x * W, 1.85, -0.35], [x * W, 1.62, -0.35], 0.004, 0.004, '#444'), dot(0.09, '#a5683f', x * W, 1.56, -0.35, 12)); for (let i = 0; i < 12; i += 1) { const a = i * 2.4; g.add(stick([x * W + Math.cos(a) * 0.06, 1.62, -0.35 + Math.sin(a) * 0.06], [x * W + Math.cos(a) * 0.16, 1.5 - rnd(0.2), -0.35 + Math.sin(a) * 0.13], 0.018, 0.008, shade('#4f8a3a', rnd(0.8, 1.25)))); } } },
  'Cafe Nord': (g, W) => { g.add(block(W, 1.85, 0.02, '#35506e', 0, 0.92, -0.94), block(W, 0.42, 0.3, '#7b5030', 0, 0.21, -0.72), block(W, 0.03, 0.36, '#efe6d6', 0, 0.435, -0.72)); for (const y of [0.95, 1.28]) { g.add(shelfBoard(W * 0.6, y, -0.82)); for (let i = 0; i < Math.floor(W * 3.4); i += 1) { const x = -W * 0.27 + i * 0.17; if (x < W * 0.28) g.add(i % 3 ? teacup(pick(['#f3efe6', '#d8a13f', '#7fa3a0', '#c9503f']), x, y + 0.015, -0.8) : block(0.1, 0.17, 0.07, pick(['#8a5a34', '#2c2a28', '#c9a46a']), x, y + 0.1, -0.82)); } } g.add(block(0.42, 0.34, 0.26, lit('#c7ccd2', { metalness: 0.6, roughness: 0.3 }), -W * 0.2, 0.62, -0.74), block(0.36, 0.05, 0.02, '#22262b', -W * 0.2, 0.7, -0.6)); for (const x of [0.02, 0.2, 0.36]) { const X = x * W; g.add(cyl(0.012, 0.05, 0.12, lit('#e9e2d4'), X, 0.51, -0.68, 14), cyl(0.12, 0.12, 0.012, lit('#e9e2d4'), X, 0.575, -0.68, 20), cyl(0.09, 0.09, 0.075, lit(pick(['#6b3f22', '#f0d9b0', '#d8738a'])), X, 0.62, -0.68, 20), dot(0.018, '#c92f3f', X, 0.672, -0.68)); }
    for (const x of [-0.24, 0.24]) { const X = x * W; g.add(cyl(0.27, 0.27, 0.025, lit('#a8743f'), X, 0.32, -0.24, 26), cyl(0.02, 0.02, 0.32, lit('#2b2b2e'), X, 0.16, -0.24, 10), teacup('#f3efe6', X - 0.1, 0.333, -0.18), teacup('#f3efe6', X + 0.11, 0.333, -0.26), tin(0.025, 0.09, '#8fb0b8', X, 0.333, -0.3), dot(0.03, '#e8708a', X, 0.45, -0.3)); for (const k of [-1, 1]) g.add(cyl(0.12, 0.12, 0.03, lit('#c9503f'), X + k * 0.4, 0.2, -0.26, 18), cyl(0.015, 0.015, 0.2, lit('#2b2b2e'), X + k * 0.4, 0.1, -0.26, 8)); } for (const x of [-0.3, 0, 0.3]) g.add(stick([x * W, 1.88, -0.3], [x * W, 1.5, -0.3], 0.005, 0.005, '#222'), cyl(0.03, 0.12, 0.11, lit('#d8a13f'), x * W, 1.46, -0.3, 18), ball(0.045, new T.MeshBasicMaterial({ color: '#fff0c8' }), x * W, 1.41, -0.3, 12)); g.add(block(W * 0.22, 0.42, 0.02, '#23302b', W * 0.39, 1.15, -0.9)); for (let i = 0; i < 4; i += 1) g.add(block(W * (0.17 - (i % 2) * 0.05), 0.018, 0.004, '#f4f1e6', W * 0.39, 1.29 - i * 0.08, -0.886)); },
  Bakery: (g, W) => { g.add(block(W, 1.85, 0.02, '#f0dcb4', 0, 0.92, -0.94)); const n = Math.floor(W / 0.33); for (const [j, y] of [0.78, 1.18].entries()) { g.add(shelfBoard(W, y, -0.76, '#b98150', 0.3)); for (let i = 0; i < n; i += 1) g.add(loaf(j, -W / 2 + (i + 0.5) * (W / n), y + 0.015, -0.76)); } g.add(block(W, 0.36, 0.3, '#c99a62', 0, 0.18, -0.46)); for (let i = 0; i < n; i += 1) { const x = -W / 2 + (i + 0.5) * (W / n); if (i % 3 === 1) { g.add(cyl(0.13, 0.1, 0.17, lit('#a8743f'), x, 0.445, -0.46, 16)); for (let k = 0; k < 6; k += 1) g.add(stick([x + rnd(-0.05, 0.05), 0.4, -0.46 + rnd(-0.05, 0.05)], [x + rnd(-0.14, 0.14), 0.78 + rnd(0.08), -0.46 + rnd(-0.08, 0.06)], 0.028, 0.022, pick(['#c98a3f', '#b8752f']))); } else for (let k = 0; k < 3; k += 1) g.add(loaf(2, x + (k - 1) * 0.11, 0.36 + (k === 1) * 0.045, -0.44 + (k % 2) * 0.05)); } for (const [x, c] of [[-0.34, '#f3e4e8'], [-0.02, '#6b3f22'], [0.3, '#f6edd2']]) { const X = x * W; g.add(cyl(0.02, 0.07, 0.13, lit('#f4f1ea'), X, 0.065, -0.17, 14), cyl(0.17, 0.17, 0.014, lit('#f4f1ea'), X, 0.137, -0.17, 26), cyl(0.135, 0.135, 0.1, lit(c), X, 0.194, -0.17, 26)); for (let i = 0; i < 8; i += 1) g.add(dot(0.018, i % 2 ? '#c92f3f' : '#fffaf0', X + Math.cos(i * 0.785) * 0.1, 0.254, -0.17 + Math.sin(i * 0.785) * 0.1)); } for (const x of [-0.18, 0.14, 0.42]) g.add(block(0.2, 0.02, 0.2, '#efe6d6', x * W, 0.01, -0.18), ...[0, 1, 2, 3].map((i) => { const o = new T.Mesh(new T.TorusGeometry(0.03, 0.017, 8, 16), lit(['#e88fb0', '#6b3f22', '#e8c27a', '#f3efe6'][i])); o.rotation.x = Math.PI / 2; o.position.set(x * W + (i % 2 ? 0.045 : -0.045), 0.04, -0.18 + (i > 1 ? 0.045 : -0.045)); return o; })); },
  Shoes: (g, W) => { g.add(block(W, 1.85, 0.02, '#e9e0cc', 0, 0.92, -0.94)); const C = ['#7a3b26', '#1f2226', '#c9503f', '#2f5f8a', '#d9b15a', '#5b7a52', '#efe8da']; const n = Math.floor(W / 0.36); for (const [y, z] of [[1.2, -0.8], [0.78, -0.8]]) { g.add(shelfBoard(W, y, z, '#f4efe4', 0.28)); for (let i = 0; i < n; i += 1) g.add(shoePair(pick(C), -W / 2 + (i + 0.5) * (W / n), y + 0.03, z, pick([0, 1, 0]))); } for (let i = 0; i < n; i += 1) { const x = -W / 2 + (i + 0.5) * (W / n); const h = [0.4, 0.26, 0.14][i % 3]; g.add(cyl(0.17, 0.17, h, lit(['#c9a24a', '#f6f0e2', '#8a9a6a'][i % 3]), x, h / 2, -0.42, 26), shoePair(C[i % 7], x, h + 0.02, -0.44, i % 3 === 1 ? 2 : i % 2)); if (i < n - 1) g.add(shoePair(C[(i * 3 + 2) % 7], x + W / n / 2, 0.02, -0.16, i % 2)); } for (const k of [-1, 1]) g.add(block(0.24, 0.12, 0.17, '#b8433a', k * W * 0.44, 0.06, -0.72), block(0.24, 0.12, 0.17, '#efe6d6', k * W * 0.44, 0.18, -0.72), block(0.24, 0.12, 0.17, '#2f5f8a', k * W * 0.44, 0.3, -0.72)); },
  Pharmacy: (g, W) => { g.add(block(W, 1.85, 0.02, '#eef7f1', 0, 0.92, -0.94), block(0.17, 0.5, 0.03, '#2fa866', 0, 1.42, -0.9), block(0.5, 0.17, 0.03, '#2fa866', 0, 1.42, -0.9)); for (const y of [0.42, 0.74]) { g.add(shelfBoard(W, y, -0.78, '#ffffff', 0.26)); let x = -W / 2 + 0.08; while (x < W / 2 - 0.1) { const c = pick(['#2f8fc4', '#f0f4f4', '#e8743a', '#58b08a', '#d8455a', '#f2d14a']); if (rnd() < 0.45) { g.add(tin(0.038, rnd(0.12, 0.17), c, x + 0.04, y + 0.015, -0.76), tin(0.024, 0.035, '#ffffff', x + 0.04, y + 0.15, -0.76)); x += 0.1; } else { const w = rnd(0.08, 0.13); const h = rnd(0.09, 0.17); g.add(block(w, h, 0.08, '#fbfdfc', x + w / 2, y + 0.015 + h / 2, -0.76), block(w * 1.01, h * 0.4, 0.082, c, x + w / 2, y + 0.015 + h * 0.3, -0.76)); x += w + 0.015; } } } g.add(block(W, 0.14, 0.42, '#d5ebdf', 0, 0.07, -0.36)); for (const [i, x] of [-0.36, -0.12, 0.14, 0.38].entries()) { const X = x * W; for (let k = 0; k < 6; k += 1) { const row = k < 3 ? 0 : k < 5 ? 1 : 2; const c = ['#2f8fc4', '#58b08a', '#e88fb0', '#f0a83a'][i]; const X2 = X + (k < 3 ? k - 1 : k < 5 ? k - 3.5 : 0) * 0.13; const Y = 0.14 + row * 0.12; if (i % 2) g.add(block(0.12, 0.115, 0.09, '#fbfdfc', X2, Y + 0.058, -0.34), block(0.121, 0.04, 0.092, c, X2, Y + 0.05, -0.34)); else g.add(tin(0.05, 0.09, c, X2, Y, -0.34), tin(0.051, 0.022, '#ffffff', X2, Y + 0.09, -0.34)); } } g.add(block(0.5, 0.34, 0.015, '#ffffff', -W * 0.3, 1.3, -0.9), block(0.34, 0.05, 0.005, '#2fa866', -W * 0.3, 1.38, -0.89), block(0.4, 0.025, 0.005, '#9ab', -W * 0.3, 1.28, -0.89), block(0.3, 0.025, 0.005, '#9ab', -W * 0.3, 1.22, -0.89)); },
  'Tea & Co': (g, W) => { g.add(block(W, 1.85, 0.02, '#e4dcc0', 0, 0.92, -0.94)); const C = ['#b8433a', '#2f5d50', '#d9a441', '#24406b', '#7a4a72', '#c97a4a']; for (const y of [0.66, 0.98, 1.3]) { g.add(shelfBoard(W, y, -0.8, '#6f4526')); const n = Math.floor(W / 0.17); for (let i = 0; i < n; i += 1) { const x = -W / 2 + (i + 0.5) * (W / n); const c = C[(i + Math.round(y * 10)) % 6]; g.add(tin(0.062, 0.18, c, x, y + 0.015, -0.8, 16), tin(0.064, 0.03, shade(c, 0.7), x, y + 0.19, -0.8, 16), block(0.075, 0.075, 0.01, '#f4ead0', x, y + 0.1, -0.74)); } } g.add(block(W, 0.26, 0.28, '#8a5a34', 0, 0.13, -0.5)); const n = Math.floor(W / 0.44); for (let i = 0; i < n; i += 1) { const x = -W / 2 + (i + 0.5) * (W / n); g.add(pot(['#f3efe6', '#3f6b8f', '#c9503f', '#5a8a6a', '#e0b24a'][i % 5], x, 0.26, -0.5, 1.35)); const X = x + W / n / 2; if (i < n - 1) g.add(block(0.32, 0.012, 0.2, '#b98150', X, 0.012, -0.19), pot(['#2c2a28', '#e4a6b0'][i % 2], X - 0.04, 0.018, -0.2, 0.9), teacup('#f3efe6', X + 0.11, 0.018, -0.13), teacup('#f3efe6', X - 0.12, 0.018, -0.11)); } for (const x of [-0.3, 0.06, 0.38]) { const l = ball(0.13, lit('#f6e3b0'), x * W, 1.62, -0.35, 18); l.scale.y = 0.85; g.add(l, stick([x * W, 1.74, -0.35], [x * W, 1.88, -0.35], 0.004, 0.004, '#333'), cyl(0.05, 0.05, 0.015, lit('#8a3f3a'), x * W, 1.51, -0.35, 14)); } },
  'Hotel Anna': (g, W) => { g.add(block(W, 1.85, 0.02, '#c9a27a', 0, 0.92, -0.94), block(W, 0.5, 0.03, '#7b5030', 0, 0.25, -0.925)); for (const k of [-1, 1]) g.add(solid(grid(30, 8, (u, v) => { const y = v * 1.86; const pull = 1 - 0.45 * Math.exp(-((y - 0.6) ** 2) * 5); return [k * (W / 2 - (1 - u) * W * 0.24 * pull), y, -0.14 + Math.sin(u * 32) * 0.03]; }), lit('#8f2f38', { side: T.DoubleSide })), stick([k * (W / 2 - W * 0.14), 0.6, -0.1], [k * W * 0.49, 0.68, -0.1], 0.016, 0.016, '#d8b55a')); g.add(block(0.62, 0.2, 0.42, '#3f6b62', -W * 0.1, 0.22, -0.5), block(0.62, 0.46, 0.12, '#3f6b62', -W * 0.1, 0.48, -0.7), block(0.11, 0.3, 0.42, '#36594f', -W * 0.1 - 0.32, 0.3, -0.5), block(0.11, 0.3, 0.42, '#36594f', -W * 0.1 + 0.32, 0.3, -0.5), block(0.24, 0.22, 0.09, '#d8a13f', -W * 0.1, 0.46, -0.58)); const x = W * 0.16; g.add(cyl(0.19, 0.19, 0.02, lit('#6f4526'), x, 0.38, -0.5, 24), cyl(0.02, 0.02, 0.38, lit('#4a2f1c'), x, 0.19, -0.5, 10), cyl(0.035, 0.055, 0.2, lit('#d8b55a', { metalness: 0.5 }), x, 0.49, -0.5, 14), cyl(0.085, 0.14, 0.17, new T.MeshBasicMaterial({ color: '#ffe2a0' }), x, 0.67, -0.5, 24)); g.add(block(0.62, 0.44, 0.02, '#d8b55a', -W * 0.1, 1.25, -0.91), block(0.54, 0.36, 0.01, '#4f7f9c', -W * 0.1, 1.25, -0.895), block(0.54, 0.13, 0.012, '#6f8f5a', -W * 0.1, 1.135, -0.894), dot(0.045, '#ffd98a', -W * 0.02, 1.33, -0.9)); for (let i = 0; i < 9; i += 1) { const a = i * 2.4; const l = ball(0.1, lit(shade('#3f7f4a', rnd(0.75, 1.2))), W * 0.3 + Math.cos(a) * 0.11, 0.5 + (i % 3) * 0.14, -0.62 + Math.sin(a) * 0.09, 10); l.scale.set(0.42, 1.7, 0.2); l.rotation.set(Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.55); g.add(l); } g.add(cyl(0.11, 0.08, 0.28, lit('#e8e4dc'), W * 0.3, 0.14, -0.62, 16)); },
};
const SHOPS = [['Bakery', '#a84e2c'], ['Books', '#2f5d50'], ['Flowers', '#84507a'], ['Cafe Nord', '#2d4a6b'], ['Shoes', '#77692f'], ['Hotel Anna', '#6b2f3a'], ['Tea & Co', '#3f6b4a'], ['Pharmacy', '#e4ece6']];
let shine;
/** One house front with a shop. Its front looks to +z. */
export function house(w = 6, floors = 3, { color, shop, brick: b, winter = false } = {}) {
  const base = color ?? pick(['#d9c3a0', '#c98f6f', '#e6ddcc', '#a9b8b2', '#d6b26e', '#b9756a', '#9fb0c4']); const H = 3.3 + floors * 3; const G = 3.2; const wall = b ? brick(base, w / 1.6, H / 1.6) : plaster(base, w / 2, H / 2); const g = group(box(w, H - G, 5, wall, 0, G + (H - G) / 2, -2.5, 0), box(w, G, 3.8, wall, 0, G / 2, -3.1, 0));
  const trim = mat('#f2ece0'); const dark = mat('#39424d', { roughness: 0.12, metalness: 0.3 }); g.add(box(w + 0.3, 0.25, 0.5, trim, 0, H, 0, 0.05), box(w, 0.14, 0.16, trim, 0, 3.35, 0.02, 0.03));
  const n = Math.max(2, Math.floor(w / 1.9));
  for (let f = 0; f < floors; f += 1) for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * w; const y = 4.9 + f * 3; g.add(box(1.02, 1.62, 0.1, trim, x, y, 0, 0.02), box(0.84, 1.44, 0.06, dark, x, y, 0.04, 0), box(0.035, 1.44, 0.07, trim, x, y, 0.045, 0), box(0.84, 0.035, 0.07, trim, x, y + 0.2, 0.045, 0), box(1.12, 0.07, 0.2, trim, x, y - 0.84, 0.07, 0.01)); const cloth = pick(['#e9e2d2', '#cfd8d8', '#d9c0a8', null]); if (cloth) for (const k of [-1, 1]) g.add(box(0.13 + rnd(0.07), 1.4, 0.012, mat(cloth), x + k * 0.33, y, 0.073, 0));
    if (rnd() < 0.3 && !winter) { g.add(box(0.9, 0.16, 0.2, '#7b5138', x, y - 0.72, 0.16, 0.02)); for (let k = 0; k < 10; k += 1) g.add(ball(rnd(0.05, 0.085), pick(['#c9425c', '#e0a13a', '#4f8a4a', '#5a9a52', '#4f8a4a']), x - 0.4 + k * 0.09, y - 0.6 + rnd(0.05), 0.18 + rnd(-0.04, 0.05), 8)); }
  }
  // The shop: a frame around a real display behind glass
  const [name, tone] = shop ? SHOPS.find((s) => s[0] === shop) : pick(SHOPS); const pale = name === 'Pharmacy'; const t = mat(tone, { roughness: 0.55 }); const deep = mat(shade(tone, 0.72), { roughness: 0.55 }); const F = 0.05; const ww = w * 0.52; const wx = -w * 0.16; const low = 0.5; const high = 2.42; const dx = w * 0.29; const dw = 1.0;
  const post = (x1, x2, y1, y2, m = t, z = F, d = 1.2) => g.add(box(x2 - x1, y2 - y1, d, m, (x1 + x2) / 2, (y1 + y2) / 2, z - d / 2, 0)); post(-w * 0.49, wx - ww / 2, 0, G); post(wx + ww / 2, dx - dw / 2, 0, G); post(dx + dw / 2, w * 0.49, 0, G); post(wx - ww / 2, wx + ww / 2, 0, low); post(wx - ww / 2, wx + ww / 2, high, G); post(dx - dw / 2, dx + dw / 2, 2.25, G); post(-w * 0.49, w * 0.49, 0, 0.14, deep, F + 0.05, 0.1); g.add(box(ww * 0.94, low * 0.52, 0.02, deep, wx, low * 0.56, F + 0.012, 0.008));
  const sign = mat('#fff', { map: text([name], { w: 1024, h: 128, back: tone, color: pale ? '#1f7a4c' : '#fff6e0', size: 82 }), roughness: 0.6 }); g.add(box(w * 0.94, 0.55, 0.12, t, 0, 2.86, F + 0.03, 0), box(w * 0.96, 0.05, 0.18, trim, 0, 3.16, F + 0.05, 0.01), box(w * 0.96, 0.03, 0.15, trim, 0, 2.57, F + 0.04, 0.005)); const board = plane(4.4 * 0.95, 0.52, sign, 0, 2.86, F + 0.093); board.castShadow = false; g.add(board);
  const show = group(block(ww, 0.02, 1.0, '#a97c4c', 0, 0.0, -0.5), block(ww, 0.02, 1.0, '#f4ead4', 0, high - low, -0.5)); for (const k of [-1, 1]) show.add(block(0.02, high - low, 1.0, '#e4d6b8', k * ww * 0.499, (high - low) / 2, -0.5)); show.add(block(ww, high - low, 0.01, '#e8d5ae', 0, (high - low) / 2, -0.96)); for (const e of [-1, 1]) show.add(block(0.012, 0.78, 0.52, '#6f4526', e * ww * 0.485, 1.12, -0.52), block(0.012, 0.7, 0.44, pale ? '#bfe3cf' : shade(tone, 1.35), e * ww * 0.482, 1.12, -0.52), block(0.012, 0.1, 0.32, '#fff6e0', e * ww * 0.479, 1.28, -0.52), block(0.012, 0.04, 0.24, '#fff6e0', e * ww * 0.479, 1.12, -0.52), block(0.012, 0.04, 0.28, '#fff6e0', e * ww * 0.479, 1.03, -0.52)); WINDOWS[name](show, ww - 0.1); show.traverse((o) => { if (o.isMesh) o.castShadow = false; }); g.add(at(show, wx, low, F - 0.1));
  const edge = pale ? mat('#2f8a5a') : mat(shade(tone, 1.5), { roughness: 0.4 }); for (const x of [-0.5, 0.5]) g.add(box(0.06, high - low, 0.07, edge, wx + x * ww, (low + high) / 2, F + 0.01, 0.01)); g.add(box(0.035, high - low, 0.05, edge, wx, (low + high) / 2, F, 0.01), box(ww + 0.06, 0.06, 0.09, edge, wx, low, F + 0.02, 0.01), box(ww + 0.06, 0.06, 0.07, edge, wx, high, F + 0.01, 0.01));
  shine ??= canvas(512, 256, (c, W, K) => { c.clearRect(0, 0, W, K); const band = (x, k, a) => { const q = c.createLinearGradient(x, 0, x + k, 0); q.addColorStop(0, `rgba(235,245,255,${a})`); q.addColorStop(1, `rgba(235,245,255,${a * 0.35})`); c.fillStyle = q; c.beginPath(); c.moveTo(x + 70, 0); c.lineTo(x + k + 70, 0); c.lineTo(x + k - 40, K); c.lineTo(x - 40, K); c.fill(); }; c.fillStyle = 'rgba(190,215,235,.07)'; c.fillRect(0, 0, W, K); band(40, 90, 0.2); band(150, 22, 0.16); band(330, 60, 0.13); });
  const glass = new T.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false }); const pane = new T.Mesh(new T.PlaneGeometry(ww, high - low), glass); pane.position.set(wx, (low + high) / 2, F - 0.02); g.add(pane);
  // Door
  g.add(box(dw, 2.25, 0.05, mat('#4a3a2c'), dx, 1.12, -0.42, 0), box(dw, 0.1, 0.5, mat('#b9b3a8'), dx, 0.05, -0.14, 0)); const leaf = pale ? mat('#2f8a5a', { roughness: 0.4 }) : mat(shade(tone, 1.18), { roughness: 0.4 }); const door = group(box(dw, 0.6, 0.06, leaf, 0, 0.3, 0, 0), box(dw, 0.13, 0.06, leaf, 0, 2.08, 0, 0), box(0.12, 2.15, 0.06, leaf, -dw / 2 + 0.06, 1.07, 0, 0), box(0.12, 2.15, 0.06, leaf, dw / 2 - 0.06, 1.07, 0, 0), box(dw - 0.3, 0.36, 0.02, mat(shade(tone, 0.85)), 0, 0.32, 0.035, 0.008), box(0.035, 0.34, 0.05, mat('#d8b55a', { metalness: 0.6, roughness: 0.3 }), -dw / 2 + 0.07, 1.12, 0.055, 0.012), box(0.26, 0.13, 0.012, mat('#fff', { map: text(['OPEN'], { w: 256, h: 128, size: 70, color: '#1f6b4a', back: '#fffaf0' }) }), 0.02, 1.55, 0.03, 0)); g.add(at(door, dx, 0.1, -0.16)); const pane2 = new T.Mesh(new T.PlaneGeometry(dw - 0.24, 1.42), glass); pane2.position.set(dx, 1.4, -0.16); g.add(pane2);
  if (!winter && (rnd() < 0.65 || name === 'Hotel Anna' || name === 'Bakery')) { const a = canvas(512, 64, (c) => { for (let i = 0; i < 16; i += 1) { c.fillStyle = i % 2 ? (pale ? '#2f8a5a' : tone) : '#f6efe0'; c.fillRect(i * 32, 0, 32, 64); } }); const m = mat('#fff', { map: a, side: T.DoubleSide }); const awning = plane(w * 0.58, 0.72, m, wx, 2.42, F + 0.36); awning.rotation.x = -1.02; const flap = plane(w * 0.58, 0.14, m, wx, 2.17, F + 0.665); g.add(awning, flap); }
  if (name === 'Flowers' && !winter) for (let i = 0; i < 5; i += 1) g.add(bouquet(pick(['#d8456a', '#f0b93a', '#9a5fc0', '#ef7f4a', '#f3efe6']), wx - ww * 0.42 + i * ww * 0.2, 0, 0.28 + (i % 2) * 0.05, 1.5)); if (name === 'Pharmacy') { const m = mat('#2fc474', { emissive: '#17a457', emissiveIntensity: 0.7 }); g.add(box(0.05, 0.05, 0.42, dark, w * 0.44, 3.62, 0.2, 0), box(0.08, 0.56, 0.18, m, w * 0.44, 3.62, 0.62, 0.01), box(0.08, 0.18, 0.56, m, w * 0.44, 3.62, 0.62, 0.01)); } if (name === 'Cafe Nord' || name === 'Tea & Co') { const chalk = mat('#fff', { map: text(name === 'Tea & Co' ? [{ text: 'Tea', size: 74, y: 130 }, { text: 'of the day', y: 205 }] : [{ text: 'Coffee', size: 66, y: 130 }, { text: 'and cake', y: 205 }], { w: 256, h: 384, back: '#26302d', color: '#f4f1e6', size: 46 }) }); const a = group(box(0.5, 0.8, 0.03, mat('#8a5a34'), 0, 0.42, 0, 0.005), plane(0.43, 0.7, chalk, 0, 0.44, 0.017)); a.rotation.x = -0.16; g.add(at(group(a), w * 0.05, 0, 0.42, 0.15)); }
  return bake(g);
}
export function car(color = '#b8433a') {
  const m = new T.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, metalness: 0.2 }); const glass = mat('#1f2a33', { roughness: 0.08 }); const g = group(box(1.75, 0.55, 4.1, m, 0, 0.62, 0, 0.2), box(1.5, 0.55, 2.1, glass, 0, 1.08, -0.15, 0.22), box(1.42, 0.1, 1.75, m, 0, 1.37, -0.15, 0.05)); for (const x of [-1, 1]) for (const z of [-1.08, -0.1, 0.8]) { const post = box(0.07, 0.56, 0.1, m, x * 0.73, 1.1, z, 0.02); post.rotation.x = (z + 0.1) * -0.28; g.add(post); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const w = cyl(0.32, 0.32, 0.22, '#1b1b1d', x * 0.8, 0.32, z * 1.3); w.rotation.z = Math.PI / 2; const hub = cyl(0.17, 0.17, 0.23, mat('#c6c9ce', { metalness: 0.8, roughness: 0.3 }), x * 0.805, 0.32, z * 1.3); hub.rotation.z = Math.PI / 2; g.add(w, hub); }
  for (const x of [-1, 1]) g.add(box(0.34, 0.14, 0.05, new T.MeshBasicMaterial({ color: '#fff3d0' }), x * 0.6, 0.7, 2.04, 0.02), box(0.3, 0.12, 0.05, mat('#c21f1f', { emissive: '#900' }), x * 0.62, 0.72, -2.04, 0.02)); return g;
}
export const streetLamp = (h = 4.2) => group(cyl(0.05, 0.08, h, '#2b332f', 0, h / 2, 0), cyl(0.13, 0.16, 0.3, '#2b332f', 0, 0.15, 0), solid(new T.CylinderGeometry(0.17, 0.11, 0.38, 6), mat('#fbe9c0', { emissive: '#8a6a30', emissiveIntensity: 0.4 }), 0, h + 0.2, 0), solid(new T.ConeGeometry(0.22, 0.18, 6), mat('#2b332f'), 0, h + 0.48, 0));
export const bench = () => { const g = group(); const m = wood('#9b6a3c', 1, 1, 1); for (let i = 0; i < 3; i += 1) g.add(box(1.6, 0.035, 0.12, m, 0, 0.45, -0.14 + i * 0.14, 0.01), i < 2 ? box(1.6, 0.11, 0.035, m, 0, 0.64 + i * 0.16, -0.23 - i * 0.03, 0.01) : group()); for (const x of [-0.65, 0.65]) g.add(box(0.06, 0.45, 0.42, '#30353a', x, 0.22, 0, 0.02), box(0.05, 0.5, 0.05, '#30353a', x, 0.65, -0.25, 0.02)); return g; };

// ---- Gym ----
const IRON = (c = '#23262b') => mat(c, { roughness: 0.45, metalness: 0.45 }); const STEEL = () => mat('#c9cdd2', { roughness: 0.28, metalness: 0.75 });
/** A bar along x, with plates [radius, colour] from the inside out. The middle of the bar is at the origin. */
export function barbell(plates = [[0.225, '#b8322c'], [0.225, '#2c5fa8']], { long = 1.1 } = {}) {
  const g = group(); const lie = (o, x) => { o.rotation.z = Math.PI / 2; o.position.x = x; g.add(o); return o; }; lie(cyl(0.0145, 0.0145, 1.32, STEEL(), 0, 0, 0, 16), 0);
  for (const k of [-1, 1]) { lie(cyl(0.025, 0.025, long - 0.65, STEEL(), 0, 0, 0, 18), k * (0.65 + (long - 0.65) / 2)); lie(cyl(0.037, 0.037, 0.02, STEEL(), 0, 0, 0, 18), k * 0.652); let x = 0.672; for (const [r, c] of plates) { const m = mat(c, { roughness: 0.6 }); lie(cyl(r, r, 0.052, m, 0, 0, 0, 40), k * (x + 0.026)); lie(cyl(r * 0.84, r * 0.84, 0.056, mat(shade(c, 0.78), { roughness: 0.6 }), 0, 0, 0, 40), k * (x + 0.026)); lie(cyl(0.05, 0.05, 0.062, STEEL(), 0, 0, 0, 24), k * (x + 0.026)); x += 0.057; } lie(cyl(0.036, 0.036, 0.022, IRON('#3a3f46'), 0, 0, 0, 18), k * (x + 0.013)); lie(cyl(0.0148, 0.0148, 0.3, mat('#9da2a8', { roughness: 0.75, metalness: 0.4 }), 0, 0, 0, 16), k * 0.3); }
  return g;
}
export function dumbbell(size = 1, color = '#2b2e33') { const g = group(); const h = cyl(0.0145, 0.0145, 0.15, STEEL(), 0, 0, 0, 14); h.rotation.z = Math.PI / 2; g.add(h); for (const k of [-1, 1]) for (const [r, x, w] of [[0.055, 0.095, 0.05], [0.046, 0.125, 0.018]]) { const o = cyl(r * size, r * size, w * size, mat(color, { roughness: 0.6 }), k * (0.05 + (x - 0.05) * size), 0, 0, 8); o.rotation.set(0, 0, Math.PI / 2); g.add(o); } return g; }
/** Racks of weights against a wall, fronts to +z. */
export function dumbbellRack(w = 2.2) { const g = group(); const m = IRON(); for (const k of [-1, 1]) g.add(box(0.06, 1.0, 0.07, m, k * w * 0.47, 0.5, -0.14, 0.008), box(0.06, 0.05, 0.6, m, k * w * 0.47, 0.03, 0, 0.008)); [[0.25, 0.1, 1.35], [0.6, 0, 1.15], [0.95, -0.1, 0.9]].forEach(([y, z, s]) => { for (const d of [-0.05, 0.06]) g.add(box(w, 0.025, 0.05, m, 0, y - (d > 0) * 0.025, z + d, 0.004)); const n = Math.floor(w / (0.27 * s ** 0.5)); for (let i = 0; i < n; i += 1) { const d = dumbbell(s); d.rotation.y = Math.PI / 2; d.position.set(-w / 2 + (i + 0.5) * (w / n), y + 0.056 * s, z); g.add(d); } }); return bake(g); }
/** A squat rack; the hooks hold a bar at height `h`, at z = 0. It opens to +z. */
export function rack(h = 1.38, color = '#b8322c') { const g = group(); const m = mat(color, { roughness: 0.4, metalness: 0.2 }); const d = IRON(); for (const k of [-1, 1]) { g.add(box(0.07, 2.3, 0.07, m, k * 0.56, 1.15, -0.07, 0.008), box(0.07, 2.3, 0.07, m, k * 0.56, 1.15, -1.0, 0.008), box(0.07, 0.07, 1.25, m, k * 0.56, 0.035, -0.5, 0.008), box(0.06, 0.06, 0.95, m, k * 0.56, 2.24, -0.53, 0.008), box(0.05, 0.03, 0.09, d, k * 0.56, h - 0.032, 0.0, 0.004), box(0.05, 0.08, 0.015, d, k * 0.56, h - 0.005, 0.04, 0.003), box(0.045, 0.05, 0.86, d, k * 0.56, 0.62, -0.53, 0.006)); for (let y = 0.3; y < 2.2; y += 0.1) g.add(cyl(0.011, 0.011, 0.002, '#17181a', k * 0.56, y, -0.034, 10)); g.children.slice(-19).forEach((o) => { if (o.geometry.type === 'CylinderGeometry') o.rotation.x = Math.PI / 2; }); } g.add(box(1.2, 0.07, 0.07, m, 0, 2.26, -0.07, 0.008), box(1.2, 0.07, 0.07, m, 0, 2.26, -1.0, 0.008), box(1.2, 0.07, 0.07, m, 0, 0.3, -1.0, 0.008)); return bake(g); }
/** A flat bench along z; `stands` hold a bar over the end at -z. */
export function gymBench({ stands = true, pad = '#25282d' } = {}) { const g = group(); const m = mat('#d9dcdf', { roughness: 0.4, metalness: 0.2 }); g.add(box(0.29, 0.075, 1.22, mat(pad, { roughness: 0.5 }), 0, 0.425, 0, 0.03), box(0.06, 0.06, 1.1, m, 0, 0.35, 0, 0.008)); for (const z of [-0.5, 0.5]) g.add(box(0.07, 0.34, 0.07, m, 0, 0.18, z, 0.008), box(0.5, 0.05, 0.08, m, 0, 0.025, z, 0.01)); if (stands) for (const k of [-1, 1]) g.add(box(0.06, 0.98, 0.06, m, k * 0.45, 0.49, -0.66, 0.008), box(0.055, 0.03, 0.1, IRON(), k * 0.45, 0.955, -0.6, 0.004), box(0.055, 0.075, 0.015, IRON(), k * 0.45, 0.98, -0.55, 0.003), box(0.08, 0.05, 0.6, m, k * 0.45, 0.025, -0.62, 0.01)); if (stands) g.add(box(0.96, 0.05, 0.05, m, 0, 0.3, -0.66, 0.008)); return bake(g); }
/** A treadmill; the runner looks to -z. */
export function treadmill() { const m = IRON('#33383f'); const g = group(box(0.78, 0.16, 1.75, m, 0, 0.1, 0, 0.03), box(0.5, 0.012, 1.6, mat('#17181a', { roughness: 0.9 }), 0, 0.184, 0, 0), box(0.8, 0.09, 0.32, mat('#b8322c', { roughness: 0.4 }), 0, 0.19, -0.78, 0.03)); for (const k of [-1, 1]) g.add(limb([k * 0.36, 0.18, -0.7], [k * 0.36, 1.12, -0.82], 0.028, 0.026, m), limb([k * 0.36, 1.02, -0.8], [k * 0.36, 0.97, -0.3], 0.021, 0.021, m)); const s = box(0.66, 0.36, 0.05, m, 0, 1.24, -0.84, 0.02); s.rotation.x = -0.4; const p = plane(0.44, 0.22, new T.MeshBasicMaterial({ color: '#4fc0d8' }), 0, 0.02, 0.027); s.add(p); g.add(s); return g; }
export const kettlebell = (color = '#2b2e33', s = 1) => { const m = mat(color, { roughness: 0.5 }); const h = solid(new T.TorusGeometry(0.052, 0.0135, 10, 22), m, 0, 0.2, 0); h.scale.y = 1.15; return at(group(ball(0.092, m, 0, 0.088, 0, 24), h), 0, 0, 0, 0, s); };
/** Body for sports: how to stand with a bar on the shoulders. k = 0 standing, 1 = deepest point. `bar` gets its place. */
export function squatPose(k, bar) {
  const d = smooth(k); const lean = 0.1 + d * 0.62; const hip = [0, mix(0.888, 0.5, d), mix(0.0, -0.2, d)]; const y = hip[1] + 0.475 * Math.cos(lean) + 0.105 * Math.sin(lean); const z = hip[2] + 0.475 * Math.sin(lean) - 0.105 * Math.cos(lean); if (bar) bar.position.set(0, y + 0.012, z - 0.012);
  const arm = (s) => ({ at: [s * 0.34, y - 0.052, z + 0.03], f: [0, 1, -0.35], n: [0, 0.3, 1], c: 0.95, pole: [s * 0.35, -1, -0.45] }); const foot = (s) => ({ at: [s * 0.185, ANKLE, 0.02], out: s * 0.38, knee: [s * 0.42, 0, 1] });
  return { hip, tilt: lean * 0.72, lean: lean * 0.28, arms: [arm(1), arm(-1)], feet: [foot(1), foot(-1)], effort: d > 0.35 };
}
