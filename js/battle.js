// 合戦。なぞった方へ一揆勢が動き、近づくと自動で戦う。はじくと一斉に放つ
import * as T from '../vendor/three.min.js';
import { CFG, WAR } from './config.js';
import { Farmers } from './models.js';
import { merge, mat, P, phone, WOOD } from './shape.js';
import * as snd from './audio.js';

const r = (a, b) => a + Math.random() * (b - a), PI = Math.PI, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
const near = (d, a) => { while (d - a > PI) d -= 2 * PI; while (d - a < -PI) d += 2 * PI; return d; };

export class Battle {
  constructor(scene, farmers, lord, bits, ui) {
    Object.assign(this, { farmers, lord, bits, ui }); this.foes = new Farmers(scene, phone ? 20 : 30, true); this.foes.show(false);
    this.g = new T.Group(); scene.add(this.g); this.g.visible = false;
    // 矢の落ちる場所の印
    this.marks = Array.from({ length: 4 }, () => { const o = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color: '#c02a1a', transparent: true, opacity: .4, depthWrite: false })); o.rotation.x = -PI / 2; o.position.y = .06; o.visible = false; o.renderOrder = 2; this.g.add(o); return { o, t: 0 }; });
    this.nShot = 72; this.shots = Array.from({ length: this.nShot }, () => ({ t: 1, d: 1 })); this.si = 0;
    this.arrows = new T.InstancedMesh(merge([[P.cyl(.014, .014, .8, 4), '#5a4430', [0, 0, 0], , , WOOD], [P.cone(.03, .09, 4), '#c9ced2', [0, .44, 0]], [P.box(.08, .16, .01), '#eee6d6', [0, -.34, 0]]]), mat, this.nShot); this.arrows.frustumCulled = false; this.g.add(this.arrows);
    this.fence = new T.Mesh(merge([...Array.from({ length: 15 }, (_, i) => [P.cyl(.09, .11, 2.5, 6), '#7a5f46', [(i - 7) * .36, 1.15, 0], , , WOOD]), [P.box(5.6, .12, .12), '#5b4636', [0, .8, .12], , , WOOD], [P.box(5.6, .12, .12), '#5b4636', [0, 1.7, .12], , , WOOD]]), mat); this.fence.position.set(0, 0, -8.2); this.g.add(this.fence);
    this.on = false;
  }
  start(st) {
    Object.assign(this, { st, on: true, grip: 0, slow: 1, slowed: false, hintAt: -9, t: 0, cx: 0, cz: 46, joyX: 0, joyZ: 0, cd: 0, hits: 0, killed: 0, wave: 0, lordIn: false, lordCd: 0, scare: 0, fenceHp: WAR.fence, over: 0, won: null, shotT: 0, clashT: 0, alive: this.farmers.n, arrowT: 3, idle: 0, sx: 0, sz: 1.5, warned: false });
    const F = this.farmers.list; this.g.visible = true; this.foes.show(true); this.foes.reset(5); this.fence.visible = st.goal === 'fort'; this.fence.rotation.x = 0;
    F.forEach((u, i) => { const a = i * 2.4, d = .72 * Math.sqrt(i + .5); u.px = Math.cos(a) * d * 1.15; u.pz = this.cz + Math.sin(a) * d; this.fit(u, 0, WAR.hp); u.face = PI; u.x = u.px; u.ex = 0; u.dz = u.pz; }); this.ax = 0; this.az = this.cz;
    for (const u of this.foes.list) { u.state = 'gone'; u.side = 1; }
    this.lord.reset(); this.lord.g.position.set(0, .05, this.cz - 60); this.lord.g.rotation.y = 0; this.lord.g.visible = false; for (const k of this.marks) { k.t = 0; k.o.visible = false; } for (const s of this.shots) s.t = s.d = 1;
  }
  stop() { if (!this.on) return; this.on = false; this.g.visible = false; this.foes.show(false); this.lord.g.visible = true; this.lord.riding = 0; for (const u of this.farmers.list) { u.act = null; u.armed = false; } }
  fit(u, side, hp) { Object.assign(u, { side, hp, cdt: r(0, .6), act: 'stand', fear: 0, stabT: 9, tg: null, run: r(0, 6), state: 'on', exit: 0, armed: true, straw: false, archer: false, moving: false, kind: null, fail: null, holdBall: false, throwT: 0 }); }
  spawn(n, archers, straw) {
    // 囲みの場面は、PC でもスマホと同じ20人までにして、難しさをそろえる
    if (this.st.block) n = Math.min(n, 20 - this.foes.list.filter(u => u.state === 'on' || u.state === 'fallen' && u.exit < 3).length);
    let k = 0; const z = Math.max(this.cz - r(17, 20), this.st.goal === 'fort' ? -7 : -28), x0 = r(-3, 3);
    for (const u of this.foes.list) {
      if (k >= n) break; if (u.state === 'on' || (u.state === 'fallen' && u.exit < 3)) continue;
      this.fit(u, 1, WAR.foeHp); u.px = x0 + (k % 5 - 2) * 1.1 + r(-.2, .2); u.pz = z - (k / 5 | 0) * 1.2; u.face = 0; u.archer = k >= n - archers; u.straw = !u.archer && k < straw; u.cur.fill(0); u.vel.fill(0); k++;
    }
    snd.play('yell', .55, .9);
  }
  // はじいた向き（画面の右が +x、上が奥）へ一斉に放つ
  volley(dx, dy) {
    if (this.cd > 0 || this.won !== null) return; this.cd = WAR.volleyCd;
    const A = this.farmers.list.filter(u => u.state === 'on' && !u.fear).slice(0, 14), l = Math.hypot(dx, dy) || 1; dx /= l; const dz = -dy / l; let hitLord = false;
    const E = this.foes.list.filter(u => u.state === 'on' && u.side === 1).map(u => ({ u, d: Math.hypot(u.px - this.ax, u.pz - this.az) })).filter(({ u, d }) => d < WAR.range && ((u.px - this.ax) * dx + (u.pz - this.az) * dz) / d > .5).sort((a, b) => a.d - b.d);
    const L = this.lord.g.position, ld = Math.hypot(L.x - this.ax, L.z - this.az), canL = this.lordIn && this.st.goal !== 'escape' && ld < WAR.range + 2 && ((L.x - this.ax) * dx + (L.z - this.az) * dz) / ld > .6;
    A.forEach((u, i) => {
      const aim = canL && i % 2 === 0 ? null : E.length ? E[i % Math.min(E.length, 7)].u : undefined, tx = aim ? aim.px : aim === null ? L.x : u.px + dx * 11, tz = aim ? aim.pz : aim === null ? L.z : u.pz + dz * 11;
      u.face = Math.atan2(tx - u.px, tz - u.pz); u.stabT = 0; u.cdt = .6; this.shoot(u.px, 1.2, u.pz, tx, aim === null ? 2.6 : .9, tz, .22, 0); if (i < 8) this.bits.burst(u.px + dx * .7, 1.25, u.pz + dz * .7, 2, '#dcd8cf', .7, 2.3, -.5);
      if (aim) this.hurt(aim, 2, .12 + i * .01); if (aim === null) hitLord = true;
    });
    snd.play('gun', .9); setTimeout(() => snd.play('gun', .5, 1.15), 70);
    if (hitLord && this.lordCd <= 0) { this.lordCd = 2.6; this.hits++; this.lord.splatShot(); this.bits.burst(L.x, 2.8, L.z + .5, 16, '#e9c77a'); snd.play('cue', 1); this.ui.pip(this.hits); this.scare = 0; if (this.hits < this.st.hits) this.ui.hitPhoto(); else { this.end(true); this.lord.g.rotation.y = PI; this.lord.flee = .001; snd.play('neigh', .8); setTimeout(() => snd.play('gallop', .9), 400); } }
  }
  shoot(x, y, z, X, Y, Z, d, arc) { const s = this.shots[this.si++ % this.nShot]; Object.assign(s, { x, y, z, X, Y, Z, d, arc, t: 0 }); }
  hurt(u, n, wait = 0) {
    if (u.state !== 'on') return; u.hp -= n; u.hitT = .2;
    if (u.hp > 0) return; u.state = 'fallen'; u.exit = -wait; u.fz = u.pz; u.act = null; if (u.side === 1) { this.killed++; } else if (this.foes.list.includes(u) === false) this.ui.count();
    snd.play('fall', .35, r(.9, 1.2));
  }
  // 駆けつけた人で、続きから。近くの敵はいったん引き、家康も下がる
  revive(n) {
    this.won = null; this.over = 0; this.idle = 0; this.cd = 0; this.grip = 0; this.slow = 1; this.cx = this.ax; this.cz = Math.min(50, this.az + 2); this.arrowT = 3; for (const k of this.marks) k.t = 0;
    this.farmers.revive(n).forEach((u, i) => { const a = i * 2.4, d = .72 * Math.sqrt(i + .5); this.fit(u, 0, WAR.hp); u.px = this.cx + Math.cos(a) * d * 1.15; u.pz = this.cz + Math.sin(a) * d; u.face = PI; u.x = u.px; u.dz = u.pz; });
    for (const u of this.foes.list) if (u.state === 'on') { if (u.side === 0) u.side = 1; if (Math.hypot(u.px - this.cx, u.pz - this.cz) < 9) u.state = 'gone'; }
    if (this.lordIn) this.lordCd = 3; this.ax = this.cx; this.az = this.cz;
  }
  end(won) { if (this.won !== null) return; this.won = won; this.over = 0; this.ui.end(won); }
  step(dt) {
    this.t += dt; const A = this.farmers.list, E = this.foes.list, st = this.st, L = this.lord.g.position; this.cd = Math.max(0, this.cd - dt); this.lordCd -= dt;
    // 味方の中心
    let n = 0, ax = 0, az = 0; for (const u of A) if (u.state === 'on') { n++; ax += u.px; az += u.pz; } if (n) { this.ax = ax / n; this.az = az / n; }
    if (n === 0 && this.won === null) this.end(false);
    if (this.won !== null) { this.over += dt; if (this.over > (this.won ? 3.2 : 2.4)) { this.ui.finish(this.won); return; } }
    // 囲みの場面では、組みついた敵が多いほど足が遅くなる
    this.slow = st.block ? Math.max(WAR.slowMin, 1 - this.grip * st.block) : 1;
    if (this.slow < .7 && !this.slowed && this.won === null && this.t > 10 && this.t - this.hintAt > 2.6) { this.slowed = true; this.hintAt = this.t; this.ui.hint('bslow'); }
    const jl = Math.hypot(this.joyX, this.joyZ), moving = jl > .15 && this.won === null;
    if (moving) { const k = Math.min(1, jl) / jl * WAR.speed * this.slow * dt; this.cx = Math.max(-7.5, Math.min(7.5, this.cx + this.joyX * k)); this.cz = Math.max(st.goal === 'fort' ? -6.6 : -24, Math.min(50, this.cz + this.joyZ * k)); this.dir = Math.atan2(this.joyX, this.joyZ);
      // 置いて行きすぎない
      const gx = this.cx - this.ax, gz = this.cz - this.az, gl = Math.hypot(gx, gz); if (gl > 3.2) { this.cx = this.ax + gx / gl * 3.2; this.cz = this.az + gz / gl * 3.2; } }
    // 敵の波。進んだ所、または時間で出てくる
    const w = st.waves[this.wave]; let fo = 0; for (const u of E) if (u.state === 'on' && u.side === 1) fo++;
    if (w && this.won === null && (this.az < w[0] || (this.idle += fo < 4 ? dt : dt * .25) > WAR.waveWait)) { this.idle = 0; this.wave++; this.spawn(phone || st.block ? Math.ceil(w[1] * .85) : w[1], w[2], w[3] || 0); }
    // 出そろったあとも、減ったら加勢が来る
    if (!w && this.won === null && fo < 6 && (this.idle += dt) > WAR.waveWait) { this.idle = 0; this.spawn(7, 2, 0); }
    if (!w && !this.lordIn && this.won === null && fo < 7 && st.goal !== 'fort') this.enterLord();
    if (st.goal === 'escape' && !this.lordIn && this.az < 27) this.enterLord();
    // 家康。近づかれると味方がひるむ
    if (this.lordIn && this.won === null) {
      const back = this.lordCd > 0, dx = this.ax - L.x, dz = this.az - L.z, d = Math.hypot(dx, dz) || 1, want = back ? 13 : 5.5, s = d > want + .5 ? 1 : d < want - .5 ? -1 : 0, sp = back ? 4 : st.goal === 'escape' ? 1.9 : 2.3;
      L.x += dx / d * s * sp * dt; L.z += dz / d * s * sp * dt; L.x = Math.max(-8, Math.min(8, L.x)); const to = Math.atan2(dx, dz); this.lord.g.rotation.y += (near(to, this.lord.g.rotation.y) - this.lord.g.rotation.y) * Math.min(1, dt * 3); this.lord.riding = s ? 1 : .15;
      if (d < 9 && !this.warned && this.t - this.hintAt > 2.6) { this.warned = true; this.hintAt = this.t; this.ui.hint('bfear'); snd.play('neigh', .6); }
      for (const u of A) if (u.state === 'on' && !u.fear && u.side === 0 && Math.hypot(u.px - L.x, u.pz - L.z) < WAR.fearR && Math.random() < dt * WAR.fear) u.fear = r(1, 1.8);
    }
    if (!this.lordIn && !this.lord.flee) this.lord.riding = 0;
    this.units(dt, A, E, n, moving); this.missiles(dt, A, E);
    // 目的
    if (this.won === null) {
      if (st.goal === 'fort') { let k = 0; for (const u of A) if (u.state === 'on' && !u.tg && u.pz < -4.9 && Math.abs(u.px) < 4.2) { k++; u.act = 'stab'; u.face = PI; if (u.cdt <= 0) { u.cdt = r(.6, .9); u.stabT = 0; this.bits.burst(u.px, r(.6, 1.6), -7.9, 1, '#a58a68', 1.6, .6); snd.play('clash', .22, .6); } } this.fenceHp -= k * dt; this.ui.bar(1 - Math.max(0, this.fenceHp) / WAR.fence); if (this.fenceHp <= 0) { snd.play('fall', 1, .6); this.bits.burst(0, 1, -8, 20, '#8a7156', 3, 1.5); this.end(true); } }
      else if (st.goal === 'escape') { this.ui.bar(Math.max(0, Math.min(1, (46 - this.az) / (46 + 16)))); if (this.az < -16) this.end(true); }
    } else if (st.goal === 'fort' && this.won) this.fence.rotation.x = -Math.min(1.45, this.over * 2.2);
    snd.level(1);
  }
  enterLord() { this.lordIn = true; const g = this.lord.g; g.visible = true; g.position.set(r(-3, 3), .05, Math.max(-28, this.az - 19)); g.rotation.y = 0; this.lord.fresh = true; snd.play('gallop', .7); this.spawn(5, 0, 0); }
  units(dt, A, E, n, moving) {
    let rank = 0; const all = this.all ||= []; all.length = 0;
    for (const u of A) if (u.state === 'on') { u.rank = rank++; all.push(u); } for (const u of E) if (u.state === 'on') { if (u.side === 0) u.rank = rank++; all.push(u); }
    let clash = 0, grip = 0;
    for (const u of all) {
      u.cdt -= dt; u.stabT += dt; u.hitT = Math.max(0, (u.hitT || 0) - dt); let tx, tz, sp = 0, best = null, bd = 1e9;
      for (const o of all) if (o.side !== u.side) { const d = (o.px - u.px) ** 2 + (o.pz - u.pz) ** 2; if (d < bd) { bd = d; best = o; } } bd = Math.sqrt(bd);
      // わら束の家来は、一揆勢のそばに来ると味方になる
      if (u.straw && u.side === 1 && Math.hypot(this.ax - u.px, this.az - u.pz) < 6) { u.side = 0; u.hp = WAR.hp; this.ui.join(u); snd.play('tap', .8); continue; }
      u.tg = null;
      if (u.fear > 0) { u.fear = Math.max(0, u.fear - dt); const L = this.lord.g.position, d = Math.hypot(u.px - L.x, u.pz - L.z) || 1; tx = u.px + (u.px - L.x) / d * 4; tz = u.pz + (u.pz - L.z) / d * 4; sp = WAR.speed * .95; }
      else if (u.side === 0) {
        const a = u.rank * 2.4, d = .66 * Math.sqrt(u.rank + .5), fx = this.cx + Math.cos(a) * d * 1.15, fz = this.cz + Math.sin(a) * d;
        if (best && bd < WAR.reach) { u.tg = best; if (moving) { tx = fx; tz = fz; sp = WAR.speed * .8 * this.slow; } } else if (best && bd < 3.4 && !moving) { tx = best.px; tz = best.pz; sp = WAR.speed * .8; u.tg = best; } else { tx = fx; tz = fz; const q = Math.hypot(tx - u.px, tz - u.pz); sp = q < .25 ? 0 : Math.min(WAR.speed * 1.18, q * 3.5); }
      } else if (u.archer) { const d = Math.hypot(this.ax - u.px, this.az - u.pz); if (bd < WAR.reach) u.tg = best; else if (d > 10) { tx = this.ax; tz = this.az; sp = WAR.foeSpeed; } else if (best) u.face = Math.atan2(best.px - u.px, best.pz - u.pz); }
      else if (best) { u.tg = best; if (bd > WAR.reach * .85) { tx = best.px; tz = best.pz; sp = WAR.foeSpeed; } }
      if (sp > 0) { const dx = tx - u.px, dz = tz - u.pz, l = Math.hypot(dx, dz) || 1; u.px += dx / l * sp * dt; u.pz += dz / l * sp * dt; if (sp > .5) u.face = Math.atan2(dx, dz); u.run += dt * (4 + sp * 2.2); u.act = u.fear ? 'flee' : 'run'; } else u.act = 'stand';
      if (u.tg && bd < WAR.reach && !u.fear) {
        if (u.side === 1) grip++;
        if (!moving || u.side === 1) u.face = Math.atan2(u.tg.px - u.px, u.tg.pz - u.pz); clash++;
        if (u.cdt <= 0) { u.cdt = r(.75, 1.25); u.stabT = 0; const back = Math.cos(near(u.face, u.tg.face) - u.tg.face) > .2 ? 2 : 1; if (Math.random() < (u.side ? WAR.foeHit : WAR.hit)) { this.hurt(u.tg, back); if (Math.random() < .5) this.bits.burst(u.tg.px, .9, u.tg.pz, 2, '#8a7a60', 1.5, .6); } }
      }
      if (u.stabT < .38) u.act = 'stab';
      u.px = Math.max(-9.3, Math.min(9.3, u.px)); u.pz = Math.max(this.st.goal === 'fort' ? -7.4 : -30, Math.min(53, u.pz));
    }
    this.grip = grip;
    // 重なりをほどく
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.px - a.px, dz = b.pz - a.pz, d = dx * dx + dz * dz, R = a.side === b.side ? .62 : .8; if (d < R * R && d > 1e-5) { const l = Math.sqrt(d), k = (R - l) / l * .5 * Math.min(1, dt * 12); a.px -= dx * k; a.pz -= dz * k; b.px += dx * k; b.pz += dz * k; } }
    this.clashT -= dt; if (clash > 2 && this.clashT <= 0) { this.clashT = r(.12, .3); snd.play('clash', .3, r(.8, 1.3)); if (Math.random() < .12) snd.play('yell', .22, r(.9, 1.15)); this.ui.photo(); }
    for (const list of [A, E]) for (const u of list) { if (u.state === 'on') { u.x = u.px; u.ex = 0; u.dz = u.pz; } }
  }
  missiles(dt, A, E) {
    // 弓。地面の印が濃くなったら矢が降る
    const ar = E.filter(u => u.state === 'on' && u.side === 1 && u.archer); this.arrowT -= dt;
    if ((ar.length || this.st.goal === 'fort' && this.az < 12) && this.arrowT <= 0 && this.won === null) {
      this.arrowT = r(2.6, 3.8); const k = this.marks.find(k => k.t <= 0); if (k) { k.t = WAR.arrowWarn; k.o.position.x = this.ax + r(-.8, .8); k.o.position.z = this.az + r(-1, 1); k.src = ar.slice(0, 5); k.fired = false; }
    }
    for (const k of this.marks) {
      if (k.t <= 0) { k.o.visible = false; continue; } const q = 1 - k.t / WAR.arrowWarn; k.o.visible = true; k.o.scale.setScalar(WAR.arrowR); k.o.material.opacity = .16 + q * .42; k.t -= dt; const X = k.o.position.x, Z = k.o.position.z;
      if (k.t < .55 && !k.fired) { k.fired = true; snd.play('arrow', .5); for (let i = 0; i < 9; i++) { const s = k.src[i % (k.src.length || 1)], a = r(0, 6.3), d = Math.sqrt(Math.random()) * WAR.arrowR; this.shoot(s ? s.px : r(-7, 7), s ? 1.4 : 5, s ? s.pz : -12, X + Math.cos(a) * d, .1, Z + Math.sin(a) * d, .55, 4); } for (const s of k.src) s.stabT = .1; }
      if (k.t <= 0) for (const u of A) if (u.state === 'on' && Math.hypot(u.px - X, u.pz - Z) < WAR.arrowR && Math.random() < .5) this.hurt(u, 2);
    }
    for (let i = 0; i < this.nShot; i++) {
      const s = this.shots[i]; s.t += dt; const k = s.t / s.d; if (k >= (s.arc ? 5 : 1)) { m.makeScale(0, 0, 0); this.arrows.setMatrixAt(i, m); continue; }
      if (k < 1) { const vy = s.Y - s.y + s.arc * PI * Math.cos(k * PI), vx = s.X - s.x, vz = s.Z - s.z; v.set(vx, vy, vz).normalize(); q.setFromUnitVectors(UP, v); s.q = (s.q || new T.Quaternion()).copy(q); v.set(s.x + vx * k, s.y + (s.Y - s.y) * k + Math.sin(k * PI) * s.arc, s.z + vz * k); } else { q.copy(s.q); v.set(s.X, s.Y + .2, s.Z); }
      sc.setScalar(s.arc ? 1 : .22); m.compose(v, q, sc); this.arrows.setMatrixAt(i, m);
    }
    this.arrows.instanceMatrix.needsUpdate = true;
  }
  camera(cam, look, dt, wide, snap) { const k = snap ? 1 : Math.min(1, dt * 4); this.sx += (this.ax_() * .55 - this.sx) * k; this.sz = snap ? this.cz : this.sz + ((this.az ?? this.cz) - this.sz) * k; cam.fov = wide ? 42 : 52; cam.position.set(this.sx, wide ? 7.4 : 9.6, this.sz + (wide ? 9.5 : 10.2)); look.set(this.sx, .6, this.sz - (wide ? 4.2 : 3.6)); cam.lookAt(look); cam.updateProjectionMatrix(); }
  ax_() { return this.ax || 0; }
}
const UP = new T.Vector3(0, 1, 0);
