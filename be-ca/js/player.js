import * as THREE from 'three';
import { waveH } from './world.js';
import { S } from './raft.js';
import { ITEMS } from './items.js';
const V = THREE.Vector3, M = (geo, c) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: .6 }));
const HINT = { hook: 'Chuột trái: ném móc câu vớt đồ trôi', spear: 'Chuột trái: đâm cá mập / săn cá nổi', tile: 'Chuột trái: đặt ô bè (nhìn vào chỗ sát mép bè)', grill: 'Chuột trái: đặt bếp lên 1 ô bè', purifier: 'Chuột trái: đặt máy lọc lên 1 ô bè', sail: 'Chuột trái: dựng buồm (chỉ 1 cái)', fish: 'Chuột trái: ăn cá sống (nướng sẽ no hơn)', cooked: 'Chuột trái: ăn cá nướng', water: 'Chuột trái: uống nước' };
export class Player {
  constructor(g) {
    this.g = g; this.pos = new V(S * .5, .45, S * .5); this.vy = 0; this.yaw = -Math.PI / 2; this.pitch = -.15; this.swim = false; this.sel = 0; this.cd = 0; this.stabT = 0; this.k = {}; this.locked = false;
    this.st = { hp: 100, food: 100, water: 100 }; this.hook = { phase: 'idle', t: 0, from: new V(), to: new V(), pos: new V() };
    g.camera.rotation.order = 'YXZ'; g.scene.add(g.camera);
    this.vHook = new THREE.Group(); const hk = M(new THREE.CylinderGeometry(.02, .02, .5, 6), 0x6b4a2a); hk.rotation.x = Math.PI / 2; const hb = M(new THREE.TorusGeometry(.07, .02, 6, 10, 4), 0xb0b0b0); hb.position.z = -.28; this.vHook.add(hk, hb);
    this.vSpear = new THREE.Group(); const sh = M(new THREE.CylinderGeometry(.022, .022, 1.5, 6), 0x7a5a30); sh.rotation.x = -Math.PI / 2; const tp = M(new THREE.ConeGeometry(.05, .2, 6), 0xcfd6dc); tp.rotation.x = -Math.PI / 2; tp.position.z = -.85; this.vSpear.add(sh, tp);
    this.hand = new THREE.Group(); this.hand.position.set(.32, -.3, -.55); this.hand.add(this.vHook, this.vSpear); g.camera.add(this.hand);
    this.hookMesh = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0x888888 })); this.hookMesh.visible = false; g.scene.add(this.hookMesh);
    this.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V(), new V()]), new THREE.LineBasicMaterial({ color: 0xeeeeee })); this.line.visible = false; this.line.frustumCulled = false; g.scene.add(this.line);
    this.bind();
  }
  bind() {
    const g = this.g, d = g.dom;
    d.addEventListener('click', () => { if (g.started && !g.dead && !this.locked && !g.ui.craftOpen) d.requestPointerLock(); });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === d; });
    addEventListener('mousemove', e => { if (!this.locked) return; this.yaw -= e.movementX * .0022; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * .0022)); });
    addEventListener('mousedown', e => { if (this.locked && e.button === 0) this.use(); });
    addEventListener('wheel', e => { const n = g.inv.hotbar().length; if (n) this.sel = (this.sel + (e.deltaY > 0 ? 1 : -1) + n) % n; });
    addEventListener('blur', () => { this.k = {}; });
    addEventListener('keyup', e => { this.k[e.code] = 0; });
    addEventListener('keydown', e => {
      this.k[e.code] = 1;
      if (e.code === 'Tab') e.preventDefault();
      if (!g.started || g.dead) return;
      if (e.code === 'KeyC' || e.code === 'Tab') g.ui.toggleCraft();
      else if (e.code === 'KeyE') this.interact();
      else if (/^Digit[1-9]$/.test(e.code)) this.sel = +e.code.slice(5) - 1;
    });
  }
  dir() { const d = new V(); this.g.camera.getWorldDirection(d); return d; }
  hurt(n) { this.st.hp -= n; this.g.ui.flash(); }
  handPos() { const d = this.dir(), c = this.g.camera.position; return new V(c.x + d.x * .6, c.y - .35 + d.y * .6, c.z + d.z * .6); }
  aimCell() { const o = this.g.camera.position, d = this.dir(); if (d.y > -.05) return null; const t = (.3 - o.y) / d.y; return t > 14 ? null : this.g.raft.cell(o.x + d.x * t, o.z + d.z * t); }
  nearObj() { let b = null, bd = 2.8; for (const o of this.g.raft.objs.values()) { const d = Math.hypot(o.i * S - this.pos.x, o.j * S - this.pos.z); if (d < bd) { bd = d; b = o; } } return b; }
  use() {
    const g = this.g, it = g.inv.hotbar()[this.sel]; if (!it || this.cd > 0) return;
    if (it === 'hook') this.throwHook(); else if (it === 'spear') this.stab();
    else if (it === 'tile') { if (this.gOk) { g.raft.addTile(...this.gCell); g.inv.add('tile', -1); g.ui.msg('Đã đặt thêm 1 ô bè'); this.cd = .25; } }
    else if (ITEMS[it].place) { if (this.gOk) { g.raft.addObj(...this.gCell, it); g.inv.add(it, -1); g.ui.msg('Đã đặt ' + ITEMS[it].n); this.cd = .3; } }
    else { const s = this.st; if (it === 'fish') s.food = Math.min(100, s.food + 12); else if (it === 'cooked') s.food = Math.min(100, s.food + 32); else s.water = Math.min(100, s.water + 45); g.inv.add(it, -1); this.cd = .4; }
  }
  throwHook() {
    const h = this.hook; if (h.phase !== 'idle') return; const o = this.g.camera.position, d = this.dir();
    const t = Math.min(18, d.y < -.03 ? -o.y / d.y : 16); h.from.copy(this.handPos()); h.to.set(o.x + d.x * t, 0, o.z + d.z * t); h.phase = 'out'; h.t = 0; this.cd = .3;
  }
  stab() {
    const g = this.g, o = g.camera.position, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); this.cd = .55; this.stabT = .3;
    const sh = g.shark; if (sh && !sh.dying) { const dx = sh.pos.x - o.x, dz = sh.pos.z - o.z, d = Math.hypot(dx, dz); if (d < 5 && (dx * fx + dz * fz) / (d || 1) > .5) sh.hit(); }
    const n = g.fish.hit(o, fx, fz, 3.8); if (n) { g.inv.add('fish', n); g.ui.msg('+' + n + ' 🐟 Cá sống'); }
  }
  collect(x, z, r) {
    const got = this.g.flotsam.take(x, z, r); if (!got.length) return; got.forEach(k => this.g.inv.add(k));
    this.g.ui.msg('+ ' + [...new Set(got)].map(k => ITEMS[k].e + ' ' + ITEMS[k].n).join(', '));
  }
  interact() {
    const o = this.nearObj(), g = this.g; if (!o) return;
    if (o.type === 'grill') { if (o.cook > 0) g.ui.msg('Đang nướng…'); else if (g.inv.get('fish') > 0) { g.inv.add('fish', -1); o.cook = 6; g.ui.msg('🔥 Đang nướng cá (6 giây)…'); } else g.ui.msg('Cần cá sống để nướng'); }
    else if (o.type === 'purifier') { if (o.water > 0) { g.inv.add('water', o.water); g.ui.msg('+' + o.water + ' 💧 Nước sạch'); o.water = 0; } else g.ui.msg('Máy lọc đang làm nước… (' + Math.ceil(25 - o.t) + 's)'); }
  }
  updHook(dt, t) {
    const h = this.hook, m = this.hookMesh, ln = this.line; if (h.phase === 'idle') { m.visible = ln.visible = false; return; } m.visible = ln.visible = true;
    if (h.phase === 'out') { h.t += dt / .55; const u = Math.min(1, h.t); h.pos.lerpVectors(h.from, h.to, u); h.pos.y += Math.sin(Math.PI * u) * 2.2; if (h.t >= 1) { h.phase = 'back'; h.t = 0; h.from.copy(h.to); } }
    else { h.t += dt / 1.5; h.pos.lerpVectors(h.from, this.handPos(), Math.min(1, h.t)); h.pos.y = Math.max(h.pos.y, waveH(h.pos.x, h.pos.z, t) + .05); if (h.t >= 1) h.phase = 'idle'; }
    m.position.copy(h.pos); const pa = ln.geometry.attributes.position, hd = this.handPos(); pa.setXYZ(0, h.pos.x, h.pos.y, h.pos.z); pa.setXYZ(1, hd.x, hd.y, hd.z); pa.needsUpdate = true;
    this.collect(h.pos.x, h.pos.z, 1.8);
  }
  updGhost() {
    const raft = this.g.raft, it = this.g.inv.hotbar()[this.sel], gh = raft.ghost; gh.visible = false; this.gOk = false; if (!it || !ITEMS[it].place) return;
    const c = this.aimCell(); if (!c) return; const [i, j] = c;
    this.gOk = it === 'tile' ? raft.canPlace(i, j) : raft.has(i, j) && !raft.objs.has(raft.key(i, j)) && (it !== 'sail' || !raft.hasSail());
    this.gCell = c; gh.visible = true; gh.material.color.set(this.gOk ? 0x44ff88 : 0xff4455); gh.position.set(i * S, raft.group.position.y - .02, j * S);
  }
  update(dt, t) {
    const g = this.g, p = this.pos, k = this.k, raft = g.raft, deck = raft.group.position.y, live = g.started && !g.dead;
    const f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), r = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    if (live && (f || r)) { const sp = this.swim ? 2.8 : (k.ShiftLeft ? 5.6 : 3.6), l = Math.hypot(f, r), s = Math.sin(this.yaw), c = Math.cos(this.yaw); p.x += (-s * f + c * r) / l * sp * dt; p.z += (-c * f - s * r) / l * sp * dt; }
    const onRaft = raft.onTile(p.x, p.z), wy = waveH(p.x, p.z, t), ground = onRaft ? deck : -99;
    if (p.y <= ground + .001 && this.vy <= 0) { p.y = ground; this.vy = 0; this.swim = false; if (live && k.Space) this.vy = 6; }
    else { this.vy -= 18 * dt; p.y += this.vy * dt; if (!onRaft && p.y <= wy - 1.1) { this.swim = true; this.vy = 0; p.y = wy - 1.1; } }
    g.camera.position.set(p.x, p.y + 1.6, p.z); g.camera.rotation.set(this.pitch, this.yaw, 0);
    this.cd -= dt; this.stabT -= dt;
    const it = g.inv.hotbar()[this.sel]; this.vHook.visible = it === 'hook'; this.vSpear.visible = it === 'spear';
    this.vSpear.position.z = this.stabT > 0 ? -Math.sin((1 - this.stabT / .3) * Math.PI) * .6 : 0;
    this.updHook(dt, t); this.updGhost(); if (this.swim && live) this.collect(p.x, p.z, 1.5);
    if (live) {
      const s = this.st; s.food = Math.max(0, s.food - .09 * dt); s.water = Math.max(0, s.water - .13 * dt);
      if (s.food <= 0 || s.water <= 0) s.hp -= 1.3 * dt; else if (s.hp > 0 && s.food > 50 && s.water > 50) s.hp = Math.min(100, s.hp + .6 * dt);
      if (s.hp <= 0) g.die();
    }
    const o = this.nearObj(); let h = HINT[it] || ''; if (o && o.type !== 'sail') h = 'E: ' + (o.type === 'grill' ? 'nướng cá' : 'lấy nước sạch') + '   |   ' + h;
    g.hint = live ? h : '';
  }
}
