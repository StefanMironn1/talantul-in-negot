// Setul 3. Păstrăm indicii din banca inițială, inclusiv pentru recapitularea greșelilor.
(() => {
  "use strict";
  function add(src, part, rows) {
    const b = window.BANK[src];
    b._w3 ??= Object.fromEntries(["tf", "mc", "ms", "mt"].map(k => [k, b[k].length]));
    b[part].push(...rows);
  }

  // 1 Samuel
  add("sam", "tf", [
    ["În fiecare an, mama lui Samuel îi aducea o mantie mică.",true,"1 Samuel 2:19",1],
    ["Înainte să plece în tabără, David a lăsat oile în grija unui paznic.",true,"1 Samuel 17:20",1],
    ["Mical a pus o piele de oaie în jurul capului terafimului din pat.",false,"1 Samuel 19:13",2,"Mical a folosit o piele de capră."],
    ["Când și-a schimbat hainele ca să meargă la femeia din En-Dor, Saul a plecat singur.",false,"1 Samuel 28:7-8",2,"Saul a plecat cu doi oameni."],
    ["Când au ajuns vacile la Bet-Șemeș, carul s-a oprit în câmpul lui Iosua.",true,"1 Samuel 6:14",2]
  ]);
  add("sam", "mc", [
    ["Ce a deschis Samuel în dimineața de după chemarea Domnului?",["Ușile Casei Domnului","Porțile cetății","Sulul Legii"],"1 Samuel 3:15",1],
    ["Cât argint a spus sluga lui Saul că are pentru omul lui Dumnezeu?",["Un sfert de siclu","O jumătate de siclu","Un siclu întreg"],"1 Samuel 9:8",3],
    ["Ce i s-a întâmplat lui Ionatan după ce a gustat din miere?",["I s-au luminat ochii","A adormit","Și-a pierdut glasul"],"1 Samuel 14:27",1],
    ["Unde l-a trimis Ionatan pe băiat să ducă armele?",["În cetate","La râu","În tabără"],"1 Samuel 20:40",2],
    ["Pe ce animale a încărcat Abigail darurile pregătite pentru David?",["Pe măgari","Pe cămile","Pe cai"],"1 Samuel 25:18",1]
  ]);
  add("sam", "ms", [
    ["Ce duceau cei trei oameni despre care Samuel a spus că îl vor întâmpina pe Saul la stejarul din Tabor?",["Trei iezi","Trei turte de pâine","Un burduf cu vin"],[0,1,2],"1 Samuel 10:3",2],
    ["Ce i-au dat oamenii lui David egipteanului găsit pe câmp, pe lângă pâine și apă?",["Smochine","Curmale","Stafide"],[0,2],"1 Samuel 30:11-12",2]
  ]);
  add("sam", "mt", [
    {"t":"Leagă fiecare persoană de un detaliu al întâmplării sale.","p":[["Samuel","Deschide ușile dimineața"],["Ionatan","Își înmoaie vârful toiagului în miere"],["Mical","Ascunde un terafim în pat"],["Abigail","Încarcă daruri pe măgari"],["Saul","Pleacă noaptea cu doi oameni"]],"r":"1 Samuel 3:15; 14:27; 19:13; 25:18; 28:8"}
  ]);

  add("sam", "mc", [
    ["Ce instrument lua David când cânta pentru a-l liniști pe Saul?",["Harpa","Trâmbița","Fluierul"],"1 Samuel 16:23",1]
  ]);

  // 2 Samuel
  add("sam", "tf", [
    ["David a spus că el locuiește într-un cort, iar chivotul într-o casă de cedru.",false,"2 Samuel 7:2",1,"David locuia în casa de cedru, iar chivotul se afla în cort."],
    ["David a urcat dealul măslinilor cu capul acoperit și cu picioarele goale.",true,"2 Samuel 15:30",1],
    ["Barzilai avea șaizeci de ani când a venit să îl petreacă pe David peste Iordan.",false,"2 Samuel 19:31-32",2,"Barzilai avea optzeci de ani."],
    ["Mielușeaua din pilda lui Natan bea din același pahar cu omul sărac.",true,"2 Samuel 12:1-3",1],
    ["David a băut apa pe care i-au adus-o cei trei viteji de la poarta Betleemului.",false,"2 Samuel 23:16",2,"A vărsat apa înaintea Domnului."]
  ]);
  add("sam", "mc", [
    ["În ce carte era scrisă cântarea arcului?",["În Cartea Dreptului","În cartea Legii","În cartea războaielor Domnului"],"2 Samuel 1:18",3],
    ["Cu ce animal este comparat Asael pentru iuțeala picioarelor sale?",["Cu o căprioară de câmp","Cu un leu","Cu un cal de război"],"2 Samuel 2:18",1],
    ["Cât a rămas chivotul în casa lui Obed-Edom din Gat?",["Trei luni","Trei ani","Trei zile"],"2 Samuel 6:11",1],
    ["Ce a făcut femeia după ce a acoperit gura fântânii în care se ascunseseră cei doi tineri?",["A împrăștiat urluială pe învelitoare","A rostogolit o piatră mare","A îngrămădit lemne"],"2 Samuel 17:18-19",3],
    ["Ce a făcut catârul după ce Absalom a rămas prins în stejar?",["A trecut înainte","A rămas sub stejar","A căzut într-o groapă"],"2 Samuel 18:9",1]
  ]);
  add("sam", "ms", [
    ["Ce fel de meșteri i-a trimis Hiram lui David pentru zidirea casei?",["Tâmplari","Olari","Cioplitori de piatră"],[0,2],"2 Samuel 5:11",2],
    ["Ce i-a promis David lui Mefiboșet când l-a primit la el?",["Îi va înapoia pământurile lui Saul","Va mânca mereu la masa împăratului","Va conduce oștirea"],[0,1],"2 Samuel 9:6-7",1]
  ]);
  add("sam", "mt", [
    {"t":"Potrivește numele cu detaliul din 2 Samuel.","p":[["Asael","Aleargă ca o căprioară"],["Hiram","Trimite lemn de cedru"],["Obed-Edom","Găzduiește chivotul trei luni"],["Absalom","Rămâne prins în stejar"],["Barzilai","Îngrijește de împărat la Mahanaim"]],"r":"2 Samuel 2:18; 5:11; 6:11; 18:9; 19:32"}
  ]);

  add("sam", "mc", [
    ["Ce purta David când juca înaintea Domnului?",["Un efod de in subțire","O armură de aramă","O haină din păr de cămilă"],"2 Samuel 6:14",1],
    ["Ce a făcut David după ce s-a spălat, s-a uns și și-a schimbat hainele?",["S-a dus să se închine în Casa Domnului","A plecat la război","A mers la vânătoare"],"2 Samuel 12:20",1]
  ]);

  // Iuda
  add("iuda", "tf", [
    ["În salutul epistolei, Iuda spune că este fratele lui Iacov.",true,"Iuda 1",1],
    ["Iuda își propusese să scrie despre o călătorie la Ierusalim.",false,"Iuda 3",1,"Voia să scrie despre mântuirea lor de obște."],
    ["În epistola lui Iuda, Mihail se ceartă cu diavolul pentru trupul lui Ilie.",false,"Iuda 9",1,"Era vorba despre trupul lui Moise."],
    ["Iuda îi compară pe oamenii neevlavioși cu niște stele rătăcitoare.",true,"Iuda 13",1],
    ["Potrivit lui Iuda, cei care dau naștere la dezbinări au Duhul.",false,"Iuda 19",2,"Iuda spune despre ei că nu au Duhul."]
  ]);
  add("iuda", "mc", [
    ["Din ce țară a scos Domnul poporul despre care scrie Iuda?",["Din Egipt","Din Moab","Din Siria"],"Iuda 5",1],
    ["Unde spune Iuda că se găsesc „stâncile ascunse”?",["La mesele de dragoste","Pe drumul spre Ierihon","Lângă un izvor"],"Iuda 12",2],
    ["Cum sunt descrise vorbele din gura cârtitorilor în Iuda 16?",["Trufașe","Blânde","Smerite"],"Iuda 16",1],
    ["Prin cine îi îndeamnă Iuda pe cei preaiubiți să se roage?",["Prin Duhul Sfânt","Prin îngeri","Prin Moise"],"Iuda 20",1],
    ["De unde spune Iuda să fie smulși unii pentru a fi salvați?",["Din foc","Din valuri","Din peșteră"],"Iuda 23",1]
  ]);
  add("iuda", "ms", [
    ["Ce le dorește Iuda cititorilor săi la începutul epistolei?",["Îndurare","Pace","Dragoste"],[0,1,2],"Iuda 2",1],
    ["Ce imagini folosește Iuda în versetul 13?",["Valuri înfuriate","Stele rătăcitoare","Sfeșnice de aur"],[0,1],"Iuda 13",1]
  ]);
  add("iuda", "mt", [
    {"t":"Unește fiecare nume din Iuda cu detaliul care îl însoțește.","p":[["Iacov","Fratele lui Iuda"],["Mihail","Arhanghelul"],["Moise","Trupul pentru care s-a dus cearta"],["Balaam","Rătăcirea legată de câștig"],["Enoh","Al șaptelea de la Adam"]],"r":"Iuda 1,9,11,14"}
  ]);

  // 1 Petru
  add("petru1", "tf", [
    ["Petru spune că încercarea credinței este mai prețioasă decât aurul care piere.",true,"1 Petru 1:7",1],
    ["Petru compară slava făpturii cu o stâncă neclintită.",false,"1 Petru 1:24",1,"Slava ei este asemănată cu floarea ierbii."],
    ["Petru îi îndeamnă pe cititori să dea cinste doar împăratului.",false,"1 Petru 2:17",2,"Petru le cere să cinstească pe toți oamenii."],
    ["Când îi primesc pe alții ca oaspeți, credincioșii sunt îndemnați să nu cârtească.",true,"1 Petru 4:9",1],
    ["Petru descrie cununa slavei ca pe o cunună care se veștejește.",false,"1 Petru 5:4",1,"Cununa slavei nu se poate veșteji."]
  ]);
  add("petru1", "mc", [
    ["Ce trebuie să dorească cei asemănați cu pruncii de curând născuți?",["Laptele duhovnicesc și curat","O haină nouă","Un loc de cinste"],"1 Petru 2:2",1],
    ["În ce fel de casă sunt zidiți cei numiți de Petru „pietre vii”?",["Într-o casă duhovnicească","Într-o casă de cedru","Într-o casă împărătească"],"1 Petru 2:5",1],
    ["Cine îl numea pe Avraam „domnul ei”, în exemplul dat de Petru?",["Sara","Rebeca","Rahela"],"1 Petru 3:6",1],
    ["În zilele cui se pregătea corabia amintită în 1 Petru?",["Ale lui Noe","Ale lui Avraam","Ale lui Iona"],"1 Petru 3:20",1],
    ["După ce anume să-și aleagă fiecare felul în care le slujește altora?",["După darul primit","După vârstă","După avere"],"1 Petru 4:10",2]
  ]);
  add("petru1", "ms", [
    ["Ce lucruri pieritoare sunt amintite de Petru când vorbește despre răscumpărare?",["Argintul","Fierul","Aurul"],[0,2],"1 Petru 1:18",1],
    ["Ce îndemnuri preced avertizarea despre leul care răcnește?",["Să fie treji","Să vegheze","Să se ascundă"],[0,1],"1 Petru 5:8",2]
  ]);
  add("petru1", "mt", [
    {"t":"Potrivește imaginile din 1 Petru cu înțelesul lor în pasaj.","p":[["Iarba","Orice făptură"],["Pietrele vii","Cei zidiți ca o casă duhovnicească"],["Corabia","Salvarea a opt suflete"],["Leul care răcnește","Potrivnicul"],["Cununa slavei","Răsplata care nu se veștejește"]],"r":"1 Petru 1:24; 2:5; 3:20; 5:4,8"}
  ]);

  // Filipeni
  add("filipeni", "tf", [
    ["Pavel Îi mulțumește lui Dumnezeu când își amintește de filipeni.",true,"Filipeni 1:3",1],
    ["La curtea împărătească nu se știa de ce era Pavel în lanțuri.",false,"Filipeni 1:13",2,"Se știa că era în lanțuri din pricina lui Isus Hristos."],
    ["Pavel îi îndeamnă pe filipeni să se considere mai presus de ceilalți.",false,"Filipeni 2:3",1,"În smerenie, fiecare să îl privească pe celălalt mai presus de sine."],
    ["Pavel îi îndeamnă pe filipeni să nu facă nimic din duh de ceartă.",true,"Filipeni 2:3",1],
    ["Pavel învățase să trăiască numai în belșug.",false,"Filipeni 4:12",1,"El învățase să trăiască atât în belșug, cât și în lipsă."]
  ]);
  add("filipeni", "mc", [
    ["Ce reprezenta moartea pentru Pavel, potrivit mărturisirii din Filipeni 1?",["Un câștig","O înfrângere","O rușine"],"Filipeni 1:21",1],
    ["Pe cine spera Pavel să îl trimită curând ca să afle vești despre filipeni?",["Pe Timotei","Pe Tit","Pe Silas"],"Filipeni 2:19-20",2],
    ["Pentru ce a fost Epafrodit aproape de moarte?",["Pentru lucrul lui Hristos","Pentru păzirea unei cetăți","Pentru o moștenire"],"Filipeni 2:25,30",2],
    ["Din ce seminție spune Pavel că se trage?",["Beniamin","Iuda","Levi"],"Filipeni 3:5",1],
    ["Cine i-a adus lui Pavel ceea ce i-au trimis filipenii?",["Epafrodit","Luca","Marcu"],"Filipeni 4:18",2]
  ]);
  add("filipeni", "ms", [
    ["Ce trebuie să lipsească din felul în care facem toate lucrurile, după Filipeni 2:14?",["Cârtirile","Șovăielile","Mulțumirile"],[0,1],"Filipeni 2:14",2],
    ["Pe cine îndeamnă Pavel să aibă același gând în Domnul în Filipeni 4:2?",["Evodia","Lidia","Sintichia"],[0,2],"Filipeni 4:2",2]
  ]);
  add("filipeni", "mt", [
    {"t":"Potrivește descrierea cu persoana sau grupul din Filipeni.","p":[["Timotei","Trimis să afle vești despre filipeni"],["Epafrodit","A adus darul filipenilor"],["Evodia și Sintichia","Îndemnate să fie cu un gând"],["Pavel","Din seminția lui Beniamin"],["Cei de la curtea împărătească","Cunosc motivul lanțurilor"]],"r":"Filipeni 1:13; 2:19-20; 3:5; 4:2,18"}
  ]);

  // Galateni
  add("galateni", "tf", [
    ["Pavel și frații care erau cu el se adresează mai multor biserici din Galatia.",true,"Galateni 1:1-2",1],
    ["Tit, care era grec, a fost silit să se taie împrejur.",false,"Galateni 2:3",2,"Tit nu a fost silit să se taie împrejur."],
    ["Pavel aseamănă Legea cu un îndrumător spre Hristos.",true,"Galateni 3:24",2],
    ["Pavel îi numește pe credincioși copii ai făgăduinței, ca și Isaac.",true,"Galateni 4:28",1],
    ["Pavel spune că puțin aluat nu poate dospi toată plămădeala.",false,"Galateni 5:9",1,"Puțin aluat dospește toată plămădeala."]
  ]);
  add("galateni", "mc", [
    ["Câte zile a stat Pavel la Chifa când s-a dus să îl cunoască?",["Cincisprezece zile","Trei zile","Patruzeci de zile"],"Galateni 1:18",2],
    ["În ce cetate i s-a împotrivit Pavel lui Chifa în față?",["Antiohia","Ierusalim","Damasc"],"Galateni 2:11",2],
    ["Cum explică Pavel cuvântul „Ava” în Galateni?",["Tată","Învățător","Domn"],"Galateni 4:6",1],
    ["Ce lege împlinim dacă ne purtăm sarcinile unii altora?",["Legea lui Hristos","Legea împăratului","Legea mezilor și perșilor"],"Galateni 6:2",1],
    ["Ce observă Pavel despre literele cu care a scris chiar el?",["Erau mari","Erau mici","Erau aurite"],"Galateni 6:11",2]
  ]);
  add("galateni", "ms", [
    ["Care dintre acestea deschid enumerarea roadei Duhului?",["Dragostea","Bucuria","Pacea"],[0,1,2],"Galateni 5:22",1],
    ["Ce spune Pavel în Galateni 1:18 despre vizita la Chifa?",["A urcat la Ierusalim","A rămas cincisprezece zile","A locuit în casa lui Tit"],[0,1],"Galateni 1:18",2]
  ]);
  add("galateni", "mt", [
    {"t":"Potrivește fiecare cuvânt din Galateni cu ideea corespunzătoare.","p":[["Tit","Grec care îl însoțea pe Pavel"],["Chifa","Întâlnirea din Antiohia"],["Isaac","Copil al făgăduinței"],["Aluatul","Dospește toată plămădeala"],["Sarcinile","De purtat unii altora"]],"r":"Galateni 2:3,11; 4:28; 5:9; 6:2"}
  ]);

  // Evrei
  add("evrei", "tf", [
    ["În Evrei, Fiul este prezentat ca moștenitor al tuturor lucrurilor.",true,"Evrei 1:2",1],
    ["În comparația din Evrei 3, casa are mai multă cinste decât cel care a zidit-o.",false,"Evrei 3:3",2,"Cel care a zidit casa are mai multă cinste decât casa."],
    ["Imaginea ancorei sufletului se referă la nădejde.",true,"Evrei 6:18-19",2],
    ["Moise trebuia să facă totul după chipul care îi fusese arătat pe munte.",true,"Evrei 8:5",2],
    ["Potrivit epistolei către Evrei, Iosif a dat porunci despre împărțirea averii sale înainte să moară.",false,"Evrei 11:22",2,"Versetul amintește poruncile date de Iosif cu privire la oasele sale."]
  ]);
  add("evrei", "mc", [
    ["Ce este descris ca fiind mai tăietor decât o sabie cu două tăișuri?",["Cuvântul lui Dumnezeu","Glasul arhanghelului","Cuvântul împăratului"],"Evrei 4:12",1],
    ["Ce au învățat să deosebească, prin exercițiu, cei care primesc hrana tare?",["Binele și răul","Zilele și anii","Vânturile și ploile"],"Evrei 5:14",2],
    ["De la cine a primit Melhisedec zeciuială din toate?",["De la Avraam","De la Aaron","De la Iacov"],"Evrei 7:1-2",2],
    ["Ce a pregătit Noe, prin credință, pentru salvarea familiei sale?",["Un chivot","Un cort","O cetate"],"Evrei 11:7",1],
    ["Pe cine au găzduit unii fără să știe când au primit oaspeți?",["Îngeri","Împărați","Preoți"],"Evrei 13:2",1]
  ]);
  add("evrei", "ms", [
    ["Ce se afla în chivotul legământului, potrivit descrierii din Evrei?",["Vasul de aur cu mană","Toiagul lui Aaron","Tablele legământului"],[0,1,2],"Evrei 9:4",2],
    ["La ce suntem chemați să ne îndemnăm unii pe alții în Evrei 10:24?",["La dragoste","La întreceri","La fapte bune"],[0,2],"Evrei 10:24",1]
  ]);
  add("evrei", "mt", [
    {"t":"Leagă fiecare exemplu din Evrei de detaliul corespunzător.","p":[["Moise","Chipul arătat pe munte"],["Melhisedec","Primește zeciuiala de la Avraam"],["Noe","Face un chivot pentru a-și scăpa casa"],["Iosif","Dă porunci despre oasele sale"],["Aaron","Toiagul care a înfrunzit"]],"r":"Evrei 7:1-2; 8:5; 9:4; 11:7,22"}
  ]);
})();
