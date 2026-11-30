// Punto de entrada: carga el estado, aplica el tema y conecta la interfaz.
import { $, wireDialog } from './utils.js';
import { initState, subscribe, getData } from './state.js';
import { applyTheme } from './theme.js';
import { loadCart, subscribeCart } from './cart.js';
import { renderHeader, renderCatalog, renderCartBadges, initShopControls } from './shop.js';
import { openCart, renderCart } from './cartui.js';
import { openStudio } from './editor.js';

let raf = 0;
function refresh() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    applyTheme(getData().diseno);
    renderHeader(); renderCatalog(); renderCartBadges();
    if ($('#dlgCart').open) renderCart();
  });
}

async function boot() {
  await initState();
  loadCart();
  document.querySelectorAll('dialog').forEach(wireDialog);
  applyTheme(getData().diseno);
  renderHeader(); renderCatalog(); renderCartBadges(); initShopControls();

  subscribe(refresh);
  subscribeCart(() => { renderCartBadges(); if ($('#dlgCart').open) renderCart(); });

  $('#btnCart').addEventListener('click', openCart);
  $('#cartBar').addEventListener('click', openCart);
  $('#btnStudio').addEventListener('click', openStudio);
  const hashStudio = () => { if (location.hash === '#estudio') openStudio(); };
  hashStudio(); window.addEventListener('hashchange', hashStudio);

  document.body.classList.remove('loading');
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* la app funciona sin SW */ });
  }
}

boot().catch((e) => {
  console.error(e);
  const m = document.getElementById('fatal');
  if (m) { m.hidden = false; m.textContent = 'No se pudo iniciar la tienda: ' + e.message; }
});
