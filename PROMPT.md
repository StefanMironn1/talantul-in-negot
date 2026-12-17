# Cartea talanților — promptul principal

În Codex scrie: `Citește PROMPT.md și urmează-l de la Etapa 1.`

---

Folosește skill-ul $impeccable. Vreau să ÎNLOCUIEȘTI designul, nu să-l retușezi. Direcția de mai jos e deja aprobată de mine, deci nu-mi propune altele. Designul actual (fundal crem, titlu serif cu un cuvânt auriu, o monedă și liste) este anti-referința.

## Ideea

„Cartea talanților”: o carte pop-up 3D din hârtie. La prima vizită este închisă; o atingi și se deschide. Derulezi, paginile se întorc, iar din fiecare se ridică o scenă din pilda talanților (Matei 25:14–30), în straturi de hârtie cu umbre și adâncime reală. Perspectiva se apleacă ușor după deget sau mouse. Moneda 3D existentă devine talantul care zboară dintr-o pagină în alta.

1. Plecarea (25:14–15). Stăpânul pornește la drum; trei robi primesc 5, 2 și 1 talanți. Atingi o pungă și monedele sar afară, numărându-se.
2. Negoțul (25:16–17). Un port cu corăbii și tarabe; corăbiile plutesc, iar talanții se înmulțesc pe măsură ce derulezi.
3. Groapa (25:18). Sub un măslin, ziua devine noapte, iar robul sapă și îngroapă talantul.
4. Socoteala (25:19–30). 5 devin 10, 2 devin 4, în stive care cresc. „Bine, rob bun şi credincios” (Matei 25:21). Partea cu robul care a îngropat talantul este sobră, fără să sperie copiii.
5. Rândul tău. Ultima pagină se desfășoară într-un sat cu 8 case, câte una pentru fiecare categorie. Atingi casa ta și ajungi la teste.

## Restul aplicației, în aceeași lume

- Fiecare răspuns corect face să cadă un talant într-un borcan de lut, doar în momentul în care aplicația dezvăluie deja corectitudinea (verificare în antrenament, rezultat în concurs).
- Clasamentul are un podium din hârtie; insignele sunt sigilii de ceară.
- Ecranul cu întrebarea rămâne calm și lizibil, fără 3D în spatele textului.

## Pentru toate vârstele

- Copii: lucrurile reacționează la atingere, butoanele sunt mari, textul e puțin.
- Tineri: borcanul care se umple, sigiliile, podiumul.
- Adulți: „Sari peste poveste” este vizibil de la început. Povestea pornește singură doar prima dată, apoi rămâne „Revezi povestea”.
- Sunetele (pagină, monedă) sunt oprite implicit, cu buton de pornire.
- Tema deschisă este ziua; tema întunecată este noaptea, cu stele de hârtie.

## Stilul (ca să nu pară făcut cu AI)

Linia de stil, identică în fiecare prompt de imagine:

`layered paper-cut diorama, hand-cut card stock, visible paper grain and slightly uneven edges, flat matte gouache colours, soft real shadows between layers, simple friendly faces with dot eyes, ancient Judea, no text, no gradients, no glow, no photorealism, no glossy 3D render`

Paleta, pentru imagini și interfață: indigo #23275C, albastrul lacului #2F7FB5, măslin #6F8B3C, grâu #F4B93E, rodie #C2364B, pânză de in #F3E7CF.
Fonturi găzduite local, cu ș și ț: Baloo 2 la titluri, Literata la text. Paleta și fonturile vechi dispar.

- Întâi o planșă cu personajele; o folosești ca referință la toate scenele.
- Fiecare scenă are straturi separate (cer, fundal, personaje, prim-plan), cu transparență reală.
- Tot textul este HTML, niciodată în imagine. Fără mâini în prim-plan.
- Nu îi reprezenta pe Dumnezeu sau pe Isus; în scene apar doar personajele pildei.
- Toate imaginile trec prin același script (sharp): aducere la paletă, aceeași textură de hârtie, WebP.
- Dacă generarea de imagini nu este disponibilă, oprește-te și spune-mi. Nu desena înlocuitori din SVG sau CSS.

## Tehnic

- React Three Fiber, drei, GSAP ScrollTrigger și Lenis sunt deja în proiect. @react-three/postprocessing doar pentru efectul de miniatură (depth of field) pe desktop.
- Straturile sunt planuri texturate cu balamale, nu modele 3D grele.
- Pe telefon: sub 2 MB de imagini pentru poveste, DPR maxim 1.5, randare oprită când scena nu se vede, încărcare după primul ecran. Butonul spre teste merge imediat, fără să aștepte 3D-ul.
- Fără WebGL, cu mișcare redusă sau cu economisire de date: aceleași scene ca imagini statice.
- Respectă țintele Lighthouse din PRODUCT.md. Actualizează cache-ul PWA, dar nu pune imaginile poveștii în precache.

## Nu strica

- Întrebările, generarea testelor, ID-urile, localStorage, linkurile partajate, funcțiile și schema Supabase, instalarea și modul offline, sigla bisericii, copyrightul și mențiunea de neafiliere.
- La testare blochează cererile `**/rest/v1/rpc/submit_*`: preview-ul folosește aceeași bază de date ca site-ul real.
- Lucrează doar pe ramura redesign-carte. Nu face commit sau merge pe main fără un „da” de la mine. Commit-urile sunt doar pe numele meu, fără linii Co-authored-by.

## Cum lucrezi

Folosește subagenții din .codex/agents, pe rând (îl aștepți pe fiecare înainte de următorul).

**Etapa 1**
1. Spawnează `regizor`.
2. Spawnează `ilustrator`: planșa de personaje și scena 1.
3. Spawnează `constructor_3d`: cartea și scena 1.
4. Spawnează `critic`. Repari ce primește PICAT și îl rulezi din nou.

Apoi fă push la ramură, dă-mi linkul de preview și capturi la 390 și 1440 px, și OPREȘTE-TE până îți scriu OK.

**Etapa 2:** scenele 2–5 și noul ecran Acasă. Aceeași verificare, apoi oprește-te.

**Etapa 3:** testul, rezultatul, categoriile și clasamentul. Aceeași verificare, apoi oprește-te.
