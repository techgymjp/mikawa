import * as T from '../vendor/three.min.js';
import { merge, mat, fine, textured, P, phone, NOISE, STRAW, EARTH, WOOD, HAIR, FABRIC, GOLD } from './shape.js';

const r = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
// 景色の設定。秋から早春まで
const base = { top: '#4f86b5', mid: '#a9c6d4', low: '#f2dfba', cloud: '#fff4df', shade: '#a9a7ab', cover: .5, sun: '#ffd9a0', sunI: 3.1, pos: [-9, 8, 7], sky: '#d5e4ee', gnd: '#6b5f45', hemi: 1.8, fog: '#dccfb2', near: 26, far: 210, soil: '#7d6a48', grass: '#7c8445', hill: '#566b40', far2: '#7f9490', expo: 1.18 };
export const ENV = {
  spring: { ...base, water: true, crop: 'seed', trees: 'plum', soil: '#6a5a3d', grass: '#76913f', hill: '#5b7a42', low: '#f4e8cc' },
  ripe: { ...base, crop: 'ripe', trees: 'autumn', soil: '#8a744a', grass: '#8c8a45', racks: true },
  dusk: { ...base, water: true, crop: 'stubble', trees: 'autumn', top: '#3c4a72', mid: '#b9788a', low: '#ffb463', cloud: '#ffc48d', shade: '#7b5f78', cover: .58, sun: '#ffb679', sunI: 3.1, pos: [-10, 4.5, 3], sky: '#b8a3c4', gnd: '#5b4438', hemi: 2, fog: '#d6a583', soil: '#6a5a46', grass: '#6f6a3a', hill: '#4a4f3a', far2: '#7d6a78', racks: true },
  frost: { ...base, water: true, crop: 'stubble', trees: 'bare', top: '#7895ab', mid: '#b9c6cb', low: '#e6e0d2', cloud: '#f1efe9', shade: '#aab0b5', cover: .7, sun: '#fff0d6', sunI: 2.2, hemi: 1.9, fog: '#cdd0ca', near: 16, far: 130, soil: '#74664d', grass: '#8d8a63', hill: '#6a705a', far2: '#98a3a3' },
  fort: { ...base, crop: 'snow', snow: 1, trees: 'bare', fort: true, top: '#66747f', mid: '#98a3a9', low: '#ccd0cf', cloud: '#c9ced0', shade: '#7f8a92', cover: .85, sun: '#f4ead8', sunI: 1.5, hemi: 2.1, sky: '#dfe8ef', gnd: '#9aa0a3', fog: '#bcc4c7', near: 14, far: 100, soil: '#c3cacd', grass: '#cfd5d6', hill: '#8f9a96', far2: '#a4afb2' },
  snow: { ...base, crop: 'snow', snow: .6, trees: 'bare', top: '#5f7f9e', mid: '#a9bcc9', low: '#f0dfc6', cloud: '#f2ebe0', shade: '#98a3af', cover: .6, sun: '#ffe2b6', sunI: 2.5, hemi: 1.6, sky: '#cfdfee', gnd: '#a3a4a4', fog: '#cfd3d3', near: 20, far: 140, soil: '#cdd3d6', grass: '#d8dddd', hill: '#94a09b', far2: '#a7b5bb' },
  gate: { ...base, crop: 'none', trees: 'pine', gate: true, top: '#2e3c5c', mid: '#7d7f95', low: '#e8a873', cloud: '#d8a58a', shade: '#5d5f78', cover: .6, sun: '#ffcb9c', sunI: 2.5, pos: [-10, 6, 5], hemi: 1.9, sky: '#b9bfd2', gnd: '#6a5f50', fog: '#b9a597', near: 24, far: 130, soil: '#857b68', grass: '#76704a', hill: '#4f5744', far2: '#767784' },
  fog: { ...base, crop: 'reed', trees: 'bare', top: '#a9b2b5', mid: '#bcc3c3', low: '#cfd1ca', cloud: '#cfd3d2', shade: '#aab1b3', cover: .5, sun: '#fff1da', sunI: 1.3, hemi: 2.1, sky: '#e2e7e8', gnd: '#8d8a7b', fog: '#c5c9c5', near: 9, far: 43, soil: '#8c8468', grass: '#9a9168', hill: '#7f8574', far2: '#a9b0ae' },
};

// 計算で描く雲
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const fbm = (x, y, o = 5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 7; y = y * 2.03 + 3; a *= .5; } return s; };
function skyTexture(e) {
  const W = phone ? 512 : 1024, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [t, m, l, cl, sh] = [e.top, e.mid, e.low, e.cloud, e.shade].map(rgb), ox = r(0, 50);
  for (let j = 0; j < H; j++) {
    const v = 1 - j / H, per = 1 / (v * 1.5 + .16); // 地平線へ向けて雲を細くする
    for (let i = 0; i < W; i++) {
      const u = (i / W - .5) * 2, k = Math.min(1, v / .3), k2 = Math.max(0, Math.min(1, (v - .3) / .6)), n = fbm(ox + u * per * 2.6, per * 5.2), n2 = fbm(ox + u * per * 2.6 + .12, per * 5.2 - .16, 3);
      const a = Math.max(0, Math.min(1, (n - (1 - e.cover) * .78 - .1) * 5)) * Math.min(1, v * 7), s = Math.max(0, Math.min(1, .5 + (n - n2) * 4.5)), o = (j * W + i) * 4;
      for (let q = 0; q < 3; q++) { const b = (l[q] + (m[q] - l[q]) * k) * (1 - k2) + t[q] * k2; d.data[o + q] = b + (sh[q] + (cl[q] - sh[q]) * s - b) * a * .92; }
      d.data[o + 3] = 255;
    }
  }
  x.putImageData(d, 0, 0); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; return tx;
}
let leafTex;
function leaves() {
  if (leafTex) return leafTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 120; i++) { const a = r(0, 6.3), d = Math.sqrt(Math.random()) * 54, g = r(190, 255) | 0; x.fillStyle = `rgb(${g},${g},${g})`; x.save(); x.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); x.rotate(r(0, 6)); x.beginPath(); x.ellipse(0, 0, r(3, 7), r(2, 3.6), 0, 0, 7); x.fill(); x.restore(); }
  leafTex = new T.CanvasTexture(c); leafTex.colorSpace = T.SRGBColorSpace; return leafTex;
}
const q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
function tree(L, cards, px, pz, s, type, col) {
  const bark = type === 'pine' ? '#5b4636' : '#4d4036', max = phone ? 2 : 3;
  const branch = (p, dir, len, rad, d) => {
    const e = p.clone().addScaledVector(dir, len); L.push([P.cyl(rad * .62, rad, len, d ? 4 : 7, true), bark, p.clone().add(e).multiplyScalar(.5).toArray(), new T.Quaternion().setFromUnitVectors(UP, dir), , WOOD]);
    if (type !== 'bare' && d >= 1 && (d >= 2 || type === 'pine')) for (let i = 0; i < (type === 'pine' ? 2 : 3); i++) cards.push([e.x + r(-.4, .4) * s, e.y + r(-.1, .4) * s, e.z + r(-.4, .4) * s, r(.75, 1.25) * s * (type === 'plum' ? .7 : 1), col, type === 'pine' ? .45 : 1]);
    if (d >= max) return;
    const n = d ? 3 : type === 'pine' ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2 + r(-.5, .5), w = type === 'pine' ? 1.15 : r(.45, .9), nd = dir.clone().multiplyScalar(Math.cos(w)).add(new T.Vector3(Math.cos(a), type === 'pine' ? .1 : .15, Math.sin(a)).multiplyScalar(Math.sin(w))).normalize();
      branch(type === 'pine' && !d ? p.clone().addScaledVector(dir, len * (.45 + i / n * .55)) : e.clone().addScaledVector(dir, -len * .06), nd, len * (type === 'pine' && !d ? .42 - i * .035 : r(.58, .76)), rad * .55, d + 1);
    }
  };
  branch(new T.Vector3(px, -.05, pz), new T.Vector3(r(-.12, .12), 1, r(-.08, .08)).normalize(), (type === 'pine' ? 4.2 : 1.7) * s, .17 * s, 0);
}

export class World {
  constructor(scene, gl) {
    this.scene = scene; this.gl = gl; this.g = new T.Group(); scene.add(this.g);
    scene.fog = new T.Fog('#fff', 20, 200);
    this.hemi = new T.HemisphereLight(); scene.add(this.hemi);
    const s = this.sun = new T.DirectionalLight(); scene.add(s, s.target);
    if (!phone) { s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -11, right: 11, top: 15, bottom: -13, near: 1, far: 60 }); s.shadow.bias = -.0006; s.shadow.normalBias = .03; }
    this.skyMesh = new T.Mesh(new T.PlaneGeometry(620, 250), new T.MeshBasicMaterial({ fog: false, depthWrite: false })); this.skyMesh.renderOrder = -5; scene.add(this.skyMesh);
    // 水面。水の下から見た景色を小さく描き、ゆがめて映す
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }); this.mcam = new T.PerspectiveCamera();
    this.u = { tR: { value: this.rt.texture }, mvp: { value: new T.Matrix4() }, t: { value: 0 }, mud: { value: new T.Color() }, fc: { value: new T.Color() }, fn: { value: new T.Vector2() }, sd: { value: new T.Vector3() }, sc: { value: new T.Color() }, on: { value: 1 } };
    const wg = new T.PlaneGeometry(120, 60); wg.rotateX(-PI / 2); wg.translate(0, 0, 31);
    this.water = new T.Mesh(wg, new T.ShaderMaterial({
      uniforms: this.u, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `uniform sampler2D tR;uniform mat4 mvp;uniform float t,on;uniform vec3 mud,fc,sd,sc;uniform vec2 fn;varying vec3 w;${NOISE}
void main(){vec3 V=cameraPosition-w;float d=length(V);V/=d;
float a=vn(vec3(w.x*2.2,w.z*4.5,t*.5)),b=vn(vec3(w.x*5.3+9.,w.z*9.,t*.8));
vec2 n=(vec2(a,b)-.5)*vec2(.05,.07)*(1.-smoothstep(10.,60.,d)*.7);
vec4 p=mvp*vec4(w,1.);vec2 uv=p.xy/p.w*.5+.5+n*.32;
vec3 refl=mix(fc,texture2D(tR,clamp(uv,.002,.998)).rgb,on);
vec3 N=normalize(vec3(n.x,1.,n.y));float f=.16+.84*pow(1.-max(0.,dot(V,N)),2.6);
float s=vn(vec3(w.xz*.7,1.))*.6+vn(vec3(w.xz*4.,2.))*.4;
vec3 c=mix(mud*(.55+.9*s),refl,clamp(f*(1.05-.35*smoothstep(.62,.8,s)),0.,1.));
c+=sc*pow(max(0.,dot(reflect(-V,normalize(vec3(n.x*2.5,1.,n.y*2.5))),sd)),220.)*1.4;
c=mix(c,fc,smoothstep(fn.x,fn.y,d));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); scene.add(this.water);
    this.reflect = true; this.nf = 0;
    const sn = new T.InstancedMesh(new T.CircleGeometry(.032, 5), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .85 }), phone ? 90 : 220); sn.frustumCulled = false; scene.add(sn); this.snow = sn;
    this.flakes = Array.from({ length: sn.count }, () => [r(-9, 9), r(0, 12), r(-26, 6), r(.7, 1.5), r(0, 6)]);
  }
  set(name) {
    if (this.name === name) return; this.name = name;
    const e = this.e = ENV[name], S = this.scene, g = this.g;
    g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.dispose) o.dispose(); if (o.userData.own) o.material.dispose(); }); g.clear();
    S.fog.color.set(e.fog); S.fog.near = e.near; S.fog.far = e.far; S.background = new T.Color(e.low);
    this.hemi.color.set(e.sky); this.hemi.groundColor.set(e.gnd); this.hemi.intensity = e.hemi; this.sun.color.set(e.sun); this.sun.intensity = e.sunI; this.gl.toneMappingExposure = e.expo;
    this.skyMesh.material.map?.dispose(); this.skyMesh.material.map = skyTexture(e); this.skyMesh.material.needsUpdate = true;
    // 空の色を、よろいの映り込みに使う
    const pm = new T.PMREMGenerator(this.gl), es = new T.Scene(), dome = new T.Mesh(merge([[new T.SphereGeometry(20, 24, 16), (x, y) => y < 0 ? e.gnd : y < 5 ? e.low : y < 12 ? e.mid : e.top]]), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); es.add(dome);
    const lamp = new T.Mesh(new T.SphereGeometry(4, 10, 8), new T.MeshBasicMaterial({ color: new T.Color(e.sun).multiplyScalar(9) })); lamp.position.fromArray(e.pos).setLength(17); es.add(lamp);
    this.env?.dispose(); this.env = pm.fromScene(es, .03); pm.dispose(); dome.geometry.dispose(); fine.envMap = this.env.texture; fine.envMapIntensity = .9; fine.needsUpdate = true;
    this.water.visible = !!e.water; const u = this.u; u.mud.value.set(e.soil).multiplyScalar(.55); u.fc.value.set(e.fog); u.fn.value.set(e.near, e.far); u.sd.value.fromArray(e.pos).normalize(); u.sc.value.set(e.sun); this.snow.visible = !!e.snow;
    this.build(e); this.nf = 0;
  }
  build(e) {
    const L = [], cards = [], snow = !!e.snow, E = EARTH;
    const plane = (w, d, z, y, c, sg = 1) => { const p = new T.PlaneGeometry(w, d, sg, sg); p.rotateX(-PI / 2); L.push([p, c, [0, y, z], , , E]); };
    plane(420, 190, -96, e.gate ? .0 : -.02, e.soil); if (!e.water) plane(420, 64, 30.5, 0, e.soil);
    // 畝。水のない田に、低い土の盛り上がりを付ける
    if (!e.water && !e.gate) for (let i = 0; i < 24; i++) L.push([P.loft([[0, 0, -2, .2, .05], [0, 0, 20, .22, .07], [0, 0, 46, .2, .05]], 7), e.soil, [(i - 11.5) * 1.05 + .52, -.02, 3], , , E]);
    const bank = (x, z, w, d) => L.push([P.sculpt(18, 8, (a, b, c) => [Math.sign(a) * Math.abs(a) ** .35 * w / 2, b * .3, Math.sign(c) * Math.abs(c) ** .35 * d / 2]), e.grass, [x, .0, z], , , E]);
    if (!e.gate) { const s = new T.PlaneGeometry(130, 4.2, 40, 6); const p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .3 * Math.max(0, 1 - Math.abs(p.getY(i) / 2.1) ** 3) + fbm(p.getX(i) * .7, i % 7, 2) * .05 - .04); s.rotateX(-PI / 2); s.computeVertexNormals(); L.push([s, e.grass, [0, 0, 0], , , E]);
      for (const k of [-1, 1]) for (const x of [10.5, 24]) bank(k * x, 28, 1.2, 56); }
    else plane(7, 90, 8, .012, '#9c907a');
    // 山なみ
    for (const [z, h, c, sd] of [[-175, 34, e.far2, 3], [-120, 19, e.far2, 20], [-82, 10, e.hill, 40]]) {
      const s = new T.PlaneGeometry(360, 1, phone ? 60 : 110, 7), p = s.attributes.position, n = (phone ? 60 : 110) + 1;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), row = i / n | 0, t = 1 - row / 7, hh = h * (.35 + fbm(x * .018 + sd, 1, 4) * 1.15); p.setXYZ(i, x, hh * t ** .8 - 1 + fbm(x * .2, row * 1.3, 2) * hh * .12, -t * h * .9 + fbm(x * .11 + sd, row, 3) * h * .35); }
      s.computeVertexNormals(); L.push([s, c, [0, 0, z], , , E]);
    }
    const thatch = snow ? '#dfe5e8' : '#8b7650';
    const house = (x, z, s, a) => {
      const c = Math.cos(a), d = Math.sin(a), at = (g, k, px, py, pz, kd, sc, ry = 0) => L.push([g, k, [x + (px * c + pz * d) * s, py * s, z + (-px * d + pz * c) * s], [0, a + ry, 0], (sc || [1, 1, 1]).map(v => v * s), kd]);
      at(P.box(4, 1.5, 2.7), '#a08a68', 0, .75, 0, WOOD); for (const k of [-2, -1, .2, 1.1, 2]) at(P.box(.12, 1.52, .12), '#43342a', k, .76, 1.37, WOOD);
      at(P.box(4.1, .12, .14), '#43342a', 0, 1.05, 1.37, WOOD); at(P.box(.95, 1.15, .06), '#211813', -.4, .58, 1.37, WOOD); at(P.box(.75, .5, .06), '#352920', 1.55, .78, 1.38, WOOD);
      const rf = new T.ConeGeometry(1, 1, 4, 4); rf.rotateY(PI / 4); const g = rf.toNonIndexed(); g.computeVertexNormals(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5; p.setX(i, p.getX(i) * 3.7 + Math.sign(p.getX(i)) * y * 1.25 * (y > .9 ? 1 : .72)); p.setZ(i, p.getZ(i) * 2.9); p.setY(i, y * 2.2); } g.computeVertexNormals();
      at(g, thatch, 0, 1.42, 0, STRAW); at(P.box(5.1, .16, 3.95), '#5d4c34', 0, 1.36, 0, STRAW); at(P.cyl(.2, .2, 3, 7), snow ? '#e8edef' : '#6d5a3c', 0, 3.6, 0, STRAW, [1, 1, 1]); const last = L[L.length - 1]; last[3] = [0, a, PI / 2];
    };
    if (!e.gate && !e.fort) { house(-10.5, -13, 1.15, .25); house(13.5, -17, 1.2, -.2); house(-19, -22, 1.15, -.15); house(-25, -9, 1.2, .3); if (!phone) { house(26, -12, 1.2, -.35); house(3, -38, 1.1, .1); } }
    const T_ = (x, z, s, k = e.trees) => tree(L, cards, x, z, s, k, { autumn: ['#c07a3e', '#cf9a48', '#a8623a'], plum: ['#f0d6d9', '#fff2ee', '#e5b3bd'], pine: ['#4d6340', '#5a7048', '#43573a'], bare: ['#fff'] }[k]);
    for (const [x, z, s] of [[-6.2, -9, 1.15], [8.8, -8, 1.3], [-15, -8, 1.3], [20, -11, 1.5]]) T_(x, z, s);
    for (let i = 0; i < (phone ? 7 : 16); i++) T_(r(-42, 42), r(-58, -30), r(1.3, 2.1), i % 3 ? e.trees === 'bare' ? 'bare' : e.trees : 'pine');
    // 柵、櫓、門
    const post = (x, z, h, w = .09) => L.push([P.cyl(w * .8, w, h, 6), '#6b5440', [x, h / 2 - .1, z], [r(-.03, .03), 0, r(-.03, .03)], , WOOD], [P.cone(w, .22, 6), '#8a7156', [x, h, z], , , WOOD]);
    const tower = (x, z, h) => { for (const a of [-1, 1]) for (const b of [-1, 1]) L.push([P.cyl(.11, .14, h, 6), '#5b4636', [x + a * .95, h / 2, z + b * .95], [b * -.03, 0, a * .03], , WOOD]); for (let i = 1; i < 4; i++) L.push([P.box(2, .1, .1), '#5b4636', [x, h * i / 4, z + 1], [0, 0, i % 2 ? .35 : -.35], , WOOD]);
      L.push([P.box(2.6, .14, 2.6), '#4b392c', [x, h, z], , , WOOD], [P.box(2.5, .8, .1), '#7a634a', [x, h + .45, z + 1.25], , , WOOD], [P.box(.1, .8, 2.5), '#7a634a', [x + 1.25, h + .45, z], , , WOOD], [P.box(.1, .8, 2.5), '#7a634a', [x - 1.25, h + .45, z], , , WOOD], [P.cone(2.3, 1.1, 4), snow ? '#dfe5e8' : '#5a4b3a', [x, h + 2.4, z], [0, PI / 4, 0], , STRAW]); for (const a of [-1, 1]) L.push([P.cyl(.07, .07, 1.8, 5), '#5b4636', [x + a * 1.05, h + .95, z + 1.05], , , WOOD]); };
    if (e.fort) { for (let x = -24; x <= 24; x += .34) post(x, -9 + Math.sin(x * .2) * .5, r(2.1, 2.6)); for (const y of [.8, 1.7]) L.push([P.box(48, .09, .09), '#5b4636', [0, y, -8.9], , , WOOD]); tower(-6.5, -12, 4.6); tower(9, -12.5, 5); house(0, -19, 1.3, .1); }
    if (e.gate) {
      const gz = -32, wall = (x, w) => { L.push([P.box(w, 1.1, 1.4), '#7c7568', [x, .5, gz], , , E], [P.box(w, 2.1, .5), '#e3d9c3', [x, 2.05, gz], , , WOOD], [P.box(w, .28, 1.2), '#37332f', [x, 3.2, gz], , , STRAW]); for (let k = -w / 2 + .6; k < w / 2; k += 1.5) L.push([P.box(.22, .32, .1), '#1c1815', [x + k, 2.2, gz + .25]]); };
      wall(-16.5, 24); wall(16.5, 24); for (const k of [-1, 1]) L.push([P.box(.62, 4.3, .7), '#4a382b', [k * 3.1, 2.1, gz], , , WOOD], [P.box(2.3, 3.7, .14), '#5c4634', [k * 3.0, 1.85, gz - 1.4], [0, k * 1.25, 0], , WOOD]);
      L.push([P.box(7.6, .6, .9), '#4a382b', [0, 4.3, gz], , , WOOD], [P.box(8.6, 2, 3), '#e3d9c3', [0, 5.6, gz - .2], , , WOOD], [P.box(8.7, .18, 3.1), '#4a382b', [0, 5, gz - .2], , , WOOD]); for (let k = -3.6; k <= 3.6; k += .9) L.push([P.box(.14, 1.9, .1), '#4a382b', [k, 5.6, gz + 1.33], , , WOOD]);
      const rf = new T.ConeGeometry(1, 1, 4, 5); rf.rotateY(PI / 4); const g = rf.toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, w = 1 + (1 - y) ** 3 * .22; p.setXYZ(i, p.getX(i) * 7.2 * w + Math.sign(p.getX(i)) * y * 2.6, y * 2.3, p.getZ(i) * 3.6 * w); } g.computeVertexNormals(); L.push([g, '#3b3733', [0, 6.5, gz - .2], , , STRAW], [P.box(5.6, .3, .35), '#2f2c29', [0, 8.75, gz - .2], , , STRAW]);
      tower(-12, -36, 6.5); for (let i = 0; i < 26; i++) for (const k of [-1, 1]) { const z = 44 - i * 2.9; L.push([P.sculpt(8, 5, (a, b, c) => [a * r(.25, .4), b * .2, c * .3]), '#7d766a', [k * r(3.8, 4.4), .05, z], , , E]); }
      for (const [x, z] of [[-9, -6], [9.5, -12], [-10, 8], [10, 16], [-9, 26]]) tree(L, cards, x, z, r(1.1, 1.5), 'pine', ['#4d6340', '#5a7048', '#43573a']);
      for (const k of [-1, 1]) { L.push([P.cyl(.05, .06, 1.5, 6), '#2b2420', [k * 4.1, .75, gz + 2], , , WOOD], [P.cyl(.3, .18, .35, 8), '#2b2420', [k * 4.1, 1.6, gz + 2], , , WOOD]); const f = new T.Mesh(P.sculpt(8, 7, (x, y, z) => [x * .2 * (1 - y * .5), y * .45 + .2, z * .2 * (1 - y * .5)]), new T.MeshBasicMaterial({ color: new T.Color('#ffb04a').multiplyScalar(1.6) })); f.userData.own = true; f.position.set(k * 4.1, 1.85, gz + 2); this.g.add(f); }
    }
    // 稲を干す「はざ」
    if (e.racks) for (const [x, z, a] of [[-6.8, 20, .1], [7.2, 12, -.15], [-7.6, 6, .2], [-16, 14, 0], [16, 24, 0]]) {
      for (const k of [-1.5, 1.5]) L.push([P.cyl(.05, .06, 1.9, 5), '#6b5440', [x + k * Math.cos(a), .9, z - k * Math.sin(a) + .3], [-.3, a, 0], , WOOD], [P.cyl(.05, .06, 1.9, 5), '#6b5440', [x + k * Math.cos(a), .9, z - k * Math.sin(a) - .3], [.3, a, 0], , WOOD]);
      for (let i = 0; i < 15; i++) { const k = (i - 7) * .24; L.push([P.loft([[0, .42, 0, .05, .05], [0, .2, .04, .1, .12], [0, -.15, .1, .13, .16], [0, -.5, .13, .1, .12]], 6), i % 2 ? '#c2a055' : '#ab8a45', [x + k * Math.cos(a), 1.3, z - k * Math.sin(a)], [0, a + (i % 2 ? PI : 0), r(-.06, .06)], , STRAW]); }
    }
    const st = new T.Mesh(merge(L), mat); st.receiveShadow = !phone; st.matrixAutoUpdate = false; this.g.add(st);
    // 葉
    if (cards.length) {
      const q1 = new T.PlaneGeometry(1.5, 1.5), q2 = q1.clone(); q2.rotateY(PI / 2); const q3 = q1.clone(); q3.rotateX(PI / 2); const gg = new T.BufferGeometry(), A = [], U = [], N = [], I = [];
      [q1, q2, q3].forEach((a, k) => { const p = a.attributes.position, w = a.attributes.uv; for (let i = 0; i < 4; i++) { A.push(p.getX(i), p.getY(i), p.getZ(i)); U.push(w.getX(i), w.getY(i)); const v = new T.Vector3(p.getX(i), p.getY(i) + .9, p.getZ(i)).normalize(); N.push(v.x, v.y, v.z); } I.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4 + 2, k * 4 + 3, k * 4 + 1); });
      gg.setAttribute('position', new T.Float32BufferAttribute(A, 3)); gg.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); gg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); gg.setIndex(I);
      const im = new T.InstancedMesh(gg, new T.MeshLambertMaterial({ map: leaves(), alphaTest: .45, side: T.DoubleSide }), cards.length), c = new T.Color(); im.userData.own = true;
      cards.forEach(([x, y, z, s, k, f], i) => { m.compose(v.set(x, y, z), q.setFromEuler(ee.set(r(-.5, .5), r(0, 6), r(-.5, .5))), sc.set(s, s * f, s)); im.setMatrixAt(i, m); im.setColorAt(i, c.set(k[i % k.length]).multiplyScalar(r(.8, 1.15))); });
      im.frustumCulled = false; this.g.add(im);
    }
    this.crops(e);
  }
  crops(e) {
    if (e.crop === 'none') return;
    const B = { seed: [6, .36, .7, ['#8ab648', '#5f9433']], ripe: [8, .95, .6, ['#c9a54e', '#b08c3b', '#a8a04a']], stubble: [7, .17, .15, ['#a48c58', '#7f6c44']], snow: [6, .2, .25, ['#a8976c', '#8d7c56']], reed: [8, 1.35, .8, ['#b9a877', '#9c8c5f', '#d9cfae']] }[e.crop], [n, h, bend, cs] = B, parts = [];
    for (let i = 0; i < (phone ? Math.ceil(n * .65) : n); i++) {
      const a = i * 2.4, b = bend * r(.6, 1.2), hh = h * r(.75, 1.1), x = Math.sin(a), z = Math.cos(a), g = new T.BufferGeometry(), p = [], w = e.crop === 'stubble' ? .012 : .014;
      for (let k = 0; k <= 3; k++) { const t = k / 3, o = .03 + t * t * b * hh * .6, y = hh * (t - t * t * b * .35), ww = w * (k === 3 ? .15 : 1); p.push(x * o + z * ww, y, z * o - x * ww, x * o - z * ww, y, z * o + x * ww); }
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6, 5, 7, 6]); g.setAttribute('normal', new T.Float32BufferAttribute(Array.from({ length: 8 }, () => [x * .4, .85, z * .4]).flat(), 3)); parts.push([g, cs[i % cs.length], , , , STRAW]);
      if ((e.crop === 'ripe' || e.crop === 'reed') && i % 2) parts.push([P.loft([[0, 0, 0, .012, .012], [0, -.06, .02, .03, .026], [0, -.18, .05, .012, .012]], 4), cs[0], [x * b * hh * .62, hh * (1 - b * .33), z * b * hh * .62], [0, a, 0], , STRAW]);
    }
    const spots = [], tall = e.crop === 'ripe' || e.crop === 'reed', sx = phone ? 1.05 : .8, sz = phone ? 1.15 : .82;
    for (let z = 3; z < 54; z += sz) for (let x = -23; x <= 23; x += sx) { if (Math.abs(Math.abs(x) - 10.5) < .9) continue; if (phone && Math.abs(x) > 10) continue; if (tall && Math.abs(x) < 4.6 && Math.random() < (e.crop === 'ripe' ? 1 : .8)) continue; spots.push([x + r(-.08, .08), z + r(-.08, .08), r(.8, 1.2)]); }
    if (phone && e.crop === 'reed') { let k = 0; const q = spots.filter(() => k++ % 2); spots.length = 0; spots.push(...q); }
    if (tall) for (let i = 0; i < (phone ? e.crop === 'reed' ? 60 : 150 : 420); i++) spots.push([r(-26, 26), r(-7, -2.4), r(.8, 1.2)]);
    if (e.crop === 'ripe') for (let z = 3; z < 54; z += sz) for (let x = -4; x <= 4; x += sx) if (Math.random() < .5) spots.push([x, z, .2]);
    const bm = this.blade ||= textured(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), im = new T.InstancedMesh(merge(parts), bm, spots.length);
    spots.forEach(([a, b, s], i) => { m.makeRotationY(r(0, 6)); m.scale(sc.set(s, s, s)); m.setPosition(a, 0, b); im.setMatrixAt(i, m); });
    im.frustumCulled = false; im.receiveShadow = !phone; this.g.add(im);
  }
  // 毎回の描画の前に呼ぶ。空・光・雪・水の映り込み
  update(dt, t, cam, hide) {
    const z = cam.position.z; this.skyMesh.position.set(0, 112, z - 240);
    const e = this.e, s = this.sun; s.target.position.set(0, 0, z - 13); s.position.set(e.pos[0], e.pos[1], e.pos[2]).multiplyScalar(2.2).add(s.target.position); s.target.updateMatrixWorld();
    if (e.snow) { const k = this.flakes; for (let i = 0; i < k.length; i++) { const f = k[i]; f[1] -= dt * f[3]; if (f[1] < 0) f[1] += 12; m.makeTranslation(f[0] + Math.sin(t * .8 + f[4]) * .6, f[1], z + f[2]); this.snow.setMatrixAt(i, m); } this.snow.instanceMatrix.needsUpdate = true; }
    this.u.t.value = t; this.u.on.value = this.reflect ? 1 : 0;
    if (!e.water || !this.reflect || (phone && this.nf++ % 2)) return;
    const c = this.mcam; c.fov = cam.fov; c.aspect = cam.aspect; c.near = .5; c.far = 300; c.updateProjectionMatrix(); c.position.copy(cam.position); c.position.y *= -1; c.lookAt(hide.look.x, -hide.look.y, hide.look.z); c.updateMatrixWorld();
    this.u.mvp.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const gl = this.gl, sh = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; this.water.visible = false; const was = hide.list.map(o => o.visible); for (const o of hide.list) o.visible = false;
    gl.setRenderTarget(this.rt); gl.render(this.scene, c); gl.setRenderTarget(null); this.water.visible = true; hide.list.forEach((o, i) => { o.visible = was[i]; }); gl.shadowMap.autoUpdate = sh;
  }
  size(w, h) { const k = phone ? .42 : .6; this.rt.setSize(Math.max(64, w * k | 0), Math.max(64, h * k | 0)); this.nf = 0; }
}
const m = new T.Matrix4(), n = new T.Matrix4(), e = new T.Euler(), ee = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();

// 合図で飛び立つスズメ
export class Birds {
  constructor(scene) {
    this.n = 9;
    const g = merge([[P.loft([[0, .1, -.16, .02, .02], [0, .1, -.06, .065, .06], [0, .115, .05, .07, .07], [0, .15, .12, .045, .05], [0, .17, .17, .045, .045], [0, .165, .215, .02, .02]], 9), (x, y, z) => y < .09 ? '#d6c7ae' : z > .12 ? '#6e3f24' : '#7d5a3c', , , , HAIR], [P.cone(.014, .045, 5), '#1c1612', [0, .165, .235], [PI / 2, 0, 0]], [P.box(.05, .008, .14), '#4a3525', [0, .1, -.2], , , HAIR]]);
    const w = merge([[P.sculpt(8, 5, (x, y, z) => [x * .14 + .14, y * .008, z * .065 - Math.abs(x) * .02]), '#5b4028', , , , HAIR]]);
    this.b = new T.InstancedMesh(g, mat, this.n); this.w = new T.InstancedMesh(w, mat, this.n * 2);
    for (const k of [this.b, this.w]) { k.frustumCulled = false; scene.add(k); }
    this.d = Array.from({ length: this.n }, (_, i) => ({ x: (i % 2 ? 1 : -1) * r(1.9, 3.8), z: r(.3, 1.5), vx: r(-3, 3), vy: r(4, 6.5), vz: r(-2, 1), a: r(0, 6), p: r(0, 6) }));
    this.t = -1; this.oz = 0;
  }
  fly() { this.t = 0; } land() { this.t = -1; }
  update(dt, t) {
    if (this.t >= 0) this.t += dt;
    const k = Math.max(0, this.t), up = this.t >= 0;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i], s = k > 2.2 ? 0 : 1.2;
      e.set(0, up ? Math.atan2(d.vx, d.vz) : d.a, 0); q.setFromEuler(e);
      m.compose(v.set(d.x + d.vx * k, .22 + (up ? d.vy * k : Math.max(0, Math.sin(t * 3 + d.p) - .9) * .9), d.z + this.oz + d.vz * k), q, sc.set(s, s, s)); this.b.setMatrixAt(i, m);
      for (let j = 0; j < 2; j++) { e.set(0, j ? PI : 0, up ? Math.sin(t * 45 + d.p) * .9 : -1.25); n.makeRotationFromEuler(e); n.setPosition(j ? -.05 : .05, .13, 0); n.premultiply(m); this.w.setMatrixAt(i * 2 + j, n); }
    }
    this.b.instanceMatrix.needsUpdate = this.w.instanceMatrix.needsUpdate = true;
  }
}

// 泥しぶき、土けむり、鉄砲の煙
export class Bits {
  constructor(scene) {
    this.n = 44; this.i = 0; this.p = Array.from({ length: this.n }, () => ({ life: 0 }));
    this.m = new T.InstancedMesh(merge([[P.sculpt(7, 5, (x, y, z) => [x * .07, y * .06, z * .065]), '#fff', , , , 1]]), mat, this.n); this.m.frustumCulled = false;
    for (let i = 0; i < this.n; i++) this.m.setColorAt(i, new T.Color('#4a3320')); scene.add(this.m);
  }
  burst(x, y, z, k = 12, c = '#4a3320', sp = 3.5, s = 1, grav = 9) {
    const col = new T.Color(c);
    for (let j = 0; j < k; j++) { const i = this.i++ % this.n, a = r(0, 6.3); this.p[i] = { life: 1, x, y, z, vx: Math.cos(a) * r(.4, 1) * sp, vy: r(.2, 1.1) * sp, vz: Math.abs(Math.sin(a)) * sp * .6, s: r(.5, 1.5) * s, g: grav }; this.m.setColorAt(i, col); }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i]; if (p.life > 0) { p.life -= dt * (p.g < 2 ? .8 : 1.5); p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0) p.life = 0; }
      const s = p.life > 0 ? p.s * Math.min(1, p.life * 2) * (p.g < 2 ? 2 - p.life : 1) : 0; m.makeScale(s, s, s); m.setPosition(p.x || 0, p.y || 0, p.z || 0); this.m.setMatrixAt(i, m);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}

// 家康の左右に立つ足軽。わら束を付けた人は、実は門徒
export class Guard {
  constructor(scene, x, friend) {
    this.friend = friend; this.x = x; const g = this.g = new T.Group(); g.scale.setScalar(1.55); scene.add(g);
    const M = (l, p, par) => { const o = new T.Mesh(merge(l), fine); o.position.set(...p); o.castShadow = true; par.add(o); return o; }, lac = '#2c2622', cl = friend ? '#4a5a6c' : '#6a3a30';
    M([...[-1, 1].flatMap(k => [[P.loft([[k * .1, .78, 0, .1, .11], [k * .11, .55, 0, .09, .1], [k * .115, .4, 0, .06, .065]], 9), cl, , , , FABRIC], [P.loft([[k * .115, .42, 0, .055, .062], [k * .115, .25, -.01, .058, .07], [k * .115, .08, 0, .04, .046], [k * .115, .03, .02, .045, .07], [k * .115, .0, .05, .045, .09]], 9), '#332c28', , , , FABRIC]])], [0, 0, 0], g);
    const t = this.t = new T.Group(); t.position.y = .78; g.add(t);
    M([[P.loft([[0, -.04, 0, .17, .13], [0, .1, 0, .18, .14], [0, .32, 0, .2, .145], [0, .44, 0, .16, .11], [0, .5, 0, .06, .06]], 14), lac, , , , GOLD], ...[0, 1, 2, 3, 4, 5].map(i => [P.box(.17, .2, .02), lac, [Math.sin(i * PI / 3) * .2, -.14, Math.cos(i * PI / 3) * .16], [-.25, i * PI / 3, 0, 'YXZ'], , GOLD]),
      [P.loft([[-.2, .42, 0, .065, .07], [-.24, .2, .03, .06, .065], [-.22, .1, .18, .045, .045]], 9), cl, , , , FABRIC], [P.loft([[.2, .42, 0, .065, .07], [.24, .24, .08, .06, .065], [.22, .24, .24, .045, .045]], 9), cl, , , , FABRIC], [P.ball(.045), '#b98560', [.22, .24, .29]], [P.ball(.045), '#b98560', [-.22, .09, .23]],
      [P.cyl(.014, .016, 2.9, 6), '#54402f', [.23, .6, .3], , , WOOD], [P.loft([[0, 2.02, 0, .014, .01], [0, 2.1, 0, .024, .01], [0, 2.3, 0, .003, .003]], 6), '#c9ced2', [.23, 0, .3], , , GOLD],
      ...(friend ? [[P.loft([[0, 1.95, 0, .03, .03], [0, 1.75, 0, .09, .09], [0, 1.5, 0, .11, .11], [0, 1.38, 0, .09, .09]], 8), '#d3b262', [.23, 0, .3], , , STRAW], [P.cyl(.045, .045, .04, 8), '#8a6d35', [.23, 1.88, .3], , , STRAW]] : []),
    ], [0, 0, 0], t);
    const h = this.h = new T.Group(); h.position.y = .5; t.add(h); h.scale.setScalar(1.15);
    M([[P.sculpt(14, 10, (x, y, z) => [x * .11 * (y < 0 ? 1 + y * .3 : 1), y * .145, z * .13 + Math.max(0, z) * .02 * Math.exp(-(x * x + (y + .1) ** 2) * 28)]), '#c4946c', [0, .14, 0]], ...[-1, 1].flatMap(k => [[P.ball(.018, 7, 5), '#efe6da', [k * .042, .15, .112], , [1.1, .8, .6]], [P.ball(.01, 6, 5), '#100b09', [k * .041, .15, .122]], [P.box(.05, .012, .014), '#1a120f', [k * .043, .18, .12], [0, k * .3, friend ? -k * .15 : k * .3]]]), [P.loft([[0, .2, 0, .25, .25], [0, .22, 0, .25, .25], [0, .3, 0, .1, .1], [0, .34, 0, .01, .01]], 16), '#26211f', , , , GOLD]], [0, 0, 0], h);
    this.st = 'idle'; this.pt = 0; this.k = 0;
  }
  update(dt, t, z) {
    this.g.position.set(this.x, .26, z + .2); this.g.rotation.y = PI;
    const k = this.k * this.k * (3 - 2 * this.k), away = this.friend && this.st === 'watch' ? 1 : 0; this.aw = (this.aw || 0) + (away - (this.aw || 0)) * Math.min(1, dt * 9);
    const sd = this.x < 0 ? 1 : -1; this.t.rotation.y = sd * k * (1.9 - this.aw * .5); this.h.rotation.y = sd * k * (1.2 - this.aw * 1.5); this.h.rotation.x = this.aw * .25; this.t.rotation.z = this.st === 'cue' ? Math.sin(t * 46) * .05 : Math.sin(t * 1.3 + this.x) * .012;
  }
}
