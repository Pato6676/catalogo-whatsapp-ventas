// Modelo del carrito (persistente) y cálculo de totales.
import { str, num, debounce } from './utils.js';
import { getData } from './state.js';

const KEY = 'catalogoexpress.cart.v1';
let items = [];
const listeners = new Set();

export const subscribeCart = (fn) => { listeners.add(fn); };
const notify = () => { listeners.forEach((f) => f()); save(); };
const save = debounce(() => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* sin storage */ } }, 150);

export function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    items = (Array.isArray(raw) ? raw : []).slice(0, 100).map((i) => ({
      id: str(i?.id, 40), qty: num(i?.qty, 1, 99, 1),
      sel: Object.fromEntries(Object.entries(i?.sel || {}).slice(0, 8).map(([k, v]) => [str(k, 30), str(v, 40)])),
    })).filter((i) => i.id);
  } catch { items = []; }
}

const keyOf = (id, sel) => id + '|' + Object.keys(sel).sort().map((k) => k + '=' + sel[k]).join(';');

/** Selección efectiva (valida contra el producto actual; usa la 1.ª opción si falta). */
export function effectiveSel(p, sel = {}) {
  const out = {};
  for (const o of p.opciones) out[o.nombre] = o.valores.some((v) => v.etiqueta === sel[o.nombre]) ? sel[o.nombre] : o.valores[0].etiqueta;
  return out;
}
export function unitPrice(p, sel) {
  let u = p.precio;
  for (const o of p.opciones) u += o.valores.find((v) => v.etiqueta === sel[o.nombre])?.extra || 0;
  return Math.max(0, Math.round(u * 100) / 100);
}

export function addItem(p, sel, qty = 1) {
  const s = effectiveSel(p, sel);
  const k = keyOf(p.id, s);
  const found = items.find((i) => keyOf(i.id, effectiveSel(p, i.sel)) === k);
  if (found) found.qty = Math.min(99, found.qty + qty);
  else items.push({ id: p.id, qty: Math.min(99, qty), sel: s });
  notify();
}
export function setQty(index, qty) {
  if (!items[index]) return;
  if (qty < 1) items.splice(index, 1); else items[index].qty = Math.min(99, qty);
  notify();
}
export const removeAt = (i) => { items.splice(i, 1); notify(); };
export const clearCart = () => { items = []; notify(); };

/** Líneas con datos vivos del catálogo. Los productos borrados se descartan. */
export function lines() {
  const { productos } = getData();
  const out = [];
  items.forEach((it, index) => {
    const p = productos.find((x) => x.id === it.id);
    if (!p) return;
    const sel = effectiveSel(p, it.sel);
    const unit = unitPrice(p, sel);
    out.push({ index, p, sel, qty: it.qty, unit, total: unit * it.qty, agotado: p.agotado });
  });
  return out;
}

export function totals(mode) {
  const { tienda } = getData();
  const ls = lines().filter((l) => !l.agotado);
  const subtotal = ls.reduce((s, l) => s + l.total, 0);
  const count = ls.reduce((s, l) => s + l.qty, 0);
  let envio = 0, gratis = false;
  if (mode === 'envio' && tienda.costoEnvio > 0) {
    if (tienda.envioGratisDesde > 0 && subtotal >= tienda.envioGratisDesde) gratis = true;
    else envio = tienda.costoEnvio;
  }
  return { subtotal, envio, gratis, total: subtotal + envio, count, lines: ls };
}

export const cartCount = () => lines().filter((l) => !l.agotado).reduce((s, l) => s + l.qty, 0);
