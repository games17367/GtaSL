/* Einstieg */
(function () {
  'use strict';
  window.addEventListener('load', async () => {
    const q = new URLSearchParams(location.search);
    await SIL.G.boot();
    // Entwickler-/Testmodus: ?dev=play&house=h1&min=480&day=0
    if (q.get('dev') === 'play') {
      SIL.ui.closeTitle && SIL.ui.closeTitle();
      const c = SIL.G.scenes.sillian.map.candidates.find(x => x.id === (q.get('house') || 'h1'));
      SIL.G.startNew(c); SIL.ui.closeModal();
      if (q.get('min')) SIL.G.min = +q.get('min');
    }
  });
})();
