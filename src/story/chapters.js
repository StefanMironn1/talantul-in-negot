import { harbours, ledgers, streets } from './layouts.js';

export const chapters = [
  null,
  ['Înainte să plece la drum, stăpânul și-a chemat cei trei robi.', 'Atinge o pungă și numără talanții.', 'Unuia i-a dat cinci talanți, altuia doi și altuia unul', 15],
  ['Cei doi au pus talanții în negoț. Primul a câștigat încă cinci, iar al doilea încă doi.', 'Atinge o corabie.', 'i-a pus în negoț', 16],
  ['Al treilea rob s-a temut. A ascuns talantul în pământ.', 'Ridică frunza.', 'a ascuns', 18],
  ['Stăpânul s-a întors. Primii doi robi i-au adus de două ori cât primiseră. Al treilea i-a înapoiat talantul ascuns.', 'Atinge o stivă de talanți.', 'Bine, rob bun și credincios', 21],
  ['Alege casa categoriei tale.', '', 'fiecăruia după puterea lui', 15],
];

const gains = ['5 + 5 = 10 talanți', '2 + 2 = 4 talanți'];
const accounts = ['5 primiți și 5 câștigați. În total, 10 talanți.', '2 primiți și 2 câștigați. În total, 4 talanți.', '1 talant ascuns.'];

function action(name, x, i, label, answer) {
  return `<button type="button" class="tale-target ${name}" style="left:${100*x}%" aria-label="${label}" aria-pressed="false" data-index="${i}" data-answer="${answer}"><b>${label}</b></button>`;
}

export function controls(page) {
  if (page === 2) return harbours.map((x, i) => action('boat', x, i, i ? 'Corabia din dreapta' : 'Corabia din stânga', gains[i])).join('');
  if (page === 3) return action('buried', .48, 0, 'Ridică sau așază frunza', '1 talant ascuns în pământ.');
  if (page === 4) return ledgers.map((x, i) => action('stack', x, i, ['10 talanți','4 talanți','1 talant'][i], accounts[i])).join('');
  if (page === 5) return `<nav class="village" aria-label="Categorii de teste">${window.TIN.CATS.map((c,i) =>
    `<a href="#c-${c.id}" style="left:${streets[i%4]*100}%;top:${i < 4 ? 39.3 : 76.7}%"><span>${c.name}</span></a>`
  ).join('')}</nav>`;
  return '';
}
