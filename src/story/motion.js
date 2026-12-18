// One scroll interval per spread. Settle only after native scrolling stops.
export function connectMotion(root, signal, show, initial) {
  root.classList.add('tale-moving');
  const distance = () => (root.offsetHeight - window.innerHeight) / 5;
  let timer;
  function to(page, behavior = 'smooth') {
    clearTimeout(timer);
    window.scrollTo({top: Math.round(distance() * page), behavior});
  }
  function update() {
    const position = Math.max(0, Math.min(5, window.scrollY / distance()));
    show(position);
    clearTimeout(timer);
    if (Math.abs(position - Math.round(position)) > .005) {
      timer = setTimeout(() => to(Math.round(position)), 190);
    }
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
