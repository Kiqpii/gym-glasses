// Building blocks of the test clips: materials, furniture, people, streets.
// Everything is made here with code. Sizes are in metres.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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
  return g;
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
const SKIN = { light: '#f0c3a2', tan: '#d39a6e', brown: '#9a6440', dark: '#6a4330' };
/** look: { skin, hair, style: short|long|bun|curly|bald, shirt, glasses, beard, scale } */
export function person(look = {}) {
  const { skin = 'light', hair = '#3a2417', style = 'short', shirt = '#4f7ca8', trousers = '#39414f', glasses = false, beard = false, scale = 1, sitting = false } = look;
  const s = mat(SKIN[skin], { roughness: 0.6 }); const h = mat(hair, { roughness: 0.85 }); const c = fabric(shirt, 4, 4); const p = fabric(trousers, 3, 3);
  const root = group(); const body = group(); root.add(body);
  const hip = sitting ? 0.48 : 0.9;
  body.position.y = hip;
  body.add(lathe([[0, -0.1], [0.16, -0.11], [0.185, -0.1], [0.18, 0.03], [0.16, 0.2], [0.185, 0.38], [0.18, 0.47], [0.12, 0.54], [0.055, 0.565], [0, 0.57]], c, 0, 0, 0)); body.children[0].scale.z = 0.72;
  body.add(limb([0, 0.52, 0], [0, 0.64, 0.01], 0.052, 0.048, s));
  const collar = solid(new T.TorusGeometry(0.066, 0.016, 10, 26), c, 0, 0.553, 0.005); collar.rotation.x = Math.PI / 2 + 0.15; body.add(collar);
  for (const k of [-1, 1]) {
    if (sitting) root.add(limb([k * 0.09, hip, 0.02], [k * 0.11, hip + 0.02, 0.44], 0.085, 0.062, p), limb([k * 0.11, hip, 0.44], [k * 0.11, 0.08, 0.46], 0.06, 0.045, p), box(0.09, 0.07, 0.24, '#2a2a2e', k * 0.11, 0.035, 0.51, 0.03));
    else root.add(limb([k * 0.085, hip, 0], [k * 0.095, 0.48, 0.01], 0.088, 0.062, p), limb([k * 0.095, 0.48, 0.01], [k * 0.1, 0.09, -0.01], 0.06, 0.045, p), box(0.09, 0.075, 0.25, '#2a2a2e', k * 0.1, 0.038, 0.045, 0.03));
  }
  // Head
  const head = group(); head.position.set(0, 0.725, 0.014); body.add(head);
  const skull = ball(0.108, s, 0, 0, 0, 48); const sp = skull.geometry.attributes.position;
  for (let i = 0; i < sp.count; i += 1) { const y = sp.getY(i); const low = Math.max(0, -y / 0.108); sp.setXYZ(i, sp.getX(i) * 0.9 * (1 - 0.2 * low ** 1.6), y * (1.14 + 0.1 * low), sp.getZ(i) * 0.96 * (sp.getZ(i) < 0 ? 1 - 0.25 * low : 1)); } skull.geometry.computeVertexNormals(); head.add(skull);
  const nose = ball(0.017, s, 0, -0.012, 0.106, 18); nose.scale.set(0.85, 1.25, 1); head.add(nose);
  const eyes = []; const lids = [];
  for (const k of [-1, 1]) {
    const ear = ball(0.023, s, k * 0.098, -0.008, -0.004, 16); ear.scale.set(0.45, 1.15, 0.8); head.add(ear);
    const white = ball(0.0165, mat('#fbfaf6', { roughness: 0.2 }), k * 0.036, 0.018, 0.0885, 20); white.scale.set(1.12, 0.92, 0.6);
    const iris = group(ball(0.0105, mat('#4a3322', { roughness: 0.1 }), 0, 0, 0, 16), ball(0.0026, new T.MeshBasicMaterial({ color: '#fff' }), 0.0035, 0.0035, 0.0095, 8)); iris.position.set(k * 0.036, 0.018, 0.0945); iris.scale.z = 0.6;
    const lid = ball(0.0178, s, k * 0.036, 0.018, 0.0885, 18); lid.scale.set(1.14, 0.5, 0.66); head.add(white, iris, lid); eyes.push(iris); lids.push(lid);
    const brow = box(0.034, 0.0065, 0.008, h, k * 0.037, 0.045, 0.099, 0.003); brow.rotation.set(-0.2, k * 0.25, k * 0.04); head.add(brow);
  }
  const lip = mat(new T.Color(SKIN[skin]).lerp(new T.Color('#b5453f'), 0.5), { roughness: 0.45 }); const lips = ball(0.024, lip, 0, -0.058, 0.0865, 24); lips.scale.set(1, 0.3, 0.32); lips.position.z = 0.0885;
  const inside = ball(0.018, mat('#3a1414'), 0, -0.058, 0.0925, 20); const teeth = box(0.02, 0.004, 0.004, '#fff', 0, -0.054, 0.0965, 0.001); const smile = solid(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-0.025, -0.05, 0.0905), new T.Vector3(0, -0.076, 0.0955), new T.Vector3(0.025, -0.05, 0.0905)), 20, 0.0034, 8), lip); head.add(lips, inside, teeth, smile);
  // Hair
  if (style !== 'bald') {
    const cap = solid(new T.SphereGeometry(0.117, 36, 24, 0, Math.PI * 2, 0, 1.45), h, 0, 0.018, -0.012); cap.scale.set(0.94, 1.1, 1); cap.rotation.x = -0.42; head.add(cap);
    if (style === 'short') for (let i = 0; i < 9; i += 1) { const t = ball(0.03, h, -0.07 + i * 0.0175, 0.098 + rnd(0.012), 0.052 - Math.abs(i - 4) * 0.006, 12); t.scale.set(0.8, 0.6, 1.3); head.add(t); }
    if (style === 'long' || style === 'bun') { const fringe = ball(0.07, h, 0.03, 0.09, 0.05, 24); fringe.scale.set(1.15, 0.45, 0.85); fringe.rotation.z = -0.35; const f2 = fringe.clone(); f2.position.x = -0.045; f2.rotation.z = 0.5; f2.scale.multiplyScalar(0.8); head.add(fringe, f2); }
    if (style === 'long') { const back = ball(0.11, h, 0, -0.07, -0.05, 28); back.scale.set(1.08, 1.5, 0.62); head.add(back); for (const k of [-1, 1]) head.add(limb([k * 0.093, 0.045, 0.012], [k * 0.1, -0.16, 0.022], 0.026, 0.02, h)); }
    if (style === 'bun') head.add(ball(0.052, h, 0, 0.115, -0.075, 24));
    if (style === 'curly') for (let i = 0; i < 70; i += 1) { const a = rnd(6.28); const e = rnd(0.15, 1.5); const z = Math.sin(a) * Math.cos(e); if (z > 0.62 && e < 0.7) continue; head.add(ball(rnd(0.022, 0.033), h, Math.cos(a) * Math.cos(e) * 0.108, Math.sin(e) * 0.125 + 0.02, z * 0.108 - 0.014, 10)); }
  }
  if (beard) { const b = solid(new T.SphereGeometry(0.083, 30, 20, 0, Math.PI * 2, 1.75, 1.4), h, 0, -0.045, 0.012); b.scale.set(1.04, 1.06, 1.08); head.add(b); }
  if (glasses) { const m = mat('#1f2328', { roughness: 0.3 }); for (const k of [-1, 1]) { const r = solid(new T.TorusGeometry(0.0235, 0.0028, 10, 28), m, k * 0.036, 0.017, 0.107); head.add(r, limb([k * 0.06, 0.02, 0.1], [k * 0.098, 0.015, 0.0], 0.0022, 0.0022, m)); } head.add(box(0.016, 0.003, 0.003, m, 0, 0.021, 0.11, 0.001)); }
  // Arms are drawn again for every pose
  const arms = [-1, 1].map((k) => { const upper = group(); const lower = group(); const hand = palm(s); body.add(upper, lower, hand); return { k, upper: null, lower: null, hand }; });
  function reach(arm, elbow, wrist) {
    for (const part of [arm.upper, arm.lower]) if (part) { body.remove(part); part.traverse((o) => o.geometry?.dispose()); }
    const shoulder = [arm.k * 0.178, 0.45, 0]; arm.upper = limb(shoulder, elbow, 0.055, 0.045, c); arm.lower = limb(elbow, wrist, 0.043, 0.031, c); body.add(arm.upper, arm.lower);
    const dir = new T.Vector3(...wrist).sub(new T.Vector3(...elbow)).normalize(); arm.hand.position.set(...wrist).addScaledVector(dir, 0.03); arm.hand.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
  }
  root.scale.setScalar(scale);
  const phase = rnd(10);
  /** t: seconds, open: mouth 0..1, eye: where to look (world), pose: rest | talk | table | wave | stop */
  root.act = (t, { open = 0, pose = sitting ? 'table' : 'rest', gaze } = {}) => {
    const breathe = Math.sin(t * 1.5 + phase) * 0.004; body.position.y = hip + breathe; body.rotation.set(0.02 + Math.sin(t * 0.7 + phase) * 0.012, Math.sin(t * 0.43 + phase) * 0.05, Math.sin(t * 0.55 + phase) * 0.012);
    const lively = open > 0.02 ? 1 : 0.35; let yaw = Math.sin(t * 0.8 + phase) * 0.07 * (0.6 + lively); let pitch = Math.sin(t * 1.9 + phase) * 0.035 * lively;
    if (gaze) { const w = root.worldToLocal(new T.Vector3(...gaze)); yaw += Math.atan2(w.x, w.z) * 0.85; pitch += -Math.atan2(w.y - (hip + 0.75), Math.hypot(w.x, w.z)) * 0.8; }
    if (pose === 'stop') yaw += Math.sin(t * 9) * 0.22;
    head.rotation.set(pitch, Math.max(-1.1, Math.min(1.1, yaw)), Math.sin(t * 0.6 + phase) * 0.04);
    const shut = open < 0.06; smile.visible = shut; lips.visible = inside.visible = !shut; lips.scale.y = 0.3 + open * 0.42; lips.scale.x = 1 - open * 0.16; inside.scale.set(1 - open * 0.1, 0.04 + open * 0.55, 0.3); teeth.visible = open > 0.25; teeth.position.y = -0.0555 + open * 0.005;
    const blink = (t * 0.31 + phase) % 1 < 0.035; lids.forEach((l) => { l.scale.y = blink ? 1.0 : 0.3; l.position.y = blink ? 0.018 : 0.0305; });
    eyes.forEach((e, i) => { e.position.x = (i ? 1 : -1) * 0.036 + Math.sin(t * 0.37 + phase) * 0.0018; });
    for (const arm of arms) {
      const { k } = arm; const g1 = Math.sin(t * 3.1 + k * 1.3 + phase); const g2 = Math.cos(t * 2.3 + k + phase);
      if (pose === 'talk') reach(arm, [k * 0.24, 0.2, 0.05], k > 0 ? [0.15 + g1 * 0.03, 0.3 + g2 * 0.05, 0.26] : [-0.13 + g1 * 0.02, 0.17 + g2 * 0.02, 0.24]);
      else if (pose === 'table') reach(arm, [k * 0.26, 0.24, 0.12], k > 0 && open > 0.02 ? [0.12 + g1 * 0.03, 0.4 + g2 * 0.03, 0.32] : [k * 0.1, 0.315, 0.36]);
      else if (pose === 'stop' && k > 0) reach(arm, [0.25, 0.28, 0.12], [0.16, 0.5 + g1 * 0.008, 0.3]);
      else if (pose === 'point') reach(arm, k > 0 ? [0.3, 0.34, 0.1] : [-0.23, 0.18, -0.02], k > 0 ? [0.5, 0.46 + g2 * 0.02, 0.2] : [-0.21, -0.04, 0.08]);
      else if (pose === 'walk') reach(arm, [k * 0.22, 0.19, Math.sin(t * 5.6) * k * 0.1 - 0.02], [k * 0.21, -0.03, Math.sin(t * 5.6) * k * 0.2 + 0.07]);
      else reach(arm, [k * 0.225, 0.17, -0.03], [k * 0.21, -0.07, 0.04 + g2 * 0.006]);
    }
  };
  root.act(0);
  return root;
}
function palm(skin, big = 1) {
  const g = group(box(0.062, 0.075, 0.026, skin, 0, 0.035, 0, 0.012));
  for (let i = 0; i < 4; i += 1) { const x = -0.0225 + i * 0.015; const l = [0.05, 0.06, 0.056, 0.044][i]; g.add(limb([x, 0.065, 0], [x * 1.12, 0.065 + l * 0.55, 0.008], 0.0078, 0.0074, skin), limb([x * 1.12, 0.065 + l * 0.55, 0.008], [x * 1.1, 0.065 + l, 0.022], 0.0074, 0.0066, skin)); }
  g.add(limb([0.028, 0.02, 0.004], [0.048, 0.055, 0.016], 0.0105, 0.0085, skin)); g.scale.setScalar(big); return g;
}
/** The wearer's own arm, for looking at from above. The hand is at the origin, the arm comes from +z. */
export function ownHand({ skin = 'light', sleeve = '#3e5a70', side = 1, grip = 0 } = {}) {
  const s = mat(SKIN[skin], { roughness: 0.6 }); const g = group(limb([0, -0.02, 0.045], [side * 0.02, -0.035, 0.12], 0.031, 0.029, s), limb([side * 0.02, -0.035, 0.12], [side * 0.12, -0.13, 0.55], 0.043, 0.062, fabric(sleeve, 4, 4)));
  const p = box(0.086, 0.03, 0.09, s, 0, -0.012, 0.005, 0.014); g.add(p);
  for (let i = 0; i < 4; i += 1) {
    const x = side * (0.031 - i * 0.021); const l = [0.066, 0.08, 0.077, 0.06][i]; const curl = grip * 0.9; const a = [x, -0.01, -0.036]; const b = [x * 1.06, -0.004 - Math.sin(curl) * l * 0.55, -0.036 - Math.cos(curl) * l * 0.55];
    const c2 = [x * 1.05, b[1] - Math.sin(curl * 1.9) * l * 0.5, b[2] - Math.cos(curl * 1.9) * l * 0.5]; g.add(limb(a, b, 0.0105, 0.0098, s), limb(b, c2, 0.0098, 0.0084, s), box(0.011, 0.002, 0.011, '#f7d9c8', c2[0], c2[1] + 0.0075, c2[2], 0.0008));
  }
  g.add(limb([-side * 0.036, -0.014, 0.015], [-side * 0.064, -0.012, -0.022], 0.0125, 0.0105, s), limb([-side * 0.064, -0.012, -0.022], [-side * 0.066, -0.015, -0.048], 0.0105, 0.009, s)); return g;
}

// ---- Outdoors ----
export function sky(top = '#5fa4e0', low = '#dcecf5') {
  const m = new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false, map: canvas(1024, 512, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h * 0.52); s.addColorStop(0, top); s.addColorStop(1, low); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i += 1) { const x = rnd(w); const y = h * rnd(0.2, 0.44); for (let k = 0; k < 14; k += 1) { const r = rnd(8, 26); const q = g.createRadialGradient(x + k * 9 - 60, y + rnd(-7, 7), 0, x + k * 9 - 60, y, r); q.addColorStop(0, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } }
  }) }); const b = new T.Mesh(new T.SphereGeometry(90, 32, 20), m); return b;
}
export function tree(h = 5, leaf = '#5d8f4a') {
  const bark = mat('#6b4f38', { roughness: 1 }); const g = group(limb([0, 0, 0], [0.05, h * 0.5, 0], 0.15, 0.09, bark), limb([0.04, h * 0.42, 0], [0.7, h * 0.66, 0.2], 0.06, 0.03, bark), limb([0.04, h * 0.45, 0], [-0.6, h * 0.7, -0.2], 0.06, 0.03, bark));
  for (let i = 0; i < 22; i += 1) { const a = rnd(6.28); const r = rnd(0.2, 1.15) * h * 0.2; const geo = new T.IcosahedronGeometry(rnd(0.45, 0.8) * h * 0.17, 2); const p = geo.attributes.position; for (let k = 0; k < p.count; k += 1) { const n = 1 + 0.1 * Math.sin(p.getX(k) * 9) * Math.cos(p.getY(k) * 8 + p.getZ(k) * 7); p.setXYZ(k, p.getX(k) * n, p.getY(k) * n, p.getZ(k) * n); } geo.computeVertexNormals(); g.add(solid(geo, mat(shade(leaf, rnd(0.75, 1.2)), { roughness: 1 }), Math.cos(a) * r, h * rnd(0.62, 0.95), Math.sin(a) * r)); }
  return g;
}
const SHOPS = [['Bakery', '#b5532e'], ['Books', '#2f5d50'], ['Flowers', '#8b4a7a'], ['Cafe Nord', '#2d4a6b'], ['Shoes', '#7a6a2e'], ['Hotel Anna', '#6b2f3a'], ['Tea & Co', '#3f6b4a'], ['Pharmacy', '#2f7a5a']];
/** One house front with a shop. Its front looks to +z. */
export function house(w = 6, floors = 3, { color, shop, brick: b } = {}) {
  const base = color ?? pick(['#d9c3a0', '#c98f6f', '#e6ddcc', '#a9b8b2', '#d6b26e', '#b9756a', '#9fb0c4']); const H = 3.3 + floors * 3; const g = group(box(w, H, 5, b ? brick(base, w / 1.6, H / 1.6) : plaster(base, w / 2, H / 2), 0, H / 2, -2.5, 0.02));
  const trim = mat('#f2ece0'); const dark = mat('#39424d', { roughness: 0.12, metalness: 0.3 }); g.add(box(w + 0.3, 0.25, 0.5, trim, 0, H, 0, 0.05), box(w, 0.14, 0.16, trim, 0, 3.35, 0.02, 0.03));
  const n = Math.max(2, Math.floor(w / 1.9));
  for (let f = 0; f < floors; f += 1) for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * w; const y = 4.9 + f * 3; g.add(box(1.02, 1.62, 0.1, trim, x, y, 0, 0.02), box(0.84, 1.44, 0.06, dark, x, y, 0.04, 0.005), box(0.035, 1.44, 0.07, trim, x, y, 0.045, 0), box(0.84, 0.035, 0.07, trim, x, y + 0.2, 0.045, 0), box(1.12, 0.07, 0.2, trim, x, y - 0.84, 0.07, 0.01));
    if (rnd() < 0.3) { g.add(box(0.9, 0.16, 0.2, '#7b5138', x, y - 0.72, 0.16, 0.02)); for (let k = 0; k < 6; k += 1) g.add(ball(rnd(0.07, 0.11), pick(['#c9425c', '#e0a13a', '#4f8a4a', '#5a9a52']), x - 0.35 + k * 0.14, y - 0.6, 0.18, 10)); }
  }
  const [name, tone] = shop ? SHOPS.find((s) => s[0] === shop) : pick(SHOPS);
  const sign = mat('#fff', { map: text([name], { w: 1024, h: 128, back: tone, color: '#fff6e0', size: 78 }), roughness: 0.6 }); g.add(box(w * 0.92, 0.55, 0.12, sign, 0, 2.95, 0.04, 0.001));
  const inner = canvas(512, 256, (c, W, K) => { const s = c.createLinearGradient(0, 0, 0, K); s.addColorStop(0, '#ffe3ad'); s.addColorStop(1, '#a8743f'); c.fillStyle = s; c.fillRect(0, 0, W, K); for (let r = 0; r < 3; r += 1) for (let i = 0; i < 20; i += 1) { c.fillStyle = pick(COVERS); c.fillRect(i * 26 + 4, 60 + r * 66 - rnd(14, 34), 18, 40); } c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(60, 0); c.lineTo(190, 0); c.lineTo(60, K); c.lineTo(-60, K); c.fill(); });
  g.add(box(w * 0.92, 2.55, 0.08, mat(tone), 0, 1.3, 0.0, 0.01), plane(w * 0.5, 1.75, mat('#fff', { map: inner, roughness: 0.15, emissive: '#6b4a20', emissiveIntensity: 0.25 }), -w * 0.17, 1.55, 0.05), box(0.95, 2.15, 0.06, dark, w * 0.28, 1.1, 0.03, 0.01), box(0.08, 0.3, 0.05, '#d8b55a', w * 0.28 - 0.36, 1.1, 0.08, 0.02));
  if (rnd() < 0.65) { const a = canvas(256, 64, (c) => { for (let i = 0; i < 16; i += 1) { c.fillStyle = i % 2 ? tone : '#f6efe0'; c.fillRect(i * 16, 0, 16, 64); } }); const awning = plane(w * 0.6, 1.0, mat('#fff', { map: a, side: T.DoubleSide }), -w * 0.17, 2.55, 0.45); awning.rotation.x = -1.05; g.add(awning); }
  return g;
}
export function car(color = '#b8433a') {
  const m = new T.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, metalness: 0.2 }); const glass = mat('#1f2a33', { roughness: 0.08 }); const g = group(box(1.75, 0.55, 4.1, m, 0, 0.62, 0, 0.2), box(1.5, 0.55, 2.1, glass, 0, 1.08, -0.15, 0.22), box(1.42, 0.1, 1.75, m, 0, 1.37, -0.15, 0.05)); for (const x of [-1, 1]) for (const z of [-1.08, -0.1, 0.8]) { const post = box(0.07, 0.56, 0.1, m, x * 0.73, 1.1, z, 0.02); post.rotation.x = (z + 0.1) * -0.28; g.add(post); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const w = cyl(0.32, 0.32, 0.22, '#1b1b1d', x * 0.8, 0.32, z * 1.3); w.rotation.z = Math.PI / 2; const hub = cyl(0.17, 0.17, 0.23, mat('#c6c9ce', { metalness: 0.8, roughness: 0.3 }), x * 0.805, 0.32, z * 1.3); hub.rotation.z = Math.PI / 2; g.add(w, hub); }
  for (const x of [-1, 1]) g.add(box(0.34, 0.14, 0.05, new T.MeshBasicMaterial({ color: '#fff3d0' }), x * 0.6, 0.7, 2.04, 0.02), box(0.3, 0.12, 0.05, mat('#c21f1f', { emissive: '#900' }), x * 0.62, 0.72, -2.04, 0.02)); return g;
}
export const streetLamp = (h = 4.2) => group(cyl(0.05, 0.08, h, '#2b332f', 0, h / 2, 0), cyl(0.13, 0.16, 0.3, '#2b332f', 0, 0.15, 0), solid(new T.CylinderGeometry(0.17, 0.11, 0.38, 6), mat('#fbe9c0', { emissive: '#8a6a30', emissiveIntensity: 0.4 }), 0, h + 0.2, 0), solid(new T.ConeGeometry(0.22, 0.18, 6), mat('#2b332f'), 0, h + 0.48, 0));
export const bench = () => { const g = group(); const m = wood('#9b6a3c', 1, 1, 1); for (let i = 0; i < 3; i += 1) g.add(box(1.6, 0.035, 0.12, m, 0, 0.45, -0.14 + i * 0.14, 0.01), i < 2 ? box(1.6, 0.11, 0.035, m, 0, 0.64 + i * 0.16, -0.23 - i * 0.03, 0.01) : group()); for (const x of [-0.65, 0.65]) g.add(box(0.06, 0.45, 0.42, '#30353a', x, 0.22, 0, 0.02), box(0.05, 0.5, 0.05, '#30353a', x, 0.65, -0.25, 0.02)); return g; };
