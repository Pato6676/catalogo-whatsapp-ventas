/* ============================================================
   CONFIGURACIÓN CENTRAL DE LA TIENDA  ·  CatalogoExpress WhatsApp
   ------------------------------------------------------------
   Edita este archivo para dejar lista una tienda nueva, o usa el
   "Estudio de tienda" (⚙ al final de la página) y exporta el JSON.
   Si existe un archivo catalogo.json junto a index.html, ese archivo
   tiene prioridad sobre este (es lo que genera "Exportar JSON").
   ============================================================ */
window.CONFIG_TIENDA = {
  tienda: {
    nombre: 'Casa Miel',
    eslogan: 'Repostería artesanal hecha con cariño',
    whatsapp: '5512345678',            // ← CAMBIA ESTE NÚMERO (10 dígitos MX o con código de país)
    ciudad: 'Ciudad de México · Roma Norte',
    recoger: 'Lun–Sáb de 10:00 a 18:00 en Calle Durango 100, Roma Norte.',
    envio: 'Entrega local en CDMX centro y sur con 24 h de anticipación.',
    apartado: 'Aparta con 50 % de anticipo; vigencia de 7 días.',
    costoEnvio: 60,                    // 0 = "por confirmar"
    envioGratisDesde: 800,             // 0 = nunca gratis
    modalidades: { recoger: true, envio: true, apartado: true },
  },

  logo: {
    tipo: 'monograma',                 // 'monograma' | 'imagen'
    imagen: '',                        // URL https:// o ruta relativa: img/logo.png
    texto: 'CM',                       // hasta 3 letras
    forma: 'redondeado',               // circulo | cuadrado | redondeado | hexagono
    fuente: 'serif',                   // serif | sans | display | mono
  },

  diseno: {
    plantilla: 'calido',               // oscuro | claro | rosa | calido | vibrante | personalizado
    colores: { fondo: '#f3eadc', superficie: '#fbf6ee', texto: '#33261c', acento: '#b4532a' },
    tarjetas: 'plana',                 // suave | plana | borde | cristal
    densidad: 'comodo',                // comodo | compacto | amplio
    tipografia: 'serif',               // sans | serif | redondeada
  },

  ajustes: { pin: '1234' },            // PIN del Estudio ('' = sin PIN). ¡Cámbialo para cada cliente!

  productos: [
    { id: 'p-choco', nombre: 'Pastel de chocolate intenso', categoria: 'Pasteles', precio: 420, icono: '🎂',
      descripcion: 'Bizcocho húmedo de cacao con ganache de chocolate oscuro. Ideal para cumpleaños.',
      etiquetas: ['Más vendido'],
      opciones: [
        { nombre: 'Tamaño', valores: [{ etiqueta: 'Chico (8 porciones)', extra: 0 }, { etiqueta: 'Mediano (12 porciones)', extra: 180 }, { etiqueta: 'Grande (20 porciones)', extra: 420 }] },
        { nombre: 'Relleno', valores: [{ etiqueta: 'Cajeta', extra: 0 }, { etiqueta: 'Frutos rojos', extra: 40 }, { etiqueta: 'Avellana', extra: 60 }] },
      ] },
    { id: 'p-leches', nombre: 'Pastel tres leches', categoria: 'Pasteles', precio: 380, icono: '🍰',
      descripcion: 'Esponjoso, bañado en tres leches y cubierto con crema chantilly.',
      etiquetas: ['Clásico'],
      opciones: [{ nombre: 'Tamaño', valores: [{ etiqueta: 'Chico (8 porciones)', extra: 0 }, { etiqueta: 'Mediano (12 porciones)', extra: 150 }] }] },
    { id: 'p-cheese', nombre: 'Cheesecake de frutos rojos', categoria: 'Pasteles', precio: 95, icono: '🍓',
      descripcion: 'Base de galleta, cremoso queso crema y compota casera de frutos rojos.',
      etiquetas: ['Nuevo'],
      opciones: [{ nombre: 'Presentación', valores: [{ etiqueta: 'Rebanada', extra: 0 }, { etiqueta: 'Completo (10 rebanadas)', extra: 760 }] }] },
    { id: 'p-limon', nombre: 'Pay de limón', categoria: 'Pasteles', precio: 340, icono: '🍋', agotado: true,
      descripcion: 'Receta de la abuela con merengue dorado. Se agotó por temporada; vuelve pronto.', etiquetas: ['Temporada'], opciones: [] },
    { id: 'p-avena', nombre: 'Galletas de avena y pasas', categoria: 'Galletas', precio: 120, icono: '🍪',
      descripcion: 'Suaves por dentro, crujientes por fuera. Horneadas el mismo día.', etiquetas: [],
      opciones: [{ nombre: 'Caja', valores: [{ etiqueta: '6 piezas', extra: 0 }, { etiqueta: '12 piezas', extra: 100 }] }] },
    { id: 'p-deco', nombre: 'Galletas decoradas personalizadas', categoria: 'Galletas', precio: 45, icono: '🎨',
      descripcion: 'Con tu logo, nombre o tema de fiesta. Precio por pieza, mínimo 12. Pide con 3 días de anticipación.',
      etiquetas: ['Eventos'],
      opciones: [{ nombre: 'Empaque', valores: [{ etiqueta: 'Bolsita individual', extra: 0 }, { etiqueta: 'Caja regalo', extra: 25 }] }] },
    { id: 'p-brownie', nombre: 'Brownies de cacao', categoria: 'Galletas', precio: 130, icono: '🍫',
      descripcion: 'Caja de 4 brownies densos y fudgy.', etiquetas: [],
      opciones: [{ nombre: 'Extra', valores: [{ etiqueta: 'Sin extra', extra: 0 }, { etiqueta: 'Con nuez', extra: 20 }, { etiqueta: 'Con caramelo salado', extra: 25 }] }] },
    { id: 'p-cup', nombre: 'Cupcakes surtidos', categoria: 'Cupcakes', precio: 150, icono: '🧁',
      descripcion: 'Con betún de mantequilla y decoración de temporada.', etiquetas: ['Fiestas'],
      opciones: [
        { nombre: 'Cantidad', valores: [{ etiqueta: '6 piezas', extra: 0 }, { etiqueta: '12 piezas', extra: 140 }] },
        { nombre: 'Sabor', valores: [{ etiqueta: 'Vainilla', extra: 0 }, { etiqueta: 'Chocolate', extra: 0 }, { etiqueta: 'Red velvet', extra: 12 }] },
      ] },
    { id: 'p-mini', nombre: 'Mini cupcakes (bandeja)', categoria: 'Cupcakes', precio: 220, icono: '✨',
      descripcion: '24 mini cupcakes para mesa de postres.', etiquetas: [], opciones: [] },
    { id: 'p-desayuno', nombre: 'Caja desayuno sorpresa', categoria: 'Regalos', precio: 520, icono: '🎁',
      descripcion: 'Pan dulce, mini pastel, jugo natural, fruta y tarjeta con dedicatoria.', etiquetas: ['Regalo'],
      opciones: [{ nombre: 'Para', valores: [{ etiqueta: '1 persona', extra: 0 }, { etiqueta: '2 personas', extra: 220 }] }] },
    { id: 'p-taza', nombre: 'Taza + galletas', categoria: 'Regalos', precio: 199, icono: '☕',
      descripcion: 'Taza de cerámica con 6 galletas de avena y empaque de regalo.', etiquetas: [],
      opciones: [{ nombre: 'Taza', valores: [{ etiqueta: 'Blanca', extra: 0 }, { etiqueta: 'Mostaza', extra: 0 }, { etiqueta: 'Terracota', extra: 0 }] }] },
    { id: 'p-tarjeta', nombre: 'Tarjeta con mensaje personalizado', categoria: 'Regalos', precio: 35, icono: '💌',
      descripcion: 'Agrégala a cualquier pedido. Indica el mensaje en las notas.', etiquetas: [], opciones: [] },
  ],
};
