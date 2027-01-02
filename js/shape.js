// 形と質感の道具。画像ファイルは使わず、すべて計算で作る
import * as T from '../vendor/three.min.js';
export const phone = !!window.Capacitor?.isNativePlatform?.() || matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && /Android|iPhone|iPad|Macintosh/.test(navigator.userAgent);
let lod = .58; export const detail = k => { lod = k; }, low = () => phone && lod < 1; // スマホで面の数を減らす割合
const q = n => phone ? Math.max(5, Math.round(n * lod)) : n;
const m4 = new T.Matrix4(), e3 = new T.Euler(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color();

// 8 は笠の編み目
// 質感の種類。0 肌 / 1 布（人ごとに色が変わる） / 2 金のよろい / 3 わら・縄 / 4 毛 / 5 地面と草 / 6 木・土壁 / 7 無地の布
export const SKIN = 0, CLOTH = 1, GOLD = 2, STRAW = 3, HAIR = 4, EARTH = 5, WOOD = 6, FABRIC = 7, FACE = 9, PLATE = 10;
export const look = { value: new T.Vector3(.95, 1.1, -.01) }; // ひとりだけの顔（家康）：肌の色、目の開き、ひげと年

export const P = {
  box: (...a) => new T.BoxGeometry(...a), ball: (r, a = 12, b = 8) => new T.SphereGeometry(r, q(a), q(b)),
  cyl: (a, b, h, s = 8, open = false) => new T.CylinderGeometry(a, b, h, s, 1, open), cone: (r, h, s = 10) => new T.ConeGeometry(r, h, s),
  dome: (r, a = 14, b = 7) => new T.SphereGeometry(r, q(a), q(b), 0, Math.PI * 2, 0, Math.PI / 2),
  // 断面をつないだ、なめらかな体。s = [[x, y, z, 横の半径, 前後の半径], ...]
  loft(s, seg = 10, fn) {
    seg = q(seg); const pos = [], idx = [], X = new T.Vector3(1, 0, 0), t = new T.Vector3(), n = new T.Vector3();
    s.forEach((a, i) => {
      const p = s[Math.max(0, i - 1)], r = s[Math.min(s.length - 1, i + 1)];
      t.set(0, r[1] - p[1], r[2] - p[2]).normalize(); n.crossVectors(X, t);
      for (let j = 0; j < seg; j++) { const w = j / seg * Math.PI * 2, f = fn ? fn(w, a[1], a[2]) : 1, c = Math.cos(w) * a[3] * f, d = Math.sin(w) * a[4] * f; pos.push(a[0] + c, a[1] + n.y * d, a[2] + n.z * d); }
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
// 顔を細かく描く。目・まゆ・唇・ひげ・しわは、人ごとに少しずつ変わる
const FACEGL = `float gEye=0.;
float ln(float d,float w){float a=fwidth(d)+.0003;return 1.-smoothstep(w-a*.5,w+a,abs(d));}
vec3 paint(vec3 c,vec3 p){
 vec3 F=vK>9.1?vec3(.75,1.,.35):vF;float tone=F.x,op=F.y,age=F.z,s=fract(vS*.618+.13),s2=fract(vS*.377+.4),ax=abs(p.x),y=p.y,fr=smoothstep(.01,.06,p.z),px=fwidth(p.y);
 c*=mix(vec3(.76,.68,.62),vec3(1.06,1.05,1.05),tone);
 c*=1.+.16*(vn(p*22.+vS)-.5);
 // 血色と、くぼみの影
 c=mix(c,c*vec3(1.12,.84,.78),fr*(.55*exp(-pow((ax-.05)/.024,2.)-pow((y+.024)/.02,2.))+.5*exp(-pow(ax/.014,2.)-pow((y+.034)/.012,2.))));
 float sh=.34*exp(-pow((ax-.021)/.013,2.)-pow((y-.014)/.011,2.))+.42*exp(-pow(ax/.016,2.)-pow((y+.0505)/.005,2.))+.3*exp(-pow(ax/.017,2.)-pow((y+.085)/.005,2.))+.2*exp(-pow((ax-.033)/.016,2.)-pow((y+.011)/.006,2.))*(1.+age);
 c*=1.-fr*min(.7,sh);c*=1.-.45*smoothstep(-.1,-.14,y);
 // しわ
 float w=ln(y+.038+(ax-.024)*1.25+(ax-.024)*(ax-.024)*12.,.0009)*smoothstep(.02,.026,ax)*smoothstep(.046,.036,ax);
 w+=age*(ln(y-.056-.003*sin(ax*60.+s*6.),.0007)+ln(y-.068-.003*sin(ax*50.+s*9.),.0007))*smoothstep(.05,.03,ax)+age*ln(y-.003-(ax-.056)*.6,.0007)*smoothstep(.052,.056,ax)*smoothstep(.07,.062,ax);
 c*=1.-.34*fr*min(1.,w*(.35+age));
 // ひげ。そり残しから、口ひげ・あごひげまで
 float bd=max(0.,age*1.3-.25),zone=max(smoothstep(-.05,-.06,y)*smoothstep(.03,.018,ax)*smoothstep(-.061,-.055,y+.0),smoothstep(-.076,-.094,y+ax*.15))*smoothstep(-.145,-.12,y);
 float st=vn(vec3(p.x*900.,y*260.,p.z*600.));c=mix(c,vec3(.05,.042,.04),fr*zone*clamp(.16+bd*.55+(st-.5)*(.25+bd*1.1),0.,.86)*step(.12,age+.0));
 // 家康の、細い口ひげと、あごの小さなひげ
 float ld=step(age,-.001),mx=(ax-.0035)/.0295,my=y+.0545+.0035*mx+.0075*mx*mx,hr=vn(vec3((ax*1.2+y*.5)*900.,(y-ax*.3)*220.,3.));
 float mu=(1.-smoothstep(.0014,.0027+px*.4,abs(my)+.0016*max(0.,mx-.3)))*smoothstep(-.03,.1,mx)*smoothstep(1.04,.8,mx);
 float go=1.-smoothstep(.55,1.1,length(vec2(ax/(.0125-.25*max(0.,-.104-y)),(y+.118)/.0165)));go=max(go,.75*(1.-smoothstep(.5,1.1,length(vec2(ax/.0055,(y+.0845)/.0045)))));
 c=mix(c,vec3(.04,.03,.026),ld*fr*clamp(max(mu,go)*(.55+.75*hr),0.,.93));
 // まゆ。毛の流れ
 float bx=(ax-.0335)/.0215,by=y-(.0265+.0035*s2)-.0045*(1.-bx*bx)+.004*max(0.,bx),bw=mix(.0052,.0022,smoothstep(-.6,1.,bx))*(.8+.5*s);
 float lord=step(age,-.001);by-=lord*(.0042*bx-.0014);bw*=1.+lord*.22;
 float br=(1.-smoothstep(bw*.55,bw+px*.5,abs(by)))*smoothstep(1.08,.85,abs(bx));
 c=mix(c,vec3(.035,.026,.022),fr*br*(.72+.22*lord+.35*(vn(vec3((ax+by*1.4)*700.,y*160.,1.))-.5)));
 // 唇
 float up=-.0665+.0062*(1.-pow(ax/.0225,2.))-.0016*exp(-pow(ax/.0045,2.)),lo=-.0665-.0088*(1.-pow(ax/.0205,2.));
 float lip=smoothstep(-px*.6,px*.6,up-y)*smoothstep(-px*.6,px*.6,y-lo)*smoothstep(.0235,.02,ax);
 c=mix(c,c*vec3(.86,.6,.56),fr*lip*.85);c*=1.-.66*fr*ln(y+.0668+ax*ax*2.2,.0008)*smoothstep(.026,.021,ax);
 // 鼻の穴
 c*=1.-.72*fr*(1.-smoothstep(.55,1.1,length(vec2((ax-.0078)/.0042,(y+.0478)/.0024))));
 // 目
 float ex=(ax-.0335-.0006*lord)/(.0158+.0016*lord),q=1.-ex*ex;
 float U=.0035+(.0062+.0012*s)*op*sqrt(max(0.,q))*(1.-.16*ex),D=.0025-.0040*min(1.,op)*max(0.,q)+.0008*ex;
 if(op<.3)U=D+.0002;
 float in_=smoothstep(-px*.5,px*.5,U-y)*smoothstep(-px*.5,px*.5,y-D)*step(0.,q)*fr;
 vec2 ir=vec2(ax-.0325,y-.0036);float r=length(ir);
 vec3 eye=vec3(.74,.69,.63)*(1.-.45*smoothstep(.5,1.,abs(ex)))*(1.-.45*smoothstep(.0035,0.,U-y));
 vec3 iris=mix(vec3(.085,.045,.026),vec3(.02,.012,.01),smoothstep(.0045,.0066,r))*(.8+.5*vn(vec3(atan(ir.x,ir.y)*6.,r*300.,0.)));iris=mix(iris,vec3(.004),1.-smoothstep(.0025,.0034,r));
 eye=mix(eye,iris,1.-smoothstep(.0064-px*.4,.0069+px*.4,r));
 eye+=vec3(.95)*(1.-smoothstep(.0009,.0017+px*.3,length(vec2(p.x-sign(p.x)*.0325+.0022,y-.0062))));
 c=mix(c,eye,in_);gEye=in_;
 float lid=ln(y-U-.0004,.00095)*step(-.06,q)*fr;c=mix(c,vec3(.03,.018,.015),lid*.9);
 c*=1.-.3*fr*ln(y-U-.0042-.0006*s,.0007)*smoothstep(0.,.25,q);c*=1.-.28*fr*ln(y-D+.0004,.0006)*step(0.,q);
 // 生えぎわ
 float hl=smoothstep(.058,.074,y+.012*(vn(vec3(p.x*160.,y*40.,0.))-.5)+smoothstep(.03,.085,ax)*.0-.0)*.9;float hb=mix(-.012,-.068,smoothstep(-.02,-.06,p.z));hl=max(hl,smoothstep(.024,.0,p.z-max(0.,y-.01)*.6)*smoothstep(hb-.008,hb+.008,y)*.96);
 return mix(c,vec3(.028,.02,.018),hl);
}
// 着古した着物。色あせ、継ぎ当て、すその泥
vec3 worn(vec3 c,vec3 p){
 float n=vn(p*vec3(5.,4.,5.)+vS*7.3);c=mix(c,vec3(dot(c,vec3(.33)))*1.25,.14*smoothstep(.3,.9,n));
 vec2 a=vec2(p.x*sign(p.z+.001),p.y);vec2 o=vec2(fract(vS*.37)-.5,fract(vS*.61)-.45)*vec2(.2,.4);vec2 d=abs(a-o)-vec2(.036,.046);float e=max(d.x,d.y);
 float on=step(.45,fract(vS*.753));c=mix(c,c*vec3(1.35,1.2,.98)+.015,on*(1.-smoothstep(0.,.002,e)));
 c*=1.-.45*on*ln(e+.004,.001)*step(.5,fract((a.x+a.y)*85.));
 c=mix(c,vec3(.13,.095,.065),.62*smoothstep(-.12,-.36,p.y+.16*(vn(p*19.+vS)-.5)));
 return c;
}`;
// 布目、わら、毛並み、よろいの小札を、画面の上で計算して描く
export function textured(m) {
  const std = m.isMeshStandardMaterial;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;varying float vK;varying vec3 vO;varying vec3 vF;varying float vS;uniform vec3 uLook;')
      .replace('#include <color_vertex>', `vColor=color;
#ifdef USE_INSTANCING_COLOR
if(kind>.5&&kind<1.5)vColor.xyz*=instanceColor.xyz;
vF=instanceColor.xyz;vS=float(gl_InstanceID);
#else
vF=uLook;vS=3.;
#endif
vK=kind;vO=position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vK;varying vec3 vO;varying vec3 vF;varying float vS;float gH;${NOISE}
${FACEGL}
float surf(vec3 p,float k){
 if(k>10.5)return .5+.3*(vn(p*6.)-.5)+.14*(vn(p*44.)-.5);
 if(k>9.5)return .5+.2*(vn(p*9.)-.5)+.1*(vn(p*60.)-.5);
 if(k>8.5)return .5+.2*(vn(p*260.)-.5);
 if(k<.5)return .5+.12*(vn(p*30.)-.5);
 if(k<1.5||(k>6.5&&k<7.5)){vec3 o=p+vS*3.7;float w=.5+.25*sin(p.y*900.)*sin((p.x+p.z)*900.);return .5*vn(o*vec3(13.,5.,13.))+.22*vn(o*vec3(34.,16.,34.))+.16*vn(o*90.)+.12*mix(.5,w,clamp(1.4-length(fwidth(p))*800.,0.,1.));}
 if(k<2.5){float y=p.y*19.,r=fract(y),a=fract(atan(p.x,p.z)*9.+floor(y)*.5);return smoothstep(0.,.22,r)*(.72+.28*r)*(.8+.2*smoothstep(.03,.16,min(a,1.-a)));}
 if(k<3.5)return .55*vn(p*vec3(46.,7.,46.))+.45*vn(p*vec3(90.,22.,90.));
 if(k<4.5)return .5*vn(p*vec3(40.,9.,40.))+.5*vn(p*5.);
 if(k>7.5){float a=atan(p.x,p.z),r=length(p.xz);return .5+.22*sin(a*60.)*smoothstep(.02,.1,r)+.25*smoothstep(.35,.9,abs(fract(r*26.)*2.-1.))-.12+.15*(vn(p*30.)-.5);}
 if(k<5.5)return .4*vn(p*.55)+.33*vn(p*2.7)+.27*vn(p*11.);
 return .5*vn(p*vec3(9.,2.,9.))+.5*vn(p*vec3(34.,5.,34.));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
gH=surf(vO,vK);
float amt=vK<.5?.5:vK<1.5?.85:vK<2.5?1.15:vK<3.5?1.25:vK<4.5?.8:vK<5.5?1.25:vK<7.5?1.:vK<8.5?.55:vK<9.5?.3:.9;
diffuseColor.rgb*=max(.12,1.+(gH-.5)*amt);
if(vK>8.5&&vK<9.5)diffuseColor.rgb=paint(diffuseColor.rgb,vO-vec3(0.,.15,0.));
if(vK>.5&&vK<1.5)diffuseColor.rgb=worn(diffuseColor.rgb,vO);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float d=length(vViewPosition);float b=(vK>9.5?.004:vK>8.5?.0012:vK<.5?.0:vK<1.5?.03:vK<2.5?.016:vK<3.5?.014:vK<4.5?.006:vK<5.5?.1:vK<7.5?.02:.008)*smoothstep(70.,8.,d);
vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 R1=cross(dy,normal),R2=cross(normal,dx);float det=dot(dx,R1);
vec3 gr=sign(det)*(dFdx(gH)*R1+dFdy(gH)*R2)*b;normal=normalize(abs(det)*normal+gr);}`);
    if (std) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nbool au=(vK>1.5&&vK<2.5)||vK>10.5;metalnessFactor=au?.84:vK>9.5?.25:0.;roughnessFactor=au?.34+.16*gH:vK>9.5?.38:vK>8.5?mix(.58,.7,gEye):vK<.5?.6:vK>3.5&&vK<4.5?.52:.9;');
  };
  const obc = m.onBeforeCompile; m.onBeforeCompile = s => { s.uniforms.uLook = look; obc(s); };
  m.customProgramCacheKey = () => 'tex' + std; return m;
}
export const mat = textured(new T.MeshLambertMaterial({ vertexColors: true }));
export const fine = textured(new T.MeshStandardMaterial({ vertexColors: true })); // 家康と馬だけ
export const body = phone ? mat : fine; // 人
// 振り向く合図の印。明るい空でも雪でも見えるよう、黄色に濃いふちを付ける
export const cueMark = () => { const m = new T.Mesh(merge([-1, 0, 1].flatMap(a => [[.13, .34, .015, '#1b1d2e'], [.07, .28, .03, '#ffd21f']].map(([w, h, d, c]) => [P.box(w, h, d), c, [a * .23, .1 - Math.abs(a) * .06, 0], [0, 0, -a * .55]]))), new T.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); m.visible = false; return m; };
