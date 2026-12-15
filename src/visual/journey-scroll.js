import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

const svg = 'http://www.w3.org/2000/svg';

function drawThread(stops, line, paths) {
  const { x, y, width, height } = stops.getBoundingClientRect();
  const { x: storyX, y: storyY } = stops.parentElement.getBoundingClientRect();
  const points = [...stops.querySelectorAll('.journey-stop-symbol')].map((node) => {
    const rect = node.getBoundingClientRect();
    return [rect.x + rect.width / 2 - x, rect.y + rect.height / 2 - y];
  });
  if (points.length < 2) return;
  const horizontal = Math.abs(points[1][0] - points[0][0]) > Math.abs(points[1][1] - points[0][1]);
  let shape = `M ${points[0].join(' ')}`;

  points.slice(1).forEach(([endX, endY], index) => {
    const [startX, startY] = points[index];
    const curve = index % 2 === 0 ? 1 : -1;
    if (horizontal) {
      const reach = (endX - startX) * .32;
      shape += ` C ${startX + reach} ${startY - 16 * curve}, ${endX - reach} ${endY + 16 * curve}, ${endX} ${endY}`;
    } else {
      const reach = (endY - startY) * .36;
      shape += ` C ${startX - 10} ${startY + reach}, ${endX + 10} ${endY - reach}, ${endX} ${endY}`;
    }
  });

  line.setAttribute('viewBox', `0 0 ${width} ${height}`);
  line.setAttribute('width', width);
  line.setAttribute('height', height);
  line.style.left = `${x - storyX}px`;
  line.style.top = `${y - storyY}px`;
  paths.forEach((path) => path.setAttribute('d', shape));
}

export function animateJourney(stops, signal) {
  gsap.registerPlugin(ScrollTrigger);
  const thread = document.createElementNS(svg, 'svg');
  const track = document.createElementNS(svg, 'path');
  const ink = document.createElementNS(svg, 'path');
  thread.setAttribute('aria-hidden', 'true');
  thread.classList.add('journey-thread');
  track.classList.add('journey-thread-track');
  ink.classList.add('journey-thread-ink');
  ink.setAttribute('pathLength', '1');
  ink.setAttribute('stroke-dasharray', '1');
  thread.append(track, ink);
  stops.before(thread);

  const refresh = () => drawThread(stops, thread, [track, ink]);
  refresh();
  const geometry = new ResizeObserver(refresh);
  geometry.observe(stops);
  geometry.observe(stops.parentElement);

  const scrolling = new Lenis({
    autoRaf: true,
    allowNestedScroll: true,
    prevent: element => element.classList?.contains('scrim'),
  });
  scrolling.on('scroll', ScrollTrigger.update);

  const animation = gsap.fromTo(ink, { strokeDashoffset: 1 }, {
    strokeDashoffset: 0,
    ease: 'none',
    scrollTrigger: { trigger: stops, start: 'top 92%', end: 'bottom 60%', scrub: .32 },
  });

  signal.addEventListener('abort', () => {
    animation.scrollTrigger?.kill();
    animation.kill();
    scrolling.destroy();
    geometry.disconnect();
    thread.remove();
  }, { once: true });
}
