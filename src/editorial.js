const content = document.querySelector('#content');
const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
const desktop = matchMedia('(min-width: 861px) and (hover: hover) and (pointer: fine)');

let currentHero;
let stopHomeEffects;

function syncHome(force = false) {
  const hero = content.querySelector('.home-hero');
  if (!force && currentHero === hero) return;
  currentHero = hero;
  stopHomeEffects?.();
  stopHomeEffects = undefined;
  if (!hero || !desktop.matches || !motionAllowed.matches || navigator.connection?.saveData) return;

  const lifecycle = new AbortController();
  stopHomeEffects = () => lifecycle.abort();
  import('./visual/home-motion.js').then(({ enhanceHome }) => {
    if (!lifecycle.signal.aborted) enhanceHome(hero, lifecycle.signal);
  }).catch(() => {
    // The full page is interactive without the optional motion module.
  });

  const scene = hero.querySelector('[data-home-scene]');
  const mount = () => {
    if (lifecycle.signal.aborted) return;
    import('./visual/mount-scene.jsx').then(({ mountScene }) => {
      if (!lifecycle.signal.aborted) mountScene(scene, lifecycle.signal);
    }).catch(() => {
      // The photograph is always in the DOM, including offline or without WebGL.
    });
  };
  if ('requestIdleCallback' in window) requestIdleCallback(mount, { timeout: 1600 });
  else setTimeout(mount, 300);
}

new MutationObserver(() => syncHome()).observe(content, { childList: true });
motionAllowed.addEventListener('change', () => syncHome(true));
desktop.addEventListener('change', () => syncHome(true));
syncHome();
