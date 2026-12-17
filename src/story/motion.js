import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function connectMotion(root, signal, show, initial) {
  root.classList.add('tale-moving');
  const distance = () => root.offsetHeight - root.firstElementChild.offsetHeight;
  const scroll = new Lenis({ autoRaf: false, smoothWheel: false, syncTouch: false });
  scroll.resize();
  const render = time => scroll.raf(time * 1000);
  const stop = () => gsap.ticker.remove(render);
  const to = value => {
    stop();
    scroll.resize();
    gsap.ticker.add(render);
    scroll.scrollTo(value * distance(), {
      duration: 1.24, easing: t => t * t * (3 - 2 * t),
      onComplete: stop,
    });
  };
  const ctx = gsap.context(() => {
    if (initial) scroll.scrollTo(distance(), { immediate: true });
    const turn = { fraction: initial };
    gsap.fromTo(turn, { fraction: 0 }, {
      fraction: 1, ease: 'none', onUpdate: () => show(turn.fraction),
      scrollTrigger: {
        trigger: root, start: 'top top', end: () => '+=' + distance(),
        scrub: .09,
        snap: { snapTo: [0, 1], delay: .18, duration: { min: .22, max: .7 }, directional: true },
      },
    });
  }, root);
  scroll.on('scroll', ScrollTrigger.update);
  signal.addEventListener('abort', () => {
    stop();
    ctx.revert();
    scroll.destroy();
    root.classList.remove('tale-moving');
  }, { once: true });
  return { to };
}
