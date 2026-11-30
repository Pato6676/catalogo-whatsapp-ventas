// Estudio de tienda: productos, datos de la tienda, diseño y respaldo (JSON).
import { h, $, clear, money, str, num, uid, normText, openDialog, closeDialog, toast, downloadText,
  fileToDataURL, safeUrl, contrast, readableOn } from './utils.js';
import { getData, commit, normProducto, replaceAll, resetToBase, persist, storageBytes,
  LIMITES, FORMAS, FUENTES, FORMATO } from './state.js';
import { PLANTILLAS, applyTheme } from './theme.js';
import { productImage, logoEl } from './components.js';

const S = { tab: 'productos', draft: null, isNew: false, q: '', unlocked: false, attempts: 0, lockUntil: 0 };
const TABS = [['productos', '📦 Productos'], ['tienda', '🏪 Tienda'], ['diseno', '🎨 Diseño'], ['datos', '💾 Datos']];

/* ---------- Acceso con PIN ---------- */
export function openStudio() {
  const pin = getData().ajustes.pin;
  if (!pin || S.unlocked) return showStudio();
  const dlg = $('#dlgPin');
  const err = h('p', { class: 'form-err', role: 'alert', hidden: true });
  const input = h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: '12', id: 'pinInput', 'aria-label': 'PIN' });
  const go = () => {
    if (Date.now() < S.lockUntil) { err.textContent = `Demasiados intentos. Espera ${Math.ceil((S.lockUntil - Date.now()) / 1000)} s.`; err.hidden = false; return; }
    if (input.value === getData().ajustes.pin) { S.unlocked = true; S.attempts = 0; closeDialog(dlg); showStudio(); return; }
    S.attempts++;
    if (S.attempts >= 5) { S.lockUntil = Date.now() + 30000; S.attempts = 0; }
    err.textContent = 'PIN incorrecto.'; err.hidden = false; input.value = ''; input.focus();
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  clear(dlg).append(h('div', { class: 'sheet small' },
    h('button', { class: 'x', type: 'button', 'aria-label': 'Cerrar', onclick: () => closeDialog(dlg) }, '✕'),
    h('h2', {}, 'Estudio de tienda'),
    h('p', { class: 'muted' }, 'Ingresa el PIN para editar productos y diseño.'),
    input, err,
    h('button', { class: 'btn primary', type: 'button', onclick: go }, 'Entrar')));
  openDialog(dlg); input.focus();
}

function showStudio() {
  S.draft = null;
  const dlg = $('#dlgEditor');
  dlg.classList.remove('peek');
  render();
  openDialog(dlg);
  if (!dlg.dataset.bound) { dlg.dataset.bound = '1'; dlg.addEventListener('close', () => { S.unlocked = false; persist(); }); }
}

/* ---------- Estructura ---------- */
function render() {
  const dlg = $('#dlgEditor');
  const keepScroll = $('.studio-body', dlg)?.scrollTop || 0;
  const body = h('div', { class: 'studio-body' });
  (S.draft ? productForm(body) : { productos, tienda, diseno, datos }[S.tab](body));
  clear(dlg).append(h('div', { class: 'studio' },
    h('header', { class: 'studio-head' },
      h('strong', { tabindex: '-1', autofocus: true }, 'Estudio de tienda'),
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost sm peek-btn', type: 'button', onclick: () => dlg.classList.toggle('peek') }, '👁 Vista previa'),
        h('button', { class: 'btn primary sm', type: 'button', onclick: () => closeDialog(dlg) }, 'Listo'))),
    S.draft ? null : h('nav', { class: 'studio-tabs', role: 'tablist' }, TABS.map(([k, t]) =>
      h('button', { type: 'button', role: 'tab', 'aria-selected': String(S.tab === k), class: S.tab === k ? 'on' : '', onclick: () => { S.tab = k; render(); } }, t))),
    body));
  $('.studio-body', dlg).scrollTop = keepScroll;
}

const field = (label, input, hint) => h('div', { class: 'f' }, h('label', {}, label, input), hint ? h('small', { class: 'hint' }, hint) : null);
const inputOf = (value, attrs, onInput) => {
  const { tag, ...rest } = attrs;
  const el = h(tag || 'input', tag ? rest : { type: 'text', ...rest });
  el.value = value ?? '';
  el.addEventListener('input', () => onInput(el.value, el));
  return el;
};
const section = (title, ...kids) => h('section', { class: 'panel' }, title ? h('h3', {}, title) : null, ...kids);

/* ---------- Pestaña: Productos ---------- */
function productos(root) {
  const { productos: list } = getData();
  const box = h('div', { class: 'plist' });
  root.append(
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn primary', type: 'button', onclick: () => startDraft(null) }, '＋ Nuevo producto'),
      inputOf(S.q, { type: 'search', placeholder: 'Buscar producto…', class: 'grow', 'aria-label': 'Buscar producto' }, (v) => { S.q = v; renderList(); })),
    h('p', { class: 'muted small' }, `${list.length} de ${LIMITES.productos} productos`),
    box);
  renderList();

  function renderList() {
    const q2 = normText(S.q);
    clear(box);
    const items = getData().productos.filter((p) => !q2 || normText(p.nombre + ' ' + p.categoria).includes(q2));
    if (!items.length) box.append(h('p', { class: 'muted' }, 'Sin productos para mostrar.'));
    items.forEach((p) => box.append(h('div', { class: 'prow' + (p.agotado ? ' off' : '') },
      h('div', { class: 'thumb' }, productImage(p)),
      h('div', { class: 'pinfo' }, h('strong', {}, p.nombre), h('small', {}, `${p.categoria} · ${money(p.precio)}${p.agotado ? ' · AGOTADO' : ''}`)),
      h('div', { class: 'pact' },
        h('button', { class: 'ib', type: 'button', title: 'Editar', 'aria-label': 'Editar ' + p.nombre, onclick: () => startDraft(p) }, '✏️'),
        h('button', { class: 'ib', type: 'button', title: p.agotado ? 'Marcar disponible' : 'Marcar agotado', 'aria-label': 'Alternar agotado ' + p.nombre,
          onclick: () => { commit((d) => { const x = d.productos.find((y) => y.id === p.id); if (x) x.agotado = !x.agotado; }, { now: true }); renderList(); } }, p.agotado ? '✅' : '🚫'),
        h('button', { class: 'ib', type: 'button', title: 'Duplicar', 'aria-label': 'Duplicar ' + p.nombre, onclick: () => duplicate(p, renderList) }, '📄'),
        h('button', { class: 'ib', type: 'button', title: 'Borrar', 'aria-label': 'Borrar ' + p.nombre, onclick: () => {
          if (!confirm(`¿Borrar "${p.nombre}"? Esta acción no se puede deshacer (te sugerimos exportar un respaldo).`)) return;
          commit((d) => { d.productos = d.productos.filter((y) => y.id !== p.id); }, { now: true }); renderList();
        } }, '🗑️')))));
  }
}

function duplicate(p, done) {
  if (getData().productos.length >= LIMITES.productos) return toast('Llegaste al límite de productos.', 'error');
  const copy = { ...JSON.parse(JSON.stringify(p)), id: uid(), nombre: (p.nombre + ' (copia)').slice(0, 80) };
  commit((d) => { const i = d.productos.findIndex((y) => y.id === p.id); d.productos.splice(i + 1, 0, copy); }, { now: true });
  toast('Producto duplicado'); done();
}

function startDraft(p) {
  S.isNew = !p;
  S.draft = p ? JSON.parse(JSON.stringify(p)) : { id: uid(), nombre: '', categoria: getData().productos.at(-1)?.categoria || 'General', precio: 0, descripcion: '', etiquetas: [], opciones: [], imagen: '', icono: '', agotado: false };
  render();
}

/* ---------- Formulario de producto ---------- */
function productForm(root) {
  const d = S.draft;
  const cats = [...new Set(getData().productos.map((p) => p.categoria))];
  const preview = h('div', { class: 'img-preview' });
  const showPreview = () => { clear(preview).append(productImage({ ...d, nombre: d.nombre || '?' })); };
  const err = h('p', { class: 'form-err', role: 'alert', hidden: true });
  const optBox = h('div');
  const urlInput = inputOf(d.imagen.startsWith('data:') ? '' : d.imagen, { type: 'url', placeholder: 'https://… o img/foto.jpg', maxlength: '2000', inputmode: 'url' }, (v) => {
    const ok = safeUrl(v);
    d.imagen = ok; urlInput.classList.toggle('bad', !!v && !ok); showPreview();
  });
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true });
  file.addEventListener('change', async () => {
    const f = file.files[0]; file.value = '';
    if (!f) return;
    try { d.imagen = await fileToDataURL(f, { maxSide: 900, quality: 0.82, maxChars: 220000 }); urlInput.value = ''; showPreview(); toast('Imagen cargada y optimizada'); }
    catch (e) { toast(e.message, 'error', 5000); }
  });
  showPreview();

  root.append(
    h('h3', {}, S.isNew ? 'Nuevo producto' : 'Editar producto'),
    section('', 
      field('Nombre *', inputOf(d.nombre, { maxlength: '80', required: true, id: 'pf_nombre' }, (v) => { d.nombre = v; showPreview(); })),
      h('div', { class: 'grid2' },
        field('Categoría', inputOf(d.categoria, { maxlength: '40', list: 'catlist' }, (v) => { d.categoria = v; })),
        field('Precio (MXN)', inputOf(d.precio, { type: 'number', min: '0', max: '1000000', step: '0.01', inputmode: 'decimal' }, (v) => { d.precio = v; }))),
      h('datalist', { id: 'catlist' }, cats.map((c) => h('option', { value: c }))),
      field('Descripción', inputOf(d.descripcion, { tag: 'textarea', rows: '3', maxlength: '600' }, (v) => { d.descripcion = v; })),
      field('Etiquetas (separadas por coma)', inputOf(d.etiquetas.join(', '), { maxlength: '200', placeholder: 'Más vendido, Nuevo' }, (v) => { d.etiquetas = v.split(','); }), 'Hasta 8. La primera se muestra sobre la foto.')),
    section('Imagen',
      preview,
      h('div', { class: 'row wrap' },
        h('button', { class: 'btn ghost sm', type: 'button', onclick: () => file.click() }, '📷 Subir imagen'),
        h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { d.imagen = ''; urlInput.value = ''; showPreview(); } }, 'Quitar imagen'), file),
      field('…o pega una URL', urlInput, 'Las fotos subidas se reducen (máx. ~900 px) para no llenar el almacenamiento. Para muchas fotos es mejor guardarlas en la carpeta img/ y usar la ruta.'),
      field('Emoji de respaldo (si no hay imagen)', inputOf(d.icono, { maxlength: '8', placeholder: '🎂', style: { width: '6rem' } }, (v) => { d.icono = v; showPreview(); }))),
    section('Variantes / opciones', h('p', { class: 'muted small' }, 'Ej.: Talla (S, M, L), Color, Presentación o Extras. Cada valor puede sumar o restar al precio.'),
      optBox,
      h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { if (d.opciones.length >= LIMITES.opciones) return toast('Máximo ' + LIMITES.opciones + ' grupos de opciones.', 'error'); d.opciones.push({ nombre: '', valores: [{ etiqueta: '', extra: 0 }] }); drawOpts(); } }, '＋ Agregar grupo de opciones')),
    section('', h('label', { class: 'check' }, (() => { const c = h('input', { type: 'checkbox', checked: d.agotado }); c.addEventListener('change', () => { d.agotado = c.checked; }); return c; })(), ' Marcar como agotado')),
    err,
    h('div', { class: 'row sticky-actions' },
      h('button', { class: 'btn primary grow', type: 'button', onclick: save }, 'Guardar producto'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { S.draft = null; render(); } }, 'Cancelar')));
  drawOpts();

  function drawOpts() {
    const box = clear(optBox);
    d.opciones.forEach((o, oi) => {
      const vals = h('div', { class: 'vals' });
      o.valores.forEach((v, vi) => vals.append(h('div', { class: 'valrow' },
        inputOf(v.etiqueta, { placeholder: 'Valor (ej. Mediano)', maxlength: '40', 'aria-label': 'Valor' }, (x) => { v.etiqueta = x; }),
        inputOf(v.extra, { type: 'number', step: '0.01', placeholder: '+ $', 'aria-label': 'Precio extra', class: 'extra' }, (x) => { v.extra = x; }),
        h('button', { class: 'ib', type: 'button', 'aria-label': 'Quitar valor', onclick: () => { o.valores.splice(vi, 1); drawOpts(); } }, '✕'))));
      box.append(h('div', { class: 'optcard' },
        h('div', { class: 'row' },
          inputOf(o.nombre, { placeholder: 'Nombre del grupo (ej. Talla)', maxlength: '30', class: 'grow', 'aria-label': 'Nombre del grupo' }, (x) => { o.nombre = x; }),
          h('button', { class: 'ib', type: 'button', 'aria-label': 'Quitar grupo', onclick: () => { d.opciones.splice(oi, 1); drawOpts(); } }, '🗑️')),
        vals,
        h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { if (o.valores.length >= LIMITES.valores) return toast('Máximo ' + LIMITES.valores + ' valores.', 'error'); o.valores.push({ etiqueta: '', extra: 0 }); drawOpts(); } }, '＋ Valor')));
    });
  }

  function save() {
    if (!str(d.nombre, 80)) { err.textContent = 'El nombre es obligatorio.'; err.hidden = false; $('#pf_nombre').classList.add('bad'); $('#pf_nombre').focus(); return; }
    const price = num(d.precio, 0, 1000000, NaN);
    if (Number.isNaN(price)) { err.textContent = 'Escribe un precio válido (0 a 1,000,000).'; err.hidden = false; return; }
    if (S.isNew && getData().productos.length >= LIMITES.productos) { err.textContent = 'Llegaste al límite de productos.'; err.hidden = false; return; }
    const clean = normProducto({ ...d, precio: price }, new Set());
    clean.id = d.id;
    commit((data) => {
      const i = data.productos.findIndex((p) => p.id === d.id);
      if (i >= 0) data.productos[i] = clean; else data.productos.push(clean);
    }, { now: true });
    toast('Producto guardado');
    S.draft = null; render();
  }
}

/* ---------- Pestaña: Tienda ---------- */
function tienda(root) {
  const t = getData().tienda;
  const set = (key, max) => (v) => commit((d) => { d.tienda[key] = str(v, max); });
  const nameEl = inputOf(t.nombre, { maxlength: '60' }, set('nombre', 60));
  root.append(
    section('Datos básicos',
      field('Nombre de la tienda', nameEl),
      field('Eslogan', inputOf(t.eslogan, { maxlength: '120' }, set('eslogan', 120))),
      field('WhatsApp de pedidos', inputOf(t.whatsapp, { type: 'tel', inputmode: 'tel', maxlength: '24', placeholder: '55 1234 5678' }, set('whatsapp', 24)), 'Con 10 dígitos se asume México (+52). Para otro país escribe el código completo.'),
      field('Ciudad / zona', inputOf(t.ciudad, { maxlength: '80' }, set('ciudad', 80)))),
    section('Modalidades de entrega',
      ...['recoger', 'envio', 'apartado'].map((k) => {
        const c = h('input', { type: 'checkbox', checked: t.modalidades[k] });
        c.addEventListener('change', () => commit((d) => {
          d.tienda.modalidades[k] = c.checked;
          if (!Object.values(d.tienda.modalidades).some(Boolean)) { d.tienda.modalidades[k] = true; c.checked = true; toast('Debe haber al menos una modalidad.', 'error'); }
        }, { now: true }));
        const label = { recoger: 'Recoger en tienda', envio: 'Envío local', apartado: 'Apartado' }[k];
        return h('label', { class: 'check' }, c, ' ' + label);
      }),
      field('Condiciones para recoger', inputOf(t.recoger, { maxlength: '300', placeholder: 'Lun-Sáb 10-18 h, Calle…' }, set('recoger', 300))),
      field('Condiciones de envío', inputOf(t.envio, { maxlength: '300', placeholder: 'Zona centro, entrega en 24 h' }, set('envio', 300))),
      h('div', { class: 'grid2' },
        field('Costo de envío (MXN)', inputOf(t.costoEnvio, { type: 'number', min: '0', step: '1' }, (v) => commit((d) => { d.tienda.costoEnvio = num(v, 0, 100000, 0); })), '0 = por confirmar'),
        field('Envío gratis desde', inputOf(t.envioGratisDesde, { type: 'number', min: '0', step: '1' }, (v) => commit((d) => { d.tienda.envioGratisDesde = num(v, 0, 1000000, 0); })), '0 = nunca')),
      field('Condiciones de apartado', inputOf(t.apartado, { maxlength: '300', placeholder: '50 % de anticipo, vigencia 7 días' }, set('apartado', 300)))));
}

/* ---------- Pestaña: Diseño ---------- */
function diseno(root) {
  const dz = getData().diseno;
  const warn = h('p', { class: 'form-err', hidden: true, role: 'status' });
  const checkContrast = () => {
    const c = getData().diseno.colores;
    const bad = contrast(c.texto, c.fondo) < 4.5 || contrast(c.texto, c.superficie) < 4.5;
    warn.textContent = '⚠ El texto tiene poco contraste con el fondo; podría ser difícil de leer.'; warn.hidden = !bad;
  };
  const setDesign = (fn) => { commit((d) => fn(d.diseno)); applyTheme(getData().diseno); checkContrast(); };

  root.append(
    section('Plantillas',
      h('div', { class: 'tpls' }, Object.entries(PLANTILLAS).map(([k, t]) => h('button', {
        type: 'button', class: 'tpl' + (dz.plantilla === k ? ' on' : ''), 'aria-pressed': String(dz.plantilla === k),
        style: { '--b': t.colores.fondo, '--s': t.colores.superficie, '--t': t.colores.texto, '--a': t.colores.acento },
        onclick: () => { setDesign((d) => Object.assign(d, { plantilla: k, colores: { ...t.colores }, tarjetas: t.tarjetas, densidad: t.densidad, tipografia: t.tipografia })); render(); },
      }, h('span', { class: 'sw' }, h('i'), h('i'), h('i')), h('b', {}, t.nombre))))),
    section('Colores',
      h('div', { class: 'colors' }, [['fondo', 'Fondo'], ['superficie', 'Tarjetas'], ['texto', 'Texto'], ['acento', 'Acento']].map(([k, label]) => {
        const c = h('input', { type: 'color', value: dz.colores[k], 'aria-label': label });
        c.addEventListener('input', () => setDesign((d) => { d.colores[k] = c.value; d.plantilla = 'personalizado'; }));
        return h('label', { class: 'color' }, c, h('span', {}, label));
      })), warn),
    section('Estilo',
      h('div', { class: 'grid2' },
        selectField('Tarjetas', dz.tarjetas, [['suave', 'Suave (sombra)'], ['plana', 'Plana'], ['borde', 'Con borde'], ['cristal', 'Cristal']], (v) => setDesign((d) => { d.tarjetas = v; })),
        selectField('Densidad', dz.densidad, [['comodo', 'Cómoda'], ['compacto', 'Compacta'], ['amplio', 'Amplia (tarjetas grandes)']], (v) => setDesign((d) => { d.densidad = v; })),
        selectField('Tipografía', dz.tipografia, [['sans', 'Moderna (sans)'], ['serif', 'Editorial (serif)'], ['redondeada', 'Redondeada']], (v) => setDesign((d) => { d.tipografia = v; })))),
    logoSection());
  checkContrast();
}

function selectField(label, value, opts, onChange) {
  const s = h('select', {}, opts.map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
  s.addEventListener('change', () => onChange(s.value));
  return field(label, s);
}

function logoSection() {
  const lg = getData().logo;
  const prev = h('div', { class: 'logo-prev' });
  const drawPrev = () => {
    const { logo, tienda, diseno: dz2 } = getData();
    prev.style.setProperty('--accent', dz2.colores.acento); prev.style.setProperty('--on-accent', readableOn(dz2.colores.acento));
    clear(prev).append(logoEl(logo, tienda.nombre, 72));
  };
  const setLogo = (fn) => { commit((d) => fn(d.logo)); drawPrev(); };
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true });
  file.addEventListener('change', async () => {
    const f = file.files[0]; file.value = '';
    if (!f) return;
    try { const url = await fileToDataURL(f, { maxSide: 320, type: 'image/png', quality: 0.9, maxChars: 120000 }); setLogo((l) => { l.imagen = url; l.tipo = 'imagen'; }); render(); toast('Logo cargado'); }
    catch (e) { toast(e.message, 'error', 5000); }
  });
  const urlEl = inputOf(lg.imagen.startsWith('data:') ? '' : lg.imagen, { type: 'url', maxlength: '2000', placeholder: 'https://… o img/logo.png' }, (v) => {
    const ok = safeUrl(v); urlEl.classList.toggle('bad', !!v && !ok);
    if (ok) setLogo((l) => { l.imagen = ok; l.tipo = 'imagen'; });
  });
  const mode = h('div', { class: 'seg' }, [['monograma', 'Monograma'], ['imagen', 'Imagen']].map(([k, t]) => h('button', {
    type: 'button', class: lg.tipo === k ? 'on' : '', 'aria-pressed': String(lg.tipo === k),
    onclick: () => { if (k === 'imagen' && !getData().logo.imagen) { toast('Primero sube o pega una imagen de logo.', 'error'); return; } setLogo((l) => { l.tipo = k; }); render(); },
  }, t)));
  drawPrev();
  return section('Logo', h('div', { class: 'row wrap' }, prev, mode),
    field('Letras del monograma (hasta 3)', inputOf(lg.texto, { maxlength: '3', style: { width: '6rem' } }, (v) => setLogo((l) => { l.texto = Array.from(str(v, 12)).slice(0, 3).join(''); l.tipo = l.tipo === 'imagen' && !l.imagen ? 'monograma' : l.tipo; }))),
    h('div', { class: 'grid2' },
      selectField('Forma', lg.forma, FORMAS.map((f) => [f, { circulo: 'Círculo', cuadrado: 'Cuadrado', redondeado: 'Redondeado', hexagono: 'Hexágono' }[f]]), (v) => setLogo((l) => { l.forma = v; })),
      selectField('Tipografía', lg.fuente, FUENTES.map((f) => [f, { serif: 'Serif elegante', sans: 'Sans limpia', display: 'Display negrita', mono: 'Monoespaciada' }[f]]), (v) => setLogo((l) => { l.fuente = v; }))),
    h('div', { class: 'row wrap' }, h('button', { class: 'btn ghost sm', type: 'button', onclick: () => file.click() }, '🖼 Subir logo'), file),
    field('…o pega la URL del logo', urlEl));
}

/* ---------- Pestaña: Datos ---------- */
function datos(root) {
  const kb = (storageBytes() / 1024).toFixed(0);
  const pct = Math.min(100, (storageBytes() / (4.5 * 1024 * 1024)) * 100);
  const importer = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  importer.addEventListener('change', async () => {
    const f = importer.files[0]; importer.value = '';
    if (!f) return;
    try {
      if (f.size > LIMITES.importBytes) throw new Error('El archivo es demasiado grande (máx. 8 MB).');
      let json;
      try { json = JSON.parse(await f.text()); } catch { throw new Error('El archivo no es un JSON válido.'); }
      if (!json || typeof json !== 'object' || (!Array.isArray(json.productos) && !json.tienda)) throw new Error('No parece un catálogo de CatalogoExpress (faltan "tienda" o "productos").');
      const n = Array.isArray(json.productos) ? json.productos.length : 0;
      if (!confirm(`Se reemplazará TODO el catálogo y diseño actual por el archivo (${n} productos). ¿Continuar?`)) return;
      if (replaceAll(json)) toast('Catálogo importado correctamente'); else toast('Importado, pero no se pudo guardar en este navegador.', 'error');
      render();
    } catch (e) { toast(e.message, 'error', 5000); }
  });
  const pinEl = inputOf(getData().ajustes.pin, { maxlength: '12', autocomplete: 'off', placeholder: 'Vacío = sin PIN' }, (v) => commit((d) => { d.ajustes.pin = str(v, 12).replace(/\s/g, ''); }, { now: true }));
  root.append(
    section('Respaldo y traspaso',
      h('p', { class: 'muted small' }, 'El JSON incluye productos, logo, colores y datos de la tienda. Úsalo para respaldar o llevar la tienda a otro despliegue.'),
      h('div', { class: 'row wrap' },
        h('button', { class: 'btn primary', type: 'button', onclick: exportJson }, '⬇ Exportar JSON'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => importer.click() }, '⬆ Importar JSON'), importer),
      h('p', { class: 'muted small' }, 'Para publicar tus cambios a todos los clientes: guarda el archivo exportado como catalogo.json en el repositorio (ver GUIA_CLIENTE.md).')),
    section('Acceso al estudio',
      field('PIN del estudio', pinEl, 'Evita cambios accidentales. No es seguridad real: cualquiera con conocimientos técnicos puede saltarlo.')),
    section('Almacenamiento de este navegador',
      h('div', { class: 'meter', role: 'img', 'aria-label': `Uso aproximado ${kb} KB` }, h('i', { style: { width: pct + '%' } })),
      h('p', { class: 'muted small' }, `≈ ${kb} KB de ~5 MB disponibles. Las imágenes subidas son lo que más pesa.`)),
    section('Restaurar',
      h('p', { class: 'muted small' }, 'Vuelve al catálogo definido en config-tienda.js / catalogo.json y descarta los cambios hechos en este navegador.'),
      h('button', { class: 'btn ghost danger', type: 'button', onclick: () => {
        if (!confirm('Se descartarán los cambios locales y se cargará el catálogo original. ¿Continuar?')) return;
        resetToBase(); toast('Catálogo original restaurado'); render();
      } }, '↺ Restaurar original')));
}

function exportJson() {
  const d = getData();
  const slug = normText(d.tienda.nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tienda';
  downloadText(`catalogo-${slug}-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ ...d, formato: FORMATO }, null, 2));
  toast('JSON exportado');
}
