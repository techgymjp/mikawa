import * as T from '../vendor/three.min.js';
import { CFG } from './config.js';
import { Farmers, Lord, mat, merge, P, phone } from './models.js';
import { buildWorld, Birds, Bits } from './world.js';
import * as snd from './audio.js';
import { t, LANGS, nameOf, detect, setLang, lang, store } from './i18n.js';

const $ = id => document.getElementById(id), B = document.body;

// ---- 言葉 ----
$('lang').innerHTML = LANGS.map(l => `<option value="${l}" lang="${l}">${nameOf(l)}</option>`).join('');
setLang(detect()); $('lang').value = lang();
$('lang').onchange = e => { setLang(e.target.value, true); };
$('pc').hidden = phone; // スマホでは PC の操作を出さない

// ---- 描画。スマホは画素数と苗を減らす ----
const gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .5, 260);
buildWorld(scene, phone);
const farmers = new Farmers(scene), lord = new Lord(scene), birds = new Birds(scene), bits = new Bits(scene);
const ball = new T.Mesh(merge([[P.ball(.17, 8, 6), '#5b3a22'], [P.ball(.08, 6, 4), '#7a5233', [.1, .08, 0]]]), mat); ball.visible = false; scene.add(ball);
let W = 1, H = 1;
const colsFor = () => W / H < .85 ? 5 : 8;
function size() { W = innerWidth; H = innerHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); dirty = 2; }
let dirty = 2; addEventListener('resize', size); W = innerWidth; H = innerHeight;

// ---- 状態 ----
const S = { mode: 'title', time: 0, d: CFG.distance, pressed: false, relT: -9, pressT: -9, phase: 'back', pt: 2, hits: 0, zones: 0, shot: false, stepT: 0, zoom: 0, over: 0, thrown: null, photo: false, photoT: 0 };
const rnd = (a, b) => a + Math.random() * (b - a);
const gz = () => S.d * .4 + 3.6;              // 実際の距離を、見ばえのよい距離に縮める
const cue = CFG.cue, backTime = () => rnd(CFG.backMin, CFG.backMax) - cue;
const near = () => S.d <= CFG.throwDistance;

function newRound(mode) {
  Object.assign(S, { mode, d: mode === 'title' ? 52 : CFG.distance, pressed: false, relT: -9, phase: 'back', pt: mode === 'title' ? 1.6 : backTime(), hits: 0, zones: 0, over: 0, thrown: null, photo: false, zoom: 0, stepT: 0 });
  farmers.reset(colsFor()); lord.reset(); birds.land(); ball.visible = false;
  B.className = mode; $('n').textContent = CFG.people; [...$('mud').children].forEach(e => e.className = '');
  hint(mode === 'play' ? 'hold' : ''); $('call').className = ''; farmers.list.forEach(f => f.holdBall = false);
}
let hintKey = '';
function hint(k) { if (k === hintKey) return; hintKey = k; if (k) $('hint').textContent = t(k); $('hint').className = k ? 'on' : ''; }
function call(text) { const e = $('call'); e.textContent = text; e.className = ''; void e.offsetWidth; e.className = 'pop'; }

// ---- 指 ----
const pts = [];
function press() {
  if (S.mode !== 'play' || S.pressed) return;
  S.pressed = true; S.pressT = S.time; S.stepT = 0; if (!near()) hint('');
}
function release() {
  if (!S.pressed) return;
  S.pressed = false; S.relT = S.time;
}
const tp = $('touch'); let pid = null;
tp.addEventListener('pointerdown', e => {
  if (pid !== null || e.button > 0) return; e.preventDefault(); snd.unlock(); pid = e.pointerId; try { tp.setPointerCapture(pid); } catch { /* なくても動く */ }
  pts.length = 0; pts.push([e.clientX, e.clientY, e.timeStamp]); press();
});
tp.addEventListener('pointermove', e => { if (e.pointerId === pid) { pts.push([e.clientX, e.clientY, e.timeStamp]); if (pts.length > 40) pts.shift(); } });
const up = e => {
  if (e.pointerId !== pid) return; pid = null;
  const a = pts.find(p => e.timeStamp - p[2] < 180) || pts[pts.length - 1];
  const dx = e.clientX - a[0], dy = a[1] - e.clientY;
  if (e.type === 'pointerup' && dy > CFG.flickMin && dy > Math.abs(dx) * .6) toss(dx / dy);
  release();
};
tp.addEventListener('pointerup', up); tp.addEventListener('pointercancel', up);
tp.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('touchmove', e => { if (!e.target.closest('.sheet')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (S.mode !== 'play') return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { snd.unlock(); press(); } }
  if (e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) { snd.unlock(); toss(null); release(); } }
});
addEventListener('keyup', e => { if (e.code === 'Space') release(); });
addEventListener('blur', release);
let hidden = false;
document.addEventListener('visibilitychange', () => { hidden = document.hidden; pid = null; release(); snd.sleep(hidden); last = 0; });

// 泥だんごを投げる。slope は、はじいた向き（null はまっすぐ）
function toss(slope) {
  if (S.mode !== 'play' || !near() || S.thrown) return;
  const on = farmers.list.filter(f => f.state === 'on' && f.throwT <= 0).sort((a, b) => a.dz - b.dz).slice(0, 8);
  const f = on[Math.random() * on.length | 0]; if (!f) return;
  f.throwT = CFG.throwMotion; f.holdBall = false;
  // 向きは半分だけ手伝う。まっすぐ投げても、馬が動くので外れることがある
  const aim = slope === null ? lord.g.position.x : slope * 5 * .55 + lord.g.position.x * .5;
  S.thrown = { t: 0, x: f.wx, z: f.wz - .2, aim, h: rnd(-.12, .2) }; snd.play('throw', .8); hint('');
}
function land() {
  const b = S.thrown; S.thrown = null; ball.visible = false;
  const off = b.aim - lord.g.position.x, r = Math.abs(off), y = .28 + (1.58 + .32) * 1.7 + b.h;
  const z = r < CFG.zoneCenter ? 0 : r < CFG.zoneShoulder ? 1 : r < CFG.zoneEdge ? 2 : 3;
  if (z === 3) { snd.play('miss', .8); bits.burst(b.aim, .4, 0, 6); call(t('miss')); return; }
  S.zones += [CFG.ptCenter, CFG.ptShoulder, CFG.ptEdge][z];
  $('mud').children[S.hits].className = 'hit'; S.hits++;
  lord.splat(off, b.h / 1.7); snd.play('splat', 1); bits.burst(b.aim, y, .8, 16); call(t(['center', 'shoulder', 'edge'][z]));
  if (S.hits >= CFG.hitsToWin) {
    S.mode = 'win'; S.over = 0; S.pressed = false; lord.flee = .001; lord.g.position.z = 0; snd.play('neigh', .8); setTimeout(() => snd.play('gallop', .9), 420); hint('');
    return;
  }
  if (S.phase === 'back') S.pt = Math.min(S.pt, CFG.afterHit + Math.random() * .8); // 耐えて、すぐ振り向く（合図は必ずある）
}

// ---- 家康の動き：back → cue → turn → watch → unturn ----
function lordStep(dt) {
  S.pt -= dt;
  if (S.phase === 'turn') lord.turn = Math.min(1, 1 - S.pt / CFG.turn);
  if (S.phase === 'unturn') lord.turn = Math.max(0, S.pt / CFG.turn);
  if (S.pt > 0) return;
  const game = S.mode === 'play';
  switch (S.phase) {
    case 'back': S.phase = 'cue'; S.pt += cue; birds.fly(); farmers.pick(); if (game) { snd.play('cue', 1); snd.play('birds', .8); } break;
    case 'cue': S.phase = 'turn'; S.pt += CFG.turn; if (game) snd.play('turn', .8); break;
    case 'turn': S.phase = 'watch'; S.pt += CFG.watch; lord.turn = 1; S.watchT = 0; S.photoT = .42; if (farmers.failer?.state === 'on') say(farmers.failer, '♪', 1.9, 1.35); for (const f of farmers.list) f.spot = .04 + Math.random() * CFG.spotSpread; break;
    case 'watch': S.phase = 'unturn'; S.pt += CFG.turn; break;
    case 'unturn': S.phase = 'back'; S.pt += backTime(); lord.turn = 0; birds.land(); break;
  }
}
function step(dt) {
  S.time += dt;
  const play = S.mode === 'play', now = S.time;
  if (S.mode === 'title') { // 題名の画面では、お手本が動く
    const go = S.phase === 'back'; if (go !== S.pressed) { S.pressed = go; if (go) S.pressT = now; else S.relT = now; }
    if (S.d < 36) S.d = 52;
  }
  if (play || S.mode === 'title') {
    lordStep(dt);
    let mv = 0, on = 0;
    for (const f of farmers.list) {
      if (f.state !== 'on') continue; on++;
      const walking = S.pressed ? now - S.pressT > f.lag * .35 || f.moving : now - S.relT < f.lag;
      if (f.moving !== walking) { f.moving = walking; if (!walking) f.lag = Math.random() * CFG.stopLagMax; }
      if (walking) mv++;
      f.holdBall = near() && walking && play;
    }
    if (mv && !near()) S.d = Math.max(CFG.throwDistance, S.d - CFG.speed * dt * mv / on);
    if (play) {
      if (S.phase === 'watch') {
        S.watchT += dt;
        for (const f of farmers.list) if (f.state === 'on' && (f.moving || f.throwT > 0) && S.watchT > f.spot) caught(f);
        if (S.photoT > 0 && (S.photoT -= dt) <= 0) S.shot = true;
      }
      if (mv && !near()) { S.stepT -= dt; if (S.stepT <= 0) { S.stepT += .3; S.foot = !S.foot; snd.play(S.foot ? 'step0' : 'step1', .35 + .5 * mv / 30, rnd(.94, 1.06)); } }
      snd.frogs(mv ? .05 : .6);
      if (near() && !B.classList.contains('throw')) { B.classList.add('throw'); hint('flick'); }
      const left = farmers.alive; if (left === 0) { S.mode = 'lose'; S.over = 0; S.pressed = false; snd.play('lose', .9); call(''); hint('lose'); }
    }
    // 投げる場面では、馬が左右に少し歩く。題名の画面では止める
    const tx = near() && play ? Math.sin(now * .9) * CFG.sway : 0; lord.walkAmt = near() ? .22 : .05;
    lord.g.position.x += (tx - lord.g.position.x) * Math.min(1, dt * 3);
  }
  if (S.thrown) { const b = S.thrown; b.t += dt / CFG.ballFlight; if (b.t >= 1) land(); else { const k = b.t; ball.visible = true; const y1 = .28 + 1.9 * 1.7 + b.h; ball.position.set(b.x + (b.aim - b.x) * k, 1.5 + (y1 - 1.5) * k + Math.sin(k * Math.PI) * 1.5, b.z * (1 - k) + .5 * k); ball.rotation.x += dt * 12; } }
  if (S.mode === 'win') {
    const o = S.over; S.over += dt; if (o < .6 && S.over >= .6) { call(''); hint('win'); snd.play('win', .9); }
    if (S.over > .5 && Math.random() < dt * 14) bits.burst(lord.g.position.x, .4, lord.g.position.z + 1.5, 3, '#c9ab78', 2.2, 1.6);
    if (S.over > 3.3) finish(true);
  }
  if (S.mode === 'lose') { S.over += dt; lordStep(dt * .2); if (S.over > 2.6) finish(false); }
}
function caught(f) {
  f.state = 'bow'; f.exit = 0; f.moving = false; f.throwT = 0; f.holdBall = false; snd.play('oops', .5, rnd(.85, 1.25)); say(f, t('bow'), 1.25);
  $('n').textContent = farmers.alive; const e = $('n').parentNode; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump');
}

// ---- ふきだし（最大5つ） ----
const pool = Array.from({ length: 5 }, () => { const e = document.createElement('b'); $('bubbles').append(e); return { e, t: 0 }; }), pv = new T.Vector3();
function say(f, text, sec, y = 1.75) { const b = pool.find(p => p.t <= 0); if (!b) return; b.f = f; b.t = sec; b.y = y; b.e.textContent = text; b.w = b.e.offsetWidth; }
function bubbles(dt) {
  for (const b of pool) {
    if (b.t <= 0) continue; b.t -= dt;
    if (b.t <= 0) { b.e.style.visibility = 'hidden'; continue; }
    pv.set(b.f.wx, b.y, b.f.wz).project(cam);
    const x = Math.max(4, Math.min(W - b.w - 4, (pv.x + 1) / 2 * W - b.w / 2)), y = (1 - pv.y) / 2 * H - 34;
    b.e.style.transform = `translate(${x | 0}px,${y | 0}px)`; b.e.style.visibility = 'visible';
  }
}

// ---- カメラ ----
const look = new T.Vector3();
function camera(dt, snap) {
  const frozen = S.phase === 'watch' || S.phase === 'turn';
  S.zoom += ((frozen ? 1 : 0) - S.zoom) * (snap ? 1 : Math.min(1, dt * 5));
  const wide = W / H > .85, z = gz(), k = S.zoom, back = z + farmers.depth;
  cam.fov = wide ? 40 : 50;
  cam.position.set(0, (wide ? 5.6 : 7.1) - k * .5, back + (wide ? 7.2 : 8.2) - k * .9);
  const far = S.d / CFG.distance; // 近づくほど、少し上を見る
  look.set(0, (wide ? 1.2 : .7) + (1 - far) * 1.0 + (S.mode === 'title' ? wide ? 1.9 : 2.3 : 0), z - 2.5); cam.lookAt(look); cam.updateProjectionMatrix();
}

// ---- 結果 ----
function photo() { // 家康の頭から下を、縦長に切り取る
  const c = $('photo'), g = gl.domElement, x = c.getContext('2d'), w = Math.min(g.width, g.height * .8), h = w * 1.25;
  pv.set(lord.g.position.x, 6, 0).project(cam);
  x.drawImage(g, (g.width - w) / 2, Math.max(0, Math.min(g.height - h, (1 - pv.y) / 2 * g.height - h * .06)), w, h, 0, 0, c.width, c.height); S.photo = true;
}
let res = null;
function finish(won) {
  const n = farmers.alive, score = won ? n * CFG.ptPerson + S.zones : 0, best = Math.max(score, +store.get('mikawa.best') || 0);
  store.set('mikawa.best', best); res = { won, n, score, d: Math.max(0, Math.round(S.d - CFG.throwDistance)) || Math.round(S.d) };
  $('rTitle').textContent = t(won ? 'win' : 'lose'); $('rN').textContent = `${n}/${CFG.people}`; $('rS').textContent = score; $('rB').textContent = best;
  $('photo').hidden = !S.photo; $('rTruth').hidden = !won; $('result').hidden = false; $('result').scrollTop = 0;
  S.mode = 'result'; B.className = 'over'; hint(''); snd.frogs(.3);
}
const shareText = () => `${t(res.won ? 'shareWin' : 'shareLose', { n: res.n, s: res.score, d: res.d })} #techgym`;
$('share').onclick = async () => {
  snd.play('tap');
  if (phone && navigator.share) { try { await navigator.share({ text: shareText(), url: CFG.url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  open(`https://x.com/intent/post?text=${encodeURIComponent(shareText())}&url=${encodeURIComponent(CFG.url)}`, '_blank', 'noopener');
};
const go = () => { snd.unlock(); snd.play('start', .8); $('result').hidden = true; newRound('play'); camera(0, true); };
$('start').onclick = go; $('again').onclick = go;
$('home').onclick = () => { snd.play('tap'); $('result').hidden = true; snd.frogs(0); newRound('title'); };
$('how').onclick = () => { snd.unlock(); snd.play('tap'); $('howView').hidden = false; $('howView').scrollTop = 0; };
$('back').onclick = () => { snd.play('tap'); $('howView').hidden = true; };
function mute(m) { snd.setMuted(m); $('sound').setAttribute('aria-pressed', !m); store.set('mikawa.mute', m ? 1 : 0); }
mute(store.get('mikawa.mute') === '1');
$('sound').onclick = () => { snd.unlock(); mute($('sound').getAttribute('aria-pressed') === 'true'); };

// ---- くり返し ----
let last = 0, slow = 0, seen = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (hidden) return;
  const raw = last ? (now - last) / 1000 : .016; last = now;
  // 画面を隠している間は描かない（電池の節約）
  if (!$('howView').hidden || S.mode === 'result') { if (dirty <= 0) return; dirty--; } else dirty = 2;
  draw(Math.min(raw, .05));
  // 重い端末では、画素数を下げて軽くする
  if (raw < .2) { seen++; if (raw > .024) slow++; if (seen >= 90) { if (slow > 40 && ratio > .8) { ratio = Math.max(.75, ratio - .25); size(); } seen = slow = 0; } }
}
function draw(dt) {
  step(dt);
  const mode = S.mode === 'win' && S.over > .5 ? 'joy' : near() && S.mode === 'play' ? 'ready' : '';
  farmers.update(dt, S.time, gz(), mode); lord.update(dt, S.time, S.phase === 'cue' && !lord.flee); birds.update(dt, S.time); bits.update(dt);
  camera(dt); bubbles(dt); const d = Math.ceil(S.d); if (d !== S.sd) $('d').textContent = S.sd = d;
  gl.render(scene, cam);
  if (S.shot) { S.shot = false; photo(); }
}
window.__mikawa = { gl, scene, S, farmers, lord, draw, newRound, toss, press, release, finish, cam, size };

newRound('title'); size(); camera(0, true); for (let i = 0; i < 20; i++) farmers.update(.03, i * .03, gz(), '');
gl.compile(scene, cam); requestAnimationFrame(frame);
// 音と題字がそろってから、始められるようにする
await Promise.all([snd.prepareAudio(p => { $('bar').style.transform = `scaleX(${p})`; }), Promise.race([document.fonts?.load('20px Dela', '家康'), new Promise(r => setTimeout(r, 3000))]).catch(() => {})]);
$('bar').style.opacity = 0; $('start').disabled = false; B.dataset.ready = 1;
