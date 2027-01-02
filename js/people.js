// 人の体の部品。顔・手・着物・足軽の具足
import * as T from '../vendor/three.min.js';
import { P, low, CLOTH, GOLD, STRAW, HAIR, WOOD, FABRIC, FACE, PLATE } from './shape.js';
const PI = Math.PI, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gs = (dx, dy, a, b) => Math.exp(-((dx / a) ** 2 + (dy / b) ** 2));
export const SKINC = '#c2906a', NAIL = '#a8714f', STRAWC = '#b89a62';

// 頭の面。th は左右の角度（0 が正面）、y は -1〜1 の高さ。目の高さが 0 あたり
function face(th, y) {
  const k = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.sin(th), z = Math.cos(th), fr = sm(-.1, .75, z), low = Math.max(0, -y - .08) / .92, Y = y * .148;
  const e = y < 0 ? 1 - .6 * fr : 1 - .18 * fr, kk = k > 0 ? k ** e : 0;                      // 正面は、ひたいからあごまで平らに近い
  let X = x * (y < 0 ? k ** .62 : k) * .0985 * (1 - .36 * low ** 1.5), Z = z > 0 ? z * kk * .118 : z * k * (.134 - .03 * low);
  X *= 1 + .035 * gs(Y + .02, 0, .03, 1);
  const a = Math.abs(X), f = fr;
  const s = Math.min(1, Math.max(0, (.02 - Y) / .058)), nose = (.003 + .019 * s ** 1.25) * sm(-.05, -.0385, Y) * sm(.034, .012, Y) * Math.exp(-((X / (.0078 + .0052 * s)) ** 2));
  let d = nose + .0062 * gs(a - .0125, Y + .0395, .0062, .0072);                                // 鼻筋と小鼻
  d += -.0125 * gs(a - .031, Y - .006, .017, .0135) + .0068 * gs(a - .033, Y - .003, .0125, .0082); // 目のくぼみと、まぶたの丸み
  d += .0042 * gs(a - .03, Y - .027, .026, .0085) + .005 * gs(a - .051, Y + .022, .02, .017) - .0035 * gs(a - .045, Y + .062, .018, .024); // まゆの骨、ほお
  d += .0065 * gs(X, Y + .067, .027, .019) + .0034 * gs(X, Y + .0605, .018, .0042) + .0042 * gs(X, Y + .0735, .0155, .0048) - .0032 * gs(X, Y + .0665, .02, .0026); // 唇
  d += -.0045 * gs(X, Y + .086, .018, .0065) + .0095 * gs(X, Y + .111, .021, .015);              // あご
  return [X, Y, Z + d * f];
}
const ROWS = () => low() ? [1, .9, .66, .42, .28, .16, .05, -.06, -.16, -.24, -.3, -.36, -.43, -.5, -.6, -.75, -.9, -1]
  : [1, .985, .93, .85, .75, .64, .54, .46, .39, .33, .275, .225, .18, .135, .095, .055, .015, -.025, -.065, -.105, -.15, -.19, -.23, -.265, -.3, -.335, -.37, -.405, -.43, -.455, -.48, -.505, -.54, -.58, -.63, -.68, -.73, -.78, -.84, -.9, -.96, -1];
// 家康の顔。肖像画や言い伝えにならい、ふっくらしたほお、張ったあご、広めの鼻、大きな目
function lordFace(th, y) {
  const [X, Y, Z] = face(th, y), a = Math.abs(X), f = sm(-.1, .75, Math.cos(th));
  const w = 1.03 + .15 * gs(Y + .055, 0, .042, 1) + .1 * gs(Y + .11, 0, .03, 1);
  return [X * w, Y, Z + f * (.0075 * gs(a - .044, Y + .044, .026, .028) + .0038 * gs(a - .0155, Y + .0395, .0075, .008) + .0022 * gs(a, Y + .044, .009, .009) + .0024 * gs(a - .033, Y - .003, .015, .01) + .0018 * gs(X, Y + .074, .017, .005) + .005 * gs(X, Y + .128, .034, .011) - .0025 * gs(X, Y + .118, .03, .004))];
}
// 顔の前ほど細かい網にする
export function head(fn = face, rows = ROWS(), seg = low() ? 16 : 40) {
  const pos = [], nor = [], idx = [], at = u => PI * (.34 * u + .66 * u * u * u), E = .004, V = a => new T.Vector3(...a);
  for (const y of rows) for (let j = 0; j <= seg; j++) {
    const th = at(j / seg * 2 - 1), p = fn(th, y), y0 = Math.max(-.998, Math.min(.998, y));
    const n = V(fn(th + E, y0)).sub(V(fn(th - E, y0))).cross(V(fn(th, Math.min(1, y0 + .006))).sub(V(fn(th, Math.max(-1, y0 - .006))))).normalize();
    pos.push(...p); nor.push(...(Math.abs(y) === 1 ? [0, y, 0] : n.toArray()));
  }
  const w = seg + 1; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * w + j, b = a + w; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const ears = (c, d = 1) => [-1, 1].flatMap(k => [
  [P.sculpt(12, 9, (x, y, z) => { const r = Math.hypot(y, z); return [x * .009 - (r < .62 && x * k > 0 ? k * .006 : 0), y * .031 * (1 + y * .08) * (d > 1 ? 1.16 : 1), z * .0185 * (1 + y * (d > 1 ? -.02 : .25)) * d]; }), c, [k * (d > 1 ? .104 : .1), d > 1 ? -.014 : -.006, -.014], [0, k * -.42, k * .1], , FACE],
]);
// 頭ひとつ。原点は首の上、頭の中心は y=.15
export const headParts = (c = SKINC, hair = true, lord = false) => {
  const up = a => [a[0], a[1], [(a[2] || [0, 0, 0])[0], (a[2] || [0, 0, 0])[1] + .15, (a[2] || [0, 0, 0])[2]], a[3], a[4], a[5]];
  const cap = (th, y) => { const z = Math.cos(th), lim = z > .35 ? .5 : z > .1 ? .5 - (.35 - z) / .25 * .42 : z > -.25 ? .08 - (.1 - z) * .6 : -.5, yy = Math.max(y, lim), p = face(th, yy), t = .985 + .07 * sm(-.01, .2, y - lim); return [p[0] * t, p[1] * (1 + .05 * sm(.3, 1, y)), p[2] * t - .002]; };
  return [[head(lord ? lordFace : face), c, , , , FACE], ...ears(c, lord ? 1.14 : 1), ...(hair ? [[head(cap, low() ? [1, .8, .6, .44, .24, .04, -.16, -.5, -.6] : [1, .96, .88, .78, .68, .58, .5, .4, .3, .18, .06, -.06, -.18, -.3, -.42, -.5, -.6], low() ? 13 : 34), '#17110f', , , , HAIR]] : [])].map(up);
};
// はちまき。よじれと、後ろの結び目
export const band = () => {
  const ring = (y, r, h) => { const g = new T.CylinderGeometry(1, 1, h, low() ? 16 : 28, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const th = Math.atan2(p.getX(i), p.getZ(i)), q = face(th, .44); p.setXYZ(i, q[0] * r, p.getY(i) + y + .012 * Math.cos(th), q[2] * r); } g.computeVertexNormals(); return g; };
  return [[ring(.206, low() ? 1.14 : 1.095, .036), '#d9d1bd', , , , FABRIC], [ring(.216, low() ? 1.155 : 1.11, .009), '#c9c0aa', , , , FABRIC],
    [P.ball(.019, 8, 6), '#d9d1bd', [0, .194, -.139], , [1.2, .9, .8], FABRIC], ...[-1, 1].map(k => [P.loft([[k * .006, .19, -.142, .01, .004], [k * .026, .15, -.155, .015, .003], [k * .03, .095, -.15, .018, .002]], 6), '#cfc6b0', , , , FABRIC])];
};
// にぎりかけた手。s は左右、原点は手首、指は -y へ
export const hand = (c = SKINC, y = -.5) => {
  const F = low() ? 5 : 8, L = [[P.loft([[0, .02, 0, .021, .025], [0, -.01, 0, .02, .03], [0, -.045, .004, .0175, .039], [0, -.078, .008, .014, .037], [0, -.088, .01, .008, .03]], low() ? 9 : 12), c, [0, y, 0]]];
  if (low()) { L.push([P.loft([[0, -.078, .002, .011, .037], [.012, -.115, .002, .011, .035], [.04, -.118, .002, .008, .03], [.05, -.105, .002, .003, .02]], 6), c, [0, y, 0]], [P.loft([[0, -.02, .03, .014, .013], [.014, -.055, .05, .011, .011], [.034, -.088, .047, .003, .003]], 5), c, [0, y, 0]]); return L; }
  for (let i = 0; i < 4; i++) { const z = -.024 + i * .0175, l = [.82, .97, 1, .9][i]; L.push([P.loft([[0, -.078, z, .0098, .0092], [.006, -.078 - .03 * l, z, .0098, .009], [.024, -.078 - .047 * l, z, .009, .0085], [.043, -.078 - .042 * l, z, .0075, .0072], [.05, -.078 - .034 * l, z, .002, .002]], F), c, [0, y, 0]]); }
  L.push([P.loft([[0, -.02, .03, .014, .013], [.01, -.046, .046, .0115, .011], [.024, -.072, .05, .0098, .0095], [.034, -.088, .047, .003, .003]], F), c, [0, y, 0]]);
  return L;
};
// わらじをはいた足
export const foot = (c, y) => [
  [P.loft([[0, .035, -.015, .032, .036], [0, .012, -.028, .034, .042], [0, .005, .02, .036, .034], [0, -.004, .07, .042, .024], [0, -.012, .115, .044, .015], [0, -.014, .135, .036, .01]], 10), c, [0, y, 0]],
  ...(low() ? [] : [-.03, -.011, .006, .021, .034].map((x, i) => [P.ball(.0095 + (i === 0 ? .004 : 0), 6, 4), c, [x, y - .013, .137 - i * .005], , [1, .75, 1.5]])),
  [P.sculpt(low() ? 12 : 16, 5, (x, y, z) => [x * .05 * (1 + z * .12), y * .008, z * .115]), STRAWC, [0, y - .026, .05], , , STRAW],
  ...[-1, 1].map(k => [P.loft([[k * .042, .02, -.03, .006, .006], [k * .03, .034, .03, .0055, .0055], [0, .012, .1, .005, .005]], 5), STRAWC, [0, y, 0], , , STRAW]), [P.cyl(.042, .044, .014, 10, true), STRAWC, [0, y + .05, -.014], , [1, 1, 1.05], STRAW],
];
// えりの帯。点をつないだ、平たい布
const strip = (pts, w, d, seg = 7) => P.loft(pts.map(p => [p[0], p[1], p[2], w * (p[3] || 1), d]), seg);
const rip = (n, a, y0, y1, sd = 0) => (w, y) => 1 + a * sm(y0, y1, y) * (Math.sin(w * n + y * 11 + sd) + .5 * Math.sin(w * (n * 1.7 | 0) - y * 7 + sd * 2)); // 着物のひだ
const CH = [[0, -.29, .008, .2, .158], [0, -.27, .008, .206, .164], [0, -.18, .004, .194, .153], [0, -.08, 0, .18, .14], [0, .02, 0, .16, .124], [0, .075, 0, .146, .113], [0, .11, .002, .156, .12], [0, .19, .006, .164, .126], [0, .27, .007, .17, .125], [0, .34, .002, .172, .117], [0, .395, -.006, .152, .1], [0, .432, -.012, .112, .082], [0, .462, -.018, .074, .064], [0, .478, -.02, .058, .052]];
const onChest = (x, y, up = .004) => { let i = 0; while (i < CH.length - 2 && CH[i + 1][1] < y) i++; const A = CH[i], B = CH[i + 1], t = (y - A[1]) / (B[1] - A[1]), m = k => A[k] + (B[k] - A[k]) * t; return [x, y, m(2) + m(4) * Math.sqrt(Math.max(0, 1 - (x / m(3)) ** 2)) * 1.022 + up]; };
export const robe = () => {
  const V = (k, u) => [[k * .05, .474, -.045], [k * .058, .47, -.01], onChest(k * .058, .445, u), onChest(k * .045, .385, u), onChest(k * .022, .3, u), onChest(-k * .012, .2, u), onChest(-k * .038, .11, u)];
  return [
    [P.loft([[0, -.17, .002, .172, .136], [0, -.16, .002, .182, .144], ...CH.slice(3, 6)], 26, rip(9, .02, .05, -.17)), '#f4f0e8', , , , CLOTH], [P.loft(CH.slice(5), 26, rip(7, .014, .34, .12, 2)), '#fff', , , , CLOTH],
    [strip(V(-1, .002), .0165, .009), '#b3a78f', , , , FABRIC], [strip(V(1, .008), .0175, .01), '#3d3c42', , , , FABRIC], // 右前に合わせる
    [strip([onChest(-.05, .04, .002), onChest(-.06, -.05, .003), onChest(-.064, -.15, .004)], .005, .005, 5), '#dcd5c4', , , , CLOTH],
    [P.loft([[0, .045, 0, .153, .121], [0, .06, 0, .163, .13], [0, .09, 0, .163, .13], [0, .105, 0, .152, .12]], 20), '#8f7a55', , , , FABRIC], [P.ball(.026, 9, 7), '#8f7a55', [.045, .072, .13], , [1.2, .9, .8], FABRIC], ...[-1, 1].map(k => [strip([[.045, .066, .142], [.045 + k * .022, .0, .152], [.045 + k * .026, -.085, .158]], .013, .004, 5), '#85714e', , , , FABRIC]),
    [P.loft([[0, .395, -.004, .066, .056], [0, .44, .004, .05, .05], [0, .5, .008, .046, .049], [0, .54, .01, .048, .052]], 14), SKINC], [P.loft([[-.02, .455, .05, .006, .005], [0, .44, .054, .005, .005], [.02, .455, .05, .006, .005]], 5), NAIL],
  ];
};
const sleeve = (c, K) => [[P.loft([[0, .045, 0, .02, .034], [0, .03, 0, .042, .055], [0, -.02, .002, .057, .066], [0, -.12, 0, .062, .071], [0, -.2, -.004, .075, .086], [0, -.285, -.006, .083, .098], [0, -.3, -.006, .082, .097]], 16, (w, y) => 1 + .05 * Math.sin(y * 62 + Math.sin(w) * 2.6) * sm(.02, -.08, y) + .02 * Math.sin(w * 5)), c, , , , K], [P.loft([[0, -.298, -.006, .074, .088], [0, -.285, -.006, .06, .07]], 12), '#1d1814']];
const foreArm = (c) => [[P.loft([[0, -.22, 0, .038, .04], [0, -.3, .002, .041, .043], [0, -.36, .004, .036, .04], [0, -.45, .002, .026, .03], [0, -.49, 0, .0215, .0265]], 12), c]];
export const arm = () => sleeve('#fff', CLOTH);
const up29 = L => L.map(a => [a[0], a[1], [(a[2] || [0, 0, 0])[0], (a[2] || [0, 0, 0])[1] + .29, (a[2] || [0, 0, 0])[2]], a[3], a[4], a[5]]);
export const fore = (dirt) => up29([...foreArm(dirt(SKINC)), ...hand(dirt(SKINC))]);
// もも。着物のすそを左右に分けて付け、足と一緒に動かす
export const thigh = (robe) => [[P.loft([[0, .05, 0, .08, .088], [0, .0, 0, .09, .096], [0, -.12, .004, .086, .092], [0, -.25, .002, .077, .083], [0, -.36, 0, .07, .077], [0, -.43, .003, .068, .075], [0, -.44, .003, .05, .055]], 15, (w, y) => 1 + .035 * Math.sin(y * 48 + Math.sin(w + 1) * 2.4) + .02 * Math.sin(w * 4)), robe ? '#4f4a42' : '#fff', , , , robe ? FABRIC : CLOTH],
  ...(robe ? [[P.loft([[0, .06, 0, .08, .1], [0, .02, 0, .1, .13], [0, -.08, .004, .108, .137], [0, -.18, .008, .117, .146], [0, -.235, .01, .123, .152], [0, -.24, .01, .114, .143]], 20, rip(7, .035, .05, -.22, 1)), '#f4f0e8', , , , CLOTH]] : [])];
export const shin = (dirt) => [[P.loft([[0, .03, .002, .05, .054], [0, -.03, .004, .049, .055], [0, -.1, -.016, .051, .062], [0, -.17, -.014, .046, .056], [0, -.25, -.005, .034, .041], [0, -.32, 0, .029, .035], [0, -.36, 0, .031, .04]], 13), dirt(SKINC)],
  [P.loft([[0, -.11, -.016, .0525, .064], [0, -.12, -.016, .056, .067], [0, -.2, -.01, .047, .056], [0, -.3, -.002, .036, .043], [0, -.31, -.002, .033, .039]], 13, (w, y) => 1 + .02 * Math.sin(y * 190)), '#6a604f', , , , FABRIC], ...foot(dirt(SKINC), -.385)];
export const hatStraw = () => [[P.loft([[0, .222, 0, .325, .325], [0, .214, 0, .338, .338], [0, .226, 0, .336, .336], [0, .262, 0, .26, .26], [0, .305, 0, .17, .17], [0, .342, 0, .085, .085], [0, .362, 0, .03, .03], [0, .368, 0, .003, .003]], 30, (w, y) => 1 + .012 * Math.sin(w * 9 + y * 30)), '#c9b283', [0, .01, 0], , , 8], [P.cyl(.105, .11, .03, 14, true), '#7b6338', [0, .225, 0], , , STRAW],
  ...[-1, 1].map(k => [P.loft([[k * .1, .235, .0, .004, .004], [k * .101, .13, .02, .0035, .0035], [k * .058, .03, .062, .0035, .0035], [0, .01, .085, .004, .004]], 5), '#cdbd94', , , , FABRIC])];
// 雪の日のみの
export const mino = () => { const L = [], n = low() ? 15 : 26; for (const [y, r, l, m] of [[.44, .1, .3, 0], [.3, .17, .44, .5]]) for (let i = 0; i < n; i++) { const a = (i + m) / n * PI * 2, s = Math.sin(a), c = Math.cos(a), w = .03 + (i * 7 % 5) * .003, ll = l * (.88 + (i * 13 % 7) * .035); if (c > .86) continue; L.push([P.loft([[0, 0, 0, w * .8, .012], [0, -ll * .4, .055, w * 1.25, .016], [0, -ll * .85, .085, w * 1.2, .012], [0, -ll, .088, w * .3, .003]], 5), i % 3 ? '#b39a66' : '#9c8452', [s * r, y, c * r * .72 - .012], [0, a, 0], , STRAW]); } return L; };

// 板を重ねた胴。よろいの段を、形で作る
export const lames = (rows, seg = 24) => { const s = []; rows.forEach(([y, h, a, b, z = 0]) => s.push([0, y - h, z, a * 1.0, b * 1.0], [0, y - h * .96, z, a * 1.035, b * 1.035], [0, y - h * .2, z, a * 1.03, b * 1.03], [0, y - h * .02, z, a * 1.005, b * 1.005])); return P.loft(s, seg); };
export const skirt = (n, rad, dep, rows, y, c, lace, K, tilt = -.24) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * PI * 2, w = PI * 2 * rad / n * .47; return Array.from({ length: rows }, (_, j) => [P.loft([[0, 0, 0, w * (.94 + j * .025), .006], [0, -.045, .004, w * (.97 + j * .025), .011], [0, -.053, .003, w * (.97 + j * .025), .006]], 10), c, [Math.sin(a) * (rad + j * .013), y - j * .049, Math.cos(a) * (dep + j * .013)], [tilt, a, 0, 'YXZ'], , K]).concat(lace ? [-1, 1].map(k => [P.box(.007, rows * .049, .006), lace, [Math.sin(a) * (rad + rows * .0065) + Math.cos(a) * k * w * .5, y - rows * .025, Math.cos(a) * (dep + rows * .0065) - Math.sin(a) * k * w * .5], [tilt, a, 0, 'YXZ'], , FABRIC]) : []); }).flat();
const LAC = '#26211f', LACE = '#4d3a2b';
export const footDo = () => [
  [P.loft([[0, -.05, 0, .17, .13], [0, .03, 0, .158, .122], [0, .05, 0, .156, .12], [0, .14, .004, .178, .138], [0, .26, .006, .196, .15], [0, .34, .002, .19, .142], [0, .4, -.006, .155, .11], [0, .415, -.008, .14, .1]], 22), LAC, , , , PLATE],
  ...[.0, .085, .17, .255].map((y, i) => [P.cyl(1, 1, .007, 22, true), '#3b332d', [0, y, .004], , [[.166, .17, .187, .2][i], 1, [.127, .131, .146, .153][i]], PLATE]),
  ...[-1, 1].map(k => [P.loft([[k * .09, .4, .075, .022, .01], [k * .1, .455, .0, .026, .01], [k * .09, .4, -.085, .024, .01]], 7), LAC, , , , PLATE]),
  [P.loft([[0, .37, -.004, .15, .1], [0, .43, -.01, .11, .078], [0, .47, -.016, .07, .06]], 14), '#4a3a34', , , , FABRIC], [P.cyl(1, 1, .03, 18, true), '#7a6a4c', [0, -.035, 0], , [.176, 1, .136], FABRIC],
  ...skirt(7, .185, .148, 4, -.07, LAC, LACE, PLATE), [P.loft([[0, .4, 0, .06, .054], [0, .5, .008, .046, .049], [0, .54, .01, .048, .052]], 12), SKINC],
];
export const footArm = () => [[P.loft([[0, .045, 0, .02, .034], [0, .03, 0, .042, .055], [0, -.02, 0, .056, .063], [0, -.12, 0, .058, .065], [0, -.24, 0, .055, .061], [0, -.31, 0, .05, .055], [0, -.33, 0, .03, .034]], 14, (w, y) => 1 + .03 * Math.sin(y * 70 + Math.sin(w) * 2)), '#fff', , , , CLOTH], [P.loft([[0, .055, .0, .05, .06], [0, .035, 0, .068, .076], [0, -.1, 0, .078, .085], [0, -.11, 0, .073, .08]], 12), LAC, , , , PLATE]];
export const footFore = () => up29([[P.loft([[0, -.26, 0, .045, .05], [0, -.3, 0, .05, .055], [0, -.38, .002, .042, .047], [0, -.48, .002, .029, .034]], 12), '#fff', , , , CLOTH], ...[-.02, 0, .02].map(z => [P.box(.01, .15, .013), '#3a3532', [.045, -.39, z], [0, 0, -.1], , PLATE]), ...hand()]);
export const footShin = () => [[P.loft([[0, .03, .002, .052, .056], [0, -.1, -.014, .054, .064], [0, -.3, -.002, .034, .041], [0, -.35, 0, .032, .04]], 12), '#4b443c', , , , FABRIC], ...[-1.5, -.9, -.3, .3, .9, 1.5].map(k => [P.box(.02, .24, .009), LAC, [Math.sin(k * .8) * .056, -.16, Math.cos(k * .8) * .058 - .004], [.06, k * .8, 0, 'YXZ'], , PLATE]), ...[-.08, -.24].map(y => [P.cyl(.058, .054, .01, 12, true), LACE, [0, y, .0], , [1, 1, 1.1], FABRIC]), ...foot(SKINC, -.385)];
export const jingasa = () => [[P.loft([[0, .212, 0, .24, .24], [0, .206, 0, .255, .255], [0, .215, 0, .257, .257], [0, .25, 0, .2, .2], [0, .295, 0, .13, .13], [0, .33, 0, .065, .065], [0, .345, 0, .02, .02], [0, .347, 0, .002, .002]], 28), LAC, , , , PLATE], [P.cyl(.105, .11, .035, 14, true), '#54452f', [0, .215, 0], , , FABRIC], ...hatStraw().slice(2)];
// 2点をつなぐ手足。r = [[割合, 横, 前後], ...]
const UP = new T.Vector3(0, 1, 0);
export const limb = (a, b, r, c, K, fn, seg = 14) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), L = D.length(); return [P.loft(r.map(([t, x, z]) => [0, t * L, 0, x, z]), seg, fn), c, a, new T.Quaternion().setFromUnitVectors(UP, D.normalize()), , K]; };
export const xf = (list, pos, quat, s = 1) => { const M = new T.Matrix4().compose(new T.Vector3(...pos), quat, new T.Vector3(s, Math.abs(s), Math.abs(s))), m = new T.Matrix4(), q = new T.Quaternion(); return list.map(([g, c, p = [0, 0, 0], r = [0, 0, 0], k = [1, 1, 1], kd = 0]) => { m.compose(new T.Vector3(...p), r.isQuaternion ? r : q.setFromEuler(new T.Euler(r[0], r[1], r[2], r[3] || 'XYZ')), new T.Vector3(...k)); g.applyMatrix4(m); g.applyMatrix4(M); return [g, c, , , , kd]; }); };
// 家康の具足。金陀美具足をもとに、前立てなしの頭形かぶと、なめらかな金の胴、黒いひも、濃い緑の下地
const G = '#dfa83f', G2 = '#c8912f', BK = '#191515', GR = '#26382f', FAIR = '#d2a37c', FH = '#b5845e', SG = 11;
const rows = (w, h, n, y, z, c = G) => Array.from({ length: n }, (_, j) => [P.loft([[0, 0, 0, w * (.94 + j * .03), .01], [0, -h * .9, .007, w * (.97 + j * .03), .015], [0, -h * 1.08, .005, w * (.97 + j * .03), .008]], 18), c, [0, y - j * h, z + j * .004], , , SG]);
const laces = (w, h, n, y, z, m = 7) => Array.from({ length: n - 1 }, (_, j) => Array.from({ length: m }, (_, i) => [P.box(.006, h * .42, .004), BK, [((i + .5) / m - .5) * w * 1.75, y - (j + .86) * h, z + .0125 * (1 - ((i + .5) / m * 2 - 1) ** 2 * .6) + j * .004], , , FABRIC])).flat();
// シダの葉のかぶとに合わせた具足。黒い小さな板をひもでつづり、ふちだけ金にする
const DARK = { [G]: '#1f1e22', '#d69d37': '#29272c', [BK]: '#3a4f78', [GR]: '#252b3d' };
const dark = list => list.map(a => DARK[a[1]] ? [a[0], DARK[a[1]], a[2], a[3], a[4], a[5] === SG ? PLATE : a[5]] : a);
const fernChest = () => {
  const pr = [[-.03, 0, .176, .146], [0, 0, .182, .15], [.06, .004, .19, .16], [.16, .012, .215, .182], [.26, .014, .232, .192], [.315, .01, .224, .178], [.35, .002, .186, .146]];
  const at = y => { let i = 0; while (i < pr.length - 2 && pr[i + 1][0] < y) i++; const a = pr[i], b = pr[i + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return a.map((v, j) => v + (b[j] - v) * t); };
  const n = 8, h = .38 / n, body = [], L = [];
  for (let i = 0; i < n; i++) { const y = -.03 + i * h, a = at(y), b = at(y + h); body.push([0, y, a[1], a[2] + .001, a[3] + .001], [0, y + .004, a[1], a[2] + .007, a[3] + .007], [0, y + h - .001, b[1], b[2] - .001, b[3] - .001]); }
  L.push([P.loft(body, 40), '#1f1e22', , , , PLATE]);
  for (let i = 1; i < n; i++) for (let j = 0; j < 30; j++) { const y = -.03 + i * h + .004, p = at(y), a = (j + .5) / 30 * PI * 2; L.push([P.box(.0085, .024, .005), DARK[BK], [Math.sin(a) * (p[2] + .006), y, p[1] + Math.cos(a) * (p[3] + .006)], [0, a, 0], , FABRIC]); }
  const t = at(.345); L.push([P.loft([[0, .342, t[1], t[2] + .004, t[3] + .004], [0, .352, t[1], t[2] + .005, t[3] + .005], [0, .36, t[1], t[2] - .008, t[3] - .008]], 36), G, , , , SG]);
  return L;
};
export const lordArmor = (fern = false) => {
  const E = (x, y, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')), L = [
    [P.loft([[0, -.03, 0, .176, .146], [0, .0, 0, .182, .15], [0, .06, .004, .19, .16], [0, .16, .012, .215, .182], [0, .26, .014, .232, .192], [0, .315, .01, .224, .178], [0, .35, .002, .186, .146], [0, .356, .0, .178, .14]], 36), G, , , , SG],
    [P.cyl(1, 1, .008, 36, true), G2, [0, .012, .004], , [.187, 1, .156], SG],
    ...[[.37, .172, .135], [.402, .14, .112]].map(([y, a, b]) => [P.loft([[0, -.03, 0, a * 1.04, b * 1.04], [0, .012, 0, a * .99, b * .99], [0, .018, 0, a * .92, b * .92]], 32), G, [0, y, 0], , , SG]), ...Array.from({ length: 30 }, (_, i) => { const a = i / 30 * PI * 2; return [P.box(.006, .022, .005), BK, [Math.sin(a) * .166, .386, Math.cos(a) * .129], [-.35, a, 0, 'YXZ'], , FABRIC]; }),
    [P.loft([[0, .39, 0, .13, .1], [0, .43, -.006, .088, .078], [0, .475, -.004, .064, .063]], 20), GR, , , , FABRIC],
    ...Array.from({ length: 3 }, (_, i) => [P.loft([[0, -.02, .004, .07 + i * .014, .02], [0, .004, 0, .069 + i * .013, .02], [0, .01, -.002, .064 + i * .013, .014]], 22), i % 2 ? '#d69d37' : G, [0, .462 - i * .024, .052 + i * .018], [-.5, 0, 0], , SG]), [P.loft([[0, .47, 0, .056, .056], [0, .54, .008, .05, .053], [0, .58, .012, .05, .055]], 18), FH, , , , 0],
    [P.loft([[0, -.02, 0, .19, .158], [0, .0, 0, .2, .168], [0, .035, .002, .2, .17], [0, .05, .002, .193, .163]], 28), '#e6dcc4', , , , FABRIC], ...[-1, 1].map(k => limb([.02 * k, .015, .17], [.05 * k, -.11, .2], [[0, .012, .008], [.5, .017, .006], [1, .014, .004]], '#e6dcc4', FABRIC)), [P.ball(.03), '#e6dcc4', [0, .02, .172], , [1.2, .9, .8], FABRIC],
  ];
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * PI * 2; L.push(...xf([...rows(.098, .05, 4, 0, 0), ...laces(.098, .05, 4, 0, 0)], [Math.sin(a) * .2, -.055, Math.cos(a) * .165], E(Math.abs(Math.cos(a)) > .4 && Math.cos(a) > 0 ? -.75 : -.45, a))); }
  for (const k of [-1, 1]) {
    const sh = [k * .2, .36, 0], el = [k * .31, .15, .035], wr = [k * .125, .11, .325];
    L.push(limb(sh, el, [[-.12, .03, .04], [0, .062, .066], [.3, .07, .074], [.75, .066, .07], [1.05, .05, .052]], GR, FABRIC, (w, y) => 1 + .035 * Math.sin(y * 75 + Math.sin(w) * 2.5)), limb(el, wr, [[-.1, .045, .048], [.1, .056, .058], [.5, .046, .048], [1, .031, .034]], GR, FABRIC, (w, y) => 1 + .02 * Math.sin(y * 90)),
      ...[-.9, -.45, 0, .45, .9].map(a => { const q = new T.Quaternion().setFromUnitVectors(UP, new T.Vector3(wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]).normalize()); return xf([[P.sculpt(8, 6, (x, y, z) => [x * .0105, y * .1, z * .006]), G, , , , SG]], [el[0] * .42 + wr[0] * .58 + k * .012, el[1] * .42 + wr[1] * .58 + .01, el[2] * .42 + wr[2] * .58], q.multiply(new T.Quaternion().setFromAxisAngle(UP, k * 1.2 + a)))[0]; }).map((e, i) => { const a = k * 1.2 + [-.9, -.45, 0, .45, .9][i], d = new T.Vector3(Math.sin(a), 0, Math.cos(a)).applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, new T.Vector3(wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]).normalize())).multiplyScalar(.046); e[0].translate(d.x, d.y, d.z); return e; }),
      ...xf([[P.sculpt(14, 8, (x, y, z) => [x * .046, y * .05, Math.abs(z) * .02]), G, , , , SG]], [el[0] + k * .03, el[1], el[2] - .02], E(0, k * 1.9)),
      // 手。たづなをにぎる
      ...xf(hand(FH, 0).filter(Boolean), wr, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(-k * .25, -.35, .9).normalize()).multiply(new T.Quaternion().setFromAxisAngle(UP, k > 0 ? PI * .95 : .05)), 1.02),
      // そで
      ...xf([...rows(.108, .046, 5, .02, 0), ...laces(.108, .046, 5, .02, 0, 8), [P.loft([[0, .05, -.012, .088, .006], [0, .035, 0, .1, .012], [0, .015, .003, .1, .01]], 16), G, , , , SG]], [k * .268, .36, 0], E(-.3, k * PI / 2)));
  }
  // 大小の刀
  for (const [x, y, l, b] of [[-.235, -.0, .68, .1], [-.2, .035, .42, .02]]) L.push(limb([x, y - .03, .1], [x - .06, y - .12 - b, .1 - l], [[0, .014, .022], [.5, .0145, .0225], [.97, .013, .02], [1, .008, .012]], '#15100f', PLATE), [P.cyl(.036, .036, .008, 18), '#3b2f22', [x + .003, y - .026, .112], [PI / 2 - .15, 0, 0], , PLATE], limb([x, y - .025, .115], [x + .03, y + .01, .115 + l * .27], [[0, .012, .017], [.5, .0125, .0175], [1, .0115, .016]], '#2a2320', FABRIC, (w, y) => 1 + .07 * Math.sin(y * 260)), [P.ball(.016), G2, [x + .03, y + .01, .12 + l * .27], , [.8, 1.1, .5], SG]);
  return fern ? [...fernChest(), ...dark(L.slice(1))] : L;
};
// 家康の頭。顔とひも、いつものかぶと、シダの葉のかぶとの3つに分けて返す
export const lordHead = () => {
  const cut = (g, f) => { const p = g.attributes.position, ix = []; for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map(j => g.index.getX(i + j)); if (t.every(j => f(p.getX(j), p.getY(j), p.getZ(j)))) ix.push(...t); } g.setIndex(ix); return g; };
  const inv = (g, u) => { if (!u) return g; const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } const n = g.attributes.normal; for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; return g; };
  const bowl = (r, lo) => P.sculpt(40, 26, (x, y, z) => { const Y = Math.max(y, lo); return [x * .1155 * r * (y < lo ? .98 : 1), (Y > 0 ? Math.pow(Y, .88) : Y) * .118 * r, z * (z > 0 ? .139 : .152) * r]; });
  // しころ。段ごとに重ね、ひもでつなぐ
  const neck = (c1, c2, inside, K, lace) => [
    ...[1, 0].map(u => Array.from({ length: 5 }, (_, i) => [inv(cut(P.cyl(1, 1.06, 1, 44, true), (x, y, z) => z < .5 - i * .06), u), u ? inside : i % 2 ? c1 : c2, [0, .18 - i * .031, -.012 - i * .006], [.1, 0, 0], [.1205 + i * .0125 - u * .002, .038, .146 + i * .0115 - u * .002], u ? FABRIC : K])).flat(),
    ...Array.from({ length: 4 }, (_, i) => Array.from({ length: 17 }, (_, j) => { const a = PI * .36 + j / 16 * PI * 1.28; return [P.box(.005, .016, .004), lace, [Math.sin(a) * (.1275 + i * .0128), .165 - i * .031 - Math.cos(a) * .012, -.012 - i * .006 + Math.cos(a) * (.154 + i * .0118)], [0, a, 0], , FABRIC]; })).flat()];
  const brim = (c, K) => [P.sculpt(36, 8, (x, y, z) => { const q = Math.max(0, z); return [x * .122, y * .006 - .012 * q * q - .02 * x * x, z > 0 ? q ** .7 * .05 + .116 * Math.sqrt(1 - x * x * .93) : z * .02 + .1 * Math.sqrt(1 - x * x * .93)]; }), c, [0, .207, -.002], , , K];
  const wing = (k, c, K) => [P.sculpt(14, 9, (x, y, z) => [x * .006, y * .036 * (1 + z * .2), z * .032]), c, [k * .131, .186, .058], [0, k * .75, 0], , K];
  const gold = [
    // 頭形（ずなり）のかぶと。一枚板をかぶせた形で、飾りは付けない
    [bowl(1, -.1), G, [0, .203, -.002], , , SG], [cut(bowl(1.022, -.05), (x, y, z) => Math.abs(x) < .04 && z > -.13), G, [0, .203, -.002], , , SG],
    brim(G, SG),
    [P.loft([[0, .203, -.002, .1185, .1415], [0, .21, -.002, .1195, .1425], [0, .217, -.002, .117, .14]], 40), G2, , , , SG],
    ...neck(G, '#d69d37', '#4a3518', SG, BK), wing(-1, G, SG), wing(1, G, SG),
  ];
  // 大黒頭巾（だいこくずきん）の形の黒いかぶとに、金のシダの葉
  const U = '#1b1a1d', leaf = [];
  for (const k of [-1, 1]) {
    const at = t => [k * (.012 + .2 * t - .035 * t * t), .03 + .25 * t - .07 * t * t, .012 * Math.sin(t * 3) - .03 * t * t], n = 11;
    leaf.push([P.loft(Array.from({ length: 9 }, (_, i) => [...at(i / 8), .0055 * (1 - i / 11), .005]), 8), G, , , , SG]);
    for (let i = 0; i <= n; i++) { const t = .1 + i / n * .9, p = at(t), d = at(Math.min(1.05, t + .04)), o = at(t - .04), ang = Math.atan2(d[0] - o[0], d[1] - o[1]), L = .078 * Math.sin(Math.min(1, .3 + t * .9) * PI * .86) ** .7 + .016;
      for (const q of i === n ? [0] : [-1, 1]) leaf.push([P.sculpt(8, 6, (x, y, z) => [x * .0125 * (1 - y * .45) * (1 + .12 * Math.cos(y * 9)), (y + 1) * .5 * L, z * .0035 + Math.abs(x) * .003]), q > 0 ? G : '#d09a36', p, [-.1, 0, -(ang + q * 1.02)], , SG]); }
  }
  const fern = [
    [P.sculpt(44, 30, (x, y, z) => { const a = Math.atan2(x, z), Y = Math.max(y, -.1), puff = 1 + .17 * Math.exp(-(((Y - .5) / .3) ** 2)) + .016 * Math.cos(a * 12) * sm(.15, .5, Y) * sm(1, .7, Y); return [x * .1165 * puff, (Y > 0 ? .135 * Math.pow(Y, .82) : Y * .118) , z * (z > 0 ? .139 : .154) * puff]; }), U, [0, .203, -.002], , , PLATE],
    brim(U, PLATE), [P.loft([[0, .203, -.002, .1185, .1415], [0, .212, -.002, .1205, .1435], [0, .221, -.002, .118, .141]], 40), G2, , , , SG],
    ...neck(U, '#232126', '#14100f', PLATE, '#2c3f63'), wing(-1, U, PLATE), wing(1, U, PLATE),
    ...xf(leaf, [0, .225, .158], new T.Quaternion()), [P.sculpt(16, 12, (x, y, z) => [x * .024, y * .027, z * .012]), G, [0, .25, .156], , , SG], [P.cyl(.012, .012, .006, 16), '#a33022', [0, .25, .168], [PI / 2, 0, 0], , FABRIC],
  ];
  const cords = [-1, 1].flatMap(k => [
      // かぶとのひも
      [P.loft([[k * .104, .2, .03, .006, .006], [k * .103, .1, .04, .006, .006], [k * .078, .03, .07, .0058, .0058], [k * .03, -.004, .1, .0058, .0058], [0, -.008, .108, .006, .006]], 8), '#e0d8c6', , , , FABRIC], [P.loft([[0, -.01, .108, .006, .006], [k * .022, -.005, .118, .011, .006], [k * .034, -.018, .12, .011, .006], [0, -.014, .112, .005, .005]], 8), '#e0d8c6', , , , FABRIC], [P.loft([[0, -.012, .11, .006, .006], [k * .016, -.045, .118, .006, .006], [k * .018, -.075, .12, .008, .008]], 7), '#e0d8c6', , , , FABRIC]]);
  return { face: [...headParts(FAIR, false, true), ...cords], gold, fern };
};
export const lordLegs = (fern = false) => (fern ? dark : l => l)([-1, 1].flatMap(k => {
  const hp = [k * .13, 1.55, -.02], kn = [k * .36, 1.42, .3], an = [k * .4, .98, .25];
  return [limb(hp, kn, [[-.1, .1, .1], [.15, .125, .12], [.6, .118, .11], [1, .085, .085], [1.08, .05, .05]], GR, FABRIC, (w, y) => 1 + .03 * Math.sin(y * 60 + Math.sin(w) * 3)),
    ...Array.from({ length: 4 }, (_, i) => limb([hp[0] + (kn[0] - hp[0]) * (.34 + i * .17) + k * .012, hp[1] + (kn[1] - hp[1]) * (.34 + i * .17) + .018, hp[2] + (kn[2] - hp[2]) * (.34 + i * .17)], [hp[0] + (kn[0] - hp[0]) * (.53 + i * .17) + k * .014, hp[1] + (kn[1] - hp[1]) * (.53 + i * .17) + .016, hp[2] + (kn[2] - hp[2]) * (.53 + i * .17)], [[0, .112 - i * .006, .103 - i * .005], [.9, .117 - i * .006, .108 - i * .005], [1, .112 - i * .006, .102 - i * .005]], i % 2 ? G : '#d69d37', SG, undefined, 20)),
    limb(kn, an, [[0, .07, .075], [.3, .074, .08], [.8, .052, .057], [1.05, .046, .05]], GR, FABRIC), limb([k * .368, 1.37, .306], [k * .4, 1.0, .262], [[0, .06, .066], [.1, .077, .085], [.35, .079, .087], [.8, .058, .063], [1, .056, .06]], G, SG, (w) => 1 + .012 * Math.cos(w * 14), 30), [P.ball(.082, 16, 12), G, [k * .366, 1.41, .322], , [1, .95, .75], SG],
    ...xf([...foot('#3a3a36', 0)], [k * .402, .925, .25], new T.Quaternion(), 1.05)];
}));
// まげ。後ろでひもをかけ、茶せんのように立てる
export const mage = () => [[P.loft([[0, .1, -.1, .034, .02], [0, .135, -.108, .019, .018], [0, .158, -.116, .013, .013], [0, .185, -.128, .016, .017], [0, .215, -.15, .025, .023], [0, .226, -.165, .018, .015]], 9), '#17110f', , , , HAIR], [P.cyl(.0165, .0175, .018, 9), '#c8b68c', [0, .152, -.114], [-.3, 0, 0], , FABRIC]].map(a => [a[0], a[1], [(a[2] || [0, 0, 0])[0], (a[2] || [0, 0, 0])[1] + .15, (a[2] || [0, 0, 0])[2]], a[3], a[4], a[5]]);

// 金の扇の馬印
export const fan = (disc) => {
  const n = 22, A = 1.12, R = .78, r0 = .16, pos = [], idx = [];
  for (let s = 0; s < 2; s++) for (let i = 0; i <= n; i++) { const a = -A + i / n * A * 2, z = (i % 2 ? .016 : -.016) + (s ? -.004 : .004); for (const q of [r0, R]) pos.push(Math.sin(a) * q, Math.cos(a) * q, z); }
  for (let i = 0; i < n; i++) { const a = i * 2, b = a + (n + 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  const Y = 2.75, L = [[g, G, [0, Y, 0], , , SG], [P.cyl(.02, .024, Y + .1, 8), BK, [0, (Y + .1) / 2, -.02], , , PLATE], [P.ball(.035, 10, 8), G2, [0, Y + .03, 0], , , SG]];
  for (let i = 0; i < 7; i++) { const a = -A + i / 6 * A * 2; L.push([P.box(.014, r0 + .12, .01), '#3a2a1c', [Math.sin(a) * .11, Y + Math.cos(a) * .11, 0], [0, 0, -a], , WOOD]); }
  if (disc) for (const k of [-1, 1]) L.push([P.cyl(.17, .17, .006, 28), '#b3261e', [0, Y + .48, k * .024], [PI / 2, 0, 0], , FABRIC]);
  return L;
};
// 家康とは別人の、ひとりだけの人（家来や従者）に使う
export const plain = (list, cloth) => list.map(a => a[5] === FACE ? [a[0], a[1], a[2], a[3], a[4], 9.2] : a[5] === CLOTH ? [a[0], cloth, a[2], a[3], a[4], FABRIC] : a);
const Q0 = new T.Quaternion(), RX = (x, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
// 馬印を持つ従者。胴・足2本
export const bearer = (disc) => {
  const C = '#5a3b34', arms = [-1, 1].flatMap(k => { const up = RX(k > 0 ? -.75 : -.35, 0, k > 0 ? -.35 : .45), sh = new T.Vector3(k * .168, .375, 0), el = new T.Vector3(0, -.29, 0).applyQuaternion(up).add(sh); return [...xf(footArm(), sh.toArray(), up), ...xf(footFore(), el.toArray(), up.clone().multiply(RX(k > 0 ? -1.35 : -1.45)))]; });
  return { top: plain([...xf([...footDo(), ...arms, ...xf([...headParts(), ...jingasa()], [0, .472, .004], Q0, .88)], [0, .825, 0], Q0), ...xf(fan(disc), [.02, .12, .33], Q0)], C),
    leg: k => plain([...xf(thigh(), [0, 0, 0], RX(-.06)), ...xf(footShin(), [0, -.415, .02], RX(.08))], '#3a3431') };
};
// 三つ葉葵。1560年から旗に使ったと伝わる。白い旗に描く
export const aoiFlag = () => {
  const c = document.createElement('canvas'); c.width = 96; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e9e2d2'; x.fillRect(0, 0, 96, 256);
  x.fillStyle = '#d8cfbb'; for (let i = 0; i < 256; i += 5) x.fillRect(0, i, 96, 1); x.fillStyle = '#26221f'; x.fillRect(0, 196, 96, 9); x.fillRect(0, 214, 96, 9);
  x.translate(48, 88); x.strokeStyle = '#26221f'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 38, 0, 7); x.stroke();
  for (let i = 0; i < 3; i++) { x.save(); x.rotate(i * Math.PI * 2 / 3); x.translate(0, -19); x.fillStyle = '#26221f'; x.beginPath(); x.moveTo(0, 16); x.bezierCurveTo(-9, 12, -19, 4, -17, -5); x.bezierCurveTo(-15, -13, -5, -14, 0, -6); x.bezierCurveTo(5, -14, 15, -13, 17, -5); x.bezierCurveTo(19, 4, 9, 12, 0, 16); x.fill();
    x.strokeStyle = '#e9e2d2'; x.lineWidth = 1.1; for (const k of [-12, -6, 0, 6, 12]) { x.beginPath(); x.moveTo(0, -4); x.quadraticCurveTo(k * .7, 0, k * .75, 9 - Math.abs(k) * .55); x.stroke(); } x.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
};
