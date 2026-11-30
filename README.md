# CatalogoExpress WhatsApp

Catálogo web estático para negocios y emprendedores que venden por WhatsApp, Instagram, Facebook o entrega local.
HTML + CSS + JavaScript vanilla (módulos ES), **sin dependencias, sin build y sin servidor**: funciona en GitHub Pages,
celulares, iPad y escritorio, y se instala como app (PWA).

## Qué incluye

- **Tienda** mobile-first: buscador, filtros por categoría, orden, detalle con variantes, carrito, subtotal, modalidad
  (recoger / envío local / apartado) y pedido estructurado a `wa.me` + botón "Copiar resumen".
- **Estudio de tienda** (⚙ al final de la página, protegido con PIN): agregar, editar, duplicar, marcar agotado y borrar
  productos; subir logo e imágenes (se optimizan automáticamente); cambiar datos de la tienda, colores, plantilla, estilo
  de tarjetas, densidad y tipografía con vista previa inmediata.
- **5 plantillas**: Moderno oscuro, Claro limpio, Rosa femenino, Cálido editorial y Vibrante.
- **Exportar / Importar JSON** del catálogo y diseño completos.
- **PWA**: `manifest.json` + Service Worker (red primero, con respaldo sin conexión).
- Catálogo demo realista (repostería) listo para mostrar.

## Estructura

```
index.html            Página principal
config-tienda.js      Configuración central + catálogo demo (edítalo para un cliente nuevo)
catalogo.json         (opcional) Catálogo exportado; si existe, tiene prioridad sobre config-tienda.js
css/styles.css        Estilos y variables de tema
js/main.js            Arranque
js/state.js           Carga, validación/normalización y guardado (localStorage)
js/theme.js           Plantillas y aplicación de colores/tipografía
js/shop.js            Catálogo, filtros, detalle de producto
js/cart.js            Modelo del carrito y totales
js/cartui.js          Pantalla de carrito y checkout
js/whatsapp.js        Mensaje y enlace wa.me
js/editor.js          Estudio de tienda
js/components.js      Logo e imágenes con respaldo (monograma / emoji)
js/utils.js           Helpers (DOM seguro, saneamiento, imágenes, avisos)
sw.js, manifest.json, icons/
```

## Cómo se decide qué datos se muestran

1. `config-tienda.js` define el catálogo base.
2. Si existe `catalogo.json` junto a `index.html`, **reemplaza** al anterior (es lo que produce "Exportar JSON").
3. Los cambios hechos en el Estudio se guardan en `localStorage` **solo en el navegador del editor**. Si el catálogo
   base cambia (por ejemplo, publicas un nuevo `catalogo.json`), se descarta ese borrador local y gana lo publicado.

> ⚠️ Los clientes finales solo ven lo que está **publicado** en el repositorio. Para publicar cambios hechos en el
> Estudio: *Datos → Exportar JSON → guardar como `catalogo.json` en la raíz → commit/push*. Ver `GUIA_CLIENTE.md`.

## Ejecutar en local

Los módulos ES requieren servidor (no abre con doble clic en `file://`):

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

## Seguridad

- Todo texto de usuarios/editores se inserta con `textContent`/nodos de texto; no se usa `innerHTML` con datos.
- Al cargar, importar o guardar, todo se normaliza: límites de longitud, precios numéricos, colores `#rrggbb`,
  contadores máximos (500 productos, 6 grupos de opciones, 20 valores).
- Las URL de imagen solo pueden ser `https://`, `data:image/(png|jpeg|webp|gif)` o rutas relativas; se rechazan
  `javascript:`, SVG incrustado y similares. Las imágenes que fallan muestran un monograma/emoji de respaldo.
- Errores de almacenamiento (cuota llena, modo privado) muestran un aviso claro.
- El **PIN es una barrera de interfaz** contra cambios accidentales, no seguridad real: el sitio es estático y el
  PIN viaja en `config-tienda.js`/`catalogo.json`. Nunca guardes datos sensibles aquí.

## Límites conocidos

- `manifest.json` es estático: el nombre/colores de la app instalada no cambian con el Estudio (edítalo por cliente).
- `localStorage` ofrece ~5 MB; por eso las fotos subidas se reducen. Para catálogos grandes usa la carpeta `img/`
  con rutas relativas (`img/pastel.jpg`).
- Sin pagos en línea ni inventario real: el pedido se confirma por WhatsApp.
