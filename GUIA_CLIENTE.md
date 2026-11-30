# Guía rápida: montar una tienda para un cliente nuevo

Tiempo estimado: 20–30 minutos.

## 1. Crear el repositorio del cliente
1. En GitHub, usa **Use this template / Fork** o copia este proyecto a un repositorio nuevo (ej. `tienda-maria`).
2. Descarga/clona el repositorio.

## 2. Datos básicos (2 formas, elige una)

**A) Desde el Estudio (recomendado, sin código)**
1. Abre la tienda (en local: `python3 -m http.server 8000` → `http://localhost:8000`; o ya publicada).
2. Baja al final y toca **⚙ Estudio de tienda**. PIN inicial: `1234`.
3. Pestaña **Tienda**: nombre, eslogan, **WhatsApp de pedidos** (10 dígitos MX o con código de país), ciudad,
   condiciones de recoger/envío/apartado, costo de envío.
4. Pestaña **Diseño → Logo**: sube el logo (PNG/JPG) o usa un monograma (letras, forma y tipografía).
   Elige una **plantilla** y ajusta colores, estilo de tarjetas, densidad y tipografía. Se ve al instante.
5. Pestaña **Productos → ＋ Nuevo producto**: nombre, categoría, precio, descripción, etiquetas, foto
   (subir o URL) y **variantes** (talla, color, presentación, extras con precio adicional).
   Puedes **duplicar** un producto parecido o marcarlo **agotado** con un toque.
6. Pestaña **Datos**: cambia el **PIN** del estudio (o déjalo vacío).

**B) Editando `config-tienda.js`**
Cambia nombre, `whatsapp`, colores, `ajustes.pin` y la lista `productos` (está comentado y con ejemplos).

## 3. Guardar y publicar los cambios
Lo hecho en el Estudio vive solo en *tu* navegador. Para que lo vean los clientes:
1. Estudio → **Datos → ⬇ Exportar JSON**.
2. Renombra el archivo descargado a **`catalogo.json`** y colócalo en la raíz del repositorio (junto a `index.html`).
3. Si usas fotos propias, guárdalas en una carpeta `img/` y en el producto escribe la ruta (`img/pastel.jpg`):
   así el JSON pesa poco. (Las fotos subidas desde el Estudio se incrustan en el JSON; está bien para pocos productos.)
4. Haz commit y push.

> Para llevar la tienda a otro despliegue o respaldarla: **Exportar JSON** y luego **Importar JSON** allí.
> Importar reemplaza todo el catálogo y diseño actual.

## 4. Publicar en GitHub Pages
1. En GitHub: **Settings → Pages**.
2. *Source*: **Deploy from a branch** → rama `main`, carpeta `/ (root)` → **Save**.
3. En 1–2 minutos queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.
4. Comparte el enlace por WhatsApp, Instagram o Facebook. En el celular puede **Agregar a pantalla de inicio**.

## 5. Antes de entregar al cliente
- [ ] Probar un pedido completo y confirmar que llega al WhatsApp correcto.
- [ ] Cambiar el PIN y explicarle que es para evitar cambios accidentales.
- [ ] Editar `manifest.json` (`name`, `short_name`, `theme_color`) y `icons/` con la marca del cliente.
- [ ] Quitar productos demo (Estudio → Productos → 🗑️) o reemplazarlos.
- [ ] Mostrarle cómo marcar un producto como agotado y cómo exportar el respaldo.

## 6. Actualizar después
- Cambio de precios/productos: Estudio → editar → **Exportar JSON** → reemplazar `catalogo.json` → push.
- Si no ves los cambios en el celular, cierra y vuelve a abrir la app (el Service Worker usa red primero, así que
  se actualiza solo al tener conexión).

## Solución de problemas
| Problema | Solución |
|---|---|
| "Almacenamiento lleno" | Usa fotos por URL o carpeta `img/`; exporta el JSON y reduce imágenes. |
| El botón de WhatsApp dice que falta número | Pestaña Tienda → WhatsApp de pedidos. |
| Mis cambios no se ven en otro celular | Falta publicar `catalogo.json` (paso 3). |
| Olvidé el PIN | Edita `ajustes.pin` en `config-tienda.js`/`catalogo.json` y vuelve a publicar. |
| Una imagen no carga | Se muestra un monograma/emoji; revisa que la URL sea `https://` y pública. |
