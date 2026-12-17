# Talantul în Negoț 2027

<!-- impeccable:product-schema 1 -->

## Platform

web

## Utilizatori

Copii care se pregătesc pentru concursul biblic, în principal de pe telefon. Platforma deservește toate categoriile din bibliografia concursului, inclusiv participanții adulți. Desktopul este al doilea context de utilizare. Interfața și explicațiile sunt în limba română.

## Scop

Participantul își alege categoria, începe sau reia un test, verifică ce a înțeles și revine la referința biblică după o greșeală. Poate exersa memorarea separat și își poate compara progresul în clasamentul categoriei.

## Funcționalitate și date

- 280 de teste, câte 35 în fiecare dintre cele 8 categorii. Bibliografia, băncile de întrebări, identificatorii, generarea deterministă și corectura rămân compatibile cu istoricul, cu rezultatele partajate și cu linkurile directe existente.
- Formatul curent are 31 de itemi și 100 de puncte. În antrenament, corectitudinea se dezvăluie la verificare. În modul concurs, se dezvăluie la rezultat. Feedbackul vizual de corectitudine urmează aceleași momente.
- Exercițiile pe versetele categoriei și memorarea din Apocalipsa 1–5 rămân accesibile separat. La greșeli, corectura păstrează răspunsul corect și referința biblică, cu versetul VDC unde textul sursă există.
- Participarea rămâne fără cont. Numele de concurent introdus de utilizator identifică scorul din clasament. Pentru același nume, categorie și test, înregistrarea se înlocuiește doar cu un scor mai mare. Clasamentul categoriei folosește totalul celor mai bune scoruri pe test, reflectând și numărul de teste parcurse. Clasarea și scorurile vin din Supabase.
- Scorurile și clasamentul public rămân distincte de monede, serii de zile și insigne. Aceste recompense și progresul de studiu se păstrează local. Salvează o recompensă o singură dată pentru aceeași finalizare și păstrează progresul existent la actualizare.
- Păstrează aplicația instalabilă, fluxurile de test offline care funcționează deja, reluarea unui test și trimiterea ulterioară a scorurilor puse în coadă.

## Operare

- Supabase Free trebuie să deservească aproximativ 100 de copii simultan. Citește clasamentul la cerere, cu cache scurt și deduplicare pentru solicitările simultane ale aceluiași rezultat. O trimitere confirmată invalidează cache-ul afectat. Fără realtime și fără polling agresiv.
- Vercel publică automat prin integrarea GitHub. Păstrează build-ul, integrarea cu Supabase și funcțiile existente de partajare.

## Identitate, conținut și accesibilitate

- Denumirea este Talantul în Negoț 2027. Se păstrează sigla Bisericii Agape Atena, copyrightul „Ștefan Miron” și mențiunea că platforma nu este afiliată site-ului oficial al concursului.
- Citatele afișate sunt versete biblice în traducerea Cornilescu, VDC, cu referință. Tonul este cald și jucăuș, dar respectuos. Feedbackul după un răspuns greșit trebuie să îndrume participantul spre învățare.
- Interacțiunile principale funcționează pe telefoane obișnuite și cu tastatura. Secțiunile de studiu rămân lizibile în lumină puternică. Efectele respectă preferința de mișcare redusă.
- Ținte Lighthouse pe mobil: performanță de cel puțin 85 și accesibilitate de cel puțin 95. Zonele de apăsare au minimum 44 × 44 px.
