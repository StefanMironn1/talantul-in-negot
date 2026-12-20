# Talantul în Negoț 2027 · Agape Atena
Site: https://talantul-in-negot.vercel.app

Platformă de pregătire pentru Concursul Biblic „Talantul în Negoț” 2027, secțiunea Clasic:
840 de teste (105 pentru fiecare dintre cele 8 categorii de vârstă, dintre care 35 de teste mixte inițiale, 60 pe cărți și 10 simulări de concurs) plus 4 antrenamente doar pe versetele de memorat, în formatul oficial (31 de itemi, 100 de puncte), cu corectură,
versete de încurajare, distribuire a rezultatului și clasament pe categorii.

© 2026 Ștefan Miron · Realizat pentru Biserica Agape Atena

## Cum se actualizează
Orice modificare urcată pe ramura `main` se publică automat pe Vercel în ~30 de secunde.
Telefoanele iau versiunea nouă la următoarea deschidere.

## Dezvoltare locală

Rulează `npm ci` și `npm run dev`. Pentru a verifica distribuția folosită de Vercel, rulează `npm run build` și `npm run preview`.

Vite publică directorul `dist`. Fișierele din `public` își păstrează adresele, iar modulele opționale de interfață se află în `src`. Regulile de design și dimensiunile de verificare sunt în `AGENTS.md`.

## Unde sunt lucrurile
- `public/js/data/bank_sam.js` — întrebările din 1 și 2 Samuel (comune tuturor categoriilor)
- `public/js/data/bank_nt.js` — întrebările din Iuda, 1 Petru, Filipeni, Galateni, Evrei
- `public/js/data/bank_extra.js` — întrebări adăugate ulterior, folosite și în testele 1–20
- `public/js/data/bank_extra2.js` — întrebările pentru Setul 2 (testele 21–35)
- `public/js/data/book_verses.js` — versete din textul biblic local pentru ordonare în testele 46–60 pe câte o carte
- `public/js/data/verses.js` — versetele de memorat pe categorii (din bibliografia 2027)
- `public/js/data/book_practice.js` — 784 de exerciții noi, versete și selecții fixe pentru testele 64–105. Se încarcă după `bank_extra4.js`.
- `public/js/data/bank_extra4.js` — 168 de exerciții originale și 21 de versete pentru Testul 6 pe fiecare carte, cu identificatorii 61–63. Se încarcă după `book_verses.js`.
- `public/js/data/bank_extra3.js` — 94 de exerciții noi pentru simulările 36–45, combinate cu întrebări din banca existentă
- `public/js/engine.js` — categoriile și generarea testelor
- [Analiza testelor](docs/analiza-teste.md) — bibliografia, rezultatele și limitele verificării
- `node --test tests/*.test.cjs` verifică inclusiv ordinea și cheile de răspuns ale celor 280 de teste inițiale.
- `public/js/app.js` — interfața, `public/js/config.js` — nume, logo și Supabase
- `public/css` — stilurile, `public/img` — logo-urile și imaginea principală

### Formatul întrebărilor
- Adevărat/Fals: `["afirmație", true/false, "referință", dificultate 1-3, "corectare dacă e falsă"]`
- Alegere unică: `["întrebare", ["corect", "greșit", "greșit"], "referință", dificultate]` (varianta corectă se scrie prima; ordinea se amestecă automat)
- Alegere multiplă: `["întrebare", ["a", "b", "c"], [indicii corecți], "referință", dificultate]`
- Potriviri: `{t: "titlu", p: [["stânga", "dreapta"] × 5], r: "referință"}`

Testele se generează determinist din bancă. Dacă adaugi întrebări, conținutul testelor se poate schimba, iar clasamentul este asociat numărului de test. La publicare, actualizează `version` în `public/js/config.js` și în `index.html`. Actualizează și versiunea cache-ului în `public/sw.js` când modifici resursele de bază.

## Clasament (Supabase)
Proiect: „Talantul in Negot”. Pentru fiecare nume și test se păstrează doar scorul cel mai bun;
locul în categorie = suma scorurilor cele mai bune. Accesul public se face doar prin funcțiile
`submit_result`, `get_leaderboard`, `get_podium`, `get_test_top` (tabelele nu pot fi citite sau modificate direct).
Pentru a șterge un nume nepotrivit: în Supabase → SQL Editor:
`delete from best where name_key = 'nume prenume'; delete from results where name_key = 'nume prenume';`

## Memorare · Apocalipsa 1–5
- Textul este în `public/js/data/apocalipsa.js` (`APOC.text` = capitole → versete, VDC), alături de `APOC.syn` (sinonime și cuvinte care se confundă) și `APOC.morph` (alte forme ale aceluiași cuvânt).
- Niveluri: Ușor (3 cuvinte, 3 variante), Mediu (3–5 cuvinte, 4 variante, sinonime), Greu (3–5 cuvinte, 5 variante, forme foarte apropiate).
- Clasament separat în Supabase: tabelele `memo_best` și `memo_results`, funcțiile `submit_memo` și `get_memo_board`.
- Ștergerea unui nume: `delete from memo_best where name_key='...'; delete from memo_results where name_key='...';`
