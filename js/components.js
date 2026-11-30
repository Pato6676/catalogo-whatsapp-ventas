// Piezas visuales reutilizables: logo, imagen con respaldo (monograma/emoji).
import { h, safeUrl, hueFrom, initials } from './utils.js';

/** Marcador de posición con color derivado del nombre + emoji o iniciales. */
export function placeholder(item, cls = '') {
  return h('div', { class: 'ph ' + cls, style: { '--h': hueFrom(item.nombre) }, 'aria-hidden': 'true' },
    h('span', { text: item.icono || initials(item.nombre) }));
}

/** Imagen del producto; si falta o falla la carga se muestra el respaldo. */
export function productImage(p, cls = '') {
  const src = safeUrl(p.imagen);
  if (!src) return placeholder(p, cls);
  const img = h('img', { class: 'pimg ' + cls, src, alt: p.nombre, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
  img.addEventListener('error', () => img.replaceWith(placeholder(p, cls)), { once: true });
  return img;
}

/** Logo: imagen subida/pegada o monograma estilizado. */
export function logoEl(logo, nombre, size = 44) {
  const wrap = h('span', { class: `logo s-${logo.forma} f-${logo.fuente}`, style: { '--logo': size + 'px' }, 'aria-hidden': 'true' });
  const mono = () => { wrap.classList.remove('is-img'); wrap.replaceChildren(h('span', { text: logo.texto || initials(nombre, 2) })); };
  const src = logo.tipo === 'imagen' ? safeUrl(logo.imagen) : '';
  if (src) {
    wrap.classList.add('is-img');
    const img = h('img', { src, alt: '', referrerpolicy: 'no-referrer' });
    img.addEventListener('error', mono, { once: true });
    wrap.append(img);
  } else mono();
  return wrap;
}
