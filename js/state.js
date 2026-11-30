// Estado de la tienda: carga (config-tienda.js / catalogo.json / localStorage), normalización y guardado.
import { str, num, pick, hex, safeUrl, uid, debounce, toast } from './utils.js';

export const KEY = 'catalogoexpress.v1';
export const FORMATO = 'catalogoexpress-v1';

export const LIMITES = {
  productos: 500, etiquetas: 8, opciones: 6, valores: 20, importBytes: 8 * 1024 * 1024,
};

export const DEFAULTS = {
  tienda: {
    nombre: 'Mi Tienda', eslogan: '', whatsapp: '', ciudad: '', envio: '', apartado: '', recoger: '',
    costoEnvio: 0, envioGratisDesde: 0, modalidades: { recoger: true, envio: true, apartado: true },
  },
  logo: { tipo: 'monograma', imagen: '', texto: 'MT', forma: 'redondeado', fuente: 'serif' },
  diseno: {
    plantilla: 'oscuro',
    colores: { fondo: '#0f1115', superficie: '#1a1d24', texto: '#f2f2f0', acento: '#f5b942' },
    tarjetas: 'suave', densidad: 'comodo', tipografia: 'sans',
  },
  ajustes: { pin: '' },
  productos: [],
};

export const FORMAS = ['circulo', 'cuadrado', 'redondeado', 'hexagono'];
export const FUENTES = ['serif', 'sans', 'display', 'mono'];

/** Normaliza un producto (también se usa al guardar desde el formulario). */
export function normProducto(p, ids = new Set()) {
  p = p && typeof p === 'object' ? p : {};
  let id = str(p.id, 40).replace(/[^\w-]/g, '');
  if (!id || ids.has(id)) id = uid();
  ids.add(id);
  const etiquetas = (Array.isArray(p.etiquetas) ? p.etiquetas : [])
    .map((t) => str(t, 24)).filter(Boolean).slice(0, LIMITES.etiquetas);
  const opciones = (Array.isArray(p.opciones) ? p.opciones : []).slice(0, LIMITES.opciones).map((o) => ({
    nombre: str(o?.nombre, 30),
    valores: (Array.isArray(o?.valores) ? o.valores : []).slice(0, LIMITES.valores)
      .map((v) => ({ etiqueta: str(v?.etiqueta, 40), extra: num(v?.extra, -99999, 99999, 0) }))
      .filter((v) => v.etiqueta),
  })).filter((o) => o.nombre && o.valores.length);
  return {
    id,
    nombre: str(p.nombre, 80) || 'Producto sin nombre',
    categoria: str(p.categoria, 40) || 'General',
    precio: num(p.precio, 0, 1000000, 0),
    descripcion: str(p.descripcion, 600),
    etiquetas, opciones,
    imagen: safeUrl(p.imagen),
    icono: Array.from(str(p.icono, 16)).slice(0, 2).join(''),
    agotado: !!p.agotado,
  };
}

export function normalize(raw, base = DEFAULTS) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const t = r.tienda || {}, l = r.logo || {}, d = r.diseno || {}, c = d.colores || {};
  const bt = base.tienda, bl = base.logo, bd = base.diseno;
  const mod = t.modalidades || {};
  const tienda = {
    nombre: str(t.nombre, 60) || bt.nombre,
    eslogan: str(t.eslogan, 120),
    whatsapp: str(t.whatsapp, 24).replace(/[^\d+\s()-]/g, ''),
    ciudad: str(t.ciudad, 80),
    envio: str(t.envio, 300), apartado: str(t.apartado, 300), recoger: str(t.recoger, 300),
    costoEnvio: num(t.costoEnvio, 0, 100000, 0),
    envioGratisDesde: num(t.envioGratisDesde, 0, 1000000, 0),
    modalidades: {
      recoger: mod.recoger !== false, envio: mod.envio !== false, apartado: mod.apartado !== false,
    },
  };
  if (!tienda.modalidades.recoger && !tienda.modalidades.envio && !tienda.modalidades.apartado) tienda.modalidades.recoger = true;
  const logo = {
    tipo: pick(l.tipo, ['monograma', 'imagen'], bl.tipo),
    imagen: safeUrl(l.imagen),
    texto: Array.from(str(l.texto, 12)).slice(0, 3).join('') || Array.from(tienda.nombre).slice(0, 2).join('').toUpperCase(),
    forma: pick(l.forma, FORMAS, bl.forma),
    fuente: pick(l.fuente, FUENTES, bl.fuente),
  };
  if (logo.tipo === 'imagen' && !logo.imagen) logo.tipo = 'monograma';
  const diseno = {
    plantilla: str(d.plantilla, 20) || bd.plantilla,
    colores: {
      fondo: hex(c.fondo, bd.colores.fondo), superficie: hex(c.superficie, bd.colores.superficie),
      texto: hex(c.texto, bd.colores.texto), acento: hex(c.acento, bd.colores.acento),
    },
    tarjetas: pick(d.tarjetas, ['suave', 'plana', 'borde', 'cristal'], bd.tarjetas),
    densidad: pick(d.densidad, ['comodo', 'compacto', 'amplio'], bd.densidad),
    tipografia: pick(d.tipografia, ['sans', 'serif', 'redondeada'], bd.tipografia),
  };
  const ids = new Set();
  const productos = (Array.isArray(r.productos) ? r.productos : []).slice(0, LIMITES.productos).map((p) => normProducto(p, ids));
  return { formato: FORMATO, tienda, logo, diseno, ajustes: { pin: str(r.ajustes?.pin, 12).replace(/\s/g, '') }, productos };
}

const clone = (o) => JSON.parse(JSON.stringify(o));
const hash = (s) => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) >>> 0; return x.toString(36); };

let data = normalize({});
let base = data;
let fp = '';
const listeners = new Set();

export const getData = () => data;
export const getBase = () => base;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const notify = () => listeners.forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } });

/** Carga: config-tienda.js → catalogo.json (si existe) → borrador local (si corresponde a esa base). */
export async function initState() {
  base = normalize(window.CONFIG_TIENDA || {});
  try {
    const r = await fetch('catalogo.json', { cache: 'no-cache' });
    if (r.ok) base = normalize(await r.json(), base);
  } catch { /* sin catalogo.json: normal */ }
  fp = hash(JSON.stringify(base));
  data = clone(base);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.fp === fp && saved.data) data = normalize(saved.data, base);
    else if (saved) localStorage.removeItem(KEY); // la base publicada cambió: gana la versión publicada
  } catch { /* storage bloqueado o corrupto */ }
  return data;
}

export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ fp, data }));
    return true;
  } catch (e) {
    const full = e && (e.name === 'QuotaExceededError' || e.code === 22);
    toast(full
      ? 'Almacenamiento lleno: los cambios NO se guardaron. Usa imágenes por URL, reduce fotos o exporta tu JSON.'
      : 'No se pudo guardar en este navegador (¿modo privado?). Exporta tu JSON para no perder cambios.', 'error', 6000);
    return false;
  }
}
const persistSoon = debounce(persist, 300);

/** Aplica un cambio, avisa a la interfaz y guarda. */
export function commit(mutator, { now = false } = {}) {
  mutator(data);
  notify();
  now ? persist() : persistSoon();
}

export function replaceAll(next) {
  data = normalize(next, base);
  notify();
  return persist();
}

export function resetToBase() {
  data = clone(base);
  try { localStorage.removeItem(KEY); } catch { /* ignorar */ }
  notify();
}

export function storageBytes() {
  try { return new Blob([JSON.stringify(data)]).size; } catch { return 0; }
}

export const categorias = () => [...new Set(data.productos.map((p) => p.categoria))];
