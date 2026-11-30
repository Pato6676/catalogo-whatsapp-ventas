// Vista de tienda: cabecera, filtros, rejilla y detalle de producto.
import { h, $, clear, money, normText, openDialog, closeDialog, toast } from './utils.js';
import { getData } from './state.js';
import { productImage, logoEl } from './components.js';
import { addItem, effectiveSel, unitPrice, cartCount, totals } from './cart.js';

const ui = { q: '', cat: 'Todo', sort: 'rel' };

export function renderHeader() {
  const { tienda, logo } = getData();
  document.title = tienda.nombre + (tienda.eslogan ? ' · ' + tienda.eslogan : '');
  $('#storeName').textContent = tienda.nombre;
  $('#storeTagline').textContent = tienda.eslogan;
  $('#storeTagline').hidden = !tienda.eslogan;
  clear($('#logoSlot')).append(logoEl(logo, tienda.nombre, 44));
  const f = $('#footerInfo');
  clear(f);
  const rows = [
    ['📍', tienda.ciudad], ['🛍️', tienda.recoger && tienda.modalidades.recoger ? 'Recoger: ' + tienda.recoger : ''],
    ['🛵', tienda.envio && tienda.modalidades.envio ? 'Envío: ' + tienda.envio : ''],
    ['🗓️', tienda.apartado && tienda.modalidades.apartado ? 'Apartado: ' + tienda.apartado : ''],
  ].filter((r) => r[1]);
  rows.forEach(([i, t]) => f.append(h('p', {}, h('span', { 'aria-hidden': 'true' }, i + ' '), t)));
}

export function renderCartBadges() {
  const n = cartCount();
  const badge = $('#cartCount');
  badge.textContent = String(n); badge.hidden = n === 0;
  const bar = $('#cartBar');
  bar.hidden = n === 0;
  if (n) $('#cartBarText').textContent = `Ver carrito · ${n} ${n === 1 ? 'artículo' : 'artículos'} · ${money(totals('recoger').subtotal)}`;
}

function filtered() {
  const { productos } = getData();
  const q = normText(ui.q);
  let list = productos.filter((p) => (ui.cat === 'Todo' || p.categoria === ui.cat)
    && (!q || normText([p.nombre, p.categoria, p.descripcion, p.etiquetas.join(' ')].join(' ')).includes(q)));
  if (ui.sort === 'asc') list = [...list].sort((a, b) => a.precio - b.precio);
  else if (ui.sort === 'desc') list = [...list].sort((a, b) => b.precio - a.precio);
  else if (ui.sort === 'az') list = [...list].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return list;
}

function card(p) {
  const desde = p.opciones.length ? 'Desde ' : '';
  const el = h('article', { class: 'card' + (p.agotado ? ' soldout' : ''), tabindex: '0', role: 'button', 'aria-label': `${p.nombre}, ${money(p.precio)}${p.agotado ? ', agotado' : ''}` },
    h('div', { class: 'card-media' }, productImage(p),
      p.agotado ? h('span', { class: 'ribbon' }, 'Agotado') : (p.etiquetas[0] ? h('span', { class: 'ribbon tag' }, p.etiquetas[0]) : null)),
    h('div', { class: 'card-body' },
      h('span', { class: 'card-cat' }, p.categoria),
      h('h3', { class: 'card-title' }, p.nombre),
      h('div', { class: 'card-foot' },
        h('strong', { class: 'price' }, desde + money(p.precio)),
        h('button', { class: 'btn-mini', type: 'button', disabled: p.agotado, 'aria-label': 'Ver ' + p.nombre }, p.agotado ? '—' : (p.opciones.length ? 'Elegir' : '+ Agregar')))));
  const open = () => openProduct(p.id);
  el.addEventListener('click', (e) => {
    if (e.target.closest('.btn-mini') && !p.agotado && !p.opciones.length) { addItem(p, {}, 1); toast(`${p.nombre} agregado al carrito`); return; }
    open();
  });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  return el;
}

export function renderCatalog() {
  const { productos } = getData();
  const cats = ['Todo', ...new Set(productos.map((p) => p.categoria))];
  if (!cats.includes(ui.cat)) ui.cat = 'Todo';
  const chips = clear($('#chips'));
  cats.forEach((c) => chips.append(h('button', {
    type: 'button', class: 'chip' + (c === ui.cat ? ' on' : ''), 'aria-pressed': String(c === ui.cat),
    onclick: () => { ui.cat = c; renderCatalog(); },
  }, c)));
  const list = filtered();
  const grid = clear($('#grid'));
  list.forEach((p) => grid.append(card(p)));
  $('#empty').hidden = list.length > 0;
  $('#emptyText').textContent = productos.length ? 'No encontramos productos con ese filtro.' : 'Aún no hay productos. Abre el Estudio de tienda para agregar el primero.';
  $('#resultInfo').textContent = productos.length ? `${list.length} ${list.length === 1 ? 'producto' : 'productos'}` : '';
}

export function initShopControls() {
  $('#search').addEventListener('input', (e) => { ui.q = e.target.value.slice(0, 80); renderCatalog(); });
  $('#sort').addEventListener('change', (e) => { ui.sort = e.target.value; renderCatalog(); });
}

/* ---------- Detalle de producto ---------- */
export function openProduct(id) {
  const p = getData().productos.find((x) => x.id === id);
  if (!p) return;
  const dlg = $('#dlgProduct');
  let qty = 1;
  const sel = effectiveSel(p, {});
  const priceEl = h('strong', { class: 'price big' });
  const qtyEl = h('output', { class: 'qty-val', 'aria-live': 'polite' }, '1');
  const refresh = () => { priceEl.textContent = money(unitPrice(p, sel) * qty); qtyEl.textContent = String(qty); };

  const optionBlocks = p.opciones.map((o) => h('fieldset', { class: 'opt' },
    h('legend', {}, o.nombre),
    h('div', { class: 'opt-values' }, o.valores.map((v) => {
      const id = `o_${p.id}_${o.nombre}_${v.etiqueta}`.replace(/[^\w]/g, '_');
      const input = h('input', { type: 'radio', name: 'opt_' + o.nombre, id, checked: sel[o.nombre] === v.etiqueta });
      input.addEventListener('change', () => { sel[o.nombre] = v.etiqueta; refresh(); });
      return h('label', { class: 'opt-chip', for: id }, input,
        h('span', {}, v.etiqueta + (v.extra ? ` (${v.extra > 0 ? '+' : '−'}${money(Math.abs(v.extra))})` : '')));
    }))));

  clear(dlg).append(h('div', { class: 'sheet' },
    h('button', { class: 'x', type: 'button', 'aria-label': 'Cerrar', onclick: () => closeDialog(dlg) }, '✕'),
    h('div', { class: 'detail-media' }, productImage(p, 'big')),
    h('div', { class: 'detail-body' },
      h('span', { class: 'card-cat' }, p.categoria),
      h('h2', {}, p.nombre),
      p.etiquetas.length ? h('div', { class: 'tags' }, p.etiquetas.map((t) => h('span', { class: 'tag-pill' }, t))) : null,
      p.descripcion ? h('p', { class: 'desc' }, p.descripcion) : null,
      optionBlocks,
      p.agotado
        ? h('p', { class: 'soldout-note' }, 'Este producto está agotado por ahora. Escríbenos para avisarte cuando regrese.')
        : h('div', { class: 'buy' },
          h('div', { class: 'stepper' },
            h('button', { type: 'button', 'aria-label': 'Menos', onclick: () => { qty = Math.max(1, qty - 1); refresh(); } }, '−'),
            qtyEl,
            h('button', { type: 'button', 'aria-label': 'Más', onclick: () => { qty = Math.min(99, qty + 1); refresh(); } }, '+')),
          priceEl,
          h('button', { class: 'btn primary grow', type: 'button', onclick: () => { addItem(p, sel, qty); closeDialog(dlg); toast(`${p.nombre} agregado al carrito`); } }, 'Agregar al carrito')))));
  refresh();
  openDialog(dlg);
}
