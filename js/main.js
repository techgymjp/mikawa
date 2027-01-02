import * as T from '../vendor/three.min.js';
import { Battle } from './battle.js';
import { CFG, STAGES, WAR } from './config.js';
import { Farmers, Lord, LS } from './models.js';
import { mat, merge, P, phone, EARTH } from './shape.js';
import { World, Birds, Bits, Guard } from './world.js';
import * as snd from './audio.js';
import * as app from './native.js';
import { t, put, LANGS, nameOf, detect, setLang, lang, store } from './i18n.js';

const $ = id => document.getElementById(id), B = document.body;

// ---- 言葉 ----
$('lang').innerHTML = LANGS.map(l => `<option value="${l}" lang="${l}">${nameOf(l)}</option>`).join('');
setLang(detect()); $('lang').value = lang();
$('lang').onchange = e => { setLang(e.target.value, true); stageList(); };
document.querySelectorAll('.pc').forEach(e => { e.hidden = phone; }); // スマホでは PC の操作を出さない

// ---- 描画。スマホは画素数と苗を減らす ----
const gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .5, 260);
gl.toneMapping = T.ACESFilmicToneMapping; if (!phone) { gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; }
const world = new World(scene, gl);
const farmers = new Farmers(scene), lord = new Lord(scene), birds = new Birds(scene), bits = new Bits(scene), guards = [new Guard(scene, -2.9, false), new Guard(scene, 2.9, true)];
const ball = new T.Mesh(merge([[P.sculpt(9, 7, (x, y, z) => { const k = .11 * (1 + .15 * Math.sin(x * 7 + y * 5 + z * 6)); return [x * k, y * k, z * k]; }), '#3f2b1b', , , , EARTH]]), mat); ball.visible = false; scene.add(ball);
const war = new Battle(scene, farmers, lord, bits, {
  hint: k => { hint(k); clearTimeout(hintT); hintT = setTimeout(() => hint(''), 2600); }, count: () => count(), pip: n => { if ($('mud').children[n - 1]) $('mud').children[n - 1].className = 'hit'; },
  bar: k => { $('bar2').firstElementChild.style.transform = `scaleX(${k.toFixed(2)})`; }, join: u => say(u, '♪', 1.6), photo: () => { if (!S.photo && war.t > 4) S.shot = true; }, hitPhoto: () => { S.hitT = .12; },
  end: won => { clearTimeout(hintT); hint(won ? ST.goal === 'escape' ? 'through' : 'bwin' : 'blose'); joy(0, 0); snd.play(won ? 'win' : 'lose', .9); }, finish: won => { S.zones = war.killed * WAR.ptFoe + war.hits * WAR.ptHit; if (won || !offer()) finish(won); },
}); let hintT;
let W = 1, H = 1;
const colsFor = () => W / H < .85 ? 5 : 8;
function size() { W = innerWidth; H = innerHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); world.size(W * ratio, H * ratio); dirty = 2; }
let dirty = 2; addEventListener('resize', size); W = innerWidth; H = innerHeight;

// ---- 状態 ----
const S = { mode: 'title', time: 0, d: CFG.distance, pressed: false, relT: -9, pressT: -9, phase: 'back', pt: 2, hits: 0, zones: 0, shot: false, stepT: 0, zoom: 0, over: 0, thrown: null, photo: false, photoT: 0 };
const rnd = (a, b) => a + Math.random() * (b - a), rr = (a, b) => a + rand() * (b - a);
let ST = { ...CFG, ...STAGES[7] }, stage = 0, daily = false, rand = Math.random; // いまの場面の数字
const lz = () => lord.g.position.z, gz = () => S.d * .4 + 3.6 + S.lz;              // 実際の距離を、見ばえのよい距離に縮める
const cue = CFG.cue, backTime = () => rr(ST.backMin, ST.backMax) - cue;
const near = () => S.d <= CFG.throwDistance;

const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
function newRound(mode) {
  war.stop(); clearTimeout(hintT);
  const title = mode === 'title';
  ST = { ...CFG, hits: CFG.hitsToWin, ...STAGES[title ? 7 : stage] }; rand = daily && !title ? seeded(today()) : Math.random;
  if (daily && !title) ST = { ...CFG, hits: 3, env: ['ripe', 'dusk', 'frost', 'snow', 'spring'][today() % 5], music: 'sneak', kinds: 'autumn', joke: true, goal: 'throw', backMin: 2.2, backMax: 6 };
  if (title) { ST.env = 'dusk'; ST.joke = true; ST.kinds = 'autumn'; }
  world.set(ST.env);
  Object.assign(S, { mode, d: title ? 16 : CFG.distance, pressed: false, relT: -9, phase: 'back', pt: title ? 1.6 : backTime(), hits: 0, zones: 0, over: 0, thrown: null, photo: false, met: false, atLord: false, hitT: 0, helped: false, paused: false, zoom: 0, stepT: 0, lz: 0, bell: 0, gun: false, guardT: 2.2, gi: 0, watchT: 0 });
  farmers.reset(colsFor(), ST); lord.reset(); lord.wear(ST.suit || 'gold'); lord.straight = ST.env === 'gate'; birds.oz = 0; birds.land(); ball.visible = false;
  for (const g of guards) { g.g.visible = !!ST.guards && !title; g.st = 'idle'; g.k = 0; }
  B.className = mode; $('n').textContent = CFG.people; [...$('mud').children].forEach((e, i) => { e.className = ''; e.hidden = i >= ST.hits; }); $('mud').hidden = ST.goal !== 'throw' && ST.goal !== 'shoot'; $('bellIcon').hidden = true;
  hint(mode === 'play' ? 'hold' : ''); $('call').className = ''; farmers.list.forEach(f => f.holdBall = false);
  snd.setAmbient(['fort', 'snow', 'fog', 'gate'].includes(ST.env) ? 'wind' : 'frogs'); snd.music(title ? 'title' : ST.music, title ? 0 : ST.chant || 0);
  const bt = ST.battle && !title; for (const k of ['vol', 'bar2']) $(k).hidden = !bt; if (bt) {
    $('bar2').hidden = ST.goal === 'lord'; $('mud').hidden = ST.goal !== 'lord'; war.start(ST); farmers.update(.03, 0, 0, '');
    if (mode === 'play') { S.mode = 'battle'; B.className = 'battle'; hint('bmove'); hintT = setTimeout(() => { hint({ fort: 'bfort', lord: 'blord', escape: 'bescape' }[ST.goal]); hintT = setTimeout(() => hint(''), 3200); }, 3200); snd.play('yell', .7); snd.frogs(.25); }
  }
  camera(0, true);
}
let hintKey = '';
function hint(k) { if (k === hintKey) return; hintKey = k; if (k) put($('hint'), t(k)); $('hint').className = k ? 'on' : ''; }
function call(text) { const e = $('call'); e.textContent = text; e.className = ''; void e.offsetWidth; e.className = 'pop'; }

// 合戦の指：置いた所から、なぞった向きへ進む
let jx = 0, jy = 0;
function joy(x, y, show) { war.joyX = x; war.joyZ = y; $('stick').hidden = !show; if (show) { $('stick').style.transform = `translate(${jx}px,${jy}px)`; $('stick').firstElementChild.style.transform = `translate(${x * 42}px,${y * 42}px)`; } }
const keys = {}; const keyJoy = () => joy((keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0));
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
  if (S.mode === 'battle' && pid !== null) { war.volley(0, 1); return; } // 2本目の指でも放てる
  if (pid !== null || e.button > 0) return; e.preventDefault(); snd.unlock(); pid = e.pointerId; try { tp.setPointerCapture(pid); } catch { /* なくても動く */ }
  pts.length = 0; pts.push([e.clientX, e.clientY, e.timeStamp]); S.t0 = e.timeStamp; if (S.mode === 'battle') { jx = e.clientX; jy = e.clientY; joy(0, 0, true); } press();
});
tp.addEventListener('pointermove', e => { if (e.pointerId === pid) { pts.push([e.clientX, e.clientY, e.timeStamp]); if (pts.length > 40) pts.shift(); if (S.mode === 'battle') { let x = (e.clientX - jx) / 42, y = (e.clientY - jy) / 42; const l = Math.hypot(x, y); if (l > 1) { jx += (x - x / l) * 42; jy += (y - y / l) * 42; x /= l; y /= l; } joy(x, y, true); } } });
const up = e => {
  if (e.pointerId !== pid) return; pid = null;
  const a = pts.find(p => e.timeStamp - p[2] < 180) || pts[pts.length - 1];
  const dx = e.clientX - a[0], dy = a[1] - e.clientY;
  if (S.mode === 'battle') { joy(0, 0); if (e.type === 'pointerup' && e.timeStamp - S.t0 < 280 && Math.hypot(dx, dy) > CFG.flickMin) war.volley(dx, dy); return; }
  if (e.type === 'pointerup' && dy > CFG.flickMin && dy > Math.abs(dx) * .6) toss(dx / dy);
  release();
};
tp.addEventListener('pointerup', up); tp.addEventListener('pointercancel', up);
tp.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('touchmove', e => { if (!e.target.closest('.sheet')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (S.mode === 'battle') { if (/Arrow|Space/.test(e.code)) e.preventDefault(); snd.unlock(); if (e.code === 'Space' && !e.repeat) war.volley(0, 1); keys[e.code] = true; keyJoy(); return; }
  if (S.mode !== 'play') return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { snd.unlock(); press(); } }
  if (e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) { snd.unlock(); toss(null); release(); } }
});
addEventListener('keyup', e => { if (keys[e.code]) { keys[e.code] = false; keyJoy(); } if (e.code === 'Space') release(); });
addEventListener('blur', () => { release(); for (const k in keys) keys[k] = false; joy(0, 0); });
let hidden = false;
document.addEventListener('visibilitychange', () => { hidden = document.hidden; pid = null; joy(0, 0); release(); if (hidden && app.native) pause(); snd.sleep(hidden || S.paused || app.adShowing()); last = 0; });

// 泥だんごを投げる。slope は、はじいた向き（null はまっすぐ）
function toss(slope) {
  if (S.mode !== 'play' || !near() || S.thrown || ST.goal === 'reach' || ST.goal === 'peace') return;
  const on = farmers.list.filter(f => f.state === 'on' && f.throwT <= 0).sort((a, b) => a.dz - b.dz).slice(0, 8);
  const f = on[Math.random() * on.length | 0]; if (!f) return;
  f.throwT = CFG.throwMotion; f.holdBall = false;
  // 向きは半分だけ手伝う。まっすぐ投げても、馬が動くので外れることがある
  const aim = slope === null ? lord.g.position.x : slope * 5 * .55 + lord.g.position.x * .5;
  const shot = ST.goal === 'shoot'; S.thrown = { t: 0, x: f.wx, z: f.wz - .2, aim, h: rnd(-.12, .2), shot }; hint('');
  if (shot) { snd.play('gun', .9); bits.burst(f.wx, 1.3, f.wz - .7, 9, '#d8d5cd', .9, 2.6, -.4); } else snd.play('throw', .8);
}
function land() {
  const b = S.thrown; S.thrown = null; ball.visible = false;
  const off = b.aim - lord.g.position.x, r = Math.abs(off), y = .28 + (1.58 + .32) * LS + b.h;
  const z = r < CFG.zoneCenter ? 0 : r < CFG.zoneShoulder ? 1 : r < CFG.zoneEdge ? 2 : 3;
  if (z === 3) { snd.play('miss', .8); bits.burst(b.aim, .4, S.lz, 6); call(t('miss')); return; }
  S.zones += [CFG.ptCenter, CFG.ptShoulder, CFG.ptEdge][z];
  $('mud').children[S.hits].className = 'hit'; S.hits++;
  lord.splat(off, b.h / LS); snd.play(b.shot ? 'cue' : 'splat', 1); bits.burst(b.aim, y, S.lz + .8, 16, b.shot ? '#e9c77a' : undefined); call(t(['center', 'shoulder', 'edge'][z]));
  if (S.hits >= ST.hits) {
    S.mode = 'win'; S.over = 0; S.pressed = false; lord.flee = .001; snd.play('neigh', .8); setTimeout(() => snd.play('gallop', .9), 420); hint('');
    return;
  }
  if (S.phase === 'back') S.pt = Math.min(S.pt, CFG.afterHit + Math.random() * .8); // 耐えて、すぐ振り向く（合図は必ずある）
}

// ---- 家康の動き：back → cue → turn → watch → unturn ----
function lordStep(dt) {
  S.pt -= dt;
  if (S.mode === "play" && S.phase !== "back" && S.phase !== "cue") snd.level(0);
  if (S.phase === 'turn') lord.turn = Math.min(1, 1 - S.pt / CFG.turn);
  if (S.phase === 'unturn') lord.turn = Math.max(0, S.pt / CFG.turn);
  if (S.pt > 0) return;
  const game = S.mode === 'play';
  switch (S.phase) {
    case 'back': S.phase = 'cue'; S.pt += cue; birds.fly(); farmers.pick(); S.gun = game && ST.gun && rand() < ST.gun;
      if (S.gun) { snd.play('gun', 1); farmers.flinch = .4; bits.burst(rnd(-7, 7), 1.2, S.lz - 2, 10, '#d8d5cd', 1, 3, -.4); } if (game) { snd.play('cue', S.gun ? .5 : 1); snd.play('birds', .8); } break;
    case 'cue': S.phase = 'turn'; S.pt += CFG.turn; if (game) snd.play('turn', .8); break;
    case 'turn': S.phase = 'watch'; S.pt += ST.watch; lord.turn = 1; S.watchT = 0; S.photoT = .42; if (farmers.failer?.state === 'on') say(farmers.failer, '♪', 1.9, 1.35); for (const f of farmers.list) f.spot = .04 + Math.random() * CFG.spotSpread; break;
    case 'watch': S.phase = 'unturn'; S.pt += CFG.turn; break;
    case 'unturn': S.phase = 'back'; S.pt += backTime(); lord.turn = 0; birds.oz = S.lz; birds.land();
      if (game && ST.bell && rand() < ST.bell) { S.bell = CFG.bellSec; S.pt = CFG.bellSec + .3 + rand(); S.bellN = 0; $('bellIcon').hidden = false; } break;
  }
}
// 家来の動き。家康が背中を向けている間に、ひとりずつ振り向く。わら束の家来は目をそらす
function guardStep(dt) {
  const a = guards[S.gi];
  if (a.st === 'idle') { if (S.phase === 'back' && S.pt > 2.1 && (S.guardT -= dt) <= 0) { a.st = 'cue'; a.pt = cue; snd.play('cue', .55, 1.25); farmers.pick(); } return; }
  a.pt -= dt; if (a.st === 'turn') a.k = Math.min(1, 1 - a.pt / CFG.turn); if (a.st === 'unturn') a.k = Math.max(0, a.pt / CFG.turn);
  if (a.st === 'watch' && !a.friend) { S.gw += dt; for (const f of farmers.list) if (f.state === 'on' && (f.moving || f.throwT > 0) && S.gw > f.spot) caught(f); }
  if (a.pt > 0) return;
  if (a.st === 'cue') { a.st = 'turn'; a.pt += CFG.turn; } else if (a.st === 'turn') { a.st = 'watch'; a.k = 1; a.pt += CFG.guardWatch; S.gw = 0; } else if (a.st === 'watch') { a.st = 'unturn'; a.pt += CFG.turn; } else { a.st = 'idle'; a.k = 0; S.gi = Math.random() * 2 | 0; S.guardT = rnd(.4, 1.6); }
}
function step(dt) {
  S.time += dt;
  if (S.hitT > 0 && (S.hitT -= dt) <= 0) S.shot = S.atLord = true; // 家康に弾が当たった所を写す
  if (S.mode === 'battle') { war.step(dt); const v = war.cd <= 0; if (v !== S.vol) { S.vol = v; $('vol').className = v ? 'stat on' : 'stat'; if (v && war.t > 7 && !S.taught) { S.taught = true; hint('bvol'); clearTimeout(hintT); hintT = setTimeout(() => hint(''), 2600); } } return; }
  const play = S.mode === 'play', now = S.time;
  if (S.mode === 'title') { // 題名の画面では、お手本が動く
    const go = S.phase === 'back'; if (go !== S.pressed) { S.pressed = go; if (go) S.pressT = now; else S.relT = now; }
    if (S.d < 36) S.d = 52;
  }
  if (play || S.mode === 'title') {
    lordStep(dt); if (play && ST.guards) guardStep(dt);
    if (S.bell > 0) { S.bell -= dt; if (CFG.bellSec - S.bell > S.bellN * .85) { S.bellN++; snd.play('bell', .6); } if (S.bell <= 0) $('bellIcon').hidden = true; }
    if (play && ST.chase && S.phase === 'back' && S.lz > -20 && !near()) { const v = ST.chase * .4 * dt; S.lz -= v; lord.g.position.z = S.lz; S.d += ST.chase * dt; }
    let mv = 0, on = 0;
    for (const f of farmers.list) {
      if (f.state !== 'on') continue; on++;
      const walking = S.pressed ? now - S.pressT > f.lag * .35 || f.moving : now - S.relT < f.lag;
      if (f.moving !== walking) { f.moving = walking; if (!walking) f.lag = Math.random() * CFG.stopLagMax; }
      if (walking) mv++;
      f.holdBall = near() && walking && play;
    }
    if (mv && !near()) S.d = Math.max(CFG.throwDistance, S.d - CFG.speed * (S.bell > 0 ? CFG.bellSpeed : 1) * dt * mv / on);
    if (play) {
      if (S.phase === 'watch') {
        S.watchT += dt;
        for (const f of farmers.list) if (f.state === 'on' && (f.moving || f.throwT > 0) && S.watchT > f.spot) caught(f);
        if (S.photoT > 0 && (S.photoT -= dt) <= 0) S.shot = true;
      }
      if (mv && !near()) { S.stepT -= dt; if (S.stepT <= 0) { S.stepT += S.bell > 0 ? .19 : .3; S.foot = !S.foot; snd.play(S.foot ? 'step0' : 'step1', .35 + .5 * mv / 30, rnd(.94, 1.06)); } }
      snd.frogs(mv ? .05 : .6); if (S.phase === 'back' || S.phase === 'cue') snd.level(1);
      if (near() && !B.classList.contains('throw')) { if (ST.goal === 'reach' || ST.goal === 'peace') reached(); else { B.classList.add('throw'); hint(ST.goal === 'shoot' ? 'shoot' : 'flick'); } }
      const left = farmers.alive; if (left === 0 && S.mode === 'play') { S.mode = 'lose'; S.over = 0; S.pressed = false; snd.play('lose', .9); call(''); hint('lose'); }
    }
    // 投げる場面では、馬が左右に少し歩く。題名の画面では止める
    const tx = near() && play ? Math.sin(now * .9) * CFG.sway : 0; lord.walkAmt = near() || ST.chase && S.phase === 'back' ? .22 : .05;
    lord.g.position.x += (tx - lord.g.position.x) * Math.min(1, dt * 3);
  }
  if (S.thrown) { const b = S.thrown; b.t += dt / (b.shot ? .12 : CFG.ballFlight); if (b.t >= 1) land(); else { const k = b.t; ball.visible = true; const y1 = .28 + 1.9 * LS + b.h; ball.position.set(b.x + (b.aim - b.x) * k, 1.5 + (y1 - 1.5) * k + Math.sin(k * Math.PI) * (b.shot ? 0 : 1.5), b.z * (1 - k) + (S.lz + .5) * k); ball.scale.setScalar(b.shot ? .35 : 1); ball.rotation.x += dt * 12; } }
  if (S.mode === 'win' && !lord.flee) { // 和睦、または戦場を抜けた
    S.over += dt; if (ST.goal === 'peace') { lord.turn = Math.min(1, S.over / .6); lord.bow = Math.max(0, Math.min(1, (S.over - .9) * 2)); } else S.d = Math.max(3, S.d - dt * .8); if (S.over > 3.6) finish(true);
  } else if (S.mode === 'win') {
    const o = S.over; S.over += dt; if (o < .6 && S.over >= .6) { call(''); hint('win'); snd.play('win', .9); }
    if (S.over > .5 && Math.random() < dt * 14) bits.burst(lord.g.position.x, .4, lord.g.position.z + 1.5, 3, '#c9ab78', 2.2, 1.6);
    if (S.over > 3.3) finish(true);
  }
  if (S.mode === 'lose') { S.over += dt; S.phase = 'watch'; lord.turn = Math.min(1, lord.turn + dt / CFG.turn); if (S.over > 3.2 && !offer()) finish(false); }
}
function reached() {
  S.mode = 'win'; S.over = 0; S.pressed = false; farmers.list.forEach(f => { f.moving = ST.goal === 'reach'; }); hint(ST.goal === 'peace' ? 'peace' : 'through'); snd.level(1); snd.frogs(.2);
}
function caught(f) {
  f.exit = 0; if (ST.deadly) { f.state = 'fallen'; f.fz = f.wz; f.holdBall = f.moving = false; f.throwT = 0; snd.play(Math.random() < .6 ? 'arrow' : 'gun', .45, rnd(.9, 1.15)); snd.play('fall', .6); count(); return; }
  f.state = 'bow'; f.moving = false; f.throwT = 0; f.holdBall = false; snd.play('oops', .5, rnd(.85, 1.25)); say(f, t('bow'), 1.25);
  count();
}
function count() {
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
  if (war.on) { war.camera(cam, look, dt, W / H > .85, snap); return; }
  S.zoom += ((frozen ? 1 : 0) - S.zoom) * (snap ? 1 : Math.min(1, dt * 5));
  const wide = W / H > .85, z = gz(), k = S.zoom, back = z + farmers.depth;
  cam.fov = wide ? 40 : 50;
  cam.position.set(0, (wide ? 5.6 : 7.1) - k * .5, back + (wide ? 7.2 : 8.2) - k * .9);
  const far = S.d / CFG.distance; // 近づくほど、少し上を見る
  if (S.mode === 'title') { cam.fov = wide ? 36 : 43; }
  const peek = S.mode === 'win' && lord.flee > .5 ? 1 : 0; look.set(0, (wide ? 1.2 : .7) + (1 - far) * 1.0 + (S.mode === 'title' ? wide ? 1.9 : 2.3 : 0) - peek * .6, z - 2.5); cam.lookAt(look);
  // 負けた時は、家康の顔まで寄る。「目が合いました」
  if (S.mode === 'lose') { let q = Math.min(1, Math.max(0, (S.over - .35) / .95)); q = q * q * (3 - 2 * q); const g = lord.g.position; const fern = ST.suit === 'fern' ? 1 : 0; face.set(g.x, g.y + (2.215 + fern * .07) * LS, g.z + .02); near3.set(g.x + .22, face.y + .03, g.z + (wide ? 2.6 : 3.1) * (1 + fern * .42)); cam.position.lerp(near3, q); look.lerp(face, q); cam.fov += (20 - cam.fov) * q; cam.lookAt(look); if (S.over > 1.9 && !S.met) S.met = S.shot = true; }
  cam.updateProjectionMatrix();
}
const face = new T.Vector3(), near3 = new T.Vector3();

// ---- 結果 ----
function photo() { // 家康の頭から下を、縦長に切り取る
  const c = $('photo'), g = gl.domElement, x = c.getContext('2d'), w = Math.min(g.width, g.height * .8), h = w * 1.25;
  if (S.atLord) { // 家康を大きめに切り取る
    S.atLord = false; const L = lord.g.position, H2 = g.height / 2, y1 = (pv.set(L.x, 5.1, L.z).project(cam), pv.y), y0 = (pv.set(L.x, -.3, L.z).project(cam), pv.y), ch = Math.min(g.height, g.width * 1.25, (y1 - y0) * H2 * 1.35), cw = ch * .8;
    x.drawImage(g, Math.max(0, Math.min(g.width - cw, (pv.x + 1) / 2 * g.width - cw / 2)), Math.max(0, Math.min(g.height - ch, (1 - (y0 + y1) / 2) * H2 - ch / 2)), cw, ch, 0, 0, c.width, c.height); S.photo = true; return;
  }
  if (war.on) pv.set(0, 1, war.az - 7).project(cam); else pv.set(lord.g.position.x, 6, S.lz).project(cam);
  x.drawImage(g, (g.width - w) / 2, S.met ? (g.height - h) / 2 : Math.max(0, Math.min(g.height - h, (1 - pv.y) / 2 * g.height - h * .06)), w, h, 0, 0, c.width, c.height); S.photo = true;
}
let res = null;
const scores = (() => { try { return JSON.parse(store.get('mikawa.stages')) || {}; } catch { return {}; } })();
// 前の場面をすべて終えると、次が開く。合戦（4場面目から）も同じ
const opened = i => STAGES.slice(0, i).every((_, j) => scores[j] > 0);
const LOCK = '<svg viewBox="0 0 24 24" width="18" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.6 0h4.8V7a2.4 2.4 0 0 0-4.8 0z" fill="currentColor"/></svg>';
function finish(won) {
  const n = farmers.alive, score = won ? n * CFG.ptPerson + S.zones : 0, k = daily ? `d${today()}` : stage, best = Math.max(score, scores[k] || 0);
  scores[k] = best; store.set('mikawa.stages', JSON.stringify(scores)); res = { won, n, score, d: Math.max(1, Math.round(S.d - CFG.throwDistance)) };
  put($('rTitle'), t(ST.battle ? won ? ST.goal === 'escape' ? 'through' : 'bwin' : 'blose' : !won ? 'lose' : ST.goal === 'peace' ? 'peace' : ST.goal === 'reach' ? 'through' : 'win')); $('rN').textContent = `${n}/${CFG.people}`; $('rS').textContent = score; $('rB').textContent = best;
  const last = !daily && stage === STAGES.length - 1, nx = won && !daily && !last; $('next').hidden = !nx; $('again').className = nx ? '' : 'main';
  $('photo').hidden = !S.photo; $('rTruth').hidden = !(won && last); $('result').hidden = false; $('result').scrollTop = 0;
  S.mode = 'result'; $('rHelp').hidden = !S.helped; $('rHelp').textContent = `${t('helped')} ${CFG.helpers}`; B.className = 'over'; hint(''); snd.frogs(.3); snd.level(.7); stageList();
}
const place = () => daily ? `${t('daily')} ${new Date().getMonth() + 1}/${new Date().getDate()}` : t('s' + (stage + 1));
// 日本語以外は、その言語の題と画像が出る共有用ページの URL にする（scripts/build-share.js で作る）
const shareUrl = () => CFG.url + (lang() === 'ja' ? '' : `${lang()}/`);
const shareText = () => `${document.title}｜${place()}\n${res.won ? `${t('left')} ${res.n}/${CFG.people}・${t('score')} ${res.score}${S.helped ? `・${t('helped')} ${CFG.helpers}` : ''}` : ST.battle ? t('blose') : t('shareLose', { d: res.d })} #techgym`;
function stageList() {
  $('list').innerHTML = STAGES.map((_, i) => `<li><button data-i="${i}" ${opened(i) ? '' : 'disabled'}><i>${i + 1}</i><span>${t('s' + (i + 1))}</span><b>${opened(i) ? scores[i] || '' : LOCK}</b></button></li>`).join('');
}
// 場面の前に、実際の話を短く見せる
function intro(i) { daily = false; stage = i; for (const k of ['result', 'pickView']) $(k).hidden = true; newRound('intro'); hint(''); snd.level(.6); snd.frogs(.2); put($('iTitle'), t('s' + (i + 1))); put($('iText'), t('t' + (i + 1)) + (STAGES[i].block ? (['ja', 'zh-Hant'].includes(lang()) ? '' : ' ') + t('bslow') : '')); $('iGoal').hidden = !STAGES[i].battle; put($('iGoal'), STAGES[i].battle ? t({ fort: 'bfort', lord: 'blord', escape: 'bescape' }[STAGES[i].goal]) : ''); $('intro').hidden = false; }
$('share').onclick = async () => {
  snd.play('tap');
  if (app.native) { app.share(shareText(), shareUrl()); return; }
  if (phone && navigator.share) { try { await navigator.share({ text: shareText(), url: shareUrl() }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  open(`https://x.com/intent/post?text=${encodeURIComponent(shareText())}&url=${encodeURIComponent(shareUrl())}`, '_blank', 'noopener');
};
const tap = f => () => { snd.unlock(); snd.play('tap'); f(); };
const go = () => { snd.unlock(); snd.play('start', .8); for (const k of ['result', 'intro', 'pickView']) $(k).hidden = true; newRound('play'); };
$('start').onclick = tap(() => { let i = 0; while (i < STAGES.length - 1 && scores[i] > 0) i++; intro(i); });
// 全画面広告をはさんでから進む（Web 版ではすぐ進む）。広告の間の二重押しは無視する
let busy = false;
const withAd = f => async () => { if (busy) return; busy = true; snd.unlock(); try { if (app.native) await app.interstitial(); f(); } finally { busy = false; } };
$('next').onclick = tap(() => intro(stage + 1)); $('iGo').onclick = withAd(go); $('again').onclick = withAd(go);
$('daily').onclick = withAd(() => { daily = true; go(); });
$('pick').onclick = tap(() => { stageList(); $('pickView').hidden = false; });
$('list').onclick = e => { const b = e.target.closest('button'); if (b) tap(() => intro(+b.dataset.i))(); };
$('pBack').onclick = tap(() => { $('pickView').hidden = true; });
const toTitle = () => { for (const k of ['result', 'pauseView', 'contView']) $(k).hidden = true; snd.sleep(hidden); snd.frogs(0); snd.level(.7); newRound('title'); };
$('home').onclick = tap(withAd(toTitle));
$('how').onclick = () => { snd.unlock(); snd.play('tap'); $('policy').href = lang() === 'ja' ? 'https://techgym.jp/privacy-policy/' : 'https://techgym.jp/privacy-policy-en/'; $('adset').hidden = !app.privacyNeeded(); $('howView').hidden = false; $('howView').scrollTop = 0; };
$('back').onclick = tap(withAd(() => { $('howView').hidden = true; }));
// ---- ひと休み ----
const playing = () => ['play', 'battle', 'win', 'lose'].includes(S.mode);
function pause() { if (!playing() || S.paused) return; S.paused = true; pid = null; joy(0, 0); release(); $('pauseView').hidden = false; snd.sleep(true); }
function resume() { S.paused = false; $('pauseView').hidden = true; last = 0; snd.sleep(hidden); }
$('pauseBtn').onclick = pause; $('resume').onclick = withAd(resume); $('quit').onclick = withAd(toTitle);
// ---- アプリ版：全員いなくなった時、広告を見ると1度だけ続きから遊べる ----
function offer() {
  if (S.helped || !app.native || !app.rewardReady()) return false;
  S.was = ST.battle ? 'battle' : 'play'; S.mode = 'cont'; S.contT = CFG.helpSec; clearTimeout(hintT); hint(''); $('contView').hidden = false; return true;
}
function giveUp() { if (S.mode !== 'cont' || busy) return; $('contView').hidden = true; finish(false); }
function comeBack() {
  $('contView').hidden = true; S.helped = true; S.mode = S.was; S.over = 0; S.met = false; S.pressed = false; S.relT = -9; last = 0; hint('');
  if (S.was === 'battle') war.revive(CFG.helpers);
  else { farmers.revive(CFG.helpers); S.phase = 'back'; S.pt = backTime(); S.bell = 0; $('bellIcon').hidden = true; S.thrown = null; ball.visible = false; lord.turn = 0; birds.oz = S.lz; birds.land(); for (const g of guards) { g.st = 'idle'; g.k = 0; } S.guardT = 2.2; hint(!near() ? 'hold' : ST.goal === 'shoot' ? 'shoot' : 'flick'); }
  count(); snd.play('yell', .6); snd.level(1); camera(0, true);
}
$('contN').onclick = tap(giveUp);
$('contY').onclick = async () => { if (busy || S.mode !== 'cont') return; busy = true; snd.play('tap'); const ok = await app.reward(); busy = false; if (ok) comeBack(); else giveUp(); };
if (app.native) {
  app.onBack(() => {
    if (busy || app.adShowing()) return;
    if (S.paused) $('resume').click(); else if (S.mode === 'cont') giveUp(); else if (!$('howView').hidden) $('back').click(); else if (!$('pickView').hidden) $('pBack').click();
    else if (S.mode === 'intro') { $('intro').hidden = true; toTitle(); } else if (playing()) pause(); else app.exit();
  });
  $('appInfo').hidden = false; $('ver').textContent = app.version;
  $('adset').onclick = () => app.privacyForm();
}
// 広告のバナーは、題名・遊び方・ひと休み・結果の画面だけに出す
const bannerOk = () => S.paused || S.mode === 'result' || S.mode === 'title' && $('pickView').hidden;
function mute(m) { snd.setMuted(m); $('sound').setAttribute('aria-pressed', !m); store.set('mikawa.mute', m ? 1 : 0); }
mute(store.get('mikawa.mute') === '1');
$('sound').onclick = () => { snd.unlock(); mute($('sound').getAttribute('aria-pressed') === 'true'); };

// ---- くり返し ----
let last = 0, slow = 0, seen = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (hidden) return;
  const raw = last ? (now - last) / 1000 : .016; last = now;
  if (app.native) { app.banner(bannerOk()); if (S.mode === 'cont' && !busy) { S.contT -= Math.min(raw, .1); $('contBar').style.transform = `scaleX(${Math.max(0, S.contT / CFG.helpSec)})`; if (S.contT <= 0) giveUp(); } }
  // 画面を隠している間は描かない（電池の節約）
  if (!$('howView').hidden || !$('pickView').hidden || S.paused || S.mode === 'cont' || S.mode === 'result') { if (dirty <= 0) return; dirty--; } else dirty = 2;
  draw(Math.min(raw, .05));
  // 重い端末では、画素数を下げて軽くする
  if (raw < .2) { seen++; if (raw > .024) slow++; if (seen >= 90) { if (slow > 40) { if (gl.shadowMap.enabled && ratio <= 1.25) { gl.shadowMap.enabled = false; world.sun.castShadow = false; } else if (ratio > 1) { ratio = Math.max(1, ratio - .25); size(); } else if (world.reflect) world.reflect = false; else if (ratio > .75) { ratio = .75; size(); } } seen = slow = 0; } }
}
const hide = { look, list: [farmers.parts.shadow, war.foes.parts.shadow, world.snow] };
function draw(dt) {
  step(dt);
  const mode = S.mode === 'win' && ST.goal === 'peace' ? S.over > .6 ? 'truce' : '' : S.mode === 'win' && S.over > .5 && lord.flee ? 'joy' : near() && S.mode === 'play' ? 'ready' : '';
  if (war.on) { farmers.update(dt, S.time, 0, ''); war.foes.update(dt, S.time, 0, ''); } else farmers.update(dt, S.time, gz(), mode); lord.far = war.on ? 0 : S.d / CFG.distance; lord.update(dt, S.time, S.phase === 'cue' && !lord.flee && S.mode !== 'win'); if (ST.guards) for (const g of guards) g.update(dt, S.time, S.lz, S.d / CFG.distance); birds.update(dt, S.time); bits.update(dt);
  camera(dt); bubbles(dt); const d = Math.ceil(S.d); if (d !== S.sd) $('d').textContent = S.sd = d;
  cam.updateMatrixWorld(); world.update(dt, S.time, cam, hide); gl.render(scene, cam);
  if (S.shot) { S.shot = false; photo(); }
}
window.__mikawa = { gl, scene, world, war, joy, guards, intro, go, snd, app, comeBack, pause, setStage(i, d = false) { stage = i; daily = d; }, get ST() { return ST; }, S, farmers, lord, draw, newRound, toss, press, release, finish, cam, size }; // @web-only（試験用。アプリには入れない）

stageList(); W = innerWidth; H = innerHeight; newRound('title'); size(); camera(0, true); for (let i = 0; i < 20; i++) farmers.update(.03, i * .03, gz(), '');
gl.compile(scene, cam); requestAnimationFrame(frame);
// 音と題字がそろってから、始められるようにする
await Promise.all([snd.prepareAudio(p => { $('bar').style.transform = `scaleX(${p})`; }), Promise.race([document.fonts?.load('20px Dela', '家康'), new Promise(r => setTimeout(r, 3000))]).catch(() => {})]);
$('bar').style.opacity = 0; for (const k of ['start', 'daily', 'pick']) $(k).disabled = false; snd.level(.7); B.dataset.ready = 1;
