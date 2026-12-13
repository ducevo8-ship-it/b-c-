import * as THREE from 'three';
import { createWorld, Islands } from './world.js';
import { Raft } from './raft.js';
import { Inventory, Flotsam, ITEMS } from './items.js';
import { Player } from './player.js';
import { Shark, Fish } from './shark.js';
import { UI } from './ui.js';
const dom = document.getElementById('c'), renderer = new THREE.WebGLRenderer({ canvas: dom, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 1500);
const g = { scene, camera, dom, started: false, dead: false, dist: 0, speed: 1.6, day: .08, hint: '', time: 0, shark: null };
g.world = createWorld(scene); g.raft = new Raft(scene); g.inv = new Inventory(); g.flotsam = new Flotsam(scene); g.islands = new Islands(scene);
g.fish = new Fish(g); g.ui = new UI(g.inv); g.ui.game = g; g.player = new Player(g);
g.craft = id => { if (g.inv.craft(id)) g.ui.msg('Đã chế tạo ' + ITEMS[id].n); };
g.die = () => {
  if (g.dead) return; g.dead = true; document.exitPointerLock(); g.ui.craftOpen = false; document.getElementById('craft').hidden = true;
  document.getElementById('dtext').textContent = `Bạn sống được ${(g.time / 60).toFixed(1)} phút và trôi ${g.dist | 0} m`; document.getElementById('dead').hidden = false;
};
document.getElementById('play').onclick = () => { g.started = true; document.getElementById('start').hidden = true; document.getElementById('hud').hidden = false; dom.requestPointerLock(); g.ui.msg('Chọn 🪝 và ném ra biển để vớt đồ trôi'); };
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
let shark = null, sharkT = 45, last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; g.time += dt; const live = g.started && !g.dead;
  g.speed = g.raft.hasSail() ? 3.4 : 1.6; if (live) g.dist += g.speed * dt;
  g.player.update(dt, g.time); g.raft.update(dt, g.time, g); g.flotsam.update(dt, g.time, g.speed); g.islands.update(dt, g.speed); g.fish.update(dt, g.time, g.raft.center());
  if (live) {
    if (!shark) { sharkT -= dt; if (sharkT <= 0) { shark = new Shark(g); g.ui.msg('🦈 Cá mập đang tới! Chế giáo (phím C) để đuổi nó'); } }
    else { shark.update(dt, g.time); if (shark.gone) { shark = null; sharkT = 40 + Math.random() * 30; } }
  }
  g.shark = shark; g.day = g.world.update(dt, g.time, camera); g.ui.render(g); renderer.render(scene, camera); requestAnimationFrame(loop);
}
window.__g = g; requestAnimationFrame(loop);
