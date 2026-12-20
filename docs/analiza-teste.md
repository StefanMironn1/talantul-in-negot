# Talantul în Negoț 2027 · Analiza testelor

## 105 teste în fiecare categorie

Pagina categoriei se deschide la seria inițială, cu toate testele 1–35. Cele trei secțiuni indică separat câte teste s-au încheiat. Progresul total numără testele distincte, inclusiv încercările finalizate cu zero puncte. Antrenamentele pe versete rămân separate.

| Secțiune | Număr de teste | Identificatori |
|---|---:|---|
| Teste 1–35 | 35 | 1–35 |
| Simulări | 10 | 36–45 |
| 1 Samuel | 20 | 46–50, 61 și din 3 în 3 până la 103 |
| 2 Samuel | 20 | 51–55, 62 și din 3 în 3 până la 104 |
| Epistola categoriei | 20 | 56–60, 63 și din 3 în 3 până la 105 |

Biblioteca are 840 de teste repartizate în 8 categorii. Grupele care studiază aceeași carte folosesc material comun. Pe fiecare dintre cele șapte cărți am adăugat 14 seturi de exerciții. Fiecare combină opt exerciții noi cu 16 de recapitulare, plus trei versete de ordonat. Potrivirea are cinci perechi, astfel încât totalul rămâne 31 de itemi și 100 de puncte. În total sunt 784 de exerciții noi, dintre care 98 de întrebări de înțelegere și 686 construite pe fragmente de text. Unele pasaje și întrebări de recapitulare revin, mai ales în Iuda.

Am confruntat cele 1.312 versete distincte din testele 64–105 cu modulul VDCC folosit anterior. După normalizarea diacriticelor, punctuației și literelor mari, cuvintele coincid. Testele automate verifică și răspunsurile exercițiilor pe text. Verificarea automată a pasajelor nu certifică interpretarea fiecărei întrebări de recapitulare.

Istoricul din `tin_hist` și încasările din `tin_reward_*` păstrează cheile existente. La trecerea la alt test, răspunsurile parțiale din `tin_cur` se păstrează local sub `tin_draft:<categorie>:<număr>`. Copilul poate reveni din lista testelor. Timpul de concurs continuă să curgă. Aceste date rămân în același browser și pe aceeași adresă. Clasamentul păstrează separat rezultatele trimise cu nume.

La publicare se aplică `docs/teste-105-clasament.sql` pentru limita de 105 a funcției de înregistrare. Nu se modifică rezultatele existente. Rulați `node --test tests/*.test.cjs` și `npm run build` înainte de lansare.

## Etapa anterioară · Testul 6 · Întrebări noi pe fiecare carte

Fiecare categorie are acum 63 de teste. Sunt 18 pe cărți, 10 simulări și 35 în arhivă, în total 504 pentru cele opt categorii. Primele 60 ale fiecărei grupe au rămas neschimbate. Identificatorii 61, 62 și 63 corespund testului 6 din 1 Samuel, 2 Samuel și epistola grupei. Cele 7 teste originale sunt disponibile în 24 de locuri, fiindcă mai multe grupe studiază aceleași cărți.

Am scris 70 de afirmații, 70 de grile cu un răspuns, 21 de grile cu răspunsuri multiple și 7 exerciții de asociere cu câte 5 perechi. Aceste 168 de exerciții sunt distincte de cele 2.251 din banca anterioară. Unele pasaje și personaje reapar, îndeosebi în Iuda, unde toate cele 25 de versete aveau deja întrebări. Pentru ordonare am ales încă 21 de versete din textul local, diferite de cele folosite în primele cinci teste pe carte.

Am verificat enunțurile și cheile de răspuns în [VDCC, modulul SWORD](https://biblia.pentruviata.ro/bib_module.php). În cele 224 de versete distincte folosite de testele noi, textul local VDC și cel VDCC au aceleași cuvinte după uniformizarea majusculelor, diacriticelor și punctuației. Testele automate compară amprenta pasajelor locale cu cea a selecției verificate în VDCC. Această verificare protejează textul de modificări ulterioare. Sensul întrebărilor și al variantelor de răspuns a fost verificat prin citirea pasajelor.

## Etapa anterioară · Testele pe cărți și simulările de concurs

Fiecare dintre cele 8 categorii are acum 60 de teste, în total 480. „Pe cărți” oferă 5 teste din 1 Samuel, 5 din 2 Samuel și 5 din epistola grupei. Cele 120 de teste adăugate folosesc întrebări din banca existentă. Fiecare serie folosește 120 de exerciții distincte și 15 versete pentru ordonare din cartea aleasă. Aceste versete pentru antrenament nu modifică lista oficială de memorat.

„Simulări” cuprinde 10 teste pe toate cele trei cărți ale categoriei. Modul de concurs pornește implicit cu 60 de minute. Testele mixte 1–35 se găsesc în „Arhivă”. S-au păstrat identificatorii și conținutul primelor 45 de teste, pentru continuitatea rezultatelor. Testele pe cărți folosesc identificatorii interni 46–60 și sunt numerotate de la 1 la 5 pentru fiecare carte.

## Analiza inițială a testelor 1–45

**360 de teste la secțiunea Clasic, câte 45 în fiecare categorie.** Am păstrat ordinea și cheia de răspuns din testele 1–35 și am adăugat simulările 36–45. Fiecare simulare nouă include 1 Samuel, 2 Samuel și epistola grupei. Cele 32 de antrenamente pe versete rămân separate.

## Ce cărți apar în teste

Am comparat categoriile cu [bibliografia oficială pentru 2027](https://talantulinnegot.com/fisiere/bibliografie-2027). Un test intră în coloana „Toate trei” dacă are cel puțin o trimitere la fiecare dintre cele trei cărți de studiu, inclusiv în asocieri. Cele trei versete de ordonat se numără separat.

| Grupă | Epistola pe lângă 1 și 2 Samuel | Toate trei, testele 1–35 | Toate trei, testele 36–45 |
|---|---|---:|---:|
| Preșcolari – clasa 1 | Iuda | 32/35 | 10/10 |
| Clasele 2–3 | Iuda | 27/35 | 10/10 |
| Clasele 4–5 | 1 Petru | 29/35 | 10/10 |
| Clasele 6–7 | Filipeni | 28/35 | 10/10 |
| Clasele 8–9 | Galateni | 27/35 | 10/10 |
| Clasele 10–11 | Evrei | 31/35 | 10/10 |
| Tineri 18–35 | Evrei | 30/35 | 10/10 |
| Adulți 35+ | Evrei | 31/35 | 10/10 |
| **Total** | | **235/280** | **80/80** |

Cele 45 de teste vechi care acoperă două cărți includ epistola și una dintre cărțile Samuel. Majoritatea urmăresc o anumită porțiune din Samuel. La adulții 35+, testul 16 indica incorect toate cărțile. Acum eticheta recapitulării este calculată din întrebările reale.

## Ce s-a verificat

- Banca reunește 2.251 de exerciții, dintre care 969 de afirmații, 1.004 grile cu un singur răspuns, 204 grile multiple și 74 de grupuri de asocieri. Am verificat existența trimiterilor, validitatea variantelor, indicii răspunsurilor și unicitatea perechilor. Nouă întrebări se referă la o carte întreagă. Nu au un singur verset de verificat.
- Cele 94 de exerciții noi sunt combinate cu întrebări existente. Într-o grupă, cele 10 simulări au 240 de exerciții de conținut distincte. Fiecare simulare are întrebări din toate cele trei cărți la adevărat/fals, alegere unică și alegere multiplă. Repartizarea pe cărți este o alegere pentru pregătire.
- Am verificat pentru toate cele 360 de teste structura din [regulamentul 2027, secțiunea Clasic](https://talantulinnegot.com/fisiere/regulament-2027), durata de 60 de minute și punctajul. Cele 10 afirmații, 10 grile, 5 asocieri, 3 grile multiple și 3 ordonări aduc 100 de puncte. Răspunsurile integral corecte dau 100, testele goale dau 0.
- Cele 70 de poziții de memorat din cele șapte liste coincid ca referință și cuvinte cu bibliografia, după normalizarea punctuației și a diacriticelor. Primele două grupe împart aceeași listă. Apocalipsa 1–5 aparține secțiunii separate Memorarea Scripturii.
- Pentru testele 1–35 am comparat identificatorii, variantele amestecate și pozițiile răspunsurilor cu versiunea anterioară. Istoricul, talanții și testele în curs folosesc aceleași chei. Nu am trimis rezultate de probă în clasament.

## Confruntarea cu textul biblic

Am comparat toate cele 2.191 de versete ale celor șapte cărți locale cu [modulul VDCC pentru SWORD](https://biblia.pentruviata.ro/bib_module.php). În 189 de versete secvența cuvintelor diferă chiar după normalizarea punctuației, a majusculelor și a diacriticelor. Printre cauze se află ortografia, sinonimele și explicațiile dintre paranteze. Numărul nu este un total de răspunsuri greșite.

Am corectat, printre altele, formularea din Iuda 4 despre har, denumirea instrumentului din 2 Samuel 6:5 și o întrebare din 1 Samuel 6:17 care prezenta Ierusalimul ca cetate filisteană. În Evrei 11:7 am folosit „chivot”, iar în 1 Petru 3:20 „corabie”. Am extins pasajele de la corectură pentru întrebările care au nevoie de versetele vecine și am adăugat suport pentru intervale din Iuda și mai multe capitole.

**Limită.** Verificarea automată acoperă toate exercițiile. Am verificat semantic întrebările noi și cazurile semnalate la cele existente. Nu am validat manual, cuvânt cu cuvânt, fiecare variantă greșită din banca veche. Pasajele afișate la corectură provin din textul VDC existent și sunt etichetate astfel. Pentru formularea exactă cerută la concurs are prioritate ediția Cornilescu revizuită ortografic indicată de organizatori.

## Verificări tehnice

- Cele opt teste automate din proiect au trecut. Comanda este `node --test tests/*.test.cjs`.
- Am verificat deschiderea simulărilor, acordarea talanților, reluarea, corectura și pasajele pe telefon și desktop în ambele teme. Am verificat separat salvarea offline.
- Am parcurs și cele cinci file ale poveștii cu randare 3D, fără WebGL, cu o imagine lipsă și cu un cadru gol simulat. Afișarea 2D se poate alege din bara cărții și se păstrează în browser. Laptopul pe care a fost observată problema nu a fost disponibil pentru testare directă.
