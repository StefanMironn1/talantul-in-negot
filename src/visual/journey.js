import '../story/index.js';

const content = document.querySelector('#content');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

let jarTarget, jarLife;
function syncJar() {
  const target = content.querySelector('[data-jar]');
  if (target === jarTarget) return;
  jarLife?.abort();
  jarTarget = target;
  if (!target || !motion.matches || navigator.connection?.saveData || !window.WebGL2RenderingContext) return;
  jarLife = new AbortController();
  const life = jarLife;
  const { signal } = life;
  // Keep the illustrated balance visible until the player interacts with the village.
  let started = false;
  function loadJar() {
    if (started || signal.aborted) return;
    started = true;
    import('../story/jar.js').then(({ mountJar }) => {
      if (!signal.aborted && target.isConnected) mountJar(target, signal);
    }).catch(() => life.abort());
  }
  const village = target.closest('.hamlet');
  for (const event of ['pointerdown', 'keydown', 'focusin']) {
    village.addEventListener(event, loadJar, { signal, once: true, passive: true });
  }
  target.addEventListener('pointerenter', loadJar, { signal, once: true, passive: true });
}

let currentHero;
let currentEffects;

function lazyCoin(artwork, signal) {
  const target = artwork.querySelector('[data-journey-scene]');
  if (!target || !window.WebGL2RenderingContext || navigator.connection?.saveData) return;
  let scheduled = false;

  function loadCoin() {
    if (signal.aborted) return;
    import('./journey-coin.jsx').then(({ mountCoin }) => {
      if (!signal.aborted) mountCoin(target, artwork, signal);
    }).catch(() => {
      // The static artwork does not depend on this optional module.
    });
  }

  function whenIdle() {
    if (signal.aborted || scheduled) return;
    scheduled = true;
    if ('requestIdleCallback' in window) {
      const request = requestIdleCallback(loadCoin, { timeout: 1600 });
      signal.addEventListener('abort', () => cancelIdleCallback(request), { once: true });
    } else {
      const timeout = setTimeout(loadCoin, 250);
      signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
    }
  }

  function whenVisible() {
    const mobile = artwork.clientWidth < 500 || matchMedia('(pointer: coarse)').matches;
    if (!mobile) {
      whenIdle();
      return;
    }
    const timeout = setTimeout(whenIdle, 2400);
    artwork.addEventListener('pointerdown', () => {
      clearTimeout(timeout);
      whenIdle();
    }, { once: true, passive: true, signal });
    signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
  }

  if (!('IntersectionObserver' in window)) {
    whenVisible();
    return;
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    whenVisible();
  }, { rootMargin: '120px' });
  observer.observe(artwork);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}

function syncJourney(force = false) {
  if (force) jarTarget = undefined;
  syncJar();
  const hero = content.querySelector('.journey-hero');
  if (!force && hero === currentHero) return;
  currentHero = hero;
  currentEffects?.abort();
  if (!hero || !motion.matches) return;

  currentEffects = new AbortController();
  const { signal } = currentEffects;
  const artwork = hero.querySelector('.journey-art');
  if (artwork) lazyCoin(artwork, signal);

  const stops = content.querySelector('[data-journey-stops]');
  if (stops) {
    import('./journey-scroll.js').then(({ animateJourney }) => {
      if (!signal.aborted) animateJourney(stops, signal);
    }).catch(() => {
      // CSS draws an uninterrupted thread before enhancement.
    });
  }
}

if (content) {
  new MutationObserver(() => syncJourney()).observe(content, { childList: true });
  motion.addEventListener('change', () => syncJourney(true));
  window.addEventListener('talant:navigate', () => {
    if (!motion.matches) return;
    const page = content.firstElementChild;
    if (!page || page.matches('.tw, .testing, [data-story]')) return;
    import('./journey-transition.js').then(({ transitionIn }) => {
      if (page.isConnected && motion.matches) transitionIn(page);
    }).catch(() => {
      // Navigation and focus do not require animation support.
    });
  });
  syncJourney();
}
