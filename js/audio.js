// 音はすべて読み込み時に計算で作る（音声ファイルの通信なし）。
// 念仏は、門徒の声として曲に重ねる。技や攻撃の音には使わない。
const SR = 24000;
const bufs = {};
let ctx, master, frogGain, windGain, musicGain, chantGain, song, songName, chantSrc, muted = false, ambient = 'frogs';
const rnd = (a, b) => a + Math.random() * (b - a);

function make(sec, fn) {
  const b = new AudioBuffer({ length: Math.ceil(sec * SR), sampleRate: SR, numberOfChannels: 1 });
  fn(b.getChannelData(0));
  return b;
}
// 雑音に、簡単な低音・高音フィルターをかけて足す
function noise(d, at, len, amp, lp, hp, curve = 4) {
  let a = 0, b = 0; const s = at * SR | 0, n = len * SR | 0;
  for (let i = 0; i < n && s + i < d.length; i++) {
    const w = Math.random() * 2 - 1, t = i / n;
    a += (w - a) * lp; b += (a - b) * hp;
    d[s + i] += (a - b) * amp * Math.min(1, i / 60) * Math.exp(-t * curve);
  }
}
function tone(d, at, len, f0, f1, amp, curve = 5, harm = 0) {
  let p = 0; const s = at * SR | 0, n = len * SR | 0;
  for (let i = 0; i < n && s + i < d.length; i++) {
    const t = i / n; p += 2 * Math.PI * (f0 + (f1 - f0) * t) / SR;
    d[s + i] += (Math.sin(p) + harm * Math.sin(p * 2)) * amp * Math.min(1, i / 80) * Math.exp(-t * curve) * Math.min(1, (n - i) / 80);
  }
}
function pluck(d, at, f, amp, len = .7) { // 三味線ふう
  const N = SR / f | 0, r = new Float32Array(N), s = at * SR | 0;
  for (let i = 0; i < N; i++) r[i] = Math.random() * 2 - 1;
  for (let i = 0; i < len * SR && s + i < d.length; i++) {
    const k = i % N, v = r[k]; r[k] = (v + r[(k + 1) % N]) * .497; d[s + i] += v * amp;
  }
}
function croak(d, at, f, amp) {
  const n = .34 * SR | 0, s = at * SR | 0;
  for (let i = 0; i < n && s + i < d.length; i++) {
    const t = i / SR, pulse = Math.max(0, Math.sin(2 * Math.PI * 21 * t)) ** 2;
    const env = Math.sin(Math.PI * i / n);
    d[s + i] += (Math.sin(2 * Math.PI * f * t) + .5 * Math.sin(2 * Math.PI * f * 2.02 * t)) * pulse * env * amp;
  }
}
const recipes = {
  step0: () => make(.24, d => { for (let i = 0; i < 9; i++) noise(d, rnd(0, .06), .14, .55, .4, .08); tone(d, 0, .1, 95, 55, .25); }),
  step1: () => make(.24, d => { for (let i = 0; i < 9; i++) noise(d, rnd(0, .06), .15, .5, .3, .05); tone(d, 0, .1, 80, 50, .25); }),
  frogs: () => make(5, d => { for (let i = 0; i < 15; i++) croak(d, rnd(0, 4.6), [520, 610, 700, 860, 340][i % 5] * rnd(.97, 1.03), rnd(.05, .16)); }),
  cue: () => make(.7, d => { // よろいの鳴る音と馬の鼻息
    for (const [t, a] of [[0, 1], [.07, .7], [.15, .85], [.24, .5]]) for (const f of [2150, 3270, 4630, 6100]) tone(d, t, .22, f * rnd(.98, 1.02), f, .1 * a, 7);
    noise(d, .02, .35, .5, .25, .04, 2.5);
  }),
  birds: () => make(.8, d => { for (let i = 0; i < 9; i++) tone(d, i * .07 + rnd(0, .03), .07, rnd(3600, 4600), rnd(5000, 5900), .1, 2); for (let i = 0; i < 8; i++) noise(d, .05 + i * .055, .05, .25, .5, .2); }),
  turn: () => make(.5, d => { tone(d, 0, .45, 130, 62, .75, 5, .3); noise(d, 0, .08, .5, .3, .05); }),
  oops: () => make(.32, d => { tone(d, 0, .12, 560, 690, .22, 2, .3); tone(d, .14, .15, 470, 330, .22, 2, .3); }),
  throw: () => make(.3, d => { noise(d, 0, .28, .7, .22, .06, 2); }),
  splat: () => make(.5, d => { noise(d, 0, .28, 1.6, .18, .02, 5); tone(d, 0, .2, 230, 60, .6, 4); for (let i = 0; i < 6; i++) tone(d, .08 + i * .045, .05, rnd(250, 500), rnd(600, 900), .13, 3); }),
  miss: () => make(.4, d => { noise(d, 0, .25, .7, .12, .02, 5); }),
  neigh: () => make(1, d => { let p = 0; for (let i = 0; i < .9 * SR; i++) { const t = i / SR; p += 2 * Math.PI * (980 - 480 * t + 90 * Math.sin(2 * Math.PI * 13 * t)) / SR; d[i] += (Math.sin(p) + .5 * Math.sin(2 * p) + .3 * Math.sin(3 * p)) * .16 * Math.sin(Math.PI * Math.min(1, t / .9)); } }),
  gallop: () => make(2.4, d => { for (let i = 0; i < 7; i++) for (const o of [0, .09, .17]) { const a = .8 * (1 - i / 8); tone(d, i * .32 + o, .1, 150, 60, a, 5); noise(d, i * .32 + o, .07, a * .6, .2, .03); } }),
  start: () => make(.9, d => { for (const [t, a] of [[0, .6], [.2, .6], [.4, 1]]) { tone(d, t, .4, 120, 65, .7 * a, 5, .2); noise(d, t, .04, .5 * a, .3, .05); } }),
  win: () => make(2.2, d => { [392, 440, 523, 587, 784, 587, 784].forEach((f, i) => pluck(d, [0, .15, .3, .45, .6, .85, 1][i], f, .42, .9)); tone(d, 1, .5, 120, 60, .7, 5); }),
  lose: () => make(1.6, d => { [440, 392, 330, 294].forEach((f, i) => pluck(d, i * .24, f, .4, .8)); }),
  tap: () => make(.1, d => { tone(d, 0, .08, 700, 500, .3, 5); }),
};

// ---- 曲。都節の音階（レ・ミ♭・ソ・ラ・シ♭）で作る ----
const hz = n => 440 * 2 ** ((n - 69) / 12);
// 余韻を頭へ折り返して、つなぎ目をなくす
function loop(sec, fn) { return make(sec, d => { const x = new Float32Array(d.length + 3 * SR); fn(x); let pk = 0; for (let i = 0; i < x.length; i++) d[i % d.length] += x[i]; for (const v of d) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= .8 / pk; }); }
function taiko(d, at, a, f = 62) { tone(d, at, .7, f * 1.7, f * .8, a, 5, .15); noise(d, at, .05, a * .6, .2, .03, 4); }
function rim(d, at, a) { tone(d, at, .06, 1250, 1100, a * .5, 5, .4); noise(d, at, .03, a, .6, .2, 5); }
function koto(d, at, n, a, len = 1.8) { pluck(d, at, hz(n), a * .5, len); pluck(d, at + .004, hz(n) * 1.002, a * .35, len); }
function fue(d, at, len, n, a, from = n) { // 篠笛。息の音と、ゆれ
  let p = 0, b = 0; const s = at * SR | 0, m = len * SR | 0;
  for (let i = 0; i < m && s + i < d.length; i++) {
    const t = i / SR, g = Math.min(1, t / .12), f = hz(from + (n - from) * g) * (1 + .009 * Math.sin(2 * Math.PI * 5.2 * t) * Math.min(1, t * 1.4)), e = Math.min(1, t / .08) * Math.min(1, (len - t) / .25);
    p += 2 * Math.PI * f / SR; b += ((Math.random() * 2 - 1) - b) * .5; d[s + i] += (Math.sin(p) + .22 * Math.sin(2 * p) + .07 * Math.sin(3 * p) + b * .13) * a * e;
  }
}
// 大勢が低い声で「な・む・あ・み・だ・ぶ」と唱える
function chantLoop(d) {
  const V = { n: [250, 1100, 2300, .35], a: [730, 1150, 2500, 1], u: [330, 1150, 2300, .75], i: [300, 2100, 2800, .7], m: [240, 950, 2200, .35] };
  const RR = [90, 120, 190].map(b => Math.exp(-Math.PI * b / SR)), say = [['n', 'a'], ['m', 'u'], ['a', 'a'], ['m', 'i'], ['d', 'a'], ['b', 'u']], beat = .72, reps = 2;
  for (let v = 0; v < (navigator.maxTouchPoints > 1 ? 5 : 8); v++) {
    const f0 = [98, 98, 110, 98, 73.4, 98, 130.8, 98][v] * rnd(.985, 1.015), lag = rnd(0, .09), z = [[0, 0], [0, 0], [0, 0]]; let ph = 0, x1 = 0; const F = [500, 1100, 2400], A = { v: 0 };
    for (let i = 0; i < d.length; i++) {
      const t = i / SR - lag; if (t < 0 || t > beat * 6 * reps + .2) continue;
      const k = Math.min(6 * reps - 1, t / beat | 0), u = t / beat - k, [c, w] = say[k % 6], stop = c === 'd' || c === 'b', tg = u < .14 && c !== w ? V[stop ? w : c] : V[w];
      const amp = (stop && u < .07 ? .03 : tg[3]) * (k % 6 === 5 ? Math.max(0, 1 - u * .8) : 1); A.v += (amp - A.v) * .002; for (let q = 0; q < 3; q++) F[q] += (tg[q] - F[q]) * .0016;
      const f = f0 * (k % 6 === 4 ? 1.122 : 1) * (1 + .007 * Math.sin(t * 31 + v)); ph += f / SR; if (ph > 1) ph--; const src = (ph < .55 ? Math.sin(Math.PI * ph / .55) ** 2 : 0) + rnd(-.03, .03), ex = src - x1; x1 = src;
      let o = 0; for (let q = 0; q < 3; q++) { const R = RR[q], y = ex + 2 * R * Math.cos(2 * Math.PI * F[q] / SR) * z[q][0] - R * R * z[q][1]; z[q][1] = z[q][0]; z[q][0] = y; o += y * [1, .6, .3][q]; }
      d[i] += o * A.v * .1;
    }
  }
  for (let e = 0; e < 3; e++) { const D = [.083, .131, .197][e] * SR | 0; for (let i = d.length - 1; i >= D; i--) d[i] += d[i - D] * .28; }
}
Object.assign(recipes, {
  bell: () => make(3, d => { for (const [f, a, c] of [[196, .5, 3], [392.5, .3, 4], [523, .28, 4.5], [781, .2, 6], [1180, .12, 8], [1620, .08, 10]]) tone(d, 0, 2.9, f, f, a, c); noise(d, 0, .05, .7, .4, .1); }),
  gun: () => make(1.3, d => { noise(d, 0, .09, 2.2, .8, .02, 3); noise(d, .01, 1.2, 1.1, .1, .004, 6); tone(d, 0, .25, 130, 40, .8, 5); }),
  arrow: () => make(.35, d => { noise(d, 0, .22, .5, .6, .35, 2); tone(d, .2, .1, 190, 120, .6, 5); noise(d, .2, .05, .7, .3, .05); }),
  fall: () => make(.5, d => { tone(d, .05, .3, 95, 48, .7, 5); noise(d, .04, .3, .8, .14, .02, 5); }),
  clash: () => make(.3, d => { for (const f of [1730, 2610, 3890, 5230]) tone(d, 0, .22, f * rnd(.96, 1.04), f, .12, 7); tone(d, 0, .07, 420, 260, .5, 5); noise(d, 0, .05, .7, .5, .15); }),
  // 大勢の「わあっ」という声
  yell: () => make(1.5, d => { for (let v = 0; v < 9; v++) { const f = rnd(150, 290), a = rnd(0, .15); let p = 0; const z = [[0, 0], [0, 0]]; for (let i = 0; i < 1.3 * SR; i++) { const t = i / SR, env = Math.min(1, t / .15) * Math.max(0, 1 - t / 1.3); p += f * (1 + .12 * Math.sin(t * 3) + .01 * Math.sin(t * 40 + v)) / SR; if (p > 1) p--; const x = (p < .4 ? Math.sin(Math.PI * p / .4) : 0) - .25 + rnd(-.15, .15); let o = 0; for (let q = 0; q < 2; q++) { const R = .978, y = x + 2 * R * Math.cos(2 * Math.PI * [780, 1250][q] / SR) * z[q][0] - R * R * z[q][1]; z[q][1] = z[q][0]; z[q][0] = y; o += y; } const j = (a * SR | 0) + i; if (j < d.length) d[j] += o * env * .0045; } } }),
  wind: () => make(6, d => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length * 2 * Math.PI, k = .018 + .014 * Math.sin(t) + .008 * Math.sin(3 * t + 1); a += (Math.random() * 2 - 1 - a) * k; b += (a - b) * .2; d[i] = b * (1.5 + .8 * Math.sin(2 * t)); } }),
  title: () => loop(20, d => { [[0, 50], [1, 57], [1.5, 62], [2, 63], [3, 62], [4, 58], [5, 57], [6, 55], [6.5, 57], [8, 50], [9, 58], [9.5, 62], [10, 67], [11, 69], [12, 67], [12.5, 63], [13, 62], [14, 58], [15, 57], [16, 45], [17, 55], [18, 57], [18.5, 58], [19, 57]].forEach(([t, n]) => koto(d, t, n + 12, .6, 2.4)); fue(d, 8, 3.6, 81, .09, 79); fue(d, 11.8, 3.5, 74, .09, 75); for (const t of [0, 8, 16]) taiko(d, t, .5); }),
  // 忍び足：低い太鼓と三味線の刻み、ときどき笛
  sneak: () => { const b = 60 / 92; return loop(b * 32, d => { for (let i = 0; i < 32; i++) { const t = i * b; if (i % 4 === 0) taiko(d, t, .85); if (i % 4 === 2) taiko(d, t + b / 2, .4, 74); if (i % 8 === 7) { rim(d, t, .25); rim(d, t + b / 2, .35); } const n = [50, 50, 51, 50, 57, 55, 51, 50][i % 8] + (i >= 16 && i < 24 ? 5 : 0); koto(d, t, n, .42, .55); if (i % 2) koto(d, t + b / 2, n + 12, .2, .35); } fue(d, b * 4, b * 3.5, 74, .12, 75); fue(d, b * 12, b * 1.8, 75, .12); fue(d, b * 14, b * 2, 69, .12, 70); fue(d, b * 20, b * 3.5, 79, .11, 77); fue(d, b * 28, b * 1.6, 75, .12); fue(d, b * 29.7, b * 2.2, 74, .12, 75); }); },
  // 戦：速い太鼓の掛け合い
  battle: () => { const b = 60 / 126; return loop(b * 32, d => { for (let i = 0; i < 32; i++) { const t = i * b; taiko(d, t, i % 4 ? .5 : 1, i % 4 === 2 ? 74 : 60); if (i % 2) { taiko(d, t + b / 2, .42, 80); } if (i % 4 === 3) { rim(d, t + b * .25, .25); rim(d, t + b * .5, .3); rim(d, t + b * .75, .4); } if (i % 8 === 6) taiko(d, t + b * .75, .55, 70); const n = [50, 62, 51, 62, 50, 58, 57, 55][i % 8]; koto(d, t, n, .4, .4); koto(d, t + b / 2, n, .25, .3); } [[0, 3, 74, 75], [3, 1, 75, 75], [4, 3.6, 69, 70], [8, 2, 79, 77], [10, 1, 81, 81], [11, 1, 79, 79], [12, 3.6, 75, 77], [16, 3, 81, 79], [19, 1, 82, 82], [20, 3.6, 79, 81], [24, 1.8, 75, 77], [26, 1.8, 74, 75], [28, 3.5, 69, 70]].forEach(([t, l, n, f]) => fue(d, t * b, l * b, n, .13, f)); }); },
  // 和睦：明るい音階（レ・ミ・ソ・ラ・シ）
  peace: () => loop(20, d => { [[0, 50], [.8, 57], [1.6, 62], [2.4, 64], [3.2, 67], [5, 43], [5.8, 55], [6.6, 62], [7.4, 59], [8.2, 57], [10, 52], [10.8, 59], [11.6, 64], [12.4, 67], [13.2, 69], [15, 45], [15.8, 57], [16.6, 64], [17.4, 62], [18.2, 59]].forEach(([t, n]) => koto(d, t, n + 12, .55, 2.6)); fue(d, 2.5, 4, 74, .1, 71); fue(d, 7, 2.6, 71, .1, 69); fue(d, 12, 3.6, 79, .1, 76); fue(d, 16, 3.4, 74, .1, 76); }),
  chant: () => make(8.9, chantLoop),
});
export async function prepareAudio(progress) {
  const keys = Object.keys(recipes);
  for (let i = 0; i < keys.length; i++) {
    try { bufs[keys[i]] = recipes[keys[i]](); } catch { /* 音が作れない端末でも遊べる */ }
    progress((i + 1) / keys.length);
    await new Promise(r => setTimeout(r));
  }
}
// 最初のタップの中で呼ぶ
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ctx.destination);
      frogGain = ctx.createGain(); frogGain.gain.value = 0; frogGain.connect(master);
      const G = v => { const g = ctx.createGain(); g.gain.value = v; g.connect(master); return g; };
      windGain = G(0); musicGain = G(0); chantGain = G(0);
      for (const [k, g] of [['frogs', frogGain], ['wind', windGain]]) if (bufs[k]) { const s = ctx.createBufferSource(); s.buffer = bufs[k]; s.loop = true; s.connect(g); s.start(); }
      const n = songName; songName = null; if (n) music(n[0], n[1]);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export function play(name, vol = 1, rate = 1) {
  if (!ctx || muted || !bufs[name] || ctx.state !== 'running') return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = bufs[name]; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g); g.connect(master); s.start();
}
// 曲を替える。chant は念仏の声の大きさ
export function music(name, chant = 0) {
  if (songName && songName[0] === name && songName[1] === chant) return; songName = name ? [name, chant] : null; if (!ctx) return;
  const stop = s => { try { s?.stop(ctx.currentTime + .4); } catch { /* 止まっている */ } }; stop(song); stop(chantSrc); song = chantSrc = null;
  const on = (k, g) => { const s = ctx.createBufferSource(); s.buffer = bufs[k]; s.loop = true; s.connect(g); s.start(ctx.currentTime + .05); return s; };
  if (name && bufs[name]) song = on(name, musicGain); if (chant && bufs.chant) chantSrc = on('chant', chantGain);
}
let lv = -1;
// v=0 で曲がぴたりと止まり、まわりの音だけになる
export function level(v) { if (!ctx || v === lv) return; lv = v; const t = ctx.currentTime, k = v ? .12 : .025; musicGain.gain.setTargetAtTime(v * .5, t, k); chantGain.gain.setTargetAtTime(v * (songName?.[1] || 0), t, k); }
export function setAmbient(a) { ambient = a; }
export function frogs(v) { if (!ctx) return; frogGain.gain.setTargetAtTime(ambient === 'frogs' ? v : 0, ctx.currentTime, .05); windGain.gain.setTargetAtTime(ambient === 'wind' ? v * 1.5 : 0, ctx.currentTime, .1); }
export function setMuted(m) { muted = m; if (ctx) master.gain.value = m ? 0 : .8; }
export function sleep(on) { if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); }
