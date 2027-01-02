import * as T from '../vendor/three.min.js';
import { CFG } from './config.js';
import { cueMark, P, merge, mat, fine, body, phone, detail, look, SKIN, CLOTH, GOLD, STRAW, HAIR, WOOD, FABRIC } from './shape.js';
import * as Pe from './people.js';
export const LS = 1.38; // 家康と馬の大きさ

const col = new T.Color();
// ---- 農民 ----
// 姿勢の数字の並び（正面は +z）
const K = ['y', 'pitch', 'roll', 'yaw', 'bend', 'hipL', 'hipR', 'kneeL', 'kneeR', 'armL', 'outL', 'armR', 'outR', 'nod', 'look', 'fx', 'fy', 'fz', 'hat', 'spR', 'spL', 'bub', 'dk', 'bale', 'sp', 'th', 'elL', 'elR'];
const I = Object.fromEntries(K.map((k, i) => [k, i]));
const pose = o => { const a = new Float32Array(K.length); a[I.hat] = 1; a[I.fx] = -1.5; a[I.fy] = .06; a[I.elL] = a[I.elR] = -.28; for (const k in o) a[I[k]] = o[k]; return a; };
const PI = Math.PI;
const POSES = {
  // 5種類のとぼけ方
  plant: pose({ elL: -.35, elR: -.3, bend: 1.5, hipL: -.12, hipR: .12, kneeL: .2, kneeR: .1, armL: -1.2, armR: -1.75, nod: -.35, spR: 1, spL: 1 }),
  weed: pose({ elL: -.5, elR: -.6, y: -.36, hipL: -1.55, hipR: -1.35, kneeL: 1.6, kneeR: 1.5, bend: .55, armL: -1.1, armR: -.8, nod: -.1, spR: .8 }),
  nap: pose({ elL: -1.75, elR: -1.75, pitch: -1.5, y: .15, hipL: -.85, kneeL: 1.5, hipR: -1.5, kneeR: .9, armL: -2.7, outL: .5, armR: -2.7, outR: .5, nod: .25, bub: 1 }),
  scarecrow: pose({ elL: -.05, elR: -.05, outL: 1.55, outR: 1.55, hipR: -.9, kneeR: 1.9, nod: .3, roll: .12, look: .2 }),
  chat: pose({ bend: .06, armL: .15, outL: .3, elL: -1.2, armR: -.6, outR: .25, elR: -1.25, nod: -.12 }),
  // 秋と冬の仕事
  carry: pose({ elL: -.9, elR: -.9, bend: .5, hipL: -.25, hipR: .1, kneeL: .3, kneeR: .15, armL: -2.5, outL: .45, armR: -2.5, outR: .45, nod: -.3, bale: 1 }),
  wash: pose({ elL: -.4, elR: -.5, y: -.36, hipL: -1.55, hipR: -1.4, kneeL: 1.6, kneeR: 1.5, bend: .7, armL: -1.05, armR: -.95, dk: 1 }),
  stretch: pose({ elL: -1.3, elR: -1.3, bend: -.28, armL: .75, outL: .5, armR: .75, outR: .5, nod: -.35 }),
  warm: pose({ elL: -.55, elR: -.55, y: -.3, hipL: -1.4, hipR: -1.3, kneeL: 1.75, kneeR: 1.6, bend: .35, armL: -1.5, outL: -.25, armR: -1.5, outR: -.25, nod: .2 }),
  stomp: pose({ elL: -1, elR: -1, bend: .1, armL: .6, outL: -.25, armR: .6, outR: -.25, nod: .35 }),
};
const SETS = { spring: ['plant', 'weed', 'nap', 'scarecrow', 'chat'], autumn: ['weed', 'carry', 'nap', 'scarecrow', 'chat', 'stretch'], winter: ['wash', 'stomp', 'warm', 'carry', 'chat', 'stretch'] };
// 戦で倒れた姿。血や傷は描かない
const FALLEN = pose({ pitch: 1.5, y: .12, armL: -2.4, outL: .5, armR: -.3, outR: .6, hipL: .1, hipR: -.25, kneeR: .5, look: .7 });
const FAILS = {
  // 毎回ひとりだけの、おかしな失敗
  flag: pose({ armL: .75, outL: -.15, armR: .75, outR: -.15, nod: -.3, look: .25, fx: -.05, fy: .15, bend: -.08 }), // 旗が背中から丸見え
  dive: pose({ pitch: PI, y: 1.12, hipL: -.5, hipR: .55, kneeL: .5, kneeR: .7, outL: 1.3, outR: 1.3 }),              // 田んぼに頭から
  tree: pose({ armL: -2.9, outL: .5, armR: -2.9, outR: .5, hipL: -.9, kneeL: 1.9, spR: 2.6, spL: 2.6, nod: -.1 }),  // 木のつもり
  hat: pose({ y: -.42, hipL: -1.7, hipR: -1.7, kneeL: 1.9, kneeR: 1.9, bend: .9, armL: -1, armR: -1, hat: 1.9 }),    // 笠にかくれる
  fish: pose({ y: -.36, hipL: -1.5, hipR: -1.5, kneeL: 1.5, kneeR: 1.5, armL: -1.2, armR: -1.2, fx: 1.05, fy: .45, nod: .1 }), // 旗で釣り
};
const FKINDS = Object.keys(FAILS);

const skin = Pe.SKINC;
const mud = (c, a, b) => (x, y) => { col.set(c); const k = Math.min(1, Math.max(0, (a - y) / (a - b))); return '#' + col.lerp(new T.Color('#4a3523'), k * .85).getHexString(); };
// 松平方の足軽の、ちがう部分だけ
function foeParts() {
  return {
    torso: [merge(Pe.footDo()), 1], thigh: [merge(Pe.thigh()), 2], arm: [merge(Pe.footArm()), 2], fore: [merge(Pe.footFore()), 2], shin: [merge(Pe.footShin()), 2], hat: [merge(Pe.jingasa()), 1],
    spear: [merge([[P.cyl(.014, .017, 2.7, 6), '#54402f', [0, .45, 0], , , WOOD], [P.loft([[0, 1.78, 0, .012, .008], [0, 1.86, 0, .024, .009], [0, 2.08, 0, .002, .002]], 6), '#d5dade', , , , GOLD]]), 1],
    bale: [merge([[P.loft([[0, -.3, 0, .12, .1], [0, -.05, 0, .07, .07], [0, .2, 0, .13, .1], [0, .34, 0, .03, .03]], 9), '#e0bd62', , , , STRAW], [P.cyl(.078, .078, .05, 9, true), '#8a6d35', [0, -.04, 0], , , STRAW]]), 1],
    cloth: [(() => { const g = new T.PlaneGeometry(.34, .9, 3, 5); g.translate(.18, 1.6, 0); return g; })(), 1, new T.MeshLambertMaterial({ map: Pe.aoiFlag(), side: T.DoubleSide })],
    pole: [merge([[P.cyl(.01, .013, 1.7, 5), '#3a2f28', [0, 1.2, 0], , , WOOD], [P.cyl(.008, .008, .36, 5), '#3a2f28', [.17, 2.05, 0], [0, 0, PI / 2], , WOOD]]), 1],
  };
}
function farmerParts() {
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
  const cloth = new T.PlaneGeometry(.5, .95, 5, 6), cp = cloth.attributes.position; // 風をはらんだ、むしろ旗
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin((cp.getX(i) + .25) * 7 + cp.getY(i) * 2.2) * .035 * (cp.getX(i) + .25) * 2);
  cloth.computeVertexNormals(); cloth.translate(.26, 1.72, 0);
  const blade = (a, h, k) => [P.loft([[0, 0, 0, .006, .003], [Math.sin(a) * h * .3, h * .5, Math.cos(a) * h * .18, .008, .003], [Math.sin(a) * h * .75, h * .92, Math.cos(a) * h * .5, .001, .001]], 5), k];
  return {
    torso: [merge(Pe.robe()), 1], thigh: [merge(Pe.thigh(true)), 2], shin: [merge(Pe.shin(c => mud(c, -.05, -.33))), 2], arm: [merge(Pe.arm()), 2], fore: [merge(Pe.fore(c => mud(c, -.14, -.38))), 2],
    head: [merge([...Pe.headParts(), ...Pe.band()]), 1], hat: [merge(Pe.hatStraw()), 1], mino: [merge(Pe.mino()), 1], mage: [merge(Pe.mage()), 1],
    pole: [merge([[P.cyl(.014, .018, 2.25, 6), '#8b8a55', [0, 1.12, 0], , , WOOD], [P.cyl(.01, .01, .56, 5), '#8b8a55', [.25, 2.2, 0], [0, 0, PI / 2], , WOOD]]), 1],
    cloth: [cloth, 1, new T.MeshLambertMaterial({ map: flag, side: T.DoubleSide })],
    sprout: [merge((phone ? [0, 1.5, 3, 4.5] : [0, .7, 1.5, 2.4, 3.3, 4.1, 5, 5.7]).map((a, i) => blade(a, .22 + i % 3 * .05, i % 2 ? '#7fae3a' : '#55862c'))), 2],
    spear: [merge([[P.cyl(.02, .024, 2.3, 7), '#9a9a5e', [0, .35, 0], , , WOOD], [P.cone(.021, .22, 6), '#d9d3a0', [0, 1.6, 0], , , WOOD], ...[-.3, .1, .5, .9].map(y => [P.cyl(.027, .027, .025, 7), '#7d7c48', [0, y, 0], , , WOOD])]), 1],
    daikon: [merge([[P.loft([[0, .05, 0, .03, .03], [0, 0, 0, .048, .048], [0, -.18, 0, .045, .045], [0, -.34, .01, .022, .022], [0, -.42, .02, .004, .004]], 9), '#e8e6da'], ...[0, 1.3, 2.6, 3.9, 5.2].map(a => [P.loft([[0, .04, 0, .008, .008], [0, .16, .05, .022, .008], [0, .26, .12, .03, .006], [0, .3, .17, .004, .003]], 5), '#567a34', , [0, a, 0]])]), 1],
    bale: [merge([[P.loft([[0, -.33, 0, .1, .1], [0, -.3, 0, .17, .17], [0, -.15, 0, .2, .2], [0, .15, 0, .2, .2], [0, .3, 0, .17, .17], [0, .33, 0, .1, .1]], 14), '#c0a366', , [0, 0, PI / 2], , STRAW], ...[-.2, 0, .2].map(x => [P.cyl(.205, .205, .025, 14, true), '#7c6436', [x, 0, 0], [0, 0, PI / 2], , STRAW])]), 1],
    bubble: [merge([[P.ball(.055, 10, 8), '#e4f6ff']]), 1, new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .6 })],
    ball: [merge([[P.sculpt(9, 7, (x, y, z) => { const k = .07 * (1 + .14 * Math.sin(x * 7 + y * 5 + z * 6)); return [x * k, y * k, z * k]; }), '#3f2b1b', , , , 5]]), 1],
    shadow: [(() => { const g = new T.CircleGeometry(.34, 14); g.rotateX(-PI / 2); return g; })(), 1, new T.MeshBasicMaterial({ color: '#23262a', transparent: true, opacity: .27, depthWrite: false })],
  };
}
// 藍、柿渋、茶、灰、草木染め
const CLOTHES = ['#4a5870', '#80604a', '#747b76', '#94714f', '#67636f', '#7d7a5e', '#586b7c', '#7c564a'];

export class Farmers {
  constructor(scene, n = CFG.people, foe = false) {
    this.n = n; this.foe = foe; this.parts = {};
    detail(.46); const parts = farmerParts(); if (foe) { Object.assign(parts, foeParts()); for (const k of ['mino', 'sprout', 'daikon', 'bubble', 'ball']) delete parts[k]; }
    detail(.58);
    for (const k in parts) {
      const [g, mul, m = body] = parts[k];
      const im = new T.InstancedMesh(g, m, this.n * mul);
      im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; if (k === 'shadow') im.renderOrder = 1; else if (k !== 'bubble') im.castShadow = im.receiveShadow = true;
      scene.add(im); this.parts[k] = im;
    }
    this.list = Array.from({ length: this.n }, (_, i) => ({ i, cur: new Float32Array(K.length), vel: new Float32Array(K.length), tgt: new Float32Array(K.length) }));
    for (const f of this.list) {
      col.set(foe ? ['#6d3b33', '#5d3a36', '#75463a'][f.i % 3] : CLOTHES[f.i * 5 % CLOTHES.length]); this.parts.torso.setColorAt(f.i, col);
      this.parts.arm.setColorAt(f.i * 2, col); this.parts.arm.setColorAt(f.i * 2 + 1, col); this.parts.fore.setColorAt(f.i * 2, col); this.parts.fore.setColorAt(f.i * 2 + 1, col);
      if (foe) col.set('#3a3431'); this.parts.thigh.setColorAt(f.i * 2, col); this.parts.thigh.setColorAt(f.i * 2 + 1, col);
    }
    for (const f of this.list) { f.hw = .95 + (f.i * 37 % 11) * .01; f.hh = .97 + (f.i * 23 % 9) * .0075; f.tone = foe ? .65 + (f.i * 29 % 10) * .035 : .5 + (f.i * 29 % 10) * .05; f.age = (f.i * 53 % 13) / 13; f.eye = -1; }
    this.failN = Math.random() * 5 | 0;
    this.reset(5);
  }
  reset(cols, o = {}) {
    this.kinds = SETS[o.kinds || 'spring']; this.joke = o.joke; this.deadly = o.deadly;
    this.cols = cols; const rows = Math.ceil(this.n / cols); this.depth = (rows - 1) * 1.35;
    for (const f of this.list) {
      const r = f.i / cols | 0, c = f.i % cols;
      f.row = r; f.col = c;
      f.x = (c - (cols - 1) / 2) * .98 + (r % 2 ? .24 : -.24) + (Math.random() - .5) * .18;
      f.dz = r * 1.35 + (Math.random() - .5) * .25;
      f.lag = Math.random() * CFG.stopLagMax; f.spot = .04 + Math.random() * CFG.spotSpread;
      f.ph = Math.random() * .5; f.size = .93 + Math.random() * .16;
      f.hasHat = (f.i * 7) % 5 < 2; f.hasFlag = (f.i * 3 + r) % 4 === 0; f.mino = !this.foe && o.kinds === 'winter' && f.i % 3 === 1;
      f.act = null; f.hitT = 0; f.straw = false; f.state = 'on'; f.moving = false; f.exit = 0; f.throwT = 0; f.ex = 0; f.ez = 0; f.kind = null; f.fail = null;
      f.cur[I.yaw] = PI; f.cur[I.hat] = 1; f.vel.fill(0);
    }
    this.pick();
  }
  // 全員いなくなったあと、n 人が駆けつける
  revive(n) { const L = this.list.slice(0, n); for (const f of L) Object.assign(f, { state: 'on', moving: false, exit: 0, throwT: 0, holdBall: false, fail: null, act: null, ex: 0, ez: 0, hitT: 0 }); this.failer = null; this.pick(); return L; }
  get alive() { let n = 0; for (const f of this.list) if (f.state === 'on') n++; return n; }
  // 次のとぼけ方を決める。隣どうしは違う動きになる
  pick() {
    const s = Math.random() * 5 | 0, on = this.list.filter(f => f.state === 'on');
    for (const f of this.list) { f.kind = this.kinds[(f.col * 2 + f.row * 3 + s) % this.kinds.length]; f.fail = null; f.side = Math.random() < .5 ? -1 : 1; f.turn = (Math.random() - .5) * .5; }
    // 世間話は、隣の人がいなければ草取りにする
    for (const f of on) if (f.kind === 'chat') {
      const m = on.find(g => g.row === f.row && Math.abs(g.col - f.col) === 1 && g.kind !== 'chat' && !g.mate);
      if (m) { m.kind = 'chat'; m.mate = f.mate = true; f.side = m.col > f.col ? 1 : -1; m.side = -f.side; } else f.kind = this.kinds[0];
    }
    for (const f of this.list) f.mate = false;
    // 失敗する人は、手前の見えやすい列から選ぶ
    const near = on.filter(f => Math.abs(f.x) < 1.8 && f.dz < this.depth - .7).sort((a, b) => b.dz - a.dz).slice(0, 7);
    const f = near[Math.random() * near.length | 0];
    this.failer = this.joke ? f : null; if (f && this.joke) f.fail = FKINDS[this.failN++ % 5];
  }
  target(f, t, mode) {
    const g = f.tgt, h = Math.sin;
    if (f.state === 'bow') {
      g.set(POSES.chat); g[I.yaw] = PI; g[I.armL] = g[I.armR] = .15; g[I.outL] = g[I.outR] = .05;
      g[I.bend] = f.exit < .95 ? 1.15 + h(f.exit * 9) * .15 : .25; g[I.nod] = .3;
      if (f.exit > .95) { g[I.yaw] = f.x < 0 ? -PI / 2 : PI / 2; this.walk(g, t * 9 + f.ph * 9, .75); g[I.fx] = -.5; g[I.fy] = .35; }
      return;
    }
    if (f.state === 'fallen') { g.set(FALLEN); g[I.yaw] = PI + f.side * .5; if (f.exit < .28) { g[I.pitch] = .2; g[I.hipL] = -1.2; g[I.kneeL] = 2.1; g[I.kneeR] = 1.9; g[I.hipR] = -.9; g[I.y] = -.34; } return; }
    if (f.act) return this.fight(f, g, t, h);
    if (mode === 'truce') { g.set(POSES.chat); g[I.yaw] = PI; g[I.armL] = g[I.armR] = -.1; g[I.outL] = g[I.outR] = .05; g[I.bend] = .75; g[I.nod] = .3; return; }
    if (mode === 'joy') {
      g.set(POSES.chat); g[I.yaw] = PI + h(t * 3 + f.ph * 9) * .7; g[I.y] = Math.abs(h(t * 8 + f.ph * 12)) * .32;
      g[I.armL] = g[I.armR] = -2.8 + h(t * 11 + f.i) * .3; g[I.outL] = g[I.outR] = .3; g[I.fx] = h(t * 9 + f.i) * .25; g[I.fy] = .5; return;
    }
    if (f.throwT > 0) { const k = f.throwT / CFG.throwMotion; g.set(POSES.chat); g[I.yaw] = PI; g[I.bend] = .5 - k * .8; g[I.armR] = k > .6 ? -3.3 : -1.1; g[I.armL] = -1; g[I.hipL] = -.5; g[I.hipR] = .4; g[I.fx] = .1; g[I.fy] = .2; return; }
    if (f.moving) {
      g.set(POSES.chat); g[I.yaw] = PI; g[I.bend] = .42; g[I.nod] = -.3; g[I.outL] = g[I.outR] = .22; g[I.fx] = .12; g[I.fy] = .22;
      if (mode === 'ready') { g[I.y] = -.06; g[I.hipL] = -.55; g[I.hipR] = .3; g[I.kneeL] = .6; g[I.kneeR] = .4; g[I.armR] = -2.9; g[I.outR] = .5; g[I.bend] = .1; g[I.armL] = -1.1; }
      else { this.walk(g, t * 10.5 + f.ph, .62); g[I.armL] = -.45; g[I.armR] = -.6; g[I.elL] = g[I.elR] = -1.05; }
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
    else if (f.kind === 'carry') { g[I.yaw] = f.side * 1.1 + f.turn; g[I.bend] += h(t * 2.5 + f.ph * 9) * .04; }
    else if (f.kind === 'wash') { g[I.yaw] = f.side * (.8 + f.turn); const w = h(t * 9 + f.ph * 9); g[I.armL] += w * .22; g[I.armR] -= w * .12; }
    else if (f.kind === 'stretch') { g[I.yaw] = f.turn * 2; g[I.bend] += h(t * 2 + f.ph * 9) * .1; }
    else if (f.kind === 'warm') { g[I.yaw] = f.side * .9 + f.turn; g[I.outL] = g[I.outR] = -.22 + h(t * 12 + f.ph * 9) * .06; }
    else if (f.kind === 'stomp') { g[I.yaw] = f.side * 1.4; const w = h(t * 5 + f.ph * 9); g[I.hipL] = -Math.max(0, w) * .6; g[I.kneeL] = Math.max(0, w) * .8; g[I.hipR] = -Math.max(0, -w) * .6; g[I.kneeR] = Math.max(0, -w) * .8; }
    else { g[I.yaw] = f.side * 1.25; g[I.armR] += h(t * 6 + f.ph * 9) * .35; g[I.nod] += h(t * 5 + f.ph * 12) * .12; }
  }
  // 合戦の動き
  fight(f, g, t, h) {
    g.set(POSES.chat); g[I.yaw] = f.face; g[I.sp] = 1; g[I.armL] = -.88; g[I.outL] = -.5; g[I.elL] = -.5; g[I.armR] = .42; g[I.outR] = .08; g[I.elR] = -1.95; g[I.fx] = .08; g[I.fy] = this.foe ? .2 : .25; g[I.nod] = -.05; g[I.bale] = f.straw ? 1 : 0;
    if (f.act === 'run' || f.act === 'flee') { this.walk(g, f.run, .78); g[I.bend] = f.act === 'flee' ? .45 : .25; if (f.act === 'flee') { g[I.sp] = 0; g[I.armL] = -2.5 + h(t * 14 + f.i); g[I.armR] = -2.5 - h(t * 14 + f.i); } }
    else if (f.act === 'stab') { const k = Math.sin(Math.min(1, f.stabT / .34) * PI); g[I.th] = k; g[I.bend] = .2 + k * .3; g[I.hipL] = -.35 - k * .45; g[I.kneeL] = .4 + k * .3; g[I.hipR] = .3 + k * .3; g[I.armL] -= k * .25; g[I.armR] -= k * 1.15; g[I.elR] += k * 1.3; }
    else { g[I.bend] = .18 + h(t * 2.2 + f.ph * 9) * .03; g[I.hipL] = -.35; g[I.kneeL] = .4; g[I.hipR] = .22; g[I.kneeR] = .2; g[I.y] = -.04; }
    if (f.hitT > 0) { g[I.bend] -= .5; g[I.nod] = -.4; }
  }
  show(v) { for (const k in this.parts) this.parts[k].visible = v; this.hidden = !v; }
  walk(g, p, a) {
    const s = Math.sin(p), c = Math.cos(p);
    g[I.hipL] = s * a - .25; g[I.hipR] = -s * a - .25; g[I.kneeL] = .35 + Math.max(0, c) * .8; g[I.kneeR] = .35 + Math.max(0, -c) * .8; g[I.y] = -.04 + Math.abs(c) * .04;
  }
  update(dt, t, groupZ, mode) {
    const h = Math.min(dt, .033), A = this.parts; if (this.flinch > 0) this.flinch -= dt;
    for (const f of this.list) {
      if (f.state === 'bow') {
        f.exit += dt;
        if (f.exit > .95) { f.ex += (f.x < 0 ? -1 : 1) * dt * 2.6; if (Math.abs(f.ex) > 9) f.state = 'gone'; }
      }
      if (f.state === 'fallen') { f.exit += dt; f.dz = f.fz - groupZ; }
      if (f.throwT > 0) f.throwT = Math.max(0, f.throwT - dt);
      if (f.state === 'gone') { this.hide(f.i); continue; }
      this.target(f, t, mode);
      if (this.flinch > 0 && f.state === 'on') { f.tgt[I.nod] += .5; f.tgt[I.y] -= .12; f.tgt[I.kneeL] += .5; f.tgt[I.kneeR] += .5; f.tgt[I.hipL] -= .3; f.tgt[I.hipR] -= .3; } // 銃声にびくっとする
      const c = f.cur, v = f.vel, g = f.tgt;
      // 角度は近い方へ回す
      let d = g[I.yaw] - c[I.yaw]; if (d > PI) c[I.yaw] += 2 * PI; else if (d < -PI) c[I.yaw] -= 2 * PI;
      for (let k = 0; k < c.length; k++) { v[k] += ((g[k] - c[k]) * 420 - v[k] * 25) * h; c[k] += v[k] * h; } // 少し行きすぎて止まる
      this.eyes(f, t); this.draw(f, groupZ);
    }
    // だれも使っていない道具は描かない
    if (!this.foe) A.mino.visible = this.list.some(f => f.mino); const any = fn => this.list.some(f => f.state !== 'gone' && fn(f.cur, f));
    A.spear.visible = any(c => c[I.sp] > .4); if (!this.foe) A.sprout.visible = any(c => c[I.spR] > .05 || c[I.spL] > .05); if (!this.foe) A.daikon.visible = any(c => c[I.dk] > .3); A.bale.visible = any(c => c[I.bale] > .3); if (!this.foe) A.bubble.visible = any(c => c[I.bub] > .05); if (!this.foe) A.ball.visible = any((c, f) => f.holdBall);
    for (const k in A) A[k].instanceMatrix.needsUpdate = true;
  }
  // まばたき。昼寝と、倒れた人は目を閉じる
  eyes(f, t) { const b = (t * .21 + f.ph * 7) % 1 < .022, e = f.state === 'fallen' || f.cur[I.bub] > .2 || b ? .05 : this.flinch > 0 || f.fear > 0 ? 1.3 : 1; if (e === f.eye) return; f.eye = e; const H = this.parts.head; H.setColorAt(f.i, col.setRGB(f.tone, e, f.age)); H.instanceColor.needsUpdate = true; }
  hide(i) { for (const k in this.parts) { const p = this.parts[k], n = p.count / this.n; for (let j = 0; j < n; j++) p.setMatrixAt(i * n + j, ZERO); } }
  draw(f, gz) {
    const A = this.parts, c = f.cur, i = f.i, s = f.size;
    f.wx = f.x + f.ex; f.wz = gz + f.dz;
    base.makeTranslation(f.wx, 0, f.wz); rot(base, 0, c[I.yaw], 0);
    ms.makeScale(s, s, s); base.multiply(ms);
    A.shadow.setMatrixAt(i, off(mA, base, 0, .035, 0));
    // 旗（体の向きとは別に動く）
    if (this.foe) { if (f.i % 3 === 0 && f.state === 'on') { off(mA, base, 0, .05, -.2); rot(mA, c[I.fx], 0, 0); A.pole.setMatrixAt(i, mA); A.cloth.setMatrixAt(i, mA); } else { A.pole.setMatrixAt(i, ZERO); A.cloth.setMatrixAt(i, ZERO); } }
    else if (f.hasFlag || f.fail === 'flag' || f.fail === 'fish') {
      off(mA, base, .24, c[I.fy], f.fail === 'flag' ? -.3 : .05); rot(mA, c[I.fx], f.fail === 'flag' ? 0 : .25, c[I.fz]); A.pole.setMatrixAt(i, mA); A.cloth.setMatrixAt(i, mA);
    } else { A.pole.setMatrixAt(i, ZERO); A.cloth.setMatrixAt(i, ZERO); }
    off(root, base, 0, c[I.y] * 1.15, 0); rot(root, c[I.pitch], 0, c[I.roll]);
    off(hip, root, 0, .825, 0);
    for (let j = 0; j < 2; j++) {
      const sg = j ? 1 : -1;
      off(mA, hip, sg * .088, 0, 0); rot(mA, c[j ? I.hipR : I.hipL], 0, sg * .06); A.thigh.setMatrixAt(i * 2 + j, mA);
      off(mB, mA, 0, -.415, 0); rot(mB, c[j ? I.kneeR : I.kneeL], 0, 0); A.shin.setMatrixAt(i * 2 + j, mB);
    }
    rot(hip, c[I.bend], 0, 0); A.torso.setMatrixAt(i, hip); if (!this.foe) A.mino.setMatrixAt(i, f.mino ? hip : ZERO);
    for (let j = 0; j < 2; j++) {
      const sg = j ? 1 : -1;
      off(mA, hip, sg * .168, .375, 0); rot(mA, c[j ? I.armR : I.armL], 0, sg * c[j ? I.outR : I.outL]); A.arm.setMatrixAt(i * 2 + j, mA);
      off(mE, mA, 0, -.29, 0); rot(mE, c[j ? I.elR : I.elL], 0, 0); A.fore.setMatrixAt(i * 2 + j, mE);
      const sp = c[j ? I.spR : I.spL];
      if (this.foe) continue;
      if (sp > .05) { off(mB, mE, 0, -.27, .02); rot(mB, PI, 0, 0); ms.makeScale(sp, sp, sp); mB.multiply(ms); A.sprout.setMatrixAt(i * 2 + j, mB); } else A.sprout.setMatrixAt(i * 2 + j, ZERO);
      if (j) { mA2.copy(mE); if (f.holdBall) A.ball.setMatrixAt(i, off(mB, mE, .02, -.3, .02)); else A.ball.setMatrixAt(i, ZERO); }
    }
    off(mA, hip, 0, .472, .004); rot(mA, c[I.nod], c[I.look], 0); ms.makeScale(.88 * f.hw, .88 * f.hh, .88); mA.multiply(ms); A.head.setMatrixAt(i, mA); A.mage.setMatrixAt(i, f.hasHat || this.foe || c[I.hat] > 1.3 ? ZERO : mA);
    if (f.hasHat || this.foe || c[I.hat] > 1.3) { const k = c[I.hat]; off(mB, mA, 0, (1 - k) * .24, 0); ms.makeScale(k, k, k); mB.multiply(ms); A.hat.setMatrixAt(i, mB); } else A.hat.setMatrixAt(i, ZERO);
    if (c[I.sp] > .4) { off(mB, hip, .15, .115, .22 + c[I.th] * .42); rot(mB, PI / 2 - .1 - c[I.bend], -.06, 0); A.spear.setMatrixAt(i, mB); } else A.spear.setMatrixAt(i, ZERO);
    if (!this.foe) { if (c[I.dk] > .3) { off(mB, mA2, .01, -.27, .03); rot(mB, -1.2, 0, .3); A.daikon.setMatrixAt(i, mB); } else A.daikon.setMatrixAt(i, ZERO);
    if (c[I.bale] > .3) A.bale.setMatrixAt(i, off(mB, hip, 0, .6, -.2)); else A.bale.setMatrixAt(i, ZERO);
    const b = c[I.bub]; if (b > .05) { off(mB, mA, .025, .1, .16 + b * .045); ms.makeScale(b, b, b); mB.multiply(ms); A.bubble.setMatrixAt(i, mB); } else A.bubble.setMatrixAt(i, ZERO); }
  }
}
const ZERO = new T.Matrix4().makeScale(0, 0, 0), base = new T.Matrix4(), root = new T.Matrix4(), hip = new T.Matrix4(), mA = new T.Matrix4(), mB = new T.Matrix4(), mA2 = new T.Matrix4(), mE = new T.Matrix4(), ms = new T.Matrix4(), mr = new T.Matrix4(), er = new T.Euler();
function off(o, p, x, y, z) { ms2.makeTranslation(x, y, z); return o.multiplyMatrices(p, ms2); }
const ms2 = new T.Matrix4();
function rot(m, x, y, z) { er.set(x, y, z); m.multiply(mr.makeRotationFromEuler(er)); return m; }

// ---- 家康と馬（正面は +z。家康はまだ二十代前半） ----
export class Lord {
  constructor(scene) {
    const g = this.g = new T.Group(); g.scale.setScalar(LS); scene.add(g); detail(1);
    const M = (l, p, par) => { const m = new T.Mesh(merge(l), fine); m.position.set(...p); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
    const coat = '#5a3320', coat2 = '#2c1a12', mane = '#15100e', gold = '#e0a536', lac = '#7d2a20', iron = '#2b2a2b';
    const H = (x, c = coat) => [P.loft(x, 16), c, , , , HAIR];
    this.body = M([
      [P.loft([[0, 1.2, -.93, .03, .05], [0, 1.2, -.9, .12, .14], [0, 1.19, -.84, .2, .22], [0, 1.18, -.74, .26, .285], [0, 1.17, -.6, .285, .315], [0, 1.15, -.42, .285, .325], [0, 1.11, -.2, .295, .33], [0, 1.09, .0, .305, .34], [0, 1.1, .2, .29, .345], [0, 1.12, .36, .265, .345], [0, 1.15, .52, .23, .315], [0, 1.18, .66, .165, .24], [0, 1.2, .74, .06, .1]], 34,
        (w, y, z) => { const c = Math.abs(Math.cos(w)), d = Math.sin(w), q = (a, b) => Math.exp(-(((z - a) / b) ** 2)); return 1 + c * c * (.13 * q(.44, .13) * (d > -.5 ? 1 : .4) + .17 * q(-.66, .17) * (d > -.7 ? 1 : .5) - .05 * q(-.38, .1)) + (d > .55 ? .05 * q(.55, .12) * (1 - c) : 0) + .012 * c * Math.sin(z * 38) * q(0, .25); }), coat, , , , HAIR],
      ...[-1, 1].flatMap(k => [
        // 鞍の下の布、足、すね当て、あぶみ
        [P.sculpt(12, 8, (x, y, z) => [x * .05, y * .25, Math.sign(z) * Math.abs(z) ** .5 * .29]), lac, [k * .325, 1.15, -.05], [0, 0, k * .12], , FABRIC], [P.box(.03, .03, .54), gold, [k * .36, .93, -.05], , , GOLD],
        [P.box(.12, .025, .32), iron, [k * .4, .855, .32], , , WOOD], [P.box(.012, .5, .025), '#3a2418', [k * .385, 1.12, .2], , , FABRIC],
      ]),
      [P.loft([[0, 1.47, -.32, .2, .05], [0, 1.47, -.1, .22, .05], [0, 1.48, .2, .2, .05]], 12), '#1d1413', , , , WOOD], [P.loft([[0, 1.44, -.3, .24, .03], [0, 1.66, -.33, .17, .03], [0, 1.7, -.33, .06, .02]], 12), '#241514', , , , GOLD], [P.loft([[0, 1.46, .24, .2, .03], [0, 1.66, .27, .12, .03], [0, 1.69, .27, .04, .02]], 12), '#241514', , , , GOLD],
      // しりがい（赤いひもと房）
      [P.cyl(.325, .325, .03, 18, true), lac, [0, 1.17, -.55], [PI / 2, 0, 0], [1, 1, 1.02], FABRIC], ...[-1, 0, 1].map(k => [P.loft([[0, .02, 0, .012, .012], [0, -.05, 0, .03, .03], [0, -.17, 0, .035, .03], [0, -.18, 0, .01, .01]], 7), lac, [k * .27, 1.36 + (k ? -.1 : .1), -.62], [-.15, 0, k * .2], , HAIR]),
    ], [0, 0, 0], g);
    this.neck = M([
      H([[0, -.2, -.14, .2, .3], [0, .02, .0, .16, .25], [0, .25, .14, .115, .2], [0, .47, .25, .095, .155], [0, .62, .31, .085, .12], [0, .7, .33, .05, .06]]),
      H([[0, .7, .24, .05, .05], [0, .68, .31, .09, .11], [0, .6, .42, .1, .135], [0, .47, .56, .07, .095], [0, .35, .68, .056, .072], [0, .28, .75, .058, .07], [0, .235, .79, .035, .04]], (x, y, z) => z > .68 ? coat2 : coat),
      ...Array.from({ length: 44 }, (_, i) => { const t = i / 43, l = .8 + (i * 7 % 5) * .11, k = i % 4 ? 1 : -1; return [P.loft([[0, .04, 0, .012, .02], [k * .03, -.01, -.006, .014, .018], [k * (.085 - t * .03), -.09 * l, .0, .012, .016], [k * (.12 - t * .04), -.23 * l, .01, .003, .006]], 6), i % 3 ? mane : '#241915', [0, -.02 + t * .74, -.27 + t * .47], [.2, 0, 0], , HAIR]; }),
      ...[-1, 1].flatMap(k => [[P.ball(1, 16, 12), coat, [k * .045, .5, .42], , [.062, .098, .1], HAIR], [P.loft([[0, 0, 0, .014, .006], [0, .022, .004, .02, .008], [0, .04, 0, .01, .004]], 8), coat, [k * .093, .605, .43], [.9, k * .3, 0], , HAIR], [P.loft([[k * .062, .3, .68, .006, .006], [k * .13, .2, .45, .006, .006], [k * .12, .2, .1, .006, .006], [k * .09, .35, -.33, .006, .006]], 6), '#33211a', , , , FABRIC]]),
      [P.loft([[0, .74, .28, .03, .03], [0, .68, .42, .045, .02], [0, .58, .5, .015, .01]], 7), mane, , , , HAIR],
      ...[-1, 1].flatMap(k => [[P.ball(.026, 8, 6), '#0b0807', [k * .093, .6, .44], , , GOLD], [P.ball(.014, 6, 5), '#120a08', [k * .045, .3, .765]], [P.box(.012, .02, .36), '#3a2418', [k * .1, .5, .5], [.85, 0, 0], , FABRIC]]),
      [P.cyl(.1, .1, .025, 14, true), lac, [0, .43, .6], [2.25, 0, 0], [.8, 1, 1.05], FABRIC],
    ], [0, 1.25, .62], g);
    this.ears = [-1, 1].map(k => M([[P.loft([[0, 0, 0, .03, .025], [0, .07, .0, .042, .022], [0, .15, .012, .028, .014], [0, .21, .03, .004, .004]], 8), coat, , , , HAIR], [P.loft([[0, .03, .016, .018, .01], [0, .09, .018, .024, .008], [0, .16, .024, .006, .004]], 6), '#23140f']], [k * .065, .74, .27], this.neck));
    const leg = back => [H(back ? [[0, .2, .0, .12, .2], [0, .0, .02, .115, .18], [0, -.2, .0, .075, .11], [0, -.36, -.07, .05, .065], [0, -.43, -.09, .047, .065], [0, -.6, -.055, .032, .04], [0, -.74, -.035, .042, .048], [0, -.8, -.01, .034, .04]]
      : [[0, .15, 0, .1, .13], [0, -.05, 0, .085, .105], [0, -.3, .005, .055, .06], [0, -.4, .012, .056, .06], [0, -.48, .005, .037, .042], [0, -.66, 0, .033, .038], [0, -.74, .002, .042, .048], [0, -.8, .02, .034, .04]], (x, y) => y < -.38 ? coat2 : coat),
      [P.loft([[0, -.79, back ? .0 : .025, .045, .05], [0, -.92, back ? .025 : .05, .066, .078]], 10), '#1b1513', , , , WOOD]];
    this.legs = [[-.16, .46, 0], [.16, .46, 0], [-.17, -.62, 1], [.17, -.62, 1]].map(([x, z, b]) => M(leg(b), [x, .93, z], g));
    this.tail = M(Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, q = .012 * Math.sqrt(i), x = Math.sin(a) * q, z = Math.cos(a) * q, l = .82 + (i * 7 % 6) * .035; return [P.loft([[x * .4, .04, .06, .018, .018], [x, .0, -.05 + z, .022, .022], [x * 2, -.16 * l, -.1 + z * 1.4, .022, .02], [x * 2.4, -.45 * l, -.09 + z * 1.6, .018, .016], [x * 2, -.95 * l, -.04 + z, .003, .003]], 7), i % 3 ? mane : '#241915', , , , HAIR]; }), [0, 1.33, -.9], g);
    this.torso = new T.Group(); this.torso.position.set(0, 1.58, -.02); this.torso.scale.set(1.07, 1, 1.1); g.add(this.torso);
    // 具足は2種類。場面に合わせて替える
    const O = [0, 0, 0], suit = (f, hm) => [M(Pe.lordLegs(f), O, this.body), M(Pe.lordArmor(f), O, this.torso), M(hm, O, this.head)];
    this.head = new T.Group(); this.head.position.set(0, .495, .012); this.head.scale.set(1.08, 1.02, 1.08); this.torso.add(this.head);
    const hd = Pe.lordHead(); M(hd.face, [0, 0, 0], this.head); this.suits = { gold: suit(false, hd.gold), fern: suit(true, hd.fern) }; this.wear('gold'); detail(.58);
    // 金の扇の馬印を持つ従者。家康のそばについて歩く
    detail(.5); const B = this.aide = new T.Group(); B.scale.setScalar(1.12); scene.add(B); const bp = Pe.bearer(true); M(bp.top, [0, 0, 0], B); this.aideLegs = [-1, 1].map(k => M(bp.leg(k), [k * .088, .825, 0], B));
    // 合図のしるし
    this.mark = cueMark();
    this.mark.position.set(0, 3.25, 0); this.mark.scale.setScalar(1.7); g.add(this.mark);
    const sh = new T.CircleGeometry(1, 20); sh.rotateX(-PI / 2);
    this.shadow = new T.Mesh(sh, new T.MeshBasicMaterial({ color: '#23262a', transparent: true, opacity: .34, depthWrite: false })); this.shadow.scale.set(.6, 1, 1.15); this.shadow.position.y = .04; g.add(this.shadow);
    this.splats = Array.from({ length: CFG.hitsToWin }, () => {
      const blob = (r, sd) => P.sculpt(12, 8, (x, y, z) => { const a = Math.atan2(y, x), k = r * (1 + .22 * Math.sin(a * 5 + sd) + .13 * Math.sin(a * 9 + sd * 2)); return [x * k, y * k - Math.max(0, -y) * r * .35, z * r * .4]; });
      const s = new T.Mesh(merge([[blob(.15, Math.random() * 6), '#352315', , , , 5], ...[0, 1, 2, 3, 4, 5, 6].map(i => [blob(.02 + i % 3 * .016, i), '#3f2b1b', [Math.cos(i * .95) * (.17 + i % 2 * .05), Math.sin(i * .95) * .19 - .03, -.02], , [1, i % 2 ? 1.8 : 1, 1], 5])]), mat);
      s.visible = false; this.torso.add(s); return s;
    });
    this.reset();
  }
  wear(k) { for (const n in this.suits) for (const m of this.suits[n]) m.visible = n === k; }
  reset() { this.fresh = true; this.turn = 0; this.bow = 0; this.shake = 0; this.flee = 0; this.g.position.set(0, .28, 0); this.g.rotation.set(0, PI, 0); this.riding = 0; this.splats.forEach(s => { s.visible = false; s.scale.setScalar(1); }); this.hits = 0; }
  // 当たった場所に泥を残す。dx は画面の左右
  splat(dx, dy) {
    const s = this.splats[this.hits++]; if (!s) return;
    const th = Math.asin(Math.max(-.9, Math.min(.9, dx / (.353 * LS)))) - this.g.rotation.y - this.torso.rotation.y; // 画面側を向いている面
    s.position.set(Math.sin(th) * .25, .3 + dy, Math.cos(th) * .19); s.rotation.set(0, th, 0); s.visible = true; this.shake = 1;
  }
  // 従者は、馬の左後ろへ歩いてついていく
  follow(dt, t, snap) {
    const a = this.aide, g = this.g, r = g.rotation.y, x = g.position.x + Math.cos(r) * 1.35 - Math.sin(r) * .7, z = g.position.z - Math.sin(r) * 1.35 - Math.cos(r) * .7, dx = x - a.position.x, dz = z - a.position.z, d = Math.hypot(dx, dz);
    a.visible = g.visible; const v = snap || d > 12 && !this.flee ? d : Math.min(d, dt * Math.min(5, d * 4)); if (d > .001) { a.position.x += dx / d * v; a.position.z += dz / d * v; }
    const w = snap ? 0 : Math.min(1, v / Math.max(dt, .001) / 1.5); this.aw = (this.aw || 0) + (w - (this.aw || 0)) * Math.min(1, dt * 8); a.position.y = (g.position.y > .2 ? .23 : 0) + Math.abs(Math.sin(t * 9)) * .04 * this.aw;
    let q = (this.flee > .5 ? Math.atan2(dx, dz) : r) - a.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); a.rotation.y += snap ? q : q * Math.min(1, dt * 5); a.rotation.z = Math.sin(t * 1.3) * .012;
    this.aideLegs.forEach((l, i) => { l.rotation.x = Math.sin(t * 9 + i * PI) * .6 * this.aw; });
  }
  update(dt, t, cue) {
    this.follow(dt, t, this.fresh); this.fresh = false;
    const k = this.turn * this.turn * (3 - 2 * this.turn), f = this.flee;
    this.torso.rotation.y = k * 1.95; this.head.rotation.y = k * (PI - 1.95);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    this.torso.rotation.z = Math.sin(t * 42) * this.shake * .18; this.torso.rotation.x = f ? .5 : this.shake * .25; this.head.rotation.x = this.bow * .5;
    look.value.y = 1.1 + k * .18; // 振り向くと、目を見開く
    const e = cue ? Math.sin(t * 48) * .6 : Math.sin(t * 1.7) * .06;
    this.ears[0].rotation.z = .2 + e; this.ears[1].rotation.z = -.2 + e; this.ears[0].rotation.x = this.ears[1].rotation.x = cue ? -.4 : 0;
    this.neck.rotation.x = cue ? -.18 : f ? .2 + Math.sin(t * 20) * .1 : Math.sin(t * 1.1) * .05 + .06;
    this.mark.visible = cue; if (cue) this.mark.scale.setScalar((1.6 + Math.sin(t * 40) * .2) * (1 + (this.far || 0) * .5));
    if (this.riding) { this.walkAmt = .5 * this.riding; this.g.position.y = .05 + Math.abs(Math.sin(t * 7)) * .12 * this.riding; }
    this.tail.rotation.x = f ? 1 : .1; this.tail.rotation.z = Math.sin(t * 2.3) * .25;
    for (let i = 0; i < 4; i++) this.legs[i].rotation.x = f > .5 ? Math.sin(t * 19 + (i < 2 ? 0 : 2.2) + i % 2 * .5) * .9 : Math.sin(t * (this.riding > .5 ? 12 : 2.2) + i * 2) * this.walkAmt;
    if (f) {
      this.flee += dt;
      if (f < .5) { this.g.rotation.z = Math.sin(t * 30) * .03; this.g.position.y = .28 + Math.sin(f / .5 * PI) * .9; }
      else { this.g.rotation.z = 0; const v = f - .5; this.g.position.z -= dt * (4 + v * 9); if (!this.straight) { this.g.position.x += dt * (1 + v * 2); this.g.rotation.y = PI - .25; } this.g.position.y = .28 + Math.abs(Math.sin(t * 9.5)) * .35; }
    }
  }
  // 弾がよろいに当たった跡
  splatShot() { const s = this.splats[this.hits++]; if (s) { s.position.set((this.hits - 2) * .1, .3, .2); s.rotation.set(0, 0, 0); s.scale.setScalar(.3); s.visible = true; } this.shake = 1; }
  riding = 0; walkAmt = .05; straight = false; bow = 0;
}
