import * as T from '../vendor/three.min.js';
import { merge, mat, P } from './models.js';

const r = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
export function buildWorld(scene, light) {
  // 空
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  for (const [o, k] of [[0, '#4fa3d8'], [.3, '#9bd0e6'], [.5, '#ffeec4'], [1, '#ffeec4']]) g.addColorStop(o, k);
  x.fillStyle = g; x.fillRect(0, 0, 8, 256);
  const sky = new T.CanvasTexture(c); sky.colorSpace = T.SRGBColorSpace; scene.background = sky;
  scene.fog = new T.Fog('#f6ebc8', 50, 330);
  scene.add(new T.HemisphereLight('#fff7e0', '#7d9a86', 2.1));
  const sun = new T.DirectionalLight('#ffe2ad', 2.4); sun.position.set(-6, 9, 7); scene.add(sun);

  // 水田。空を映した色の板に、明るい筋を置く
  const w = document.createElement('canvas'); w.width = 128; w.height = 256; const y = w.getContext('2d');
  const wg = y.createLinearGradient(0, 0, 0, 256); wg.addColorStop(0, '#e9e6c4'); wg.addColorStop(.35, '#a9d3d8'); wg.addColorStop(1, '#6fb0c0');
  y.fillStyle = wg; y.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 70; i++) { y.fillStyle = i % 3 ? 'rgba(255,255,255,.28)' : 'rgba(60,110,110,.18)'; y.fillRect(r(-20, 120), r(0, 256), r(8, 46), r(.6, 1.8)); }
  const wt = new T.CanvasTexture(w); wt.colorSpace = T.SRGBColorSpace;
  const pg = new T.PlaneGeometry(64, 52); pg.rotateX(-PI / 2); pg.translate(0, 0, 27);
  scene.add(new T.Mesh(pg, new T.MeshBasicMaterial({ map: wt, fog: false })));

  // あぜ道、遠くの田、山、家、木。全部で1つの形
  const L = [], grass = '#86b04a', grass2 = '#6f9c3e', soil = '#9a7446';
  L.push([P.box(400, .3, 200), '#a9c765', [0, -.16, -103]]);
  L.push([P.box(80, .36, 3.6), grass, [0, .1, 0]], [P.box(80, .2, 4), soil, [0, .02, 0]]);
  for (const s of [-1, 1]) for (const px of [9.5, 22]) { L.push([P.box(.9, .3, 52), grass, [s * px, .05, 27]], [P.box(1.2, .14, 52), soil, [s * px, .02, 27]]); }
  for (let i = 0; i < 9; i++) { const z = -6 - i * 7; L.push([P.box(70, .06, 4.6), i % 2 ? '#b8dcd6' : '#cfe3c8', [(i % 3 - 1) * 9, .0, z]]); }
  const hill = (px, pz, sx, sy, k) => L.push([P.dome(1, 14, 6), k, [px, -1, pz], [0, 0, 0], [sx, sy, sx * .5]]);
  for (let i = 0; i < 9; i++) hill(-120 + i * 30 + r(-6, 6), -150, r(24, 34), r(14, 25), i % 2 ? '#8fb7b5' : '#9dc1b8');
  for (let i = 0; i < 8; i++) hill(-84 + i * 24 + r(-5, 5), -98, r(14, 22), r(6, 11), i % 2 ? '#7eab78' : '#8cb67c');
  // 丘の上の木の櫓と柵（天守はまだ無い時代）
  const cx = 11, cz = -80; hill(cx, cz, 15, 8.5, '#6d9a58');
  L.push([P.box(4, 2.6, 3), '#f3ead6', [cx, 8.4, cz]], [P.cone(3.9, 1.8, 4), '#4a4038', [cx, 10.5, cz], [0, PI / 4, 0]], [P.box(2, 2, 2), '#8a6844', [cx - 5, 7.6, cz]], [P.cone(2, 1.2, 4), '#4a4038', [cx - 5, 9.1, cz], [0, PI / 4, 0]]);
  for (let i = -7; i < 8; i++) L.push([P.box(.35, 1.8, .2), '#7a5a3a', [cx + i, 6.6 - Math.abs(i) * .14, cz + 3.4]]);
  const house = (px, pz, s, a) => L.push([P.box(3.4 * s, 1.5 * s, 2.6 * s), '#c9a877', [px, .75 * s, pz], [0, a, 0]], [P.box(.9 * s, 1.1 * s, 2.7 * s), '#4b3526', [px, .55 * s, pz], [0, a, 0]], [P.cone(3 * s, 2.2 * s, 4), '#a98a52', [px, 2.5 * s, pz], [0, a + PI / 4, 0], [1.05, 1, .85]], [P.box(2.2 * s, .25 * s, .4 * s), '#7d6238', [px, 3.45 * s, pz], [0, a, 0]]);
  house(-9, -14, 1.2, .2); house(-15, -22, 1.2, -.2); house(14, -19, 1.3, -.15); house(-21, -8, 1.3, .3); house(24, -11, 1.3, -.3);
  const tree = (px, pz, s, k) => L.push([P.cyl(.14 * s, .2 * s, 1.5 * s, 6), '#6a4a33', [px, .75 * s, pz]], [P.ball(1 * s, 9, 6), k, [px, 2.1 * s, pz]], [P.ball(.75 * s, 8, 6), k, [px + .7 * s, 1.7 * s, pz + .2]], [P.ball(.7 * s, 8, 6), k, [px - .65 * s, 1.75 * s, pz]]);
  tree(-5.6, -11, 1.1, '#f4b8c4'); tree(8.5, -9, 1.3, '#f7c6cf'); tree(19, -13, 1.3, '#5f9245'); tree(-13, -9, 1.2, '#6b9d4b'); tree(-26, -16, 1.6, '#5f9245'); tree(30, -18, 1.7, '#f4b8c4');
  for (let i = 0; i < 14; i++) tree(r(-45, 45), r(-52, -34), r(1, 1.7), i % 3 ? '#77a456' : '#f2c3cc');
  const cloud = (px, py, s) => { for (const [a, b, q] of [[0, 0, 1], [1.2, -.15, .75], [-1.2, -.2, .7], [.5, .35, .7]]) L.push([P.ball(4 * s * q, 9, 6), '#fffdf2', [px + a * 4 * s, py + b * 4 * s, -165], [0, 0, 0], [1.3, .55, .4]]); };
  cloud(-26, 47, 1.1); cloud(22, 60, 1.3); cloud(-70, 62, 1.5); cloud(75, 48, 1.4); cloud(-8, 82, 1.2);
  const st = new T.Mesh(merge(L), mat); st.matrixAutoUpdate = false; scene.add(st);

  // 植えたばかりの苗
  const sp = merge([-1, 0, 1].map(a => [P.cone(.035, .42, 3), a ? '#84c443' : '#5fa836', [a * .05, .17, 0], [0, 0, -a * .4]]));
  const spots = [], step = light ? 1.5 : 1.05;
  for (let z = 3; z < 50; z += step) for (let px = -21; px <= 21; px += light ? 1.05 : .75) if (Math.abs(Math.abs(px) - 9.5) > .8 && !(light && Math.abs(px) > 9)) spots.push([px + r(-.06, .06), z + r(-.06, .06)]);
  const im = new T.InstancedMesh(sp, mat, spots.length), m = new T.Matrix4();
  spots.forEach(([a, b], i) => { m.makeRotationY(r(0, 3)); m.setPosition(a, 0, b); im.setMatrixAt(i, m); });
  im.frustumCulled = false; scene.add(im);
}

// 合図で飛び立つスズメ
export class Birds {
  constructor(scene) {
    this.n = 9;
    const g = merge([[P.ball(.13, 7, 5), '#8a5a34', [0, .1, 0], [0, 0, 0], [1, .9, 1.4]], [P.ball(.09, 7, 5), '#a8683a', [0, .2, .15]], [P.cone(.03, .08, 4), '#3b2c20', [0, .2, .27], [PI / 2, 0, 0]], [P.ball(.07, 6, 4), '#f5ead4', [0, .07, .1]], [P.box(.08, .02, .16), '#6b4528', [0, .12, -.22]]]);
    const w = merge([[P.box(.3, .02, .16), '#6b4528', [.17, 0, 0]]]);
    this.b = new T.InstancedMesh(g, mat, this.n); this.w = new T.InstancedMesh(w, mat, this.n * 2);
    for (const k of [this.b, this.w]) { k.frustumCulled = false; scene.add(k); }
    this.d = Array.from({ length: this.n }, (_, i) => ({ x: (i % 2 ? 1 : -1) * r(1.9, 3.8), z: r(.3, 1.5), vx: r(-3, 3), vy: r(4, 6.5), vz: r(-2, 1), a: r(0, 6), p: r(0, 6) }));
    this.t = -1;
  }
  fly() { this.t = 0; } land() { this.t = -1; }
  update(dt, t) {
    if (this.t >= 0) this.t += dt;
    const k = Math.max(0, this.t), up = this.t >= 0;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i], s = k > 2.2 ? 0 : 1.35;
      e.set(0, up ? Math.atan2(d.vx, d.vz) : d.a, 0); q.setFromEuler(e);
      m.compose(v.set(d.x + d.vx * k, .28 + (up ? d.vy * k : Math.max(0, Math.sin(t * 3 + d.p) - .9) * .9), d.z + d.vz * k), q, sc.set(s, s, s)); this.b.setMatrixAt(i, m);
      for (let j = 0; j < 2; j++) { e.set(0, j ? PI : 0, up ? Math.sin(t * 45 + d.p) * .9 : -1.35); n.makeRotationFromEuler(e); n.setPosition(j ? -.06 : .06, .14, 0); n.premultiply(m); this.w.setMatrixAt(i * 2 + j, n); }
    }
    this.b.instanceMatrix.needsUpdate = this.w.instanceMatrix.needsUpdate = true;
  }
}
const m = new T.Matrix4(), n = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3();

// 泥しぶきと土けむり
export class Bits {
  constructor(scene) {
    this.n = 36; this.i = 0; this.p = Array.from({ length: this.n }, () => ({ life: 0 }));
    this.m = new T.InstancedMesh(merge([[P.ball(.1, 6, 4), '#fff']]), mat, this.n); this.m.frustumCulled = false;
    for (let i = 0; i < this.n; i++) { this.m.setColorAt(i, new T.Color('#5b3a22')); } scene.add(this.m);
  }
  burst(x, y, z, k = 12, c = '#5b3a22', sp = 3.5, s = 1) {
    const col = new T.Color(c);
    for (let j = 0; j < k; j++) { const i = this.i++ % this.n, a = r(0, 6.3); this.p[i] = { life: 1, x, y, z, vx: Math.cos(a) * r(.4, 1) * sp, vy: r(.2, 1.1) * sp, vz: Math.abs(Math.sin(a)) * sp * .6, s: r(.6, 1.6) * s }; this.m.setColorAt(i, col); }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i]; if (p.life > 0) { p.life -= dt * 1.5; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0) p.life = 0; }
      const s = p.life > 0 ? p.s * Math.min(1, p.life * 2) : 0; m.makeScale(s, s, s); m.setPosition(p.x || 0, p.y || 0, p.z || 0); this.m.setMatrixAt(i, m);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
