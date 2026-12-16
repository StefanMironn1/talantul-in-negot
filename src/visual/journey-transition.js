import { animate } from 'motion/mini';

export function transitionIn(page) {
  page.classList.remove('fade');
  animate(page, { opacity: [.94, 1], transform: ['translateY(4px)', 'translateY(0px)'] }, {
    duration: .22,
    ease: [.22, .61, .36, 1],
  });
}
