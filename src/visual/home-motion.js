import { gsap } from 'gsap';
import Lenis from 'lenis';
import { animate } from 'motion/mini';

export function enhanceHome(hero, signal) {
  const artwork = hero.querySelector('img');
  const intro = gsap.fromTo(artwork, { scale: 1.035 }, {
    scale: 1,
    duration: 1.1,
    ease: 'power2.out',
    clearProps: 'transform',
  });
  signal.addEventListener('abort', () => {
    intro.kill();
    artwork.style.removeProperty('transform');
  }, { once: true });

  const scroll = new Lenis({
    autoRaf: true,
    allowNestedScroll: true,
    prevent: element => element.classList?.contains('scrim'),
  });
  signal.addEventListener('abort', () => scroll.destroy(), { once: true });

  for (const link of hero.nextElementSibling.querySelectorAll('a')) {
    const arrow = link.querySelector('.home-quick-arrow');
    const move = x => animate(arrow, { transform: `translateX(${x}px)` }, { duration: .18 });
    link.addEventListener('pointerenter', () => move(3), { signal });
    link.addEventListener('pointerleave', () => move(0), { signal });
    link.addEventListener('focus', () => move(3), { signal });
    link.addEventListener('blur', () => move(0), { signal });
    signal.addEventListener('abort', () => arrow.style.removeProperty('transform'), { once: true });
  }
}
