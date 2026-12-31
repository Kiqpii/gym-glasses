// Turns one clip of the script into pictures. Runs in a browser, driven by render.cjs.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SCENES } from './scenes.js';
import { reseed, smooth, mix } from './kit.js';

const W = 1280; const H = 720;
const screen = Object.assign(document.createElement('canvas'), { width: W, height: H }); const g = screen.getContext('2d', { willReadFrequently: true });
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping;
let clip; let scene; let camera; let plan; let heads; let grain; const look = new T.Vector3(); let looking = null; let wanted = null; let lastT = 0;

export function start(c, mouths) {
  clip = c; let n = 7; for (const ch of c.scene) n = (n * 31 + ch.charCodeAt(0)) % 100000; reseed(n);
  c.talk = (who, t, name) => { const m = mouths.find((x) => t >= x.from && t < x.from + x.open.length / 24 && (who === null || x.who === who)); if (name) return who === null ? m?.who : Boolean(m); return m ? m.open[Math.floor((t - m.from) * 24)] : 0; };
  scene = new T.Scene(); scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  plan = SCENES[c.scene](scene, c); camera = new T.PerspectiveCamera(plan.fov ?? 54, W / H, 0.05, 200); camera.layers.enable(2); renderer.toneMappingExposure = plan.exposure ?? 1.05; heads = plan.follow ?? {}; looking = wanted = null; lastT = 0;
  grain = Array.from({ length: 5 }, () => { const a = Object.assign(document.createElement('canvas'), { width: 320, height: 180 }); const k = a.getContext('2d'); const d = k.createImageData(320, 180); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } k.putImageData(d, 0, 0); return a; });
}
/** Where the head is, and where it looks. Never perfectly still, like a real head. */
function move(t) {
  const { path } = plan; let i = path.findIndex((p) => p[0] > t); if (i < 0) i = path.length; const a = path[Math.max(0, i - 1)]; const b = path[Math.min(i, path.length - 1)]; const k = b === a ? 0 : (t - a[0]) / (b[0] - a[0]); const v = a.map((x, j) => mix(x, b[j], j < 4 && plan.linear ? k : smooth(k)));
  const s = plan.shake ?? 1; const bob = (plan.bob ?? []).reduce((m, [from, to]) => Math.max(m, smooth((t - from) / 0.6) * smooth((to - t) / 0.6)), 0);
  camera.position.set(v[1] + 0.006 * s * Math.sin(t * 0.9) + bob * 0.018 * Math.sin(t * 5.6), v[2] + 0.005 * s * Math.sin(t * 1.35 + 1) + bob * 0.026 * Math.sin(t * 11.2), v[3] + 0.006 * s * Math.sin(t * 0.7 + 2)); look.set(v[4], v[5], v[6]); const e = plan.eye?.(t); if (e) { camera.position.x += e[0]; camera.position.y += e[1]; camera.position.z += e[2]; look.x += e[3]; look.y += e[4]; } // squats
  const who = clip.talk(null, t, true); const goal = heads[who] ? heads[who].clone().lerp(look, 0.45) : look.clone(); goal.y -= heads[who] ? 0.02 : 0; const speed = plan.quick ? 5 : 2.6; if (!looking || !Object.keys(heads).length) { looking = goal; wanted = goal.clone(); } else { const step = Math.max(0, t - lastT) * speed; wanted.lerp(goal, 1 - Math.exp(-step * 1.5)); looking.lerp(wanted, 1 - Math.exp(-step * 1.5)); } lastT = t; // two steps, so that a turn of the head begins and ends softly
  const far = looking.distanceTo(camera.position); const aim = looking.clone(); aim.x += far * s * (0.007 * Math.sin(t * 1.1 + 0.5) + 0.0035 * Math.sin(t * 2.7)); aim.y += far * s * (0.006 * Math.sin(t * 0.83) + 0.003 * Math.sin(t * 2.3 + 1)) + far * bob * 0.004 * Math.sin(t * 11.2 + 1); camera.lookAt(aim); camera.rotateZ(s * 0.006 * Math.sin(t * 0.6) + bob * 0.006 * Math.sin(t * 5.6));
  if (plan.moveLight) { const l = plan.moveLight; const dz = camera.position.z - 9; l.position.z += dz - l.target.position.z; l.target.position.z = dz; }
}
export function frame(n, fps, quality = 0.93) {
  let t = n / fps; const f = clip.freeze; if (f && t >= f[0] && t < f[1]) t = f[0];
  const fast = (plan.blur ?? []).some(([a, b]) => t >= a && t <= b); const steps = fast ? 14 : 1;
  for (let k = 0; k < steps; k += 1) { const u = t + (k / steps) * (0.9 / fps) * (fast ? 1.6 : 1); move(u); plan.update(u, camera.position); renderer.render(scene, camera); g.globalAlpha = 1 / (k + 1); g.drawImage(renderer.domElement, 0, 0); }
  g.globalAlpha = 1; const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(10,8,20,0)'); v.addColorStop(1, 'rgba(10,8,20,.34)'); if (clip.scene !== 'snow') { g.fillStyle = v; g.fillRect(0, 0, W, H); }
  const i = Math.floor(t * fps + 0.001); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.045; g.drawImage(grain[i % 5], -((i * 37) % 60), -((i * 23) % 40), W + 80, H + 50); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  return screen.toDataURL('image/jpeg', quality).slice(23);
}
