// Carrito, selección de modalidad, resumen y envío por WhatsApp.
import { h, $, clear, money, str, openDialog, closeDialog, toast, copyText } from './utils.js';
import { getData } from './state.js';
import { lines, totals, setQty, removeAt, clearCart } from './cart.js';
import { buildMessage, normalizePhone, waLink, MODOS } from './whatsapp.js';
import { productImage } from './components.js';

const form = { modo: '', nombre: '', telefono: '', direccion: '', notas: '' };
const FORM_KEY = 'catalogoexpress.cliente.v1';

try { Object.assign(form, JSON.parse(localStorage.getItem(FORM_KEY) || '{}'), { modo: '' }); } catch { /* ignorar */ }
const saveForm = () => { try { localStorage.setItem(FORM_KEY, JSON.stringify({ nombre: form.nombre, telefono: form.telefono, direccion: form.direccion })); } catch { /* ignorar */ } };

function availableModes() {
  const m = getData().tienda.modalidades;
  return Object.keys(MODOS).filter((k) => m[k]);
}

export function openCart() { renderCart(); openDialog($('#dlgCart')); }

export function renderCart() {
  const dlg = $('#dlgCart');
  const { tienda } = getData();
  const modes = availableModes();
  if (!modes.includes(form.modo)) form.modo = modes[0];
  const all = lines();
  const tot = totals(form.modo);
  const body = h('div', { class: 'sheet cart' });
  body.append(h('button', { class: 'x', type: 'button', 'aria-label': 'Cerrar', onclick: () => closeDialog(dlg) }, '✕'), h('h2', {}, 'Tu pedido'));

  if (!all.length) {
    body.append(h('div', { class: 'empty-cart' }, h('p', {}, 'Tu carrito está vacío.'),
      h('button', { class: 'btn primary', type: 'button', onclick: () => closeDialog(dlg) }, 'Ver productos')));
    clear(dlg).append(body); return;
  }

  body.append(h('ul', { class: 'cart-list' }, all.map((l) => h('li', { class: 'cart-line' + (l.agotado ? ' off' : '') },
    h('div', { class: 'thumb' }, productImage(l.p)),
    h('div', { class: 'cl-info' },
      h('strong', {}, l.p.nombre),
      Object.keys(l.sel).length ? h('small', {}, Object.entries(l.sel).map(([k, v]) => `${k}: ${v}`).join(' · ')) : null,
      l.agotado ? h('small', { class: 'warn' }, 'Agotado: no se incluirá en el pedido') : h('small', {}, `${money(l.unit)} c/u`),
      h('div', { class: 'cl-ctl' },
        h('div', { class: 'stepper sm' },
          h('button', { type: 'button', 'aria-label': 'Menos', onclick: () => { setQty(l.index, l.qty - 1); } }, '−'),
          h('output', {}, String(l.qty)),
          h('button', { type: 'button', 'aria-label': 'Más', onclick: () => { setQty(l.index, l.qty + 1); } }, '+')),
        h('button', { class: 'link', type: 'button', onclick: () => removeAt(l.index) }, 'Quitar'))),
    h('strong', { class: 'cl-total' }, l.agotado ? '—' : money(l.total))))));

  // Modalidad
  body.append(h('fieldset', { class: 'modes' }, h('legend', {}, 'Modalidad'),
    h('div', { class: 'mode-row' }, modes.map((k) => {
      const input = h('input', { type: 'radio', name: 'modo', value: k, checked: form.modo === k });
      input.addEventListener('change', () => { form.modo = k; renderCart(); });
      return h('label', { class: 'opt-chip' }, input, h('span', {}, MODOS[k]));
    })),
    modeNote(tienda, form.modo)));

  // Datos del cliente
  const field = (label, key, attrs = {}, tag = 'input') => {
    const el = h(tag, { id: 'c_' + key, maxlength: attrs.max || 120, autocomplete: attrs.ac || 'off', ...attrs.extra });
    el.value = form[key];
    el.addEventListener('input', () => { form[key] = str(el.value, attrs.max || 120); el.classList.remove('bad'); saveForm(); });
    return h('div', { class: 'f' }, h('label', { for: 'c_' + key }, label), el);
  };
  body.append(h('div', { class: 'cust' },
    field('Tu nombre *', 'nombre', { ac: 'name', max: 60 }),
    field('Tu teléfono (opcional)', 'telefono', { ac: 'tel', max: 24, extra: { type: 'tel', inputmode: 'tel' } }),
    form.modo === 'envio' ? field('Dirección de entrega *', 'direccion', { ac: 'street-address', max: 200 }) : null,
    field('Notas (opcional)', 'notas', { max: 300, extra: { rows: 2 } }, 'textarea')));

  // Totales
  body.append(h('dl', { class: 'totals' },
    h('div', {}, h('dt', {}, 'Subtotal'), h('dd', {}, money(tot.subtotal))),
    form.modo === 'envio' ? h('div', {}, h('dt', {}, 'Envío'), h('dd', {}, tot.gratis ? 'Gratis' : tot.envio > 0 ? money(tot.envio) : 'Por confirmar')) : null,
    h('div', { class: 'grand' }, h('dt', {}, 'Total'), h('dd', {}, money(tot.total)))));

  const err = h('p', { class: 'form-err', role: 'alert', hidden: true });
  const build = () => {
    const current = totals(form.modo);
    if (!current.lines.length) return fail('Todos los productos de tu carrito están agotados.');
    if (form.nombre.length < 2) { $('#c_nombre')?.classList.add('bad'); $('#c_nombre')?.focus(); return fail('Escribe tu nombre para el pedido.'); }
    if (form.modo === 'envio' && form.direccion.length < 5) { $('#c_direccion')?.classList.add('bad'); $('#c_direccion')?.focus(); return fail('Escribe la dirección de entrega.'); }
    err.hidden = true;
    return buildMessage({ tienda, tot: current, mode: form.modo, cliente: form });
  };
  const fail = (m) => { err.textContent = m; err.hidden = false; return null; };

  body.append(err, h('div', { class: 'actions' },
    h('button', { class: 'btn wa', type: 'button', onclick: () => {
      const phone = normalizePhone(tienda.whatsapp);
      if (!phone) return fail('Esta tienda aún no tiene un WhatsApp válido configurado. Copia el resumen y envíalo manualmente.');
      const msg = build(); if (!msg) return;
      window.open(waLink(phone, msg), '_blank', 'noopener');
    } }, '💬 Enviar pedido por WhatsApp'),
    h('button', { class: 'btn ghost', type: 'button', onclick: async () => {
      const msg = build(); if (!msg) return;
      toast(await copyText(msg) ? 'Resumen copiado' : 'No se pudo copiar. Selecciona el texto manualmente.', 'ok');
    } }, '📋 Copiar resumen'),
    h('button', { class: 'link danger', type: 'button', onclick: () => { if (confirm('¿Vaciar el carrito?')) clearCart(); } }, 'Vaciar carrito')));

  clear(dlg).append(body);
}

function modeNote(t, mode) {
  const txt = { recoger: t.recoger, envio: t.envio, apartado: t.apartado }[mode];
  if (mode === 'envio' && t.costoEnvio > 0) {
    const extra = `Costo de envío: ${money(t.costoEnvio)}` + (t.envioGratisDesde > 0 ? ` (gratis desde ${money(t.envioGratisDesde)})` : '') + '.';
    return h('p', { class: 'note' }, [txt, extra].filter(Boolean).join(' '));
  }
  return txt ? h('p', { class: 'note' }, txt) : null;
}
