export const chapters = [
  null,
  ['Plecarea', 'Înainte să plece la drum, stăpânul și-a chemat cei trei robi.', 'Atinge o pungă și numără talanții.', 'Unuia i-a dat cinci talanți, altuia doi și altuia unul', 15],
  ['Negoțul', 'Cei doi au pus talanții în negoț. Primul a câștigat încă cinci, iar al doilea încă doi.', 'Atinge o corabie.', 'i-a pus în negoț', 16],
  ['Groapa', 'Al treilea rob s-a temut. A ascuns talantul în pământ.', 'Ridică frunza.', 'a ascuns', 18],
  ['Socoteala', 'Stăpânul s-a întors. Primii doi robi au adus de două ori cât primiseră. Al treilea a înapoiat doar talantul ascuns.', 'Atinge fiecare stivă.', 'Bine, rob bun și credincios', 21],
  ['Rândul tău', 'Alege casa categoriei tale.', '', 'fiecăruia după puterea lui', 15],
];

const svg = paths => '<svg aria-hidden="true" viewBox="0 0 120 100">'+paths+'</svg>';
const ship = svg(`<path stroke="#633829" stroke-width="4" d="M56 2v80"/>
<path fill="var(--paint)" d="M58 2l35 7-35 7M51 18Q22 45 9 65l42 4Z"/>
<path fill="var(--paper)" d="M60 17Q90 26 106 64l-51 8q18-28 5-55"/>
<path fill="#98432f" d="M1 71Q61 86 119 68l-19 27H23Z"/>
<path fill="var(--wheat)" d="M6 76Q62 90 114 74l-4 6Q60 95 11 82Z"/>`);
function house(i) {
  return svg(`<path fill="#ac6b39" d="M12 48h94v47H12z"/>
  <path fill="var(--linen)" d="M12 40h65v55H12z"/>
  <path fill="var(--paint)" d="${i%2?'M9 49Q41 -16 81 49H9':'M6 48V32H19V12H68V32H82V48Z'}"/>
  <path fill="var(--wheat)" d="M78 32h32v17H78z"/>
  <path fill="var(--ink)" d="M30 95V75a13 13 0 0 1 26 0v20M85 58h12v17H85z"/>
  <path fill="#6f8b3c" d="M4 96Q-4 58 11 82Q25 51 24 96M98 96Q89 55 104 72Q115 5 118 96Z"/>`);
}
const tree = svg(`<path fill="#794326" d="M37 99Q64 68 21 41l30 11 9-30 7 28 34-21Q48 72 76 99Z"/>
<path fill="#486638" d="M8 48Q-9 13 32 19Q61 -15 85 17Q130 12 111 51L85 44 69 57 42 46Z"/>
<path fill="#849432" d="M2 32Q8 9 31 16Q68 -17 84 19Q115 9 118 35L92 28 76 39 52 28 32 39Z"/>
<path fill="#bac067" d="M17 25L32 18 27 26M42 16L60 6 55 17M77 26L90 20 85 29"/> `);
const person = (file,x) => `<img alt="" class="actor" style="left:${x}%" src="/story/${file}.webp">`;
function pile(n) {
  return Array.from({length:n},(_,i)=>`<i style="--n:${i}"></i>`).join('');
}
function action(cls,label,result,art) {
  return `<button class="${cls}" aria-label="${label}" data-answer="${result}">${art}</button>`;
}
export function spread(page) {
  const sums = ['5 primiți și 5 câștigați. În total, 10 talanți.', '2 primiți și 2 câștigați. În total, 4 talanți.', '1 talant ascuns.'];
  const backdrop = `<div class="tale-paper"></div><img class="horizon" alt="" src="/story/hills.webp"><img class="twilight" alt="" src="/story/stars.webp">`;
  switch(page) {
    case 2: return backdrop + `<div class="port">${house(1)}${house(0)}${house(3)}</div><div class="lake"></div>` +
      [10,4].map((n,i)=>action('boat boat'+i, 'Corabia '+(i+1), sums[i],ship+'<span>'+pile(n)+'</span>')).join('');
    case 3: return backdrop + `<div class="olive">${tree}</div>`+person('servant-3',32)+
      action('buried','Ridică sau așază frunza','Un singur talant, păstrat în pământ.', '<i></i>'+svg('<path fill="#6f8b3c" d="M4 73Q12 1 116 25Q90 108 4 73"/><path stroke="#d6ce7b" stroke-width="4" d="M0 81L90 39M45 60l9-29M66 51l20 8"/>'));
    case 4: return backdrop + person('servant-1',20)+person('servant-2',43)+person('servant-3',65)+person('master',82)+
      [10,4,1].map((n,i)=>action('stack stack'+i,n+' '+(n===1?'talant':'talanți'),sums[i],pile(n))).join('');
    case 5: return backdrop + '<div class="village">'+window.TIN.CATS.map((c,i)=>`<a href="#c-${c.id}">${house(i)}<span>${c.name}</span></a>`).join('')+'</div>';
  }
}
