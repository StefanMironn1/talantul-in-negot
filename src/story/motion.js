import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

// Reserve exactly one scroll interval per available spread. No blank or
// locked pages after the last interval, even with a fast fling or End.
export function connectMotion(root, signal, show, initial, limit) {
  const step = 440;
  root.style.setProperty('--story-length', step * limit + 'px');
  root.classList.add('tale-moving');
  const scroll = new Lenis({ autoRaf: false, smoothWheel: false, syncTouch: false });
  scroll.resize();
  const render = time => scroll.raf(time * 1000);
  const stop = () => gsap.ticker.remove(render);
  const update = () => show(Math.max(0, Math.min(limit, window.scrollY / step)));
  let timer;
  function to(page) {
    clearTimeout(timer);
    const target = Math.round(step * Math.max(0, Math.min(limit, page)));
    if (Math.abs(window.scrollY - target) < 1) return update();
    stop();
    scroll.resize();
    gsap.ticker.add(render);
    scroll.scrollTo(target, {
      duration: target === 0 || !window.scrollY ? 1.08 : .58,
      easing: t => t * t * (3 - 2 * t),
      onComplete: () => { stop(); update(); },
    });
  }
  scroll.scrollTo(step * initial, { immediate: true });
  const trigger = ScrollTrigger.create({
    trigger: root, start: 'top top', end: '+=' + step * limit,
    onUpdate: update,
  });
  const cancel = () => {
    clearTimeout(timer);
    if (scroll.isScrolling === 'smooth') {
      scroll.stop();
      scroll.start();
      stop();
    }
  };
  for (const event of ['wheel','touchstart','pointerdown']) {
    window.addEventListener(event, cancel, { signal, passive: true });
  }
  window.addEventListener('scroll', () => {
    clearTimeout(timer);
    if (scroll.isScrolling === 'smooth') return;
    timer = setTimeout(() => to(Math.round(window.scrollY / step)), 200);
  }, { signal, passive: true });
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    stop();
    trigger.kill();
    scroll.destroy();
    root.classList.remove('tale-moving');
    root.style.removeProperty('--story-length');
  }, { once: true });
  update();
  return { to };
}
