import { ITEMS, RECIPES } from './items.js';
const $ = id => document.getElementById(id);
export class UI {
  constructor(inv) { this.inv = inv; this.craftOpen = false; this.ver = -1; this.selShown = -1; }
  msg(t) { const m = $('msg'); m.textContent = t; m.classList.add('on'); clearTimeout(this.mt); this.mt = setTimeout(() => m.classList.remove('on'), 2600); }
  flash() { const f = $('flash'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 160); }
  toggleCraft() { this.craftOpen = !this.craftOpen; $('craft').hidden = !this.craftOpen; if (this.craftOpen) { document.exitPointerLock(); this.ver = -1; } }
  buildCraft() {
    const inv = this.inv;
    $('craft').innerHTML = '<h2>Chế tạo <small>(C hoặc Tab để đóng)</small></h2>' + RECIPES.map(r => {
      const it = ITEMS[r.id], own = it.tool && inv.get(r.id), ok = inv.can(r.cost) && !own;
      return `<div class="rc"><i>${it.e}</i><div><b>${it.n}</b><p>${Object.entries(r.cost).map(([k, n]) => `<span class="${inv.get(k) >= n ? '' : 'no'}">${ITEMS[k].e}${n}</span>`).join('')}</p><em>${r.d}</em></div><button data-id="${r.id}" ${ok ? '' : 'disabled'}>${own ? 'Đã có' : 'Chế tạo'}</button></div>`;
    }).join('');
    $('craft').querySelectorAll('button').forEach(b => b.onclick = () => this.game.craft(b.dataset.id));
  }
  render(g) {
    const s = g.player.st, inv = this.inv, hb = inv.hotbar(); if (g.player.sel >= hb.length) g.player.sel = 0;
    $('bhp').style.width = Math.max(0, s.hp) + '%'; $('bfd').style.width = Math.max(0, s.food) + '%'; $('bwt').style.width = Math.max(0, s.water) + '%';
    const h = (6 + g.day * 24) % 24; $('clock').textContent = '🕐 ' + String(h | 0).padStart(2, '0') + ':' + String((h % 1) * 60 | 0).padStart(2, '0');
    $('dist').textContent = '🧭 ' + (g.dist | 0) + ' m'; $('hint').style.display = g.hint ? '' : 'none'; $('hint').textContent = g.hint || '';
    if (inv.ver !== this.ver || g.player.sel !== this.selShown) {
      this.ver = inv.ver; this.selShown = g.player.sel;
      $('hotbar').innerHTML = hb.map((k, i) => `<div class="slot${i === g.player.sel ? ' on' : ''}"><u>${i + 1}</u><i>${ITEMS[k].e}</i>${ITEMS[k].tool ? '' : '<b>' + inv.get(k) + '</b>'}</div>`).join('');
      $('res').innerHTML = ['wood', 'plastic', 'scrap'].map(k => `<span>${ITEMS[k].e} ${inv.get(k)}</span>`).join('');
      if (this.craftOpen) this.buildCraft();
    }
  }
}
