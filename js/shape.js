// 形と質感の道具。画像ファイルは使わず、すべて計算で作る
import * as T from '../vendor/three.min.js';
export const phone = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && /Android|iPhone|iPad|Macintosh/.test(navigator.userAgent);
const q = n => phone ? Math.max(5, Math.round(n * .58)) : n;
const m4 = new T.Matrix4(), e3 = new T.Euler(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color();

// 8 は笠の編み目
// 質感の種類。0 肌 / 1 布（人ごとに色が変わる） / 2 金のよろい / 3 わら・縄 / 4 毛 / 5 地面と草 / 6 木・土壁 / 7 無地の布
export const SKIN = 0, CLOTH = 1, GOLD = 2, STRAW = 3, HAIR = 4, EARTH = 5, WOOD = 6, FABRIC = 7;

export const P = {
  box: (...a) => new T.BoxGeometry(...a), ball: (r, a = 12, b = 8) => new T.SphereGeometry(r, q(a), q(b)),
  cyl: (a, b, h, s = 8, open = false) => new T.CylinderGeometry(a, b, h, s, 1, open), cone: (r, h, s = 10) => new T.ConeGeometry(r, h, s),
  dome: (r, a = 14, b = 7) => new T.SphereGeometry(r, q(a), q(b), 0, Math.PI * 2, 0, Math.PI / 2),
  // 断面をつないだ、なめらかな体。s = [[x, y, z, 横の半径, 前後の半径], ...]
  loft(s, seg = 10) {
    seg = q(seg); const pos = [], idx = [], X = new T.Vector3(1, 0, 0), t = new T.Vector3(), n = new T.Vector3();
    s.forEach((a, i) => {
      const p = s[Math.max(0, i - 1)], r = s[Math.min(s.length - 1, i + 1)];
      t.set(0, r[1] - p[1], r[2] - p[2]).normalize(); n.crossVectors(X, t);
      for (let j = 0; j < seg; j++) { const w = j / seg * Math.PI * 2, c = Math.cos(w) * a[3], d = Math.sin(w) * a[4]; pos.push(a[0] + c, a[1] + n.y * d, a[2] + n.z * d); }
    });
    for (let i = 0; i < s.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, a + seg, b, b, a + seg, b + seg); }
    for (const [i, flip] of [[0, 1], [s.length - 1, 0]]) { const c = pos.length / 3; pos.push(s[i][0], s[i][1], s[i][2]); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; flip ? idx.push(c, a, b) : idx.push(c, b, a); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  },
  // 球を彫って頭や山の形にする
  sculpt(a, b, fn) {
    const g = new T.SphereGeometry(1, q(a), q(b)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = fn(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, r[0], r[1], r[2]); }
    g.computeVertexNormals();
    const n = g.attributes.normal, row = q(a) + 1; // つなぎ目の線を消す
    for (let i = 0; i < n.count; i += row) { const l = i + row - 1; if (l < n.count) { v3.set(n.getX(i) + n.getX(l), n.getY(i) + n.getY(l), n.getZ(i) + n.getZ(l)).normalize(); n.setXYZ(i, v3.x, v3.y, v3.z); n.setXYZ(l, v3.x, v3.y, v3.z); } }
    return g;
  },
};
// [形, 色（または関数）, 位置, 回転, 大きさ, 質感] の並びを1つの形にする
export function merge(list) {
  let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), c = new Float32Array(nv * 3), kind = new Float32Array(nv), idx = new Uint32Array(ni);
  let o = 0, k = 0;
  for (const [g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], kd = 0] of list) {
    m4.compose(v3.set(...p), r.isQuaternion ? r : q4.setFromEuler(e3.set(r[0], r[1], r[2], r[3] || 'XYZ')), s3.set(...s)); g.applyMatrix4(m4);
    const a = g.attributes.position, n = g.attributes.normal; if (typeof color !== 'function') col.set(color);
    for (let i = 0; i < a.count; i++) {
      const j = (o + i) * 3; pos[j] = a.getX(i); pos[j + 1] = a.getY(i); pos[j + 2] = a.getZ(i); nor[j] = n.getX(i); nor[j + 1] = n.getY(i); nor[j + 2] = n.getZ(i);
      if (typeof color === 'function') col.set(color(pos[j], pos[j + 1], pos[j + 2]));
      c[j] = col.r; c[j + 1] = col.g; c[j + 2] = col.b; kind[o + i] = kd;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = o + g.index.getX(i); else for (let i = 0; i < a.count; i++) idx[k++] = o + i;
    o += a.count;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('kind', new T.BufferAttribute(kind, 1));
  g.setIndex(new T.BufferAttribute(idx, 1)); return g;
}
export const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// 布目、わら、毛並み、よろいの小札を、画面の上で計算して描く
export function textured(m) {
  const std = m.isMeshStandardMaterial;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;varying float vK;varying vec3 vO;')
      .replace('#include <color_vertex>', `vColor=color;
#ifdef USE_INSTANCING_COLOR
if(kind>.5&&kind<1.5)vColor.xyz*=instanceColor.xyz;
#endif
vK=kind;vO=position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK;varying vec3 vO;float gH;${NOISE}
float surf(vec3 p,float k){
 if(k<.5)return .5+.12*(vn(p*30.)-.5);
 if(k<1.5||(k>6.5&&k<7.5))return .62*vn(p*vec3(15.,6.,15.))+.38*vn(p*62.);
 if(k<2.5){float y=p.y*19.,r=fract(y),a=fract(atan(p.x,p.z)*9.+floor(y)*.5);return smoothstep(0.,.22,r)*(.72+.28*r)*(.8+.2*smoothstep(.03,.16,min(a,1.-a)));}
 if(k<3.5)return .55*vn(p*vec3(46.,7.,46.))+.45*vn(p*vec3(90.,22.,90.));
 if(k<4.5)return .5*vn(p*vec3(40.,9.,40.))+.5*vn(p*5.);
 if(k>7.5){float a=atan(p.x,p.z),r=length(p.xz);return .5+.22*sin(a*60.)*smoothstep(.02,.1,r)+.25*smoothstep(.35,.9,abs(fract(r*26.)*2.-1.))-.12+.15*(vn(p*30.)-.5);}
 if(k<5.5)return .4*vn(p*.55)+.33*vn(p*2.7)+.27*vn(p*11.);
 return .5*vn(p*vec3(9.,2.,9.))+.5*vn(p*vec3(34.,5.,34.));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
gH=surf(vO,vK);
float amt=vK<.5?.5:vK<1.5?.85:vK<2.5?1.15:vK<3.5?1.25:vK<4.5?.8:vK<5.5?1.25:vK<7.5?1.:.55;
diffuseColor.rgb*=max(.12,1.+(gH-.5)*amt);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float d=length(vViewPosition);float b=(vK<.5?.0:vK<1.5?.022:vK<2.5?.016:vK<3.5?.014:vK<4.5?.006:vK<5.5?.1:vK<7.5?.02:.008)*smoothstep(70.,8.,d);
vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 R1=cross(dy,normal),R2=cross(normal,dx);float det=dot(dx,R1);
vec3 gr=sign(det)*(dFdx(gH)*R1+dFdy(gH)*R2)*b;normal=normalize(abs(det)*normal+gr);}`);
    if (std) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nbool au=vK>1.5&&vK<2.5;metalnessFactor=au?.82:0.;roughnessFactor=au?.36:vK>3.5&&vK<4.5?.5:.85;');
  };
  m.customProgramCacheKey = () => 'tex' + std; return m;
}
export const mat = textured(new T.MeshLambertMaterial({ vertexColors: true }));
export const fine = textured(new T.MeshStandardMaterial({ vertexColors: true })); // 家康と馬だけ
