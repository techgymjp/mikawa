import * as T from '../vendor/three.min.js';
import { CFG } from './config.js';

// ---- 形を1つにまとめる道具 ----
const m4 = new T.Matrix4(), e3 = new T.Euler(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color();
// スマホでは面の数を減らす
export const phone = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && /Android|iPhone|iPad|Macintosh/.test(navigator.userAgent);
const q = n => phone ? Math.max(4, Math.round(n * .68)) : n;
export const P = {
  box: (...a) => new T.BoxGeometry(...a), ball: (r, a = 10, b = 7) => new T.SphereGeometry(r, q(a), q(b)),
  cyl: (a, b, h, s = 8) => new T.CylinderGeometry(a, b, h, s), cone: (r, h, s = 10) => new T.ConeGeometry(r, h, s),
  cap: (r, h) => new T.CapsuleGeometry(r, h, phone ? 2 : 3, phone ? 6 : 8), dome: (r, a = 12, b = 6) => new T.SphereGeometry(r, a, phone ? 4 : b, 0, Math.PI * 2, 0, Math.PI / 2),
};
// [形, 色, 位置, 回転, 大きさ] の並びを1つの形にする
export function merge(list) {
  const pos = [], nor = [], c = [];
  for (const [g0, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    m4.compose(v3.set(...p), q4.setFromEuler(e3.set(r[0], r[1], r[2], r[3] || 'XYZ')), s3.set(...s)); g.applyMatrix4(m4);
    const a = g.attributes.position, n = g.attributes.normal; col.set(color);
    for (let i = 0; i < a.count; i++) { pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); c.push(col.r, col.g, col.b); }
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  o.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
  o.setAttribute('color', new T.BufferAttribute(new Float32Array(c), 3));
  return o;
}
export const mat = new T.MeshLambertMaterial({ vertexColors: true });

// ---- 農民 ----
// 姿勢の数字の並び（正面は +z）
const K = ['y', 'pitch', 'roll', 'yaw', 'bend', 'hipL', 'hipR', 'kneeL', 'kneeR', 'armL', 'outL', 'armR', 'outR', 'nod', 'look', 'fx', 'fy', 'fz', 'hat', 'spR', 'spL', 'bub'];
const I = Object.fromEntries(K.map((k, i) => [k, i]));
const pose = o => { const a = new Float32Array(K.length); a[I.hat] = 1; a[I.fx] = -1.5; a[I.fy] = .06; for (const k in o) a[I[k]] = o[k]; return a; };
const PI = Math.PI;
const POSES = {
  // 5種類のとぼけ方
  plant: pose({ bend: 1.5, hipL: -.12, hipR: .12, kneeL: .2, kneeR: .1, armL: -1.2, armR: -1.75, nod: -.35, spR: 1, spL: 1 }),
  weed: pose({ y: -.26, hipL: -1.5, hipR: -1.3, kneeL: 1.55, kneeR: 1.45, bend: .55, armL: -1.1, armR: -.8, nod: -.1, spR: .8 }),
  nap: pose({ pitch: -1.5, y: .2, hipL: -.85, kneeL: 1.5, hipR: -1.5, kneeR: .9, armL: -2.7, outL: .5, armR: -2.7, outR: .5, nod: .25, bub: 1 }),
  scarecrow: pose({ outL: 1.55, outR: 1.55, hipR: -.9, kneeR: 1.9, nod: .3, roll: .12, look: .2 }),
  chat: pose({ bend: .08, armL: -.35, outL: .5, armR: -1.35, outR: .3, nod: -.12 }),
};
const FAILS = {
  // 毎回ひとりだけの、おかしな失敗
  flag: pose({ armL: .75, outL: -.15, armR: .75, outR: -.15, nod: -.3, look: .25, fx: -.05, fy: .15, bend: -.08 }), // 旗が背中から丸見え
  dive: pose({ pitch: PI, y: 1.0, hipL: -.5, hipR: .55, kneeL: .5, kneeR: .7, outL: 1.3, outR: 1.3 }),              // 田んぼに頭から
  tree: pose({ armL: -2.9, outL: .5, armR: -2.9, outR: .5, hipL: -.9, kneeL: 1.9, spR: 2.6, spL: 2.6, nod: -.1 }),  // 木のつもり
  hat: pose({ y: -.3, hipL: -1.7, hipR: -1.7, kneeL: 1.9, kneeR: 1.9, bend: .9, armL: -1, armR: -1, hat: 1.9 }),    // 笠にかくれる
  fish: pose({ y: -.26, hipL: -1.5, hipR: -1.5, kneeL: 1.5, kneeR: 1.5, armL: -1.2, armR: -1.2, fx: 1.05, fy: .45, nod: .1 }), // 旗で釣り
};
const KINDS = Object.keys(POSES), FKINDS = Object.keys(FAILS);

const skin = '#eab68c', dark = '#2a1c18';
function farmerParts() {
  const leg = '#e9dcc0';
  const flag = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#dcb765'; x.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 128; i += 4) { x.fillStyle = i % 8 ? '#c99f4c' : '#e8ca80'; x.fillRect(0, i, 64, 1.5); }
    x.fillStyle = '#a97f35'; for (const i of [6, 31, 56]) x.fillRect(i, 0, 1.5, 128);
    // 米の字。宗派の文句や紋は使わない
    x.strokeStyle = '#33211a'; x.lineCap = 'round'; x.lineWidth = 6; x.beginPath();
    for (const [a, b, d, e] of [[32, 36, 32, 94], [12, 62, 52, 62], [19, 42, 25, 54], [45, 42, 39, 54], [29, 65, 13, 86], [35, 65, 51, 86]]) { x.moveTo(a, b); x.lineTo(d, e); }
    x.stroke();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  const cloth = new T.PlaneGeometry(.52, .95); cloth.translate(.27, 1.72, 0);
  return {
    torso: [merge([[P.cap(.17, .2), '#fff', [0, .24, 0]], [P.cyl(.18, .25, .22, 10), '#fff', [0, .05, 0]], [P.cyl(.19, .2, .07, 10), '#8d6a45', [0, .16, 0]], [P.box(.08, .2, .03), '#f4ead2', [0, .36, .155], [-.15, 0, 0]]]), 1],
    thigh: [merge([[P.cap(.085, .15), '#fff', [0, -.12, 0]]]), 2],
    shin: [merge([[P.cap(.07, .15), leg, [0, -.12, 0]], [P.box(.11, .06, .2), '#b08a56', [0, -.24, .04]]]), 2],
    arm: [merge([[P.cap(.075, .12), '#fff', [0, -.1, 0]], [P.cap(.05, .12), skin, [0, -.28, 0]], [P.ball(.065, 8, 5), skin, [0, -.38, 0]]]), 2],
    head: [merge([
      [P.ball(.25, 14, 10), skin, [0, .2, 0]], [P.dome(.266, 16, 7), dark, [0, .225, -.008], [-.2, 0, 0]], [P.cap(.045, .08), dark, [0, .46, -.06], [1.2, 0, 0]],
      [P.cyl(.293, .297, .062, 16), '#f5f1e6', [0, .258, -.006], [-.12, 0, 0]],
      [P.ball(.032, 6, 5), dark, [-.09, .2, .228]], [P.ball(.032, 6, 5), dark, [.09, .2, .228]],
      [P.ball(.045, 8, 5), '#dd9a72', [0, .155, .245]], [P.ball(.04, 6, 4), '#e88f76', [-.155, .125, .18], [0, 0, 0], [1, .7, .5]], [P.ball(.04, 6, 4), '#e88f76', [.155, .125, .18], [0, 0, 0], [1, .7, .5]],
      [P.ball(.03, 6, 5), '#9c3b30', [0, .075, .215]], // ひゅーっと吹く口
    ]), 1],
    hat: [merge([[P.cone(.42, .25, 14), '#e6c986', [0, .44, 0]], [P.cone(.2, .12, 14), '#c9a45c', [0, .512, 0]], [P.cyl(.425, .42, .025, 14), '#b78f4a', [0, .315, 0]]]), 1],
    pole: [merge([[P.cyl(.022, .025, 2.25, 5), '#7c5a34', [0, 1.12, 0]], [P.cyl(.018, .018, .6, 5), '#7c5a34', [.25, 2.2, 0], [0, 0, PI / 2]]]), 1],
    cloth: [cloth, 1, new T.MeshLambertMaterial({ map: flag, side: T.DoubleSide })],
    sprout: [merge([-1, -.5, 0, .5, 1].map(a => [P.cone(.022, .32, 4), a % 1 ? '#8fce4a' : '#5da935', [a * .07, .1, Math.abs(a) * .03], [0, 0, -a * .55]])), 2],
    bubble: [merge([[P.ball(.1, 10, 7), '#e4f6ff']]), 1, new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .75 })],
    ball: [merge([[P.ball(.11, 8, 6), '#5b3a22']]), 1],
    shadow: [(() => { const g = new T.CircleGeometry(.36, 12); g.rotateX(-PI / 2); return g; })(), 1, new T.MeshBasicMaterial({ color: '#3d5a63', transparent: true, opacity: .38, depthWrite: false })],
  };
}
const CLOTHES = ['#35558c', '#8a4a32', '#4d7a78', '#b5663a', '#6a5a86', '#7a7f4a', '#2f6f9c', '#a33f3a'];
const PANTS = ['#2c3d5e', '#5b4636', '#3f5550', '#6b6350'];

export class Farmers {
  constructor(scene) {
    this.n = CFG.people; this.parts = {};
    const parts = farmerParts();
    for (const k in parts) {
      const [g, mul, m = mat] = parts[k];
      const im = new T.InstancedMesh(g, m, this.n * mul);
      im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; if (k === 'shadow') im.renderOrder = 1;
      scene.add(im); this.parts[k] = im;
    }
    this.list = Array.from({ length: this.n }, (_, i) => ({ i, cur: new Float32Array(K.length), vel: new Float32Array(K.length), tgt: new Float32Array(K.length) }));
    for (const f of this.list) {
      col.set(CLOTHES[f.i * 5 % CLOTHES.length]); this.parts.torso.setColorAt(f.i, col);
      this.parts.arm.setColorAt(f.i * 2, col); this.parts.arm.setColorAt(f.i * 2 + 1, col);
      col.set(PANTS[f.i * 3 % PANTS.length]); this.parts.thigh.setColorAt(f.i * 2, col); this.parts.thigh.setColorAt(f.i * 2 + 1, col);
    }
    this.failN = Math.random() * 5 | 0;
    this.reset(5);
  }
  reset(cols) {
    this.cols = cols; const rows = Math.ceil(this.n / cols); this.depth = (rows - 1) * 1.35;
    for (const f of this.list) {
      const r = f.i / cols | 0, c = f.i % cols;
      f.row = r; f.col = c;
      f.x = (c - (cols - 1) / 2) * .98 + (r % 2 ? .24 : -.24) + (Math.random() - .5) * .18;
      f.dz = r * 1.35 + (Math.random() - .5) * .25;
      f.lag = Math.random() * CFG.stopLagMax; f.spot = .04 + Math.random() * CFG.spotSpread;
      f.ph = Math.random() * .5; f.size = .93 + Math.random() * .16;
      f.hasHat = (f.i * 7) % 5 < 2; f.hasFlag = (f.i * 3 + r) % 4 === 0;
      f.state = 'on'; f.moving = false; f.exit = 0; f.throwT = 0; f.ex = 0; f.ez = 0; f.kind = null; f.fail = null;
      f.cur[I.yaw] = PI; f.cur[I.hat] = 1; f.vel.fill(0);
    }
    this.pick();
  }
  get alive() { let n = 0; for (const f of this.list) if (f.state === 'on') n++; return n; }
  // 次のとぼけ方を決める。隣どうしは違う動きになる
  pick() {
    const s = Math.random() * 5 | 0, on = this.list.filter(f => f.state === 'on');
    for (const f of this.list) { f.kind = KINDS[(f.col * 2 + f.row * 3 + s) % 5]; f.fail = null; f.side = Math.random() < .5 ? -1 : 1; f.turn = (Math.random() - .5) * .5; }
    // 世間話は、隣の人がいなければ草取りにする
    for (const f of on) if (f.kind === 'chat') {
      const m = on.find(g => g.row === f.row && Math.abs(g.col - f.col) === 1 && g.kind !== 'chat' && !g.mate);
      if (m) { m.kind = 'chat'; m.mate = f.mate = true; f.side = m.col > f.col ? 1 : -1; m.side = -f.side; } else f.kind = 'weed';
    }
    for (const f of this.list) f.mate = false;
    // 失敗する人は、手前の見えやすい列から選ぶ
    const near = on.filter(f => Math.abs(f.x) < 1.8 && f.dz < this.depth - .7).sort((a, b) => b.dz - a.dz).slice(0, 7);
    const f = near[Math.random() * near.length | 0];
    this.failer = f; if (f) f.fail = FKINDS[this.failN++ % 5];
  }
  target(f, t, mode) {
    const g = f.tgt, h = Math.sin;
    if (f.state === 'bow') {
      g.set(POSES.chat); g[I.yaw] = PI; g[I.armL] = g[I.armR] = .15; g[I.outL] = g[I.outR] = .05;
      g[I.bend] = f.exit < .95 ? 1.15 + h(f.exit * 9) * .15 : .25; g[I.nod] = .3;
      if (f.exit > .95) { g[I.yaw] = f.x < 0 ? -PI / 2 : PI / 2; this.walk(g, t * 9 + f.ph * 9, .75); g[I.fx] = -.5; g[I.fy] = .35; }
      return;
    }
    if (mode === 'joy') {
      g.set(POSES.chat); g[I.yaw] = PI + h(t * 3 + f.ph * 9) * .7; g[I.y] = Math.abs(h(t * 8 + f.ph * 12)) * .32;
      g[I.armL] = g[I.armR] = -2.8 + h(t * 11 + f.i) * .3; g[I.outL] = g[I.outR] = .3; g[I.fx] = h(t * 9 + f.i) * .25; g[I.fy] = .5; return;
    }
    if (f.throwT > 0) { const k = f.throwT / CFG.throwMotion; g.set(POSES.chat); g[I.yaw] = PI; g[I.bend] = .5 - k * .8; g[I.armR] = k > .6 ? -3.3 : -1.1; g[I.armL] = -1; g[I.hipL] = -.5; g[I.hipR] = .4; g[I.fx] = .1; g[I.fy] = .2; return; }
    if (f.moving) {
      g.set(POSES.chat); g[I.yaw] = PI; g[I.bend] = .42; g[I.nod] = -.3; g[I.outL] = g[I.outR] = .22; g[I.fx] = .12; g[I.fy] = .22;
      if (mode === 'ready') { g[I.y] = -.06; g[I.hipL] = -.55; g[I.hipR] = .3; g[I.kneeL] = .6; g[I.kneeR] = .4; g[I.armR] = -2.9; g[I.outR] = .5; g[I.bend] = .1; g[I.armL] = -1.1; }
      else { this.walk(g, t * 10.5 + f.ph, .62); g[I.armL] = -.75; g[I.armR] = -.95; }
      return;
    }
    const k = f.fail;
    if (k) {
      g.set(FAILS[k]);
      g[I.yaw] = k === 'flag' ? PI * .18 * f.side : k === 'fish' ? PI / 2 * f.side * .8 : f.turn;
      if (k === 'flag') g[I.look] = h(t * 2.2) * .5;
      if (k === 'dive') { g[I.hipL] += h(t * 13) * .35; g[I.hipR] -= h(t * 13) * .35; }
      if (k === 'hat') g[I.y] += h(t * 20) * .012;
      if (k === 'tree') g[I.roll] = h(t * 2) * .07;
      return;
    }
    g.set(POSES[f.kind]);
    if (f.kind === 'plant') { g[I.yaw] = (1.15 + f.turn) * f.side; const w = h(t * 5 + f.ph * 9); g[I.armR] += w * .35; g[I.bend] -= Math.max(0, w) * .14; }
    else if (f.kind === 'weed') { g[I.yaw] = f.side * (.7 + f.turn); g[I.armL] += h(t * 7 + f.ph * 9) * .3; g[I.armR] -= h(t * 7 + f.ph * 9) * .3; }
    else if (f.kind === 'nap') { g[I.yaw] = f.side * 1.45; g[I.bub] = .7 + h(t * 2.4 + f.ph * 9) * .6; }
    else if (f.kind === 'scarecrow') { g[I.yaw] = f.turn; g[I.roll] *= f.side; }
    else { g[I.yaw] = f.side * 1.25; g[I.armR] += h(t * 6 + f.ph * 9) * .35; g[I.nod] += h(t * 5 + f.ph * 12) * .12; }
  }
  walk(g, p, a) {
    const s = Math.sin(p), c = Math.cos(p);
    g[I.hipL] = s * a - .25; g[I.hipR] = -s * a - .25; g[I.kneeL] = .35 + Math.max(0, c) * .8; g[I.kneeR] = .35 + Math.max(0, -c) * .8; g[I.y] = -.04 + Math.abs(c) * .04;
  }
  update(dt, t, groupZ, mode) {
    const h = Math.min(dt, .033), A = this.parts;
    for (const f of this.list) {
      if (f.state === 'bow') {
        f.exit += dt;
        if (f.exit > .95) { f.ex += (f.x < 0 ? -1 : 1) * dt * 2.6; if (Math.abs(f.ex) > 9) f.state = 'gone'; }
      }
      if (f.throwT > 0) f.throwT = Math.max(0, f.throwT - dt);
      if (f.state === 'gone') { this.hide(f.i); continue; }
      this.target(f, t, mode);
      const c = f.cur, v = f.vel, g = f.tgt;
      // 角度は近い方へ回す
      let d = g[I.yaw] - c[I.yaw]; if (d > PI) c[I.yaw] += 2 * PI; else if (d < -PI) c[I.yaw] -= 2 * PI;
      for (let k = 0; k < c.length; k++) { v[k] += ((g[k] - c[k]) * 420 - v[k] * 25) * h; c[k] += v[k] * h; } // 少し行きすぎて止まる
      this.draw(f, groupZ);
    }
    for (const k in A) A[k].instanceMatrix.needsUpdate = true;
  }
  hide(i) { for (const k in this.parts) { const p = this.parts[k], n = p.count / this.n; for (let j = 0; j < n; j++) p.setMatrixAt(i * n + j, ZERO); } }
  draw(f, gz) {
    const A = this.parts, c = f.cur, i = f.i, s = f.size;
    f.wx = f.x + f.ex; f.wz = gz + f.dz;
    base.makeTranslation(f.wx, 0, f.wz); rot(base, 0, c[I.yaw], 0);
    ms.makeScale(s, s, s); base.multiply(ms);
    A.shadow.setMatrixAt(i, off(mA, base, 0, .035, 0));
    // 旗（体の向きとは別に動く）
    if (f.hasFlag || f.fail === 'flag' || f.fail === 'fish') {
      off(mA, base, .24, c[I.fy], f.fail === 'flag' ? -.3 : .05); rot(mA, c[I.fx], f.fail === 'flag' ? 0 : .25, c[I.fz]); A.pole.setMatrixAt(i, mA); A.cloth.setMatrixAt(i, mA);
    } else { A.pole.setMatrixAt(i, ZERO); A.cloth.setMatrixAt(i, ZERO); }
    off(root, base, 0, c[I.y], 0); rot(root, c[I.pitch], 0, c[I.roll]);
    off(hip, root, 0, .5, 0);
    for (let j = 0; j < 2; j++) {
      const sg = j ? 1 : -1;
      off(mA, hip, sg * .1, 0, 0); rot(mA, c[j ? I.hipR : I.hipL], 0, sg * .06); A.thigh.setMatrixAt(i * 2 + j, mA);
      off(mB, mA, 0, -.24, 0); rot(mB, c[j ? I.kneeR : I.kneeL], 0, 0); A.shin.setMatrixAt(i * 2 + j, mB);
    }
    rot(hip, c[I.bend], 0, 0); A.torso.setMatrixAt(i, hip);
    for (let j = 0; j < 2; j++) {
      const sg = j ? 1 : -1;
      off(mA, hip, sg * .19, .38, 0); rot(mA, c[j ? I.armR : I.armL], 0, sg * c[j ? I.outR : I.outL]); A.arm.setMatrixAt(i * 2 + j, mA);
      const sp = c[j ? I.spR : I.spL];
      if (sp > .05) { off(mB, mA, 0, -.4, 0); rot(mB, PI, 0, 0); ms.makeScale(sp, sp, sp); mB.multiply(ms); A.sprout.setMatrixAt(i * 2 + j, mB); } else A.sprout.setMatrixAt(i * 2 + j, ZERO);
      if (j) { if (f.holdBall) A.ball.setMatrixAt(i, off(mB, mA, 0, -.47, 0)); else A.ball.setMatrixAt(i, ZERO); }
    }
    off(mA, hip, 0, .47, 0); rot(mA, c[I.nod], c[I.look], 0); A.head.setMatrixAt(i, mA);
    if (f.hasHat || c[I.hat] > 1.3) { const k = c[I.hat]; off(mB, mA, 0, (1 - k) * .28, 0); ms.makeScale(k, k, k); mB.multiply(ms); A.hat.setMatrixAt(i, mB); } else A.hat.setMatrixAt(i, ZERO);
    const b = c[I.bub]; if (b > .05) { off(mB, mA, .05, .13, .28 + b * .07); ms.makeScale(b, b, b); mB.multiply(ms); A.bubble.setMatrixAt(i, mB); } else A.bubble.setMatrixAt(i, ZERO);
  }
}
const ZERO = new T.Matrix4().makeScale(0, 0, 0), base = new T.Matrix4(), root = new T.Matrix4(), hip = new T.Matrix4(), mA = new T.Matrix4(), mB = new T.Matrix4(), ms = new T.Matrix4(), mr = new T.Matrix4(), er = new T.Euler();
function off(o, p, x, y, z) { ms2.makeTranslation(x, y, z); return o.multiplyMatrices(p, ms2); }
const ms2 = new T.Matrix4();
function rot(m, x, y, z) { er.set(x, y, z); m.multiply(mr.makeRotationFromEuler(er)); return m; }

// ---- 家康と馬（正面は +z。家康はまだ二十代前半） ----
export class Lord {
  constructor(scene) {
    const g = this.g = new T.Group(); g.scale.setScalar(1.7); scene.add(g);
    const M = (l, p, par) => { const m = new T.Mesh(merge(l), mat); m.position.set(...p); par.add(m); return m; };
    const coat = '#6b3a24', coat2 = '#4e2918', mane = '#1e1513', gold = '#eab02c', gold2 = '#c98a17', red = '#b5322a', navy = '#25335c';
    this.body = M([
      [P.cap(.36, .8), coat, [0, 1.12, 0], [PI / 2, 0, 0]], [P.ball(.38, 12, 8), coat, [0, 1.16, -.5]], [P.ball(.35, 12, 8), coat, [0, 1.14, .48]],
      [P.box(.78, .08, .62), red, [0, 1.47, -.02]], [P.box(.8, .42, .5), red, [0, 1.25, -.02]], [P.box(.82, .05, .52), gold, [0, 1.05, -.02]], [P.cyl(.24, .3, .14), '#3a2018', [0, 1.54, -.02]],
      [P.cap(.13, .34), navy, [-.36, 1.38, .16], [-.5, 0, -.25]], [P.cap(.13, .34), navy, [.36, 1.38, .16], [-.5, 0, .25]],
      [P.box(.17, .36, .2), gold, [-.45, 1.05, .3]], [P.box(.17, .36, .2), gold, [.45, 1.05, .3]], [P.box(.17, .1, .34), '#2b1d18', [-.45, .84, .36]], [P.box(.17, .1, .34), '#2b1d18', [.45, .84, .36]],
    ], [0, 0, 0], g);
    this.neck = M([
      [P.cap(.19, .5), coat, [0, .28, .2], [.6, 0, 0]], [P.cap(.16, .34), coat, [0, .62, .52], [1.95, 0, 0]], [P.ball(.15, 10, 7), coat2, [0, .5, .76]],
      [P.box(.09, .72, .17), mane, [0, .44, .07], [.55, 0, 0]], [P.box(.1, .16, .2), mane, [0, .82, .42], [.9, 0, 0]],
      [P.ball(.035, 6, 5), '#111', [-.14, .69, .5]], [P.ball(.035, 6, 5), '#111', [.14, .69, .5]], [P.cyl(.175, .175, .05), red, [0, .58, .62], [1.95, 0, 0]],
    ], [0, 1.25, .62], g);
    this.ears = [-1, 1].map(s => M([[P.cone(.075, .27, 6), coat, [0, .12, 0]], [P.cone(.04, .18, 5), '#d99a80', [0, .11, .035]]], [s * .1, .8, .36], this.neck));
    this.legs = [[-.2, .48], [.2, .48], [-.2, -.52], [.2, -.52]].map(([x, z]) => M([[P.cap(.1, .5), coat, [0, -.3, 0]], [P.cyl(.07, .075, .32), coat2, [0, -.68, 0]], [P.cyl(.1, .12, .13), '#1c1412', [0, -.86, 0]]], [x, .93, z], g));
    this.tail = M([[P.cap(.1, .55), mane, [0, -.34, -.08], [.25, 0, 0]]], [0, 1.35, -.82], g);
    this.torso = new T.Group(); this.torso.position.set(0, 1.58, -.02); g.add(this.torso);
    M([
      [P.cyl(.29, .25, .5, 12), gold, [0, .3, 0]], [P.cyl(.295, .295, .035, 12), gold2, [0, .2, 0]], [P.cyl(.3, .3, .035, 12), gold2, [0, .33, 0]], [P.cyl(.305, .305, .035, 12), gold2, [0, .46, 0]], [P.cyl(.26, .27, .06, 12), red, [0, .07, 0]],
      ...[0, 1, 2, 3, 4, 5].map(i => [P.box(.24, .24, .05), i % 2 ? gold : gold2, [Math.sin(i * PI / 3) * .3, -.06, Math.cos(i * PI / 3) * .3], [-.25, i * PI / 3, 0, 'YXZ']]),
      [P.box(.26, .34, .3), gold, [-.4, .42, 0], [0, 0, -.25]], [P.box(.26, .34, .3), gold, [.4, .42, 0], [0, 0, .25]], [P.box(.28, .04, .32), red, [-.43, .3, 0], [0, 0, -.25]], [P.box(.28, .04, .32), red, [.43, .3, 0], [0, 0, .25]],
      [P.cap(.085, .3), navy, [-.38, .2, .16], [-.9, 0, .1]], [P.cap(.085, .3), navy, [.38, .2, .16], [-.9, 0, -.1]], [P.ball(.085, 8, 6), skin, [-.33, .12, .36]], [P.ball(.085, 8, 6), skin, [.33, .12, .36]],
      [P.cap(.03, .7), '#201614', [-.34, -.02, -.1], [1.1, 0, .1]],
    ], [0, 0, 0], this.torso);
    this.head = new T.Group(); this.head.position.set(0, .56, 0); this.head.scale.setScalar(1.16); this.torso.add(this.head);
    M([
      [P.ball(.27, 16, 11), '#f2c49c', [0, .24, 0]], [P.dome(.315, 16, 7), gold, [0, .29, -.02]], [P.cyl(.32, .4, .2, 16), gold2, [0, .2, -.13], [.1, 0, 0], [1, 1, .72]],
      [P.box(.5, .035, .2), gold, [0, .36, .26], [.3, 0, 0]], [P.ball(.05, 8, 6), red, [0, .61, -.02]],
      [P.box(.05, .26, .03), '#fff0b0', [-.1, .55, .27], [0, 0, .5]], [P.box(.05, .26, .03), '#fff0b0', [.1, .55, .27], [0, 0, -.5]],
    ], [0, 0, 0], this.head);
    // 顔：まゆと目は、にらむ時に大きくなる
    this.face = M([
      [P.ball(.072, 10, 7), '#fff', [-.1, .25, .225], [0, 0, 0], [1, 1, .5]], [P.ball(.072, 10, 7), '#fff', [.1, .25, .225], [0, 0, 0], [1, 1, .5]],
      [P.ball(.037, 8, 6), '#1a1210', [-.09, .245, .258]], [P.ball(.037, 8, 6), '#1a1210', [.09, .245, .258]],
      [P.box(.15, .038, .04), '#231713', [-.105, .335, .25], [0, 0, -.38]], [P.box(.15, .038, .04), '#231713', [.105, .335, .25], [0, 0, .38]],
      [P.box(.1, .022, .03), '#8c3a30', [0, .09, .245]],
    ], [0, 0, 0], this.head);
    // 合図のしるし
    this.mark = new T.Mesh(merge([-1, 0, 1].map(a => [P.box(.05, .26, .02), '#fff6c8', [a * .2, .1 - Math.abs(a) * .05, 0], [0, 0, -a * .55]])), new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
    this.mark.position.set(0, 3.25, 0); this.mark.scale.setScalar(1.7); g.add(this.mark);
    const sh = new T.CircleGeometry(1, 20); sh.rotateX(-PI / 2);
    this.shadow = new T.Mesh(sh, new T.MeshBasicMaterial({ color: '#4b4a22', transparent: true, opacity: .4, depthWrite: false })); this.shadow.scale.set(.6, 1, 1.15); this.shadow.position.y = .04; g.add(this.shadow);
    this.splats = Array.from({ length: CFG.hitsToWin }, () => {
      const s = new T.Mesh(merge([[P.ball(.17, 9, 6), '#4a2d19', [0, 0, 0], [0, 0, 0], [1, 1, .45]], ...[0, 1, 2, 3, 4, 5].map(i => [P.ball(.05 + i % 3 * .02, 7, 5), '#5b3a22', [Math.cos(i * 1.1) * .19, Math.sin(i * 1.1) * .18 - .02, 0], [0, 0, 0], [1, i % 2 ? 1.5 : 1, .5]])]), mat);
      s.visible = false; this.torso.add(s); return s;
    });
    this.reset();
  }
  reset() { this.turn = 0; this.shake = 0; this.flee = 0; this.g.position.set(0, .28, 0); this.g.rotation.set(0, PI, 0); this.splats.forEach(s => s.visible = false); this.hits = 0; }
  // 当たった場所に泥を残す。dx は画面の左右
  splat(dx, dy) {
    const s = this.splats[this.hits++]; if (!s) return;
    const th = Math.asin(Math.max(-.9, Math.min(.9, dx / .6))) - this.g.rotation.y - this.torso.rotation.y; // 画面側を向いている面
    const r = .3; s.position.set(Math.sin(th) * r, .32 + dy, Math.cos(th) * r); s.rotation.set(0, th, 0); s.visible = true; this.shake = 1;
  }
  update(dt, t, cue) {
    const k = this.turn * this.turn * (3 - 2 * this.turn), f = this.flee;
    this.torso.rotation.y = k * 1.95; this.head.rotation.y = k * (PI - 1.95);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    this.torso.rotation.z = Math.sin(t * 42) * this.shake * .18; this.torso.rotation.x = f ? .5 : this.shake * .25;
    this.face.scale.setScalar(1 + k * .07);
    const e = cue ? Math.sin(t * 48) * .6 : Math.sin(t * 1.7) * .06;
    this.ears[0].rotation.z = .2 + e; this.ears[1].rotation.z = -.2 + e; this.ears[0].rotation.x = this.ears[1].rotation.x = cue ? -.4 : 0;
    this.neck.rotation.x = cue ? -.18 : f ? .2 + Math.sin(t * 20) * .1 : Math.sin(t * 1.1) * .05 + .06;
    this.mark.visible = cue; if (cue) this.mark.scale.setScalar(1.7 + Math.sin(t * 40) * .2);
    this.tail.rotation.x = f ? 1 : .1; this.tail.rotation.z = Math.sin(t * 2.3) * .25;
    for (let i = 0; i < 4; i++) this.legs[i].rotation.x = f > .5 ? Math.sin(t * 19 + (i < 2 ? 0 : 2.2) + i % 2 * .5) * .9 : Math.sin(t * 2.2 + i * 2) * this.walkAmt;
    if (f) {
      this.flee += dt;
      if (f < .5) { this.g.rotation.z = Math.sin(t * 30) * .03; this.g.position.y = .28 + Math.sin(f / .5 * PI) * .9; }
      else { this.g.rotation.z = 0; const v = f - .5; this.g.position.z -= dt * (4 + v * 9); this.g.position.x += dt * (1 + v * 2); this.g.rotation.y = PI - .25; this.g.position.y = .28 + Math.abs(Math.sin(t * 9.5)) * .35; }
    }
  }
  walkAmt = .05;
}
