import * as THREE from 'three';
import { waveH } from './world.js';
import { S } from './raft.js';
export class Shark {
  constructor(g) {
    this.g = g; this.hp = 100; this.state = 'circle'; this.t = 0; this.wait = 14 + Math.random() * 8; this.gone = false; this.dying = 0; this.tgt = null;
    const mat = new THREE.MeshStandardMaterial({ color: 0x66788a, roughness: .55 }), m = this.m = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat); body.scale.set(2.4, .6, .7);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xdfe8ef })); belly.scale.set(2.2, .35, .62); belly.position.y = -.2;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(.3, 1, 4), mat); fin.position.set(-.1, .8, 0); fin.rotation.z = .35;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(.4, 1.5, 4), mat); tail.position.set(-2.5, .1, 0); tail.rotation.z = Math.PI / 2;
    const tf = new THREE.Mesh(new THREE.ConeGeometry(.3, .9, 4), mat); tf.position.set(-3, .45, 0); tf.rotation.z = Math.PI / 2 + .5;
    m.add(body, belly, fin, tail, tf); g.scene.add(m);
    const c = g.raft.center(), a = Math.random() * 6.28; this.ang = a; this.R = 10 + Math.random() * 3; this.pos = new THREE.Vector3(c.x + Math.cos(a) * 45, 0, c.z + Math.sin(a) * 45);
  }
  hit() {
    this.hp -= 34; this.state = 'flee'; this.t = 0; this.g.ui.msg('🦈 Trúng rồi!');
    if (this.hp <= 0) { this.dying = .01; this.g.inv.add('fish', 3); this.g.ui.msg('Hạ được cá mập! +3 🐟'); }
  }
  update(dt, time) {
    const g = this.g, c = g.raft.center(), p = this.pos;
    if (this.dying > 0) { this.dying += dt; this.m.position.y -= dt * 1.2; this.m.rotation.z = Math.min(1.6, this.dying); if (this.dying > 3) { g.scene.remove(this.m); this.gone = true; } return; }
    this.t += dt; let tx = p.x, tz = p.z, sp = 5.5;
    if (this.state === 'circle') {
      this.ang += dt * .42; tx = c.x + Math.cos(this.ang) * this.R; tz = c.z + Math.sin(this.ang) * this.R;
      if (this.t > this.wait) {
        const pl = g.player;
        if (pl.swim && Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) < 35) this.tgt = { type: 'p' };
        else { const ks = [...g.raft.tiles.keys()]; let best = null, bd = -1; for (let n = 0; n < 3; n++) { const k = ks[Math.random() * ks.length | 0], [i, j] = k.split(',').map(Number), d = Math.hypot(i * S - c.x, j * S - c.z); if (d > bd) { bd = d; best = { type: 't', i, j }; } } this.tgt = best; }
        this.state = 'attack'; this.t = 0;
      }
    } else if (this.state === 'attack') {
      const T = this.tgt; sp = 8.5;
      if (T.type === 'p') { tx = g.player.pos.x; tz = g.player.pos.z; } else { if (!g.raft.has(T.i, T.j)) { this.state = 'flee'; this.t = 0; } tx = T.i * S; tz = T.j * S; }
      if (Math.hypot(tx - p.x, tz - p.z) < 1.9) {
        if (T.type === 'p') { if (g.player.swim) { g.player.hurt(22); g.ui.msg('🦈 Cá mập cắn bạn!'); } }
        else g.ui.msg(g.raft.removeTile(T.i, T.j) ? '🦈 Cá mập cắn mất 1 ô bè!' : '🦈 Cá mập cắn bè nhưng chỉ còn 1 ô!');
        this.state = 'flee'; this.t = 0;
      }
    } else {
      const dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz) || 1; tx = p.x + dx / l * 30; tz = p.z + dz / l * 30; sp = 6.5;
      if (this.t > 8) { this.state = 'circle'; this.t = 0; this.wait = 14 + Math.random() * 8; this.ang = Math.atan2(dz, dx); }
    }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d > .01) {
      const st = Math.min(sp * dt, d); p.x += dx / d * st; p.z += dz / d * st;
      const ta = -Math.atan2(dz, dx); let a = this.m.rotation.y, df = ((ta - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.m.rotation.y = a + df * Math.min(1, dt * 5);
    }
    this.m.position.set(p.x, waveH(p.x, p.z, time) - .12, p.z);
  }
}
export class Fish {
  constructor(g) { this.g = g; this.list = []; this.respawn = []; for (let i = 0; i < 7; i++) this.spawn(); }
  spawn() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf0a040 })); m.scale.set(1.8, .7, .6);
    const tl = new THREE.Mesh(new THREE.ConeGeometry(.16, .3, 4), m.material); tl.position.x = -.3; tl.rotation.z = Math.PI / 2; tl.scale.set(1 / 1.8, 1 / .7, 1 / .6); m.add(tl);
    this.g.scene.add(m); this.list.push({ m, ang: Math.random() * 6.28, r: 5 + Math.random() * 9, sp: (Math.random() < .5 ? -1 : 1) * (.25 + Math.random() * .25) });
  }
  update(dt, t, c) {
    for (const f of this.list) {
      f.ang += f.sp * dt; const x = c.x + Math.cos(f.ang) * f.r, z = c.z + Math.sin(f.ang) * f.r, s = Math.sign(f.sp);
      f.x = x; f.z = z; f.m.position.set(x, waveH(x, z, t) - .08, z); f.m.rotation.y = -Math.atan2(Math.cos(f.ang) * s, -Math.sin(f.ang) * s);
    }
    for (let i = this.respawn.length - 1; i >= 0; i--) { this.respawn[i] -= dt; if (this.respawn[i] <= 0) { this.respawn.splice(i, 1); this.spawn(); } }
  }
  hit(o, fx, fz, range) {
    let n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i], dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz);
      if (d < range && (dx * fx + dz * fz) / (d || 1) > .5) { this.g.scene.remove(f.m); this.list.splice(i, 1); this.respawn.push(20); n++; }
    }
    return n;
  }
}
