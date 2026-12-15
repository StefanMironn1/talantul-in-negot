(() => {
  const key = 'tin_theme_mode';
  const modes = new Set(['light', 'dark', 'auto']);
  const preference = matchMedia('(prefers-color-scheme: dark)');
  const page = document.documentElement;
  const themeColors = document.querySelectorAll('meta[data-theme-color]');
  let mode = 'auto';

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (modes.has(saved)) mode = saved;
    else if (JSON.parse(localStorage.getItem('tin_theme')) === 'dark') mode = 'dark';
  } catch (error) {
    // Theme controls remain available when storage is disabled.
  }

  function apply() {
    const effective = mode === 'auto' ? (preference.matches ? 'dark' : 'light') : mode;
    page.dataset.theme = effective;
    page.dataset.themeMode = mode;
    for (const meta of themeColors) meta.media = meta.dataset.themeColor === effective ? 'all' : 'not all';
    window.dispatchEvent(new Event('talant:theme'));
  }

  window.TIN_THEME = {
    get mode() { return mode; },
    set(next) {
      if (!modes.has(next)) return;
      mode = next;
      try { localStorage.setItem(key, JSON.stringify(mode)); } catch (error) {}
      apply();
    },
  };
  preference.addEventListener('change', () => { if (mode === 'auto') apply(); });
  apply();
})();
