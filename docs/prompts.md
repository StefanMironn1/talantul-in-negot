# Cartea talanților · Fișa de ilustrație

Folosește ImageGen integrat. Fiecare prompt complet se compune din cele trei blocuri fixe de mai jos, urmate de indicația planșei sau a decupajului. Păstrează blocurile neschimbate inclusiv la regenerare. După planșă, atașează planșa originală ca referință la fiecare generare. În lipsa generatorului, oprește ilustrarea.

## Blocuri fixe

### Stil

```text
layered paper-cut diorama, hand-cut card stock, visible paper grain and slightly uneven edges, flat matte gouache colours, soft real shadows between layers, simple friendly faces with dot eyes, ancient Judea, no text, no gradients, no glow, no photorealism, no glossy 3D render
```

### Distribuție

```text
Cast continuity, only include figures explicitly requested below. Four ordinary men from the parable, warm brown skin, dot eyes, small restrained smiles, simple sandalled feet. Travelling master: mature man, short grey beard, linen head wrap, indigo mantle over a linen tunic, walking staff. First servant: curly dark hair, short dark beard, olive tunic, wheat sash. Second servant: young adult, clean shaven, blue tunic, linen headband. Third servant: wavy dark hair, small moustache, pomegranate tunic, indigo sash. No extra people, no depiction of God or Jesus, no halos, no close-up hands.
```

### Material și livrare

```text
Indigo #23275C, lake blue #2F7FB5, olive #6F8B3C, wheat #F4B93E, pomegranate #C2364B, linen #F3E7CF. Broad quiet shapes, clear silhouettes readable on a phone, slight asymmetry from hand cutting, sunlight from upper left. Straight-on orthographic artwork for a physical pop-up book. Transparent alpha around each cutout and in openings. Leave padding, intact lower edges, no cast shadow outside silhouette, no lettering or numerals, no watermark, no frame, no photographed setting. Do not draw the book itself unless specified.
```

## Etapa 1

### Planșa de referință

```text
Landscape character sheet. Exactly four full-body articulated paper figures evenly spaced on one baseline. Left to right: travelling master with a staff in a walking pose looking back over his shoulder, first servant, second servant, third servant. The three servants look slightly to our right towards the road, each in a different calm listening pose. Keep each complete figure isolated by a generous transparent vertical gutter, no overlapping silhouettes. No bags, no coins, no terrain. Show garment cuffs as layered paper and a single identifying fabric fold per figure. Suitable for extracting four separate cutouts.
```

### Copertă

```text
Front cover face only, portrait 3:4, straight on, full bleed indigo bookcloth, a slender stitched binding down the left. An ornate but airy handmade papercut border: bending wheat stalks, paired olive leaves and split pomegranates at the lower corners. At the foot, three overlapping Judean hills with a winding linen path towards a tiny arched gate. A small wheat sun hangs above the path. Reserve the central 74 percent of the width between 16 and 59 percent of the height as uninterrupted dark indigo for an HTML title. No characters, no ribbon across the title, no printed marks, no perspective, no pages, no surrounding scene.
```

### Plecarea · Decupaje

**Cer** — `Wide scalloped arch of lake blue sky, two layered linen clouds and a flat wheat sun offset left. Separate a cluster of small uneven four-point paper stars on clear alpha beneath the arch for the night variant. No terrain, no people.`

**Fundal** — `Wide freestanding panorama of Judean hills stepping in three overlapping paper folds, a winding linen road cutting diagonally toward a stone arch at the far right, two tiny flat-roofed homes beyond the ridge and a tall olive tree at the left. Open arch and skyline cut out to transparency. Low central ridge leaves space for three faces. No sky, no people, no bags.`

**Personaje** — Decupează separat cele patru figuri ale planșei dacă sunt gata de montaj. Pentru o poziție nouă folosește `Repose the travelling master as he steps to the right, looking back left toward the servants. Keep the reference face, clothing and staff. Isolated full body only, no landscape.`

**Pungi** — `Exactly three soft plump tied coin pouches, each a separate front-facing cut paper object on the same baseline with generous transparent gaps. From left to right: large olive cloth pouch, medium lake blue cloth pouch, smaller pomegranate cloth pouch. A short wheat drawstring and round plain wheat clasp on each. Crisp open folded rims, clear silhouettes, simple contrasting folds, flat bases. No coins, numbers, people or ground.`

**Bordul filei** — `Two separate low sprigs for opposite foreground corners: olive leaves and a short wheat stem on the left, a single pomegranate with folded leaves on the right. Keep them on the outside edges, clear space between, no people, no bags, no ground.`

Se pot grupa piesele mici pe aceeași planșă cu spații transparente pentru decupare. Separă-le în fișiere individuale înainte de montaj. Păstrează schițele în afara pachetului public. Verifică fiecare contur pe indigo și pe in, expresiile și continuitatea hainelor. Procesează prin același script Sharp din `scripts/art/`, cu armonizarea paletei, fibră de hârtie consecventă, redimensionare și export WebP cu transparență în `public/story/`. Păstrează costul întregii povești sub 2 MB pe telefon.

## Etapa 2 · Indicații pentru după aprobarea scenei 1

Pentru fiecare scenă folosește aceleași trei blocuri fixe și planșa de referință. Fiecare rând de mai jos este un decupaj separat sau un grup de piese izolate prin transparență.

### Negoțul

- Cer — `Wide blue harbour sky cutout with two long linen cloud strips. No terrain or figures.`
- Fundal — `Low stepped shoreline of limestone warehouses and two folded paper market awnings, no sky or people.`
- Personaje — `First and second servants only, each leaning toward a different market stall. Two complete isolated figures with a clear gap.`
- Prim-plan — `Two isolated small wooden merchant boats with linen sails, five sail folds on one boat and two on the other. Two separate blue wave strips below them, no figures.`

### Groapa

- Cer — `Two separate matching paper arches, one fading day depicted by a last narrow wheat strip, one indigo night with punched paper stars. No gradient, no terrain.`
- Fundal — `A broad ancient olive tree with a twisted paper trunk, low hill and exposed roots, transparent canopy gaps. No figures.`
- Personaj — `Third servant alone, kneeling and digging with a short spade, thoughtful and quiet. Complete figure, no landscape.`
- Prim-plan — `Separate cutouts for an oval opening in earth, a folded soil flap and an oversized olive leaf. No coins or people.`

### Socoteala

- Cer — `Quiet arch of clear lake blue sky with a single pale cloud. No figures or terrain.`
- Fundal — `Courtyard inside the stone gate from the first scene, olive branches at the outer edges, clear central space. No people.`
- Personaje — `Four separated full figures. The travelling master faces the three returning servants, the first two stand upright and the third looks down quietly. Gentle expressions, no fear.`
- Prim-plan — `Low broad folding table with three clear places on its top, separate small patch of soil on transparent ground. No coins or characters.`

### Rândul tău

- Cer — `High domed blue sky with two clouds near the sides, open horizon. No people.`
- Fundal — `Layered village terraces, narrow winding red ribbon path rising from the central fold, no buildings or figures.`
- Case — `Eight distinct isolated Judean paper houses in two rows of four with ample transparent gutters. Alternate roof shapes, door colours and small olive or wheat details. Keep each door unobstructed. No people or signs.`
- Prim-plan — `Low roadside plants at opposite corners, folded red ribbon tip, each separate and isolated. No buildings or people.`
