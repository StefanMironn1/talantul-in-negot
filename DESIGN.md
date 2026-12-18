# Talantul în Negoț 2027 · Cartea talanților

Cartea pop-up din hârtie este intrarea în pilda din Matei 25:14–30. Când se deschide, din mijlocul filelor se ridică drumul stăpânului. Trei pungi rămân lângă cititor. Prima întrebare la care poate răspunde un copil, chiar înainte de a citi, este „Câți talanți sunt aici?”.

## Intrarea în carte

La prima vizită pe Acasă, cartea închisă ocupă centrul ecranului. Pe coperta indigo, spicele, rodiile și ramurile de măslin înconjoară titlul scris în HTML. Cotorul la stânga, grosimea filelor și semnul de carte arată cum se deschide. Atingerea copertei sau activarea butonului „Deschide cartea” ridică decorul. „Sari peste poveste” și accesul la teste funcționează de la prima afișare, inclusiv în timpul încărcării.

Povestea se oferă automat o singură dată. La revenire, „Revezi povestea” deschide din nou coperta. Respectă adresa accesată direct, testul în curs și alegerea de temă. Păstrează sigla Bisericii Agape Atena, mențiunea de neafiliere și copyrightul „Ștefan Miron”.

Pe telefon, arată cotorul și ambele file deschise, cu personajele în centru și pungile deasupra marginii de jos. Mută textul în afara decupajelor. La 1440 px, lărgește scena și fă vizibile profunzimea și umbrele dintre planuri. Păstrează cartea întreagă la ambele dimensiuni. Fiecare comandă rămâne lizibilă la mărirea textului.

## Materiale și culoare

Hârtia are fibre fine, o muchie ușor neregulată și culoare mată de guașă. O lumină din stânga sus lasă umbre de contact la pliuri și umbre mai ample pe file. Decorul are grosime prin suprapunere. Figurile umane sunt exclusiv personajele pildei, cu expresii simple. Fără reprezentări ale lui Dumnezeu sau ale lui Isus. Toate literele, citatele, cifrele și etichetele sunt HTML.

| Culoare | Rol |
| --- | --- |
| Indigo `#23275C` | Copertă, cer de noapte, cerneală pe in și pe grâu |
| Albastrul lacului `#2F7FB5` | Cer de zi, apă, depărtări |
| Măslin `#6F8B3C` | Frunziș, dealuri și pânza primului rob |
| Grâu `#F4B93E` | Spice, talanți și acțiunea principală |
| Rodie `#C2364B` | Semn de carte, amănunte de legătorie, sigilii |
| Pânză de in `#F3E7CF` | File, text pe indigo, nori și veșminte |

Centralizează rolurile în variabile CSS. Derivă nuanțele de lumină și umbră din paletă. Tema deschisă e ziua, cea întunecată e noaptea cu stele din hârtie. Alegerea Deschisă, Întunecată sau Automată se aplică înaintea primei randări, cu urmărirea sistemului în modul automat. Pentru citire folosește perechi cu contrast de cel puțin 4,5 la 1.

Baloo 2 dă greutate titlurilor și acțiunilor. Literata dă ritmul textului narativ, al versetelor și al întrebărilor. Ambele se servesc local, cu ă, â, î, ș și ț. Folosește instrucțiuni scurte, câte una pentru gestul curent. Narațiunea și citatul biblic cu referință VDC se disting și fără culoare.

## Mișcare și acces

- În `src/story/`, planurile texturate din React Three Fiber și drei se rotesc în jurul muchiei inferioare. Decorul se depliază din spate spre cititor. Derularea controlează pliurile prin GSAP ScrollTrigger. Lenis se limitează la poveste și lasă libere gesturile native. Camera se înclină discret după deget sau mouse. Adâncimea de câmp este opțională doar pe desktop, departe de controale și chipuri.
- Talantul din `src/visual/journey-coin.jsx` iese din pungă, se poate număra și, la trecerea dintre scene, conduce privirea spre următoarea filă. Sunetele de hârtie și de monede pornesc doar la cerere.
- Controalele au minimum 44 × 44 px, focus vizibil, nume accesibile și activare cu tastatura. La mișcare redusă, economisirea datelor sau lipsa WebGL, compune aceeași scenă statică din decupaje, cu toate acțiunile și rezultatele în HTML. Păstrează textul și accesul la teste dacă imaginile lipsesc offline.
- Pe telefon, bugetul pentru toate imaginile poveștii este sub 2 MB, cu DPR de cel mult 1,5. Încarcă 3D după primul ecran, oprește randarea la ieșirea din cadru și eliberează resursele când utilizatorul pleacă. Versiunea cache-ului PWA se actualizează fără a include ilustrațiile poveștii în precache.

## Cartea se deschide pe măsură ce exersezi

Pragurile se aplică exclusiv filelor poveștii. Toate cele 280 de teste, cele opt categorii, ghidul și memorarea sunt accesibile de la început. Satul oferă încă o cale spre teste.

Numără fiecare pereche validă de categorie și număr de test terminat din istoricul local `tin_hist` o singură dată. Include istoricul anterior și testele încheiate offline, indiferent de scor sau de modul de lucru. Repetarea unui test, exercițiile pe versete, memorarea, testele în curs și rezultatele primite prin link nu adaugă file. Derivă progresul din istoric, fără contor separat sau date de clasament.

| Teste distincte terminate | Fila care se deschide |
| ---: | --- |
| 0 | Plecarea |
| 1 | Negoțul |
| 5 | Groapa |
| 10 | Socoteala |
| 20 | Rândul tău |

- **Acasă.** Un semn de carte cu cinci repere arată câte file sunt disponibile, titlul următoarei și câte teste diferite mai sunt de terminat. Așază „Revezi povestea” lângă progres și păstrează „Începe un test” sau reluarea la îndemână.
- **La rezultat.** După salvarea testului, afișează progresul sub rezultat. La trecerea unui prag, anunță o singură dată titlul filei și oferă deschiderea ei la alegerea cititorului. Păstrează accesul la corectură.
- **În poveste.** Cele cinci semne de carte au titluri și stări în text. Se poate reveni oricând la o filă deschisă. La ultima filă disponibilă, arată progresul și „Mergi la teste”. După 20 de teste, toate filele pot fi revăzute. Accesul rămâne identic în varianta statică.

[Storyboard-ul](docs/storyboard.md) stabilește succesiunea și mesajele. [Fișa de ilustrație](docs/prompts.md) păstrează personajele și materialele de la o filă la alta.

În etapa a treia, întrebarea se citește pe o pagină liniștită, cu răspunsuri mari și fără 3D în spatele textului. Un talant cade în borcanul de lut pentru fiecare răspuns corect, la verificarea din antrenament sau la rezultatul din concurs. Monedele locale și scorul public se explică separat. Insignele sunt sigilii de ceară. Clasamentul are un podium din hârtie, filtru de categorie și locul participantului ușor de găsit.

## Verificare

Blochează `**/rest/v1/rpc/submit_*` înainte de orice test. Verifică ambele teme în Playwright la 390 × 844 și 1440 × 900, inclusiv variantele statice, accesul la teste, derularea, tastatura, stabilitatea și reîncărcarea offline. Verifică progresul la 0, 1, 4, 5, 9, 10, 19 și 20 de teste, inclusiv repetarea aceluiași test și accesul liber la teste. Inspectează capturile și aplică evaluarea Impeccable după fiecare etapă. Țintele Lighthouse mobil sunt minimum 85 pentru performanță și 95 pentru accesibilitate.
