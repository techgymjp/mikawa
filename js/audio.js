// 音はすべて読み込み時に計算で作る（音声ファイルの通信なし）。
// 念仏・お経・鐘の音は使わない。
const SR = 24000;
const bufs = {};
let ctx, master, frogGain, muted = false;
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
      if (bufs.frogs) { const s = ctx.createBufferSource(); s.buffer = bufs.frogs; s.loop = true; s.connect(frogGain); s.start(); }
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
export function frogs(v) { if (ctx) frogGain.gain.setTargetAtTime(v, ctx.currentTime, .05); }
export function setMuted(m) { muted = m; if (ctx) master.gain.value = m ? 0 : .8; }
export function sleep(on) { if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); }
