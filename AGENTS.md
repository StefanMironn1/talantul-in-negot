# Reguli de design pentru Talantul în Negoț

- Folosește o singură paletă coerentă în ambele teme, cu pergament, cerneală și accente de bronz. Centralizează culorile în variabilele CSS și folosește cel mult două familii tipografice.
- Stabilește o ierarhie tipografică vizibilă între titlu, subtitluri și corpul textului. Lasă spațiu generos între secțiuni și aliniază elementele înrudite.
- Evită gradienții violeți generici și layouturile de șablon. Alege compoziția, imaginile și detaliile vizuale în funcție de conținutul paginii.
- După fiecare modificare vizuală, rulează Playwright și capturează capturi la 1440 px pe desktop și la 390 px pe mobil. Inspectează ambele imagini, notează ce trebuie îmbunătățit, aplică remedierea și repetă verificarea.
- Pentru 3D, livrează o variantă ușoară pe mobil și o imagine de rezervă când WebGL lipsește sau utilizatorul preferă mișcare redusă. Testează performanța pe ambele dimensiuni și verifică resursele încărcate, stabilitatea layoutului și comportamentul la scroll.
- Păstrează navigarea, focusul și conținutul esențial accesibile și în absența animațiilor. Dacă schimbi resursele de bază ale aplicației, actualizează cache-ul PWA și verifică o reîncărcare offline.
