// Plantillas visuales y aplicación del tema (variables CSS). Todos los colores se validan como #rrggbb.
import { mix, readableOn, hex } from './utils.js';

export const PLANTILLAS = {
  oscuro: {
    nombre: 'Moderno oscuro',
    colores: { fondo: '#0f1115', superficie: '#1a1d24', texto: '#f2f2f0', acento: '#f5b942' },
    tarjetas: 'suave', densidad: 'comodo', tipografia: 'sans',
  },
  claro: {
    nombre: 'Claro limpio',
    colores: { fondo: '#f6f6f3', superficie: '#ffffff', texto: '#17181c', acento: '#0f766e' },
    tarjetas: 'borde', densidad: 'comodo', tipografia: 'sans',
  },
  rosa: {
    nombre: 'Rosa femenino',
    colores: { fondo: '#fff3f6', superficie: '#ffffff', texto: '#3b1a28', acento: '#e0457b' },
    tarjetas: 'suave', densidad: 'comodo', tipografia: 'redondeada',
  },
  calido: {
    nombre: 'Cálido editorial',
    colores: { fondo: '#f3eadc', superficie: '#fbf6ee', texto: '#33261c', acento: '#b4532a' },
    tarjetas: 'plana', densidad: 'amplio', tipografia: 'serif',
  },
  vibrante: {
    nombre: 'Vibrante',
    colores: { fondo: '#1b1040', superficie: '#2c1b66', texto: '#fff7e8', acento: '#ffd23f' },
    tarjetas: 'cristal', densidad: 'comodo', tipografia: 'redondeada',
  },
};

const FUENTES = {
  sans: { body: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", head: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  serif: { body: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", head: "'Iowan Old Style', 'Palatino Linotype', Georgia, 'Times New Roman', serif" },
  redondeada: { body: "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif", head: "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif" },
};

const CARD_MIN = { comodo: '160px', compacto: '132px', amplio: '240px' };
const GAP = { comodo: '14px', compacto: '10px', amplio: '20px' };

export function applyTheme(diseno) {
  const root = document.documentElement;
  const c = diseno.colores;
  const bg = hex(c.fondo, '#0f1115'), surf = hex(c.superficie, '#1a1d24');
  const text = hex(c.texto, '#f2f2f0'), acc = hex(c.acento, '#f5b942');
  const set = (k, v) => root.style.setProperty(k, v);
  set('--bg', bg); set('--surface', surf); set('--text', text); set('--accent', acc);
  set('--surface-2', mix(surf, text, 0.07));
  set('--muted', mix(text, bg, 0.42));
  set('--border', mix(bg, text, 0.16));
  set('--on-accent', readableOn(acc));
  set('--accent-soft', mix(bg, acc, 0.18));
  set('--card-min', CARD_MIN[diseno.densidad] || CARD_MIN.comodo);
  set('--gap', GAP[diseno.densidad] || GAP.comodo);
  const f = FUENTES[diseno.tipografia] || FUENTES.sans;
  set('--font-body', f.body); set('--font-head', f.head);
  root.dataset.cards = diseno.tarjetas;
  root.dataset.density = diseno.densidad;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', bg);
}
