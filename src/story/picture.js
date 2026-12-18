import { spreadLayout } from './layouts.js';

// The same transparent cut-outs as the 3D spread. Coordinates are fractions
// of the projected page so the HTML controls stay put on slow connections.
function cut(file, x, base, size, className = '') {
  return `<img alt="" class="${className}" src="/story/${file}.webp" style="--x:${x}%;--base:${base}%;${size}">`;
}

export const picture = [
  '<div class="tale-paper"></div>',
  cut('sky', 50, 35, '--width:87%', 'tale-day'),
  cut('stars', 50, 19, '--width:59%', 'tale-night'),
  cut('hills', 50, 61, '--width:86%', 'tale-land'),
  cut('master', 79, 68, '--height:49%'),
  cut('servant-1', 24, 68, '--height:44%'),
  cut('servant-2', 42, 68, '--height:43%'),
  cut('servant-3', 60, 68, '--height:44%'),
  cut('bag-5', 24, 86, '--width:11%', 'tale-bag-image'),
  cut('bag-2', 42, 85, '--width:9.5%', 'tale-bag-image'),
  cut('bag-1', 60, 84, '--width:8.5%', 'tale-bag-image'),
  cut('sprig-left', 12, 86, '--width:13%'),
  cut('sprig-right', 83, 86, '--width:16%'),
].join('');

export function staticSpread(page, aspect) {
  if (page === 1) return picture;
  const cards = spreadLayout(page, aspect);
  return '<div class="tale-paper"></div>' + cards.map(({ name, x, bottom, width, height, pile, level }) => {
    const classes = ['piece-' + name];
    if (name === 'stars' && page !== 3) classes.push('tale-night');
    if (name === 'sky') classes.push('day-sky');
    if (pile != null) {
      classes.push('pile-' + pile);
      if (level >= [5, 2, 1][pile]) classes.push('gain');
    }
    const size = (width ? '--width:' + width * 100 + '%;' : '') + (height ? '--height:' + height * 100 + '%;' : '');
    return cut(name, x * 100, bottom * 100, size, classes.join(' '));
  }).join('');
}
