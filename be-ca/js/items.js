import * as THREE from 'three';
import { waveH } from './world.js';
export const ITEMS = {
  wood: { n: 'Gỗ', e: '🪵' }, plastic: { n: 'Nhựa', e: '🧴' }, scrap: { n: 'Sắt vụn', e: '🔩' },
  fish: { n: 'Cá sống', e: '🐟' }, cooked: { n: 'Cá nướng', e: '🍖' }, water: { n: 'Nước sạch', e: '💧' },
  hook: { n: 'Móc câu', e: '🪝', tool: 1 }, spear: { n: 'Giáo', e: '🔱', tool: 1 },
  tile: { n: 'Ô bè', e: '🟫', place: 1 }, grill: { n: 'Bếp nướng', e: '🔥', place: 1 }, purifier: { n: 'Máy lọc nước', e: '🚰', place: 1 }, sail: { n: 'Cánh buồm', e: '⛵', place: 1 }
};
export const RECIPES = [
  { id: 'spear', cost: { wood: 4, plastic: 2 }, d: 'Đâm cá mập và săn cá' },
  { id: 'tile', cost: { wood: 2, plastic: 1 }, d: 'Mở rộng bè thêm 1 ô' },
  { id: 'grill', cost: { wood: 3, scrap: 2 }, d: 'Nướng cá sống thành cá chín' },
  { id: 'purifier', cost: { wood: 4, plastic: 3, scrap: 2 }, d: 'Cứ 25 giây ra 1 nước sạch (tối đa 3)' },
  { id: 'sail', cost: { wood: 6, scrap: 3 }, d: 'Bè trôi nhanh gấp đôi, đi được xa hơn' }
];
export class Inventory {
  constructor() { this.c = { hook: 1 }; this.ver = 0; }
  get(k) { return this.c[k] || 0; }
  add(k, n = 1) { this.c[k] = this.get(k) + n; this.ver++; }
  can(cost) { return Object.entries(cost).every(([k, n]) => this.get(k) >= n); }
  craft(id) {
    const r = RECIPES.find(r => r.id === id); if (!r || !this.can(r.cost) || (ITEMS[id].tool && this.get(id))) return false;
    for (const [k, n] of Object.entries(r.cost)) this.c[k] -= n; this.add(id); return true;
  }
  hotbar() { return ['hook', 'spear', 'tile', 'grill', 'purifier', 'sail', 'fish', 'cooked', 'water'].filter(k => this.get(k) > 0); }
}
const LOOT = ['wood', 'wood', 'wood', 'plastic', 'plastic', 'scrap'], KEY = { plank: 'wood', plastic: 'plastic', scrap: 'scrap' };
const M = (geo, c) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: .8 }));
export class Flotsam {
  constructor(scene) { this.scene = scene; this.list = []; this.timer = 1; for (let i = 0; i < 9; i++) { this.spawn(); const o = this.list[i]; o.x = 6 + Math.random() * 28; o.z = (Math.random() - .5) * 26; } }
  spawn() {
    const r = Math.random(), type = r < .4 ? 'plank' : r < .7 ? 'plastic' : r < .82 ? 'scrap' : 'barrel';
    const m = type === 'plank' ? M(new THREE.BoxGeometry(1.5, .08, .4), 0x8a5a2b) : type === 'plastic' ? M(new THREE.BoxGeometry(.45, .14, .45), 0xcfe8f5)
      : type === 'scrap' ? M(new THREE.BoxGeometry(.55, .16, .4), 0x8d9aa5) : M(new THREE.CylinderGeometry(.4, .4, .85, 12), 0xb23a2a);
    m.rotation.y = Math.random() * 6; this.scene.add(m); this.list.push({ type, m, x: 60, z: (Math.random() - .5) * 50 });
  }
  update(dt, t, speed) {
    this.timer -= dt; if (this.timer <= 0 && this.list.length < 45) { this.timer = 1.4 + Math.random() * 1.8; this.spawn(); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i]; o.x -= speed * dt;
      if (o.x < -60) { this.scene.remove(o.m); this.list.splice(i, 1); continue; }
      o.m.position.set(o.x, waveH(o.x, o.z, t) + (o.type === 'barrel' ? .15 : .04), o.z); o.m.rotation.z = Math.sin(t + o.z) * .08;
    }
  }
  take(x, z, r) {
    const got = [];
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i]; if (Math.hypot(o.x - x, o.z - z) > r) continue;
      this.scene.remove(o.m); this.list.splice(i, 1);
      if (o.type === 'barrel') for (let k = 0, n = 2 + (Math.random() * 2 | 0); k < n; k++) got.push(LOOT[Math.random() * LOOT.length | 0]); else got.push(KEY[o.type]);
    }
    return got;
  }
}
