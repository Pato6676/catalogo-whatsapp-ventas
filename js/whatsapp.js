// Generación del mensaje de pedido y enlace wa.me
import { money } from './utils.js';

export const MODOS = {
  recoger: 'Recoger en tienda',
  envio: 'Envío local',
  apartado: 'Apartado',
};

/** Devuelve solo dígitos (10 dígitos → se asume México +52). '' si no es válido. */
export function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 10) d = '52' + d;
  return d.length >= 11 && d.length <= 15 ? d : '';
}

export function buildMessage({ tienda, tot, mode, cliente }) {
  const L = [];
  L.push(`*Nuevo pedido — ${tienda.nombre}*`, '');
  tot.lines.forEach((l, i) => {
    L.push(`${i + 1}. ${l.p.nombre}`);
    const opts = Object.entries(l.sel);
    if (opts.length) L.push('   ' + opts.map(([k, v]) => `${k}: ${v}`).join(' · '));
    L.push(`   ${l.qty} × ${money(l.unit)} = ${money(l.total)}`);
  });
  L.push('', `Subtotal: ${money(tot.subtotal)}`);
  if (mode === 'envio') {
    L.push(tot.gratis ? 'Envío: GRATIS' : tot.envio > 0 ? `Envío: ${money(tot.envio)}` : 'Envío: por confirmar');
  }
  L.push(`*Total: ${money(tot.total)}*`, '', `Modalidad: ${MODOS[mode]}`);
  if (cliente.nombre) L.push(`Nombre: ${cliente.nombre}`);
  if (cliente.telefono) L.push(`Teléfono: ${cliente.telefono}`);
  if (mode === 'envio' && cliente.direccion) L.push(`Dirección: ${cliente.direccion}`);
  if (cliente.notas) L.push(`Notas: ${cliente.notas}`);
  return L.join('\n');
}

export const waLink = (phone, text) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
