// Testul 6. Întrebări originale pe cărți, verificate în VDCC.
// Versetele de ordonat sunt preluate din fișierele biblice locale.
(() => {
  "use strict";
  function add(book, src, rows, verses) {
    const bank = window.BANK[src];
    bank._w4 ??= Object.fromEntries(Object.keys(rows).map(type => [type, bank[type].length]));
    for (const [type, questions] of Object.entries(rows)) bank[type].push(...questions);
    window.BOOK_VERSES[book].push(...verses);
  }

  add("1 Samuel", "sam", {
    tf: [
      ["În timp ce Ana se ruga, Eli îi urmărea cu atenție mâinile.",false,"1 Samuel 1:9-12",2,"Eli se uita la gura Anei."],
      ["În rugăciunea ei, Ana spune că Dumnezeu cântărește toate faptele.",true,"1 Samuel 2:3",1],
      ["Omul care i-a vorbit lui Eli a spus că fugise de pe câmpul de luptă cu o zi înainte.",false,"1 Samuel 4:16",1,"Omul a spus că fugise chiar în ziua aceea."],
      ["Domnitorii filistenilor au fost chemați pentru a li se cere să trimită chivotul înapoi.",true,"1 Samuel 5:11",2],
      ["Domnul i-a cerut lui Samuel să țină ascunse drepturile viitorului împărat.",false,"1 Samuel 8:7,9",1,"Samuel trebuia să le facă oamenilor cunoscut dreptul împăratului."],
      ["Cel care îi ducea armele lui Ionatan era gata să-l urmeze oriunde.",true,"1 Samuel 14:6-7",1],
      ["Când a trecut Șama, Samuel a spus că Domnul îl alesese pe el.",false,"1 Samuel 16:9",2,"Samuel a spus că nici Șama nu fusese ales."],
      ["Cuvintele filisteanului l-au înspăimântat și pe Saul.",true,"1 Samuel 17:11",1],
      ["După ce au transmis mesajul lui David, oamenii lui au tăcut.",true,"1 Samuel 25:9",1],
      ["Când i-a reîntâlnit pe oamenii rămași la Besor, David i-a întrebat de ce nu aduseseră hrană.",false,"1 Samuel 30:21",2,"David i-a întrebat de sănătate."]
    ],
    mc: [
      ["În rugăciunea Anei, ce armă a celor puternici s-a sfărâmat?",["Arcul","Sulița","Sabia"],"1 Samuel 2:4",1],
      ["Ce au auzit filistenii înainte de a afla că sosise chivotul în tabăra evreilor?",["Strigătele din tabără","Zgomotul carelor","Tropotul cailor"],"1 Samuel 4:6",1],
      ["Unde trebuia pusă lada cu darul pentru vină față de chivot?",["Alături de chivot","În chivot","Deasupra chivotului"],"1 Samuel 6:8",2],
      ["Despre ce aveau să-l întrebe pe Saul oamenii care urmau să-i dea pâini?",["Despre sănătate","Despre tatăl lui","Despre drumul spre Silo"],"1 Samuel 10:1,4",1],
      ["Cui i-a cerut poporul să-i dea pe mâna lui pe cei ce se împotriviseră domniei lui Saul?",["Lui Samuel","Lui Ionatan","Lui Abner"],"1 Samuel 11:12",1],
      ["Unde a spus Saul că erau strânși filistenii când i-a explicat lui Samuel ce făcuse?",["La Micmaș","La Silo","La Betleem"],"1 Samuel 13:11",2],
      ["Pentru ce moment l-a sfătuit Ionatan pe David să se ascundă de Saul?",["Dimineața următoare","În seara aceleiași zile","La miezul acelei nopți"],"1 Samuel 19:2",1],
      ["Cum a explicat David că nu își luase armele când a plecat?",["Porunca împăratului era urgentă","Armele erau la fierar","Își dăduse armele unui slujitor"],"1 Samuel 21:8",1],
      ["Ce a făcut David când Saul s-a uitat înapoi spre el, lângă peșteră?",["S-a plecat cu fața la pământ","A intrat din nou în peșteră","A ridicat o suliță"],"1 Samuel 24:8",2],
      ["Cum a verificat David vestea că Saul venise după el?",["A trimis iscoade","A primit o scrisoare de la Saul","L-a întrebat pe Nabal"],"1 Samuel 26:4",1]
    ],
    ms: [
      ["Cui i-a dat Elcana părți din jertfă, potrivit cu 1 Samuel 1:4?",["Fiilor Peninei","Fiicelor Peninei","Peninei"],[0,1,2],"1 Samuel 1:4",2],
      ["Ce spunea Saul în 1 Samuel 9:7 că nu mai aveau când se gândeau să meargă la omul lui Dumnezeu?",["O scrisoare de la tatăl lui","Un animal de călărie","Merinde în saci"],[2],"1 Samuel 9:7",2],
      ["Ce terenuri a pomenit Saul întrebându-i pe beniamiți ce le-ar da fiul lui Isai?",["Păduri","Ogoare","Vii"],[1,2],"1 Samuel 22:7",2]
    ],
    mt: [
      {"t":"Asociază fiecare descriere cu numele potrivit.","p":[["Domnul îi spune lui Samuel că va împlini ce a rostit împotriva casei acestui om","Eli"],["Va proroci și va fi schimbat într-un alt om","Saul"],["Au fost puși de Domnul la ieșirea din Egipt","Moise și Aaron"],["Îi promite lui David că va face tot ce va dori","Ionatan"],["Primește porunca să aducă efodul","Abiatar"]],"r":"1 Samuel 3:11-12; 10:1,6; 12:6; 20:4; 23:9"}
    ]
  }, [
    {"ref":"1 Samuel 2:2","text":"Nimeni nu este sfânt ca Domnul; Nu este alt Dumnezeu decât Tine; Nu este stâncă așa ca Dumnezeul nostru."},
    {"ref":"1 Samuel 12:22","text":"Domnul nu va părăsi pe poporul Lui din pricina Numelui Lui celui mare, căci Domnul a hotărât să facă din voi poporul Lui."},
    {"ref":"1 Samuel 18:16","text":"dar tot Israelul și Iuda iubeau pe David, pentru că ieșea și intra în fruntea lor."}
  ]);

  add("2 Samuel", "sam", {
    tf: [
      ["Omul care a venit la David a spus că scăpase din tabăra lui Israel.",true,"2 Samuel 1:3",2],
      ["Când David a plecat spre Hebron, oamenii lui au trebuit să-și lase familiile în urmă.",false,"2 Samuel 2:3",1,"Fiecare om a mers cu familia lui."],
      ["În timpul războiului dintre cele două case, Abner a sprijinit cu tărie casa lui Saul.",true,"2 Samuel 3:6",1],
      ["David și-a luat neveste din Ierusalim înainte de a veni din Hebron.",false,"2 Samuel 5:13",2,"Textul spune că aceasta a fost după venirea lui din Hebron."],
      ["Când împăratul locuia în casa lui, Domnul îi dăduse odihnă de vrăjmașii din jur.",true,"2 Samuel 7:1",1],
      ["Străjile lui David au fost așezate doar într-o mică parte din Edom.",false,"2 Samuel 8:14",1,"David a pus străji în tot Edomul."],
      ["După ce Urie a ieșit din casa împărătească, a fost trimis după el un dar de la împărat.",true,"2 Samuel 11:8",2],
      ["Când Tamar a început să pregătească turtele, Amnon era în picioare lângă ea.",false,"2 Samuel 13:8",1,"Amnon era culcat."],
      ["Împăratul a trecut primul pe poartă, înaintea oștirii.",false,"2 Samuel 18:4",1,"El a stat lângă poartă în timp ce oamenii ieșeau."],
      ["Când striga după Absalom, împăratul își acoperise fața.",true,"2 Samuel 19:4",2]
    ],
    mc: [
      ["Ce a vrut David să afle de la tânărul care i-a vestit moartea lui Saul și a lui Ionatan?",["De unde știa că muriseră","Câte care aveau filistenii","Unde se afla Abner"],"2 Samuel 1:5",1],
      ["În ce loc s-au refugiat beerotiții?",["La Ghitaim","La Hebron","La Ierihon"],"2 Samuel 4:3",1],
      ["Ce a făcut David pentru popor după ce a terminat de adus jertfele, la așezarea chivotului în cort?",["L-a binecuvântat","L-a numărat","L-a trimis la luptă"],"2 Samuel 6:18",2],
      ["Despre ce fel de casă a întrebat Domnul dacă ceruse să I se construiască una?",["O casă de cedru","O casă de piatră","O casă de cărămidă"],"2 Samuel 7:7",1],
      ["Cine a auzit direct de la David hotărârea despre averea lui Saul, în 2 Samuel 9:9?",["Țiba","Machir","Amiel"],"2 Samuel 9:9",1],
      ["Cine a primit porunca de a-l trimite pe Urie la David?",["Ioab","Natan","Abner"],"2 Samuel 11:6",2],
      ["Cui i-a spus David că omul din povestire merita să moară?",["Lui Natan","Lui Țiba","Lui Amasa"],"2 Samuel 12:5",1],
      ["Ce voia să afle Absalom de la omul care mergea la judecată, când îl chema la poartă?",["Din ce cetate venea","Câte oi avea","Cât durase neînțelegerea"],"2 Samuel 15:2",1],
      ["Ce i-a reproșat Absalom lui Hușai când a vorbit despre prietenul acestuia?",["Că nu plecase cu prietenul lui","Că îi luase calul","Că îl chemase la judecată"],"2 Samuel 16:17",2],
      ["Unde au așezat Ioab și căpeteniile oștirii tabăra după trecerea Iordanului?",["Aroer","Betleem","Sicloag"],"2 Samuel 24:4-5",1]
    ],
    ms: [
      ["Ce se auzea când David și casa lui Israel au dus chivotul Domnului, potrivit cu 2 Samuel 6:15?",["Strigăte de bucurie","Tunete","Sunet de trâmbițe"],[0,2],"2 Samuel 6:15",2],
      ["Cui i-a plăcut sfatul lui Ahitofel de a porni în urmărirea lui David?",["Lui David","Lui Absalom","Tuturor bătrânilor lui Israel"],[1,2],"2 Samuel 17:1-4",2],
      ["Ce grupuri sunt numite în 2 Samuel 18:1 la alegerea căpeteniilor?",["Peste mii","Peste cincizeci","Peste zeci"],[0],"2 Samuel 18:1",2]
    ],
    mt: [
      {"t":"Leagă fiecare persoană de detaliul prin care o poți recunoaște.","p":[["Machir","Fiul lui Amiel, din Lodebar"],["Hanun","I-a urmat tatălui său la domnie peste fiii lui Amon"],["Ioab","Trimis de David cu oștirea de viteji împotriva amoniților și aliaților lor"],["Femeia din Tecoa","S-a plecat la pământ și a cerut să fie scăpată"],["Amasa","Trebuia să-i cheme pe bărbații lui Iuda în trei zile"]],"r":"2 Samuel 9:5; 10:1,6-7; 14:4; 20:4"}
    ]
  }, [
    {"ref":"2 Samuel 5:10","text":"David ajungea tot mai mare și Domnul Dumnezeul oștirilor era cu el."},
    {"ref":"2 Samuel 6:17","text":"După ce au adus chivotul Domnului, l-au pus la locul lui, în mijlocul cortului pe care-l ridicase David pentru chivot, și David a adus înaintea Domnului arderi-de-tot și jertfe de mulțumire."},
    {"ref":"2 Samuel 22:4","text":"Eu chem pe Domnul cel vrednic de laudă și sunt izbăvit de vrăjmașii mei."}
  ]);

  add("Iuda", "iuda", {
    tf: [
      ["Iuda dorește să se înmulțească îndurarea și apoi îi îndeamnă pe cititori să aștepte îndurarea Domnului Isus.",true,"Iuda 2,21",2],
      ["Iuda le amintește cititorilor lucruri despre care spune că ei nu au auzit niciodată.",false,"Iuda 5",1,"Iuda spune că ei cunoșteau deja aceste lucruri."],
      ["Pe lângă Sodoma și Gomora, Iuda amintește și cetățile din jurul lor.",true,"Iuda 7",1],
      ["Iuda plasează stâncile ascunse la mesele de dragoste, dar spune că oamenilor le este rușine să mănânce acolo.",false,"Iuda 12",2,"El spune că acei oameni se ospătează fără rușine."],
      ["Iuda spune că Enoh a vestit venirea batjocoritorilor, iar apostolii au vestit venirea Domnului cu sfinții Săi.",false,"Iuda 14-15,17-18",1,"Enoh a vestit venirea Domnului cu sfinții Săi. Apostolii au anunțat că vor veni batjocoritori."],
      ["În prorocie se vorbește atât despre faptele oamenilor, cât și despre cuvintele lor.",true,"Iuda 15",1],
      ["Atât despre cârtitori, cât și despre batjocoritori se spune că trăiesc după poftele lor.",true,"Iuda 16,18",2],
      ["Iuda le cere cititorilor să se roage la fel ca oamenii care fac dezbinări.",false,"Iuda 19-20",1,"Cei ce fac dezbinări nu au Duhul. Cititorii trebuie să se roage prin Duhul Sfânt."],
      ["Când îi îndeamnă să aibă milă de alții, Iuda le spune să o facă fără nicio teamă.",false,"Iuda 23",1,"Iuda le cere să aibă milă cu frică."],
      ["Lauda de la sfârșitul scrisorii se referă și la timpul de dinaintea tuturor veacurilor.",true,"Iuda 25",2]
    ],
    mc: [
      ["Cum li se adresează Iuda celor chemați când începe să le spună de ce le scrie?",["Preaiubiților","Părinților","Copilașilor"],"Iuda 1,3",1],
      ["În urarea de la începutul scrisorii, ce se află între îndurare și dragoste?",["Pacea","Bucuria","Răbdarea"],"Iuda 2",1],
      ["Ce leagă îndemnul de a lupta din versetul 3 de cel de a ne zidi sufletește din versetul 20?",["Credința","Puterea oamenilor","Bogăția"],"Iuda 3,20",2],
      ["Ce exemplu apare între amintirea ieșirii din Egipt și cea a cetăților Sodoma și Gomora?",["Îngerii care și-au părăsit locuința","Răscoala lui Core","Cearta pentru trupul lui Moise"],"Iuda 5-7",1],
      ["Ce au în comun descrierea locului unde sunt ținuți îngerii și cea a locului păstrat stelelor rătăcitoare?",["Întunericul","Focul","Valurile"],"Iuda 6,13",1],
      ["Ce face Mihail, spre deosebire de oamenii care batjocoresc ce nu cunosc?",["Lasă mustrarea în seama Domnului","Cere să fie lăudat de oameni","Rostește el însuși o judecată de ocară"],"Iuda 9-10",2],
      ["Ce dorință apare atât în exemplul lui Balaam, cât și în explicația pentru care unii îi laudă pe oameni?",["Dorința de câștig","Dorința de a călători","Dorința de a învăța"],"Iuda 11,16",1],
      ["Ce imagine folosește Iuda între cea a stâncilor ascunse și cea a pomilor?",["Norii fără apă","Stelele rătăcitoare","Valurile mării"],"Iuda 12",1],
      ["Despre ce vreme au vorbit apostolii când au vestit apariția batjocoritorilor?",["Vremurile din urmă","Zilele de la ieșirea din Egipt","Vremea lui Adam"],"Iuda 17-18",2],
      ["Ce îndemn urmează imediat după cel de a ne ruga prin Duhul Sfânt?",["Să rămânem în dragostea lui Dumnezeu","Să ne zidim sufletește","Să ne amintim de cuvintele apostolilor"],"Iuda 20-21",1]
    ],
    ms: [
      ["Ce două lucruri leagă Iuda de expresia „o dată pentru totdeauna” în versetele 3 și 5?",["Credința a fost dată sfinților","Cititorii cunosc lucrurile pe care le amintește","Oamenii au încetat să se plângă"],[0,1],"Iuda 3,5",2],
      ["Ce imagini apar înainte de descrierea pomilor dezrădăcinați, în Iuda 12–13?",["Valurile mării","Stâncile ascunse","Stelele rătăcitoare"],[1],"Iuda 12-13",2],
      ["Care dintre aceste titluri Îi sunt date lui Isus Hristos în Iuda 25?",["Arhanghel","Apostol","Patriarh"],[],"Iuda 25",2]
    ],
    mt: [
      {"t":"Potrivește fiecare moment din scrisoare cu versetul în care apare.","p":[["Iuda îi îndeamnă să lupte pentru credință","Versetul 3"],["Este amintit poporul scos din Egipt","Versetul 5"],["Începe prorocia lui Enoh","Versetul 14"],["Cititorii sunt trimiși la vorbele apostolilor","Versetul 17"],["Este dat îndemnul la rugăciune","Versetul 20"]],"r":"Iuda 3,5,14,17,20"}
    ]
  }, [
    {"ref":"Iuda 3","text":"Preaiubiților, pe când căutam cu tot dinadinsul să vă scriu despre mântuirea noastră de obște, m-am văzut silit să vă scriu ca să vă îndemn să luptați pentru credința care a fost dată sfinților o dată pentru totdeauna."},
    {"ref":"Iuda 5","text":"Vreau să vă aduc aminte, măcar că știți o dată pentru totdeauna toate aceste lucruri, că Domnul, după ce a izbăvit pe poporul Său din țara Egiptului, în urmă a nimicit pe cei ce n-au crezut."},
    {"ref":"Iuda 23","text":"căutați să mântuiți pe unii, smulgându-i din foc; de alții iarăși fie-vă milă cu frică, urând până și cămașa mânjită de carne."}
  ]);

  add("1 Petru", "petru1", {
    tf: [
      ["Prorocii au cercetat cu stăruință mântuirea despre care scrie Petru.",true,"1 Petru 1:10",2],
      ["Duhul lui Hristos vestea că slava avea să vină înaintea suferințelor lui Hristos.",false,"1 Petru 1:11",2,"Slava avea să urmeze după suferințe."],
      ["Petru le cere cititorilor să fie sfinți numai când vorbesc.",false,"1 Petru 1:15",2,"Chemarea la sfințenie privește toată purtarea lor."],
      ["Piatra respinsă de zidari a ajuns în capul unghiului.",true,"1 Petru 2:7",2],
      ["În îndemnul adresat slugilor, Petru îi amintește și pe stăpânii greu de mulțumit.",true,"1 Petru 2:18",2],
      ["Femeile sfinte din vechime își puneau nădejdea în podoabele lor.",false,"1 Petru 3:5",2,"Ele își puneau nădejdea în Dumnezeu."],
      ["Petru îi numește fericiți pe cei ce suferă pentru neprihănire.",true,"1 Petru 3:14",2],
      ["Petru spune că timpul rămas de trăit trebuie petrecut după poftele oamenilor.",false,"1 Petru 4:2",2,"El îi îndeamnă pe cititori să trăiască după voia lui Dumnezeu."],
      ["Petru spune că numai cei vii vor fi judecați.",false,"1 Petru 4:5",2,"Cel înaintea căruia vor da socoteală este gata să judece viii și morții."],
      ["Petru a scris și pentru a-i asigura pe cititori că harul de care s-au alipit este cel adevărat.",true,"1 Petru 5:12",2]
    ],
    mc: [
      ["Când se vor vedea lauda, slava și cinstea care urmează încercării credinței?",["La arătarea lui Isus Hristos","La începutul încercării","La sfârșitul anului"],"1 Petru 1:7",2],
      ["Când vor ajunge să-L slăvească pe Dumnezeu cei care văd faptele bune ale credincioșilor, potrivit lui Petru?",["În ziua cercetării","La plecarea apostolilor","În ziua strângerii roadelor"],"1 Petru 2:12",2],
      ["Ce trebuie să facă dregătorii față de cei ce fac bine?",["Să-i laude","Să-i pedepsească","Să-i alunge"],"1 Petru 2:14",2],
      ["Din ce motiv îndură cineva o suferință nedreaptă în exemplul pe care Petru îl numește plăcut?",["Din pricina cugetului său față de Dumnezeu","Din dorința de câștig","De dragul laudei"],"1 Petru 2:19",2],
      ["De ce fel de cuvinte trebuie să-și păzească buzele cel care vrea să vadă zile bune?",["De cuvinte înșelătoare","De cuvinte blânde","De cuvinte de mulțumire"],"1 Petru 3:10",2],
      ["Cine va rămâne de rușine când cei vorbiți de rău au un cuget curat?",["Cei care bârfesc purtarea bună a credincioșilor","Cei care fac binele","Cei care au un cuget curat"],"1 Petru 3:16",2],
      ["Unde se aflau duhurile cărora le-a propovăduit Hristos, după cuvintele lui Petru?",["În închisoare","Pe munte","În pustiu"],"1 Petru 3:18-19",2],
      ["De ce se miră cei care îi batjocoresc pe credincioși?",["Fiindcă aceștia nu îi mai însoțesc la rele","Fiindcă aceștia călătoresc des","Fiindcă aceștia nu mai primesc oaspeți"],"1 Petru 4:4",2],
      ["Cum să trăiască în duh cei cărora li s-a vestit Evanghelia, potrivit cu 1 Petru 4:6?",["După Dumnezeu","După obiceiurile neamurilor","După poftele oamenilor"],"1 Petru 4:6",2],
      ["Cui îi dorește Petru pace la încheierea scrisorii?",["Tuturor celor care sunt în Hristos Isus","Doar bătrânilor","Numai celor tineri"],"1 Petru 5:14",2]
    ],
    ms: [
      ["Ce a făcut Dumnezeu pentru Hristos, potrivit cu 1 Petru 1:21?",["L-a înviat din morți","I-a dat slavă","L-a trimis să construiască o cetate"],[0,1],"1 Petru 1:21",2],
      ["Ce pot observa soții în purtarea soțiilor, potrivit lui Petru?",["Bogăția","Curăția","Mândria"],[1],"1 Petru 3:1-2",2],
      ["Ce lucruri enumeră Petru când le amintește cititorilor cum trăiau în trecut?",["Ospețe","Beții","Chefuri"],[0,1,2],"1 Petru 4:3",2]
    ],
    mt: [
      {"t":"Leagă fiecare detaliu de urmarea sau scopul menționat de Petru.","p":[["Feluritele încercări","Întristare pentru puțină vreme"],["Facerea binelui","Aducerea la tăcere a celor neștiutori"],["Urechile Domnului","Atenție la rugăciunile celor neprihăniți"],["Vegherea","Pregătire pentru rugăciune"],["Chemarea lui Dumnezeu în Hristos","Intrarea în slava Sa veșnică"]],"r":"1 Petru 1:6; 2:15; 3:12; 4:7; 5:10"}
    ]
  }, [
    {"ref":"1 Petru 1:15","text":"Ci, după cum Cel ce v-a chemat este sfânt, fiți și voi sfinți în toată purtarea voastră."},
    {"ref":"1 Petru 3:17","text":"Căci este mai bine, dacă așa este voia lui Dumnezeu, să suferiți pentru că faceți binele decât pentru că faceți răul!"},
    {"ref":"1 Petru 5:14","text":"Spuneți-vă sănătate unii altora cu o sărutare de dragoste! Pacea să fie cu voi, cu toți, care sunteți în Hristos Isus! Amin."}
  ]);

  add("Filipeni", "filipeni", {
    tf: [
      ["Pavel le spune filipenilor că îi poartă în inima sa.",true,"Filipeni 1:7",2],
      ["Cei care Îl vesteau pe Hristos din duh de ceartă voiau să-i ușureze lui Pavel suferința.",false,"Filipeni 1:17",2,"Ei voiau să adauge un necaz la suferința lui din lanțuri."],
      ["Când se gândește dacă să mai trăiască în trup, Pavel spune că știe deja ce să aleagă.",false,"Filipeni 1:22",2,"El spune că nu știe ce trebuie să aleagă."],
      ["Pavel socotește că, pentru filipeni, este mai de folos ca el să rămână în viață.",true,"Filipeni 1:24",2],
      ["Filipenii auziseră despre lupta lui Pavel, dar nu o văzuseră niciodată la el.",false,"Filipeni 1:30",2,"Ei o văzuseră la Pavel și auzeau că o ducea în continuare."],
      ["Pavel îi invită pe filipeni să se bucure împreună cu el.",true,"Filipeni 2:18",2],
      ["Pavel spera că revederea lui Epafrodit le va aduce filipenilor bucurie și lui mai puțină întristare.",true,"Filipeni 2:25,28",2],
      ["Pavel spune că, față de alții, ar avea mai puține motive să se încreadă în lucrurile pământești.",false,"Filipeni 3:4",2,"El spune că ar avea chiar mai multe motive."],
      ["Pavel îi mustră pe filipeni pentru că au luat parte la necazul lui.",false,"Filipeni 4:14",2,"El spune că au făcut bine luând parte la strâmtorarea lui."],
      ["Pavel le transmite filipenilor salutări și din partea fraților aflați cu el.",true,"Filipeni 4:21",2]
    ],
    mc: [
      ["Din partea cui le urează Pavel filipenilor har și pace?",["Din partea lui Dumnezeu Tatăl și a Domnului Isus Hristos","Din partea lui Timotei și a lui Clement","Din partea fraților din Macedonia"],"Filipeni 1:2",2],
      ["Până când se roagă Pavel ca filipenii să rămână curați și să nu se poticnească?",["Până în ziua venirii lui Hristos","Până la întoarcerea lui Timotei","Până la sfârșitul călătoriei lui Pavel"],"Filipeni 1:10",2],
      ["Unde nădăjduiește Pavel să fie proslăvit Hristos, fie prin viața, fie prin moartea lui?",["În trupul lui Pavel","În casa lui Clement","În templul din Ierusalim"],"Filipeni 1:20",2],
      ["Ce eveniment le-ar fi dat filipenilor, prin Pavel, un nou motiv de laudă în Isus Hristos?",["Întoarcerea lui Pavel la ei","Plecarea lor din Macedonia","Sosirea lui Clement la Roma"],"Filipeni 1:26",2],
      ["Ce speră Pavel să poată spune despre alergarea și osteneala sa în ziua lui Hristos?",["Că nu au fost în zadar","Că s-au încheiat în Macedonia","Că au fost ușoare"],"Filipeni 2:16",2],
      ["Ce aștepta Pavel să afle înainte de a-l trimite pe Timotei la filipeni?",["Cum se vor desfășura lucrurile în privința lui","Când se va întoarce Clement","Cât va dura călătoria pe mare"],"Filipeni 2:19,22-23",2],
      ["De ce spune Pavel că Dumnezeu a avut milă și de el atunci când a avut milă de Epafrodit?",["Ca să fie cruțat de încă o întristare","Ca să se poată întoarce imediat acasă","Ca să fie scutit de orice călătorie"],"Filipeni 2:25,27",2],
      ["Ce le cere Pavel fraților chiar la începutul capitolului 3?",["Să se bucure în Domnul","Să îl primească pe Timotei","Să-i trimită vești"],"Filipeni 3:1",2],
      ["Cum îi îndeamnă Pavel să umble în lucrurile asupra cărora au ajuns la aceeași părere?",["La fel","Fiecare după altă regulă","În ascuns"],"Filipeni 3:16",2],
      ["Filipenii se gândeau la Pavel. Ce le lipsise ca să-și arate din nou grija față de el?",["Prilejul","Dorința","Încrederea în el"],"Filipeni 4:10",2]
    ],
    ms: [
      ["Pentru ce se aștepta Pavel să rămână cu filipenii, potrivit cu Filipeni 1:25?",["Înaintarea lor în credință","Recunoașterea meritelor lor","Câștigarea unui rang mai înalt"],[0],"Filipeni 1:25",2],
      ["Care dintre aceste expresii apar la începutul capitolului 2?",["Mângâiere în dragoste","Îndemnare în Hristos","Legătură a Duhului"],[0,1,2],"Filipeni 2:1",2],
      ["Cum îi descrie Pavel pe cei în rândul cărora se include în Filipeni 3:3?",["Se încred în lucrurile pământești","Îi slujesc lui Dumnezeu prin Duhul Lui","Se laudă în Hristos Isus"],[1,2],"Filipeni 3:3",2]
    ],
    mt: [
      {"t":"Leagă fiecare lucru despre care vorbește Pavel de detaliul care îl însoțește.","p":[["Creșterea dragostei","Cunoștință și pricepere"],["Împrejurările în care se găsește Pavel","Înaintarea Evangheliei"],["Încrederea lui Pavel că va veni și el","O vizită în curând"],["Îndemnul pentru Evodia și Sintichia","Un singur gând în Domnul"],["Starea lui Pavel după primirea darului","Belșug"]],"r":"Filipeni 1:9,12; 2:24; 4:2,18"}
    ]
  }, [
    {"ref":"Filipeni 1:2","text":"Har vouă și pace de la Dumnezeu, Tatăl nostru, și de la Domnul Isus Hristos!"},
    {"ref":"Filipeni 2:28","text":"L-am trimis dar cu atât mai în grabă, ca să-l vedeți și să vă bucurați iarăși și să fiu și eu mai puțin mâhnit."},
    {"ref":"Filipeni 4:21","text":"Spuneți sănătate fiecărui sfânt în Hristos Isus. Frații care sunt cu mine vă trimit sănătate."}
  ]);

  add("Galateni", "galateni", {
    tf: [
      ["Pavel spune că avertizarea lui împotriva unei Evanghelii diferite era rostită pentru prima dată.",false,"Galateni 1:9",3,"El precizează că mai spusese lucrul acesta."],
      ["Pavel îi asigură pe galateni înaintea lui Dumnezeu că scrie adevărul.",true,"Galateni 1:20",3],
      ["La vremea despre care povestește, Pavel era cunoscut la față în bisericile lui Hristos din Iudeea.",false,"Galateni 1:22",3,"Aceste biserici încă nu îl cunoșteau la față."],
      ["Când vorbește despre cei cu vază, Pavel amintește că Dumnezeu nu caută la fața oamenilor.",true,"Galateni 2:6",3],
      ["Dacă ar zidi din nou ce a dărâmat, Pavel s-ar arăta un împlinitor al Legii.",false,"Galateni 2:18",3,"El spune că astfel s-ar arăta un călcător de lege."],
      ["Înainte de venirea credinței, Pavel spune că eram sub paza Legii.",true,"Galateni 3:23",3],
      ["Pavel socotește râvna pentru bine potrivită doar în prezența lui.",false,"Galateni 4:18",3,"Râvna pentru bine este potrivită întotdeauna."],
      ["Pavel îi întreabă pe cei ce vor să fie sub Lege dacă ascultă Legea.",true,"Galateni 4:21",3],
      ["După mărturia lui Pavel, cel care primește tăierea împrejur este dator să împlinească doar o parte din Lege.",false,"Galateni 5:3",3,"El este dator să împlinească toată Legea."],
      ["Cel care primește învățătură din Cuvânt este îndemnat să împartă din bunurile sale cu cel ce îl învață.",true,"Galateni 6:6",3]
    ],
    mc: [
      ["De ce a vrut Dumnezeu să-L descopere pe Fiul Său în Pavel, după mărturia apostolului?",["Ca să-L vestească între neamuri","Ca să rămână în Iudeea","Ca să întrebe îndată oamenii ce să facă"],"Galateni 1:15-16",3],
      ["Ce dorea Pavel să rămână cu galatenii când a refuzat să se supună celor strecurați printre credincioși?",["Adevărul Evangheliei","Obiceiurile de la Ierusalim","Faima celor cu vază"],"Galateni 2:4-5",3],
      ["Cu ce scop spune Pavel că a murit față de Lege?",["Ca să trăiască pentru Dumnezeu","Ca să placă oamenilor","Ca să nu mai vestească Evanghelia"],"Galateni 2:19",3],
      ["Prin ce i-a dat Dumnezeu lui Avraam moștenirea?",["Printr-o făgăduință","Printr-o hotărâre omenească","Printr-o plată pentru muncă"],"Galateni 3:18",3],
      ["Sub ce spune Pavel că a închis Scriptura totul?",["Sub păcat","Sub puterea Romei","Sub paza îngerilor"],"Galateni 3:22",3],
      ["Cine stabilește până când stă moștenitorul nevârstnic sub îngrijitori?",["Tatăl său","Moștenitorul însuși","Slujitorul cel mai în vârstă"],"Galateni 4:1-2",3],
      ["Ce teamă avea Pavel în legătură cu munca lui pentru galateni?",["Că se ostenise degeaba","Că stătuse prea mult la ei","Că le scrisese prea multe scrisori"],"Galateni 4:11",3],
      ["Ce urmăreau cei despre care Pavel spune că arătau râvnă fără gând bun?",["Să-i despartă pe galateni de Pavel și ai lui","Să-i împace pe galateni cu Pavel","Să plece împreună în Iudeea"],"Galateni 4:17",3],
      ["Ce ar fi vrut Pavel să schimbe dacă ar fi putut fi atunci lângă galateni?",["Glasul cu care le vorbea","Locul unde locuiau","Limba în care le scria"],"Galateni 4:20",3],
      ["Ce așteaptă credincioșii prin Duhul și prin credință, în cuvintele lui Pavel?",["Nădejdea neprihănirii","Lauda oamenilor","Întoarcerea lui Petru"],"Galateni 5:5",3]
    ],
    ms: [
      ["Ce spune Pavel că nu face nimeni cu un testament întărit, în Galateni 3:15?",["Îl desființează","Îl citește","Îi adaugă prevederi"],[0,2],"Galateni 3:15",3],
      ["Ce însușiri atribuie Pavel învățăturilor începătoare la care galatenii voiau să se întoarcă?",["Puternice","Bogate","Trainice"],[],"Galateni 4:9",3],
      ["Ce purtări față de ceilalți însoțesc căutarea slavei deșarte în avertizarea lui Pavel?",["Întărâtarea altora","Invidia față de alții","Purtarea sarcinilor altora"],[0,1],"Galateni 5:26",3]
    ],
    mt: [
      {"t":"Unește fiecare expresie cu precizarea făcută de Pavel în pasajul indicat.","p":[["Slujba lui Petru","Apostol al celor tăiați împrejur"],["Darul primit prin credință în Galateni 3:14","Duhul făgăduit"],["Cei care sunt ai lui Hristos, în Galateni 3:29","Moștenitori prin făgăduință"],["Femeia ai cărei copii spune Pavel că suntem","Femeia slobodă"],["Urarea de la sfârșitul scrisorii","Harul Domnului Isus cu duhul destinatarilor"]],"r":"Galateni 2:8; 3:14,29; 4:31; 6:18"}
    ]
  }, [
    {"ref":"Galateni 1:3","text":"Har și pace vouă de la Dumnezeu Tatăl și de la Domnul nostru Isus Hristos!"},
    {"ref":"Galateni 5:18","text":"Dacă sunteți călăuziți de Duhul, nu sunteți sub Lege."},
    {"ref":"Galateni 6:18","text":"Fraților, harul Domnului nostru Isus Hristos să fie cu duhul vostru! Amin."}
  ]);

  add("Evrei", "evrei", {
    tf: [
      ["În Evrei 2:12, cântarea de laudă are loc în mijlocul adunării.",true,"Evrei 2:12",3],
      ["Despre neamul care se rătăcea în inimă, Dumnezeu spune că Îi cunoștea căile.",false,"Evrei 3:10",3,"Dumnezeu spune că oamenii aceia nu I-au cunoscut căile."],
      ["Cel care intră în odihna lui Dumnezeu se odihnește de lucrările lui.",true,"Evrei 4:10",3],
      ["Autorul dorește ca numai conducătorii să arate râvnă pentru a-și păstra nădejdea.",false,"Evrei 6:11",3,"Dorința îi privește pe toți cititorii, pe fiecare în parte."],
      ["Fiindcă Hristos rămâne în veac, preoția Lui trece de la un preot la altul.",false,"Evrei 7:24",3,"Tocmai fiindcă El rămâne în veac, preoția Lui nu poate trece la altul."],
      ["Dacă primul legământ ar fi fost fără cusur, nu s-ar mai fi vorbit despre înlocuirea lui.",true,"Evrei 8:7",3],
      ["Potrivit comparației din Evrei 9:25, sângele adus de marele preot era chiar al său.",false,"Evrei 9:25",3,"El intră cu un sânge care nu este al lui."],
      ["Jertfele aduse în mod repetat de preoți nu puteau șterge păcatele.",true,"Evrei 10:11",3],
      ["Cei lăudați pentru credința lor primiseră deja tot ce le fusese făgăduit.",false,"Evrei 11:39",3,"Textul spune că nu primiseră ce le fusese făgăduit."],
      ["Cei care cer rugăciune spun că doresc să se poarte bine în toate lucrurile.",true,"Evrei 13:18",3]
    ],
    mc: [
      ["Cu ce sunt asemănate cerurile atunci când se spune că vor fi făcute sul?",["Cu o manta","Cu o funie","Cu o perdea de in"],"Evrei 1:10-12",3],
      ["Cine este dat ca exemplu de credincioșie în toată casa lui Dumnezeu, în comparația cu Isus?",["Moise","Iosua","Aaron"],"Evrei 3:1-2",3],
      ["Ce trebuie să păstrăm până la sfârșit pentru a fi părtași ai lui Hristos, potrivit cu Evrei 3:14?",["Încrederea nezguduită de la început","Obiceiurile de la început","Poziția avută între oameni"],"Evrei 3:14",3],
      ["Ce primejdie însoțește îndemnul de a ne grăbi să intrăm în odihnă?",["Repetarea exemplului de neascultare","Pierderea averii","Uitarea unei călătorii"],"Evrei 4:11",3],
      ["Ce pune capăt neînțelegerii dintre oameni în exemplul folosit de autor?",["Jurământul dat ca garanție","Darul adus la altar","Hotărârea celui mai tânăr"],"Evrei 6:16",3],
      ["Cui a vrut Dumnezeu să-i arate și mai limpede că hotărârea Sa nu se schimbă?",["Moștenitorilor făgăduinței","Numai preoților leviți","Numai îngerilor"],"Evrei 6:17",3],
      ["Pe cine așază ca Mare Preot cuvântul jurământului dat după Lege?",["Pe Fiul","Pe Aaron","Pe un urmaș al lui Levi"],"Evrei 7:28",3],
      ["În ce parte a Cortului intrau în mod obișnuit preoții pentru a face slujbele?",["În partea dintâi","În partea a doua","Numai în afara Cortului"],"Evrei 9:6",3],
      ["A cui moarte este necesară în exemplul testamentului din Evrei?",["A celui care l-a făcut","A celui care moștenește","A celui care îl citește"],"Evrei 9:16",3],
      ["Ce trăiseră cititorii în zilele de la început, după ce fuseseră luminați?",["O mare luptă de suferințe","O vreme fără încercări","O călătorie în Egipt"],"Evrei 10:32",3]
    ],
    ms: [
      ["Ce este rânduit să aducă lui Dumnezeu orice mare preot, potrivit cu Evrei 8:3?",["Daruri","Jertfe","Scrisori de laudă"],[0,1],"Evrei 8:3",3],
      ["Ce promite Domnul în pasajul despre legământ?",["Va pune legile în inimile lor","Nu Își va mai aminti de fărădelegile lor","Va scrie legile în mintea lor"],[0,1,2],"Evrei 10:16-17",3],
      ["Ce pericole sunt amintite în Evrei 12:3, în îndemnul de a privi la Isus?",["Dorința de câștig","Pierderea curajului","Dorința de întâietate"],[1],"Evrei 12:2-3",3]
    ],
    mt: [
      {"t":"Potrivește fiecare expresie cu precizarea care o însoțește în Evrei.","p":[["Rânduiala preoției menționată în capitolul 5","A lui Melhisedec"],["O singură jertfă","Desăvârșirea pentru totdeauna a celor sfințiți"],["Tatăl duhurilor","Lui trebuie să ne supunem ca să trăim"],["Mâinile obosite și genunchii slăbănogiți","Îndemn la întărire"],["Mai marii care au vestit Cuvântul","Credința lor trebuie urmată"]],"r":"Evrei 5:10; 10:14; 12:9,12; 13:7"}
    ]
  }, [
    {"ref":"Evrei 4:10","text":"Fiindcă cine intră în odihna Lui se odihnește și el de lucrările lui, cum S-a odihnit Dumnezeu de lucrările Sale."},
    {"ref":"Evrei 10:39","text":"Noi însă nu suntem din aceia care dau înapoi ca să se piardă, ci din aceia care au credință pentru mântuirea sufletului."},
    {"ref":"Evrei 13:7","text":"Aduceți-vă aminte de mai-marii voștri care v-au vestit Cuvântul lui Dumnezeu; uitați-vă cu băgare de seamă la sfârșitul felului lor de viețuire și urmați-le credința!"}
  ]);
})();
