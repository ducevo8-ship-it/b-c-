import * as THREE from 'three';
import { waveH } from './world.js';
export const S = 2.5, DECK = .45;
function plankTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    g.fillStyle = `hsl(${28 + Math.random() * 8},${35 + Math.random() * 10}%,${32 + Math.random() * 10}%)`; g.fillRect(0, i * 32, 128, 32);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 32 + 30, 128, 2);
    for (let k = 0; k < 5; k++) { g.strokeStyle = 'rgba(0,0,0,.12)'; g.beginPath(); const y = i * 32 + 4 + k * 5; g.moveTo(0, y); g.lineTo(128, y + Math.random() * 2); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const M = (geo, c, o = {}) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o }));
export class Raft {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group); this.tiles = new Map(); this.objs = new Map();
    this.mat = new THREE.MeshStandardMaterial({ map: plankTex(), roughness: .9 }); this.floatMat = new THREE.MeshStandardMaterial({ color: 0x2d4a7a, roughness: .6 });
    this.ghost = new THREE.Mesh(new THREE.BoxGeometry(S, .1, S), new THREE.MeshBasicMaterial({ color: 0x44ff88, transparent: true, opacity: .45 })); this.ghost.visible = false; scene.add(this.ghost);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => this.addTile(i, j));
  }
  key(i, j) { return i + ',' + j; }
  has(i, j) { return this.tiles.has(this.key(i, j)); }
  cell(x, z) { return [Math.round(x / S), Math.round(z / S)]; }
  onTile(x, z) { const [i, j] = this.cell(x, z); return this.has(i, j); }
  canPlace(i, j) { return !this.has(i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => this.has(i + a, j + b)); }
  hasSail() { return [...this.objs.values()].some(o => o.type === 'sail'); }
  center() { let x = 0, z = 0; for (const k of this.tiles.keys()) { const [i, j] = k.split(',').map(Number); x += i * S; z += j * S; } const n = this.tiles.size || 1; return { x: x / n, z: z / n }; }
  addTile(i, j) {
    const g = new THREE.Group(), top = new THREE.Mesh(new THREE.BoxGeometry(S - .06, .16, S - .06), this.mat); top.position.y = -.08; g.add(top);
    for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, S - .2, 10), this.floatMat); f.rotation.x = Math.PI / 2; f.position.set(sx * .8, -.3, 0); g.add(f); }
    g.position.set(i * S, 0, j * S); this.group.add(g); this.tiles.set(this.key(i, j), g);
  }
  removeTile(i, j) {
    if (this.tiles.size <= 1 || !this.has(i, j)) return false;
    this.group.remove(this.tiles.get(this.key(i, j))); this.tiles.delete(this.key(i, j));
    const o = this.objs.get(this.key(i, j)); if (o) { this.group.remove(o.mesh); this.objs.delete(this.key(i, j)); } return true;
  }
  addObj(i, j, type) {
    const g = new THREE.Group(), o = { type, i, j, mesh: g, t: 0, water: 0, cook: 0 };
    if (type === 'grill') {
      g.add(Object.assign(M(new THREE.BoxGeometry(.9, .5, .7), 0x333a40), { position: new THREE.Vector3(0, .25, 0) }));
      o.glow = M(new THREE.BoxGeometry(.7, .06, .5), 0xff5a1a, { emissive: 0xff4a10, emissiveIntensity: 1 }); o.glow.position.y = .52; g.add(o.glow);
    } else if (type === 'purifier') {
      g.add(Object.assign(M(new THREE.CylinderGeometry(.38, .42, .9, 14), 0x4aa3d8, { metalness: .3 }), { position: new THREE.Vector3(0, .45, 0) }));
      g.add(Object.assign(M(new THREE.ConeGeometry(.38, .35, 14), 0xdfe8ef), { position: new THREE.Vector3(0, 1.07, 0) }));
    } else {
      g.add(Object.assign(M(new THREE.CylinderGeometry(.06, .06, 4.4, 8), 0x6b4a2a), { position: new THREE.Vector3(0, 2.2, 0) }));
      const cloth = M(new THREE.PlaneGeometry(2.4, 2.8), 0xf3ead2, { side: THREE.DoubleSide }); cloth.rotation.y = Math.PI / 2; cloth.position.set(0, 2.9, 0); g.add(cloth);
    }
    g.position.set(i * S, 0, j * S); this.group.add(g); this.objs.set(this.key(i, j), o); return o;
  }
  update(dt, t, g) {
    this.group.position.y = DECK + waveH(0, 0, t) * .45; this.group.rotation.z = Math.sin(t * .7) * .012;
    for (const o of this.objs.values()) {
      if (o.type === 'purifier') { o.t += dt; if (o.t > 25 && o.water < 3) { o.t = 0; o.water++; } }
      if (o.type === 'grill' && o.cook > 0) { o.cook -= dt; o.glow.material.emissiveIntensity = 1.2 + Math.sin(t * 12) * .5; if (o.cook <= 0) { g.inv.add('cooked'); g.ui.msg('🍖 Cá nướng chín rồi!'); o.glow.material.emissiveIntensity = 1; } }
    }
  }
}
