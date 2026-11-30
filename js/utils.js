// Utilidades compartidas. Nada aquí usa innerHTML: todo el contenido se inserta como texto.

/** Crea un elemento DOM. Los hijos string se insertan SIEMPRE como texto. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) el.style.setProperty(sk, String(sv));
    } else if (k.startsWith('on') && typeof v === 'function') {
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (['value', 'checked', 'disabled', 'selected', 'hidden'].includes(k)) {
      el[k] = v;
    } else if (!k.startsWith('on')) {
      el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

export const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function debounce(fn, ms = 250) {
  let t;
  const wrapped = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  wrapped.flush = (...a) => { clearTimeout(t); fn(...a); };
  return wrapped;
}

/* ---------- Saneamiento ---------- */
export const str = (v, max = 200) =>
  (typeof v === 'string' || typeof v === 'number' ? String(v) : '')
    // elimina caracteres de control (conserva salto de línea y tab)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);

export const num = (v, min, max, def = 0) => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : Number(v);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, Math.round(n * 100) / 100));
};

export const pick = (v, list, def) => (list.includes(v) ? v : def);
export const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export const hex = (v, def) => (isHex(v) ? v.toLowerCase() : def);

const DATA_IMG = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const REL_IMG = /^(?!\/\/)[\w\-./ ()%]+\.(png|jpe?g|webp|gif|svg|avif)$/i;
export const MAX_DATA_URL = 600000; // ~450 KB de imagen

/** Devuelve la URL si es una imagen segura (https, data:image o ruta relativa) o ''. */
export function safeUrl(u) {
  if (typeof u !== 'string') return '';
  const s = u.trim();
  if (!s) return '';
  if (s.startsWith('data:')) return s.length <= MAX_DATA_URL && DATA_IMG.test(s) ? s : '';
  if (s.length > 2000) return '';
  if (/^https?:\/\//i.test(s)) {
    try { const url = new URL(s); return /^https?:$/.test(url.protocol) ? url.href : ''; } catch { return ''; }
  }
  if (s.includes('..') || /^[a-z][a-z0-9+.-]*:/i.test(s)) return '';
  return REL_IMG.test(s) ? s : '';
}

/* ---------- Formato ---------- */
const fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const money = (n) => fmt.format(Number.isFinite(n) ? n : 0);

export const normText = (s) =>
  String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function hueFrom(s) {
  let x = 0;
  for (const c of String(s)) x = (x * 31 + c.codePointAt(0)) >>> 0;
  return x % 360;
}
export function initials(name, n = 2) {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  const out = w.length > 1 ? w.slice(0, n).map((x) => Array.from(x)[0]).join('') : Array.from(w[0] || '?').slice(0, n).join('');
  return out.toUpperCase();
}

/* ---------- Color ---------- */
const rgb = (h6) => [1, 3, 5].map((i) => parseInt(h6.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return toHex(A.map((v, i) => v * (1 - t) + B[i] * t)); };
export function luminance(h6) {
  const [r, g, b] = rgb(h6).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
export const readableOn = (bg) => (contrast(bg, '#ffffff') >= contrast(bg, '#111111') ? '#ffffff' : '#111111');

/* ---------- Imágenes locales ---------- */
/** Lee un archivo, lo redimensiona con canvas y devuelve un data URL liviano. */
export async function fileToDataURL(file, { maxSide = 900, quality = 0.82, type = 'image/jpeg', maxChars = 250000 } = {}) {
  if (!file || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('Formato no válido. Usa PNG, JPG, WEBP o GIF.');
  if (file.size > 15 * 1024 * 1024) throw new Error('La imagen pesa más de 15 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('No se pudo leer la imagen.'));
      i.src = url;
    });
    let side = maxSide, q = quality, out = '';
    for (let tries = 0; tries < 6; tries++) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = c.getContext('2d');
      if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      out = c.toDataURL(type, q);
      if (out.length <= maxChars) return out;
      side = Math.round(side * 0.8); q = Math.max(0.5, q - 0.08);
    }
    throw new Error('La imagen es muy pesada incluso reducida. Usa una URL o una imagen más pequeña.');
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Descargas / portapapeles ---------- */
export function downloadText(filename, text, mime = 'application/json') {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback */ }
  const ta = h('textarea', { style: { position: 'fixed', opacity: '0', top: '0' }, 'aria-hidden': 'true' });
  ta.value = text; document.body.append(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

/* ---------- Avisos ---------- */
export function toast(msg, kind = 'ok', ms = 3600) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const t = h('div', { class: 'toast ' + kind, role: kind === 'error' ? 'alert' : 'status' }, msg);
  box.append(t);
  // popover = capa superior: el aviso se ve incluso sobre los diálogos abiertos
  try { if (box.showPopover && !box.matches(':popover-open')) box.showPopover(); } catch { /* sin soporte */ }
  setTimeout(() => {
    t.remove();
    if (!box.children.length) { try { box.hidePopover?.(); } catch { /* ignorar */ } }
  }, ms);
}

/* ---------- Diálogos ---------- */
export function openDialog(dlg) {
  if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  document.body.classList.add('lock');
}
export function closeDialog(dlg) {
  if (dlg.open) dlg.close();
}
export function wireDialog(dlg) {
  dlg.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('lock');
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg && dlg.dataset.backdrop !== 'off') dlg.close(); });
}
