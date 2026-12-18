// The static and WebGL editions use the same positions. x, width and bottom
// are fractions of the spread. height is measured in camera units.
export const harbours = [.265, .735];
export const ledgers = [.29, .48, .67];
export const streets = [.175, .392, .608, .825];

export function spreadLayout(page, aspect) {
  const small = aspect < 1.45;
  const cards = [];
  function add(name, x, bottom, width, height, z, start) {
    cards.push({ name, x, bottom, width, height, z, start });
  }
  function piles(centres, base, size, gap) {
    centres.forEach((x, pile) => {
      const count = [10, 4, 1][pile];
      for (let level = 0; level < count; level++) {
        const single = count === 1;
        cards.push({
          name: 'coin', x, bottom: base - level * gap, width: size, height: single ? size * aspect * .82 : size * aspect * .4,
          start: .27 + level * .017, z: .348 + level * .005, level, pile,
        });
      }
    });
  }
  if (page !== 3) add('sky', .55, .405, .78, .374, -.46, 0);
  add('stars', .5, .2, .78, null, -.43, 0);
  if (page === 2) {
    add('market', .5, .493, .85, small ? .286 : null, -.18, .055);
    add('servant-1', .444, .536, null, .236, -.076, .105);
    add('servant-2', .557, .536, null, .246, -.074, .12);
    add('waves-2', .5, .644, .886, .18, .02, .15);
    harbours.forEach((x,i) => add('boat-' + (i + 1), x, .656, small ? .284 : .22, null, .1, .185 + i * .04));
    add('waves', .5, .704, .904, .118, .185, .245);
    piles(harbours, .852, small ? .107 : .082, .014);
    add('sprig-right', .86, .86, .126, null, .325, .37);
    add('sprig-left', .127, .84, .126, null, .325, .38);
  }
  if (page === 3) {
    add('olive', .328, .645, small ? .52 : .414, null, -.07, .065);
    add('kneeling', .665, .713, null, small ? .412 : .492, .115, .165);
    add('earth', .48, .825, small ? .434 : .35, null, .301, .22);
    const middle = .825 - (small ? .434 : .35) * aspect * .135;
    const size = small ? .077 : .066;
    add('coin', .48, middle + size * aspect * .48, size, null, .333, .28);
    add('leaf', .48, middle + size * aspect * .56, size * 3.78, null, .364, .418);
    add('sprig-left', .165, .826, .162, null, .325, .36);
  }
  if (page === 4) {
    add('court', .5, .558, .864, .487, -.15, .08);
    [.242, .423, .592, .772].forEach((x,i) => add(i===3 ? 'master' : 'servant-' + (i+1),
      x, .626, null, i===3 ? .455 : .417, .065 + i*.005, .125+i*.035));
    add('table', .48, .866, .606, .244, .282, .248);
    piles(ledgers, .678, small ? .098 : .075, .0138);
    add('sprig-right', .842, .847, .155, null, .338, .33);
    add('sprig-left', .117, .845, .134, null, .338, .37);
  }
  if (page === 5) {
    add('hills', .5, .549, .86, .364, -.195, .055);
    for (let i=0; i<8; i++) {
      const front = i >= 4;
      add('house-' + (i + 1), streets[i%4], front ? .767 : .393,
        small ? .18 : .141, null, front ? .302 : .053, .105 + i * .04);
    }
  }
  return cards;
}
