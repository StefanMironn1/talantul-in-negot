# Design · Talantul în Negoț 2027

Direcția aprobată este **Drumul talantului**. Firul auriu pornește din scena monedei, trece prin cele trei opriri de pe Acasă și se transformă în progresul din test. La rezultat, firul se încheie într-un sigiliu.

## Identitate

Centrul identității este talantul de aur, exprimat prin monedă, gravură, lumină și progres. Firul este un SVG animat la scroll. Moneda 3D apare exclusiv în deschiderea paginii Acasă. Pe telefon, titlul, inițierea testului și moneda apar în această ordine. Pe desktop, firul leagă compoziția laterală a deschiderii de cele trei opriri. Sigla Bisericii Agape Atena rămâne recognoscibilă.

## Teme și tokenuri

| Rol | Tema deschisă | Tema întunecată |
| --- | --- | --- |
| Fundal | Crem `#F5F1E8` | Navy profund |
| Text | Navy, cu trepte de contrast pentru text secundar | Crem luminos, cu trepte de contrast pentru text secundar |
| Acțiune, stare activă și progres | Auriu, cu o nuanță suficient de închisă pentru contrast | Burgundy, cu contrast explicit pentru etichete și focus |
| Metal și ornament | Auriu cald | Auriu cu reflexii pe fundal navy |

- Definește culorile prin tokenuri semantice, inclusiv stările de răspuns, metalele de podium și materialul și luminile scenei 3D. Burgundy este rezervat temei întunecate.
- Alegerea manuală este `Deschisă`, `Întunecată` sau `Automată`. Setarea se păstrează local. Aplică tema efectivă înainte de prima randare și urmărește schimbarea sistemului în modul automat.
- Folosește o singură familie serif pentru titluri și o singură familie sans pentru interfață, ambele cu diacritice românești. Titlurile au scară clară, întrebările au spațiu de lectură, iar metadatele rămân lizibile.

## Experiența pe ecrane

- **Acasă.** Intrarea la test este vizibilă din primul ecran pe telefon. Derularea explică în ordine concursul, pregătirea și alegerea testului. Versetul zilei primește propriul moment tipografic, cu referința VDC.
- **Categorii și teste.** Fiecare categorie are un sigiliu gravat cu formă și simbol proprii. Se văd rapid biblioteca, starea, dificultatea și progresul. La apăsare, ecranul confirmă alegerea fără să întârzie navigarea.
- **Întrebare.** Întrebarea se citește ca pe o pagină de carte, cu un ritm calm și răspunsuri mari. Progresul rămâne vizibil în timpul testului. Tranziția păstrează orientarea. O rafală scurtă de monede marchează răspunsul corect la dezvăluirea lui. O greșeală primește o explicație calmă și clară.
- **Rezultat și insigne.** Scorul testului, monedele locale și clasamentul au etichete distincte. Numărul de monede câștigate se poate anima. Rezultatul conduce spre răspunsuri, versete și continuarea pregătirii. Insignele includ primul test, 10 teste și scorul perfect.
- **Clasament.** Primii trei au locuri distincte, cu aur, argint și bronz. Lista rămâne scanabilă, filtrul de vârstă este vizibil, iar poziția concurentului curent este evidențiată când există.

## Mișcare și accesibilitate

- React și Three.js cu React Three Fiber și drei pentru scena de aur. Moneda se rotește lent și răspunde la deget, mouse și scroll. Particulele sunt rare. Scena se încarcă lazy, are rezoluție mai mică pe telefon și cedează locul imaginii statice dacă WebGL lipsește sau performanța este slabă.
- Lenis și GSAP/ScrollTrigger susțin povestea pe Acasă. Motion susține tranzițiile și micro-interacțiunile. Modul cu mișcare redusă afișează conținutul complet, progresul și feedbackul fără mișcare inutilă. Derularea și gesturile native rămân disponibile în test.
- Folosește ținte de minimum 44 × 44 px, focus vizibil, contrast în ambele teme și feedback care rămâne clar și fără culoare. Evită gradienții violeți generici, șabloanele repetate de carduri albe, emojiurile ca iconițe și folosirea uniformă a umbrelor sau a colțurilor rotunjite.

## Verificare

După fiecare etapă, rulează Playwright și inspectează capturi la 390 și 1440 px, în ambele teme. Continuă cu `/impeccable critique` și corectează problemele înainte de pasul următor. Încheie cu `/impeccable audit`, `/impeccable polish` și verificarea Lighthouse mobil.
