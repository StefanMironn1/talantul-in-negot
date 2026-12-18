// One scroll interval per spread. Settle only after native scrolling stops.
export function connectMotion(root, signal, show, initial) {
  root.classList.add('tale-moving');
  const distance = () => (root.offsetHeight - window.innerHeight) / 5;
  let timer, target;
  function to(page, behavior = 'smooth') {
    clearTimeout(timer);
    target = behavior === "smooth" ? page : null;
    window.scrollTo({top: Math.round(distance() * page), behavior});
  }
  function update() {
    const position = Math.max(0, Math.min(5, window.scrollY / distance()));
    show(position);
    if (target !== null && Math.abs(position - target) > .005) return;
    target = null;
    clearTimeout(timer);
    if (Math.abs(position - Math.round(position)) > .005) {
      timer = setTimeout(() => to(Math.round(position)), 190);
    }
  }
  for (const event of ["wheel", "touchstart", "keydown"]) {
    window.addEventListener(event, () => { target = null; }, {signal, passive:true});
  }
  window.addEventListener('scroll', update, {signal, passive:true});
  window.addEventListener('resize', update, {signal});
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    root.classList.remove('tale-moving');
  }, {once:true});
  to(initial, 'instant');
  return {to};
}
