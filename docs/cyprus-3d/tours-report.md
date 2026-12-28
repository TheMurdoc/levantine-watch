# Landmarks and tours of the 3D map: sources, places and the texts to read first (task M3)

Written on 28 December 2026. 39 landmarks, 16 of them north of the UN buffer zone and 23 south of it. 3 tours with 11, 11, 11 stops.
Every stop of a tour is a landmark. Make the table of places again with `python3 tools/landmarks/places.py`.

## The rules I followed

- **One source for the whole island.** Every text states facts from one page of the English Wikipedia, named in `source` and linked under the text. The Department of
  Antiquities of the Republic of Cyprus and UNESCO describe the south in far more detail than the north, so using them where they exist would have given the two sides
  different sources. Wikipedia covers both alike. It is also the weakest of the sources that the task allows: see "Decisions for the owner".
- **Only what the page says.** I read the opening of each page, and more of it where the opening was short, on 28 December 2026 through Wikipedia's own interface for programs.
  A fact that I knew but did not find on the page is not in the text. Where the page hedges ("possibly", "according to", "tradition says"), the text hedges.
- **No sentence copied.** The texts are 46 to 75 words, in plain English, written anew. No pictures.
- **Words.** The texts place a landmark by geography: a town, a coast, a mountain range, "the northern part of Nicosia". They do not say who governs a place, and they do not
  use "Northern Cyprus", "occupied", "invasion", "intervention" or "Green Line", although several of the pages do. A test refuses these words in `3d/landmarks.json`.
  Places are named in English, as on the page. Where a town has two names and English has none of its own, the text leaves the town out.
- **Places.** `c` is the middle of one OpenStreetMap object, named in `osm`. I chose each object by hand, and `tools/landmarks/places.py` then asked OpenStreetMap and Wikidata about
  each one. The table below is what it printed. No coordinate is typed in by hand or taken from memory.
- **Names in Greek and Turkish.** `names` holds the labels that Wikidata gives each item, so that the search box finds "Girne Kalesi" or "Κάστρο της Κερύνειας". The page does
  not show them: 6 landmarks lack one of the two or both, some labels are descriptions rather than names, and nobody who reads Greek or Turkish has checked them.

## The texts to read first

These stops touch what the two communities see differently: who looks after a place, what happened in 1571, in 1821 or in 1974, and what a place is called. For each one:
the text as it is on the map, then what its page says that the text does not, or says in other words.

1. **Selimiye Mosque (Saint Sophia)** (north of the buffer zone; tours: none)
   > Built as the Cathedral of Saint Sophia, where the kings of Cyprus were crowned, this is the largest and oldest Gothic church still standing on the island. It was converted into a mosque and has historically been the main mosque of Cyprus. It stands in the northern part of Nicosia and has room for 2,500 worshippers.

   A cathedral that became a mosque. The page calls the place "North Nicosia"; the text says "the northern part of Nicosia". Both names are in the title, the present use first, as the task wrote it.

2. **Lala Mustafa Pasha Mosque (Saint Nicholas)** (north of the buffer zone; tours: none)
   > The largest medieval building in Famagusta. It was built between 1298 and about 1400 and consecrated in 1328 as the Catholic Cathedral of Saint Nicholas. It became a mosque after the Ottoman Empire took Famagusta in 1571, and it is a mosque today. Since 1954 it has carried the name of Lala Mustafa Pasha, who led the Ottoman forces in Cyprus.

   A cathedral that became a mosque. "Took Famagusta in 1571" stands for the page's "captured". The page says Lala Mustafa Pasha "led Ottoman forces against the Venetians in Cyprus"; the text says he "led the Ottoman forces in Cyprus".

3. **Apostolos Andreas Monastery** (north of the buffer zone; tours: Monasteries, painted churches and mountain villages)
   > Just south of Cape Apostolos Andreas, the north-eastern tip of the island, on the Karpas Peninsula. The monastery is dedicated to Saint Andrew, and Greek Cypriots and Turkish Cypriots alike consider it a holy place. By tradition the saint struck the rocks here with his staff and a healing spring came out. The main church dates from the eighteenth century.

   The page speaks of 1974 as "the Turkish intervention", of fewer pilgrims after it, of the crossing points opened in 2004 and of the restoration that the bi-communal technical committee coordinates, paid by the Church of Cyprus and Evkaf. The text says none of this. It keeps one sentence of the page: both communities consider the place holy.

4. **Monastery of Saint Barnabas** (north of the buffer zone; tours: Monasteries, painted churches and mountain villages)
   > Two kilometres west of ancient Constantia. A basilica was founded here in the late fifth century, perhaps in 477, near the spot where the body of Barnabas was discovered. Arab raids destroyed it in the late seventh century, and what was left became part of a new vaulted church around 900. The buildings got their present form in 1756. Today the church is a museum of icons, and the former cloisters hold an archaeological museum.

   The page says: "Today the site is in Northern Cyprus and functions as a museum", and that the monastery "was abandoned following the 1974 Turkish invasion of Cyprus" by its last three monks. The text says only what the buildings are used for today.

5. **Church of Christ Antiphonitis** (north of the buffer zone; tours: Monasteries, painted churches and mountain villages)
   > A domed church of the twelfth century in the mountains of the Kyrenia district, built at a spring at the head of a valley for a Greek Orthodox monastery. Eight pillars carry its wide dome; no other church of this type survives in Cyprus. The oldest wall paintings are from the end of the twelfth century, the others from the 1400s. The name means Christ who responds.

   The page says the church is "under the de facto control of Northern Cyprus". It also says that some time after 1975 some of its frescoes were stolen and sold, that the iconostasis was removed, and that an icon was returned to Cyprus in 1998. The text is silent on all of it. That silence is a choice: decide whether one plain sentence about the missing paintings belongs here.

6. **Bellapais Abbey** (north of the buffer zone; tours: Monasteries, painted churches and mountain villages)
   > The ruin of a monastery on the northern side of the village of Bellapais, about five kilometres from Kyrenia. Aimery de Lusignan founded it, and its first buildings date from 1198 to 1205. The cloisters and the refectory followed between 1324 and 1359. From 220 metres above the sea it looks down on Kyrenia and the coast. Concerts are held in the refectory.

   The page says "in Northern Cyprus". The text places it by the village and by Kyrenia. The village has a second, Turkish name, Beylerbeyi, which the page of the abbey does not give and the text does not use.

7. **Kyrenia Castle** (north of the buffer zone; tours: Walls, castles and harbours)
   > Research suggests that the Byzantines first built a castle here in the seventh century, to guard Kyrenia against raids from the sea. The Venetians enlarged it in 1540 and gave it the shape it has today. Inside the walls are a twelfth-century chapel and the Shipwreck Museum.

   The page says the castle is "in the north of Cyprus" and that "following the Turkish invasion of Cyprus in 1974, the Girne Department of Antiquities and Museums took over responsibility". The text names nobody who runs it.

8. **Kyrenia Gate** (north of the buffer zone; tours: Walls, castles and harbours)
   > One of the gates in the walls of Nicosia, in the northern part of the city. It was the gate for traffic to the north, above all to Kyrenia. The Venetians built it in 1567 as part of the new city walls and called it Porta del Proveditore. The Ottomans restored it in 1821. Today it is a tourist information office.

   The page says "in North Nicosia, Northern Cyprus", that the Ottomans added a lookout in 1821 "for a possible Greek revolt", and that the gate is "used as a tourism information office by the Nicosia Turkish Municipality". The text keeps the year and the office and names neither the revolt nor the municipality.

9. **Famagusta Gate** (south of the buffer zone; tours: Walls, castles and harbours)
   > The chief gate in the walls of Nicosia, built by the Venetians in 1567 and first named after its designer, Giulio Savorgnan. A vaulted passage runs through the rampart under a dome eleven metres across, lit by a round opening in its centre. It was restored in 1981 as a cultural centre, and closed after a flood in 2018 for more restoration.

   The page says the Ottomans added a lookout in 1821 "in case of a Greek revolt". The text leaves 1821 out altogether.

10. **Büyük Han (Great Inn)** (north of the buffer zone; tours: none)
   > The largest caravanserai in Cyprus, in the northern part of Nicosia. The Ottomans built it in 1572. A mosque with a fountain for washing before prayer stands in the middle of the open courtyard. Under British administration it became the first city prison. It was restored in the 1990s and now holds galleries, workshops, cafes and souvenir shops.

   The page says "North Nicosia", "the capital of Cyprus" and that the Ottomans "had seized Cyprus from the Venetians". The text says "the northern part of Nicosia" and "The Ottomans built it in 1572".

11. **Saint Hilarion Castle** (north of the buffer zone; tours: Walls, castles and harbours)
   > The best preserved of three former strongholds in the Kyrenia mountains; the other two are Kantara and Buffavento. It commanded the pass road from Kyrenia to Nicosia. The Byzantines began to fortify the hilltop in the eleventh century. Parts were improved later under the Lusignan kings, who may have used it as a summer residence.

   The three mountain castles. Their pages say "in the area controlled by Northern Cyprus" (Kantara) and "currently in the occupied territories in Northern Cyprus" (Buffavento). The three texts say "in the Kyrenia mountains", the English name of the range, and nothing about who controls it. The range has a Greek name (Pentadaktylos) and a Turkish one (Beşparmak) that the texts do not use.

12. **Kantara Castle** (north of the buffer zone; tours: Walls, castles and harbours)
   > The easternmost of the three castles in the Kyrenia mountains. Nobody knows exactly when it was built; the Byzantine period is the most plausible answer. It combines Byzantine and Frankish building, served as a watchtower against pirate raids and saw next to no fighting. It was derelict by 1525 and dismantled in 1560. Its name comes from a Cypriot Arabic word for a stone bridge.

   See Saint Hilarion Castle.

13. **Buffavento Castle** (north of the buffer zone; tours: Walls, castles and harbours)
   > The middle one of three castles in the Kyrenia mountains, with Saint Hilarion to the west and Kantara to the east. Both can be seen from here, so signals between them passed through Buffavento. When it was built is not known; the Byzantine period is the most plausible answer. It combines Byzantine and Frankish building and fell out of use in the fourteenth century.

   See Saint Hilarion Castle. The page names the town of Kythrea, whose pass the castle guarded; the text leaves the town out, because it has two names.

14. **Soli** (north of the buffer zone; tours: Ancient cities)
   > An ancient city-kingdom on the coast of the Gulf of Morphou. It supplied Athens with timber and copper. An old tradition credits the Athenian statesman Solon with its plan and its name, but an inscription older than Solon already lists Soli among the ten city-kingdoms of Cyprus. Its theatre is Roman. Coins point to two dates: AD 42 or 43 and AD 66 to 70.

   The page says the site "was captured by Turkey during the 1974 invasion and is currently controlled by Northern Cyprus", and places it near "Karavostasi, southwest of Morphou (Guzelyurt)". The text says only "on the coast of the Gulf of Morphou", the English name of the bay, and names no town.

15. **Enkomi** (north of the buffer zone; tours: Ancient cities)
   > A city of the second millennium BC near the east coast, a short way from the village of Enkomi. From about the sixteenth to the twelfth century BC it was a trading centre for copper, which was smelted on the spot. It is known for hundreds of rich tombs, for inscriptions in the Cypro-Minoan script and for metal finds such as the Ingot God and the Horned God.

   The page says: "The site appears to currently be under disputed governance." The text does not. "The village of Enkomi" is the page's name for the village; it has a Turkish name, Tuzla.

16. **Salamis** (north of the buffer zone; tours: Ancient cities)
   > An ancient city-state on the east coast, at the mouth of the river Pedieos, six kilometres north of Famagusta. Tradition names Teucer as its founder, who could not go home after the Trojan War. The earliest finds are from the eleventh century BC. At the northern end a gymnasium, a theatre, an amphitheatre, a stadium and public baths of Roman times have been uncovered.

   Nothing about the present. "North of Famagusta" is the page's own wording.

17. **Othello Castle** (north of the buffer zone; tours: Walls, castles and harbours)
   > Built by the Lusignans in the fourteenth century to protect the port of Famagusta; it was also the main entrance to the town. Under Venice its square towers gave way to round ones that suited artillery, and a Lion of Saint Mark was carved above the entrance, with the date 1492 beside it. The name comes from Shakespeare's play Othello, set in a harbour town in Cyprus.

   Nothing about the present. Under "Venice" the towers were changed: the page says "after Cyprus was sold to the Republic of Venice".

18. **Kourion** (south of the buffer zone; tours: Ancient cities)
   > An ancient city-state on a limestone headland nearly 100 metres above Episkopi Bay, 13 kilometres west of Limassol. Greek settlers from Argos arrived here in the twelfth century BCE. Five heavy earthquakes struck in the fourth century, and most of the city was rebuilt. An Early Christian basilica was excavated on the acropolis, and the Sanctuary of Apollo Hylates lies to the west.

   The page says the site "lies within the British Overseas Territory of Akrotiri and Dhekelia and is managed by the Cyprus Department of Antiquity". The text says neither. The Republic of Cyprus calls these areas the Sovereign Base Areas.

19. **Larnaca Castle** (south of the buffer zone; tours: Walls, castles and harbours)
   > Built to defend Larnaca and its harbour. Between 1382 and 1398, in the reign of James I, a small Byzantine fort near the harbour was made into a larger castle. Later it served as an artillery station and as a prison. After independence the castle became a museum, and its courtyard an open-air theatre for 200 people.

   The page says: "During the Cypriot intercommunal violence of 1958–1974 Greek Cypriots held the castle and used it as a prison." The text says only that the castle served as a prison, and "after independence" became a museum.

20. **Hala Sultan Tekke** (south of the buffer zone; tours: none)
   > A mosque and lodge on the west bank of Larnaca Salt Lake. Umm Haram, known in Turkish tradition as Hala Sultan, was the wife of a companion of the Prophet Muhammad. The complex has a mosque, a mausoleum, a cemetery and living quarters for men and for women. It is a listed Ancient Monument.

   A Muslim holy place south of the buffer zone. The text follows the page and says "the Prophet Muhammad" for the page's "the Islamic prophet Muhammad".

21. **Kykkos Monastery** (south of the buffer zone; tours: Monasteries, painted churches and mountain villages)
   > One of the wealthiest monasteries in Cyprus, 1,318 metres up on the north-west face of the Troodos Mountains, 20 kilometres west of Pedoulas. The Byzantine emperor Alexios I Komnenos founded it around the end of the eleventh century. Nothing is left of the first buildings, because the monastery burned down many times.

   The page says that Archbishop Makarios III, the first president of Cyprus, began as a monk here. The text leaves him out.

22. **Shacolas Tower** (south of the buffer zone; tours: none)
   > A high-rise in the old town of Nicosia, completed in 1959 and the tallest building in Cyprus until 1978. The eleventh floor is an observatory and museum that looks out over the whole capital. It has telescopes, binoculars and a recorded account of the city's history.

   The observatory looks over both parts of Nicosia. The page does not mention the UN buffer zone, so the text does not either.

The other 17 texts are about ancient cities, castles, churches and villages south of the buffer zone and say nothing that I found disputed. They are in the last table.

## The tours

**Walls, castles and harbours**: 11 stops, 6 north of the buffer zone and 5 south of it.
   Paphos Castle → Kolossi Castle → Limassol Castle → Larnaca Castle → Famagusta Gate → Kyrenia Gate → Othello Castle → Kantara Castle → Buffavento Castle → Saint Hilarion Castle → Kyrenia Castle

**Ancient cities**: 11 stops, 3 north of the buffer zone and 8 south of it.
   Nea Paphos (Paphos Archaeological Park) → Tombs of the Kings → Sanctuary of Aphrodite, Palaepaphos → Kourion → Amathus → Choirokoitia (Khirokitia) → Kition → Idalion → Enkomi → Salamis → Soli

**Monasteries, painted churches and mountain villages**: 11 stops, 4 north of the buffer zone and 7 south of it.
   Apostolos Andreas Monastery → Monastery of Saint Barnabas → Church of Christ Antiphonitis → Bellapais Abbey → Pano Lefkara → Machairas Monastery → Panagia tou Araka → Agios Nikolaos tis Stegis (Saint Nicholas of the Roof) → Kalopanagiotis → Kykkos Monastery → Platres

Why these three. The first goes round the coast and through the walled capital, from Paphos to Kyrenia, and ends at the harbour where the SPEC has its best view. The second
is the task's "ancient cities", from the west to the north-west by way of the south and east coasts. The third joins the painted churches of the Troodos with the monasteries of the Kyrenia
mountains and the Karpas, so that it is not a tour of one side only: the UNESCO painted churches are all south of the buffer zone. "Round the island", the old tour of ten
views, is the fourth entry of the list and is unchanged.

## Landmarks that also stand on the map in 3D

While this task ran, `main` gained ten landmarks and two rings of city walls as 3D models (`3d/models.json`, `3d/models.js`, the layer "Landmarks in 3D"). Nine of the ten
are landmarks of this list too. Each of the nine has the same `id` in both files, and `tools/landmarks/places.py` and a test refuse a landmark that lies within 60 m of a
model under another id, or more than 5 m from the model with its own id.

| id | Name on the pin and the card (this list) | Name in `3d/models.json` | The model's own line, shown under our text |
|---|---|---|---|
| `selimiye` | Selimiye Mosque (Saint Sophia) | Selimiye Mosque | Built as the Cathedral of Saint Sophia, the largest and oldest Gothic church left on the island. Its minarets came in 1570 |
| `kyrenia-castle` | Kyrenia Castle | Kyrenia Castle | Castle at the old harbour of Kyrenia |
| `lala-mustafa` | Lala Mustafa Pasha Mosque (Saint Nicholas) | Lala Mustafa Pasha Mosque | Built as the Cathedral of Saint Nicholas, the largest medieval building in Famagusta. A mosque since 1571 |
| `tekke` | Hala Sultan Tekke | Hala Sultan Tekke | Mosque and tomb by the salt lake of Larnaca |
| `kolossi` | Kolossi Castle | Kolossi Castle | Tower of the Knights Hospitaller, built in 1454 |
| `paphos-castle` | Paphos Castle | Paphos Castle | Fort at the harbour of Paphos |
| `lazarus` | Church of Saint Lazarus | Church of Saint Lazarus | Church in the old town of Larnaca |
| `buyuk-han` | Büyük Han (Great Inn) | Great Inn | Inn for travellers, with two floors around a yard |
| `othello` | Othello Castle | Othello's Tower | Castle in the harbour wall of Famagusta |

What the page does with such a place, while both layers are on:
- **One pin and one name.** The pin and the name of this list stay, lifted above the roof of the model, and the model's own name is not drawn. Seen from afar a pin
  gives way to more important ones near it (the Büyük Han beside Selimiye shows from zoom 14.3 only); until its pin shows, the model keeps its own name.
- **One card.** A click on the pin or on the model opens the same card: the name of this list, the text, its source, and under them everything the model's card
  says (its line above, the Greek and the Turkish name from `3d/models.json`, what is known and what is estimated about the shape, the credit for the outline).
- **One line in the search**, as "Landmark", found by every name that either file knows: "Great Inn", "Büyük Han", "Μεγάλο Χάνι" all lead to it.
- With "Landmarks" switched off, the model has its own name and its own card, as on `main`. With "Landmarks in 3D" switched off, the pin stands on the ground and the card
  shows the text alone.

The GSP Stadium and the two rings of walls are models only: this list has no landmark there. None of my texts contradicts the model's line beside it. The model's lines
are not mine and name no source; two of them state a year (1570 for the minarets, 1454 for Kolossi).

## Every landmark: its place and how it was checked

"Apart" is the distance between the middle of the OpenStreetMap object and the coordinate in Wikidata. "Same thing by" says why I take the two to be the same thing:
OpenStreetMap's object carries the item's number in its own `wikidata` tag, or, where it does not, the name and the place agree. "Source is the item's page" says that the
page in `source` is the English Wikipedia page that Wikidata links to that item. All 39 are within 25 m of their OpenStreetMap object, as they were taken from it.

| Landmark | Place (lon, lat) | OpenStreetMap | Wikidata | Apart | Same thing by | Source is the item's page |
|---|---|---|---|---|---|---|
| Selimiye Mosque (Saint Sophia) | 33.36455, 35.17652 | [way/28958071](https://www.openstreetmap.org/way/28958071) "Selimiye Mosque" | [Q1476251](https://www.wikidata.org/wiki/Q1476251) | 17 m | the tag in OpenStreetMap | yes |
| Kyrenia Castle | 33.32236, 35.34163 | [way/154898919](https://www.openstreetmap.org/way/154898919) "Kyrenia Castle" | [Q1408931](https://www.wikidata.org/wiki/Q1408931) | 3 m | the tag in OpenStreetMap | yes |
| Lala Mustafa Pasha Mosque (Saint Nicholas) | 33.94268, 35.12489 | [way/31746104](https://www.openstreetmap.org/way/31746104) "Lala Mustafa Pasha Mosque - St. Nicholas's Cathedral" | [Q2047700](https://www.wikidata.org/wiki/Q2047700) | 5 m | the tag in OpenStreetMap | yes |
| Nea Paphos (Paphos Archaeological Park) | 32.40664, 34.75982 | [relation/13970997](https://www.openstreetmap.org/relation/13970997) "Paphos Archaeological Park" | [Q12065255](https://www.wikidata.org/wiki/Q12065255) | 85 m | the tag in OpenStreetMap | yes |
| Kourion | 32.88568, 34.66564 | [way/24698251](https://www.openstreetmap.org/way/24698251) "Curium" | [Q1785592](https://www.wikidata.org/wiki/Q1785592) | 245 m | the tag in OpenStreetMap | yes |
| Salamis | 33.90263, 35.18567 | [node/1317119944](https://www.openstreetmap.org/node/1317119944) "Salamis" | [Q767089](https://www.wikidata.org/wiki/Q767089) | 353 m | the tag in OpenStreetMap | yes |
| Hala Sultan Tekke | 33.61024, 34.88523 | [way/264921716](https://www.openstreetmap.org/way/264921716) "Hala Sultan Tekke Mosque" | [Q1570185](https://www.wikidata.org/wiki/Q1570185) | 22 m | name and place (no tag in OpenStreetMap) | yes |
| Kykkos Monastery | 32.74123, 34.98388 | [node/60192575](https://www.openstreetmap.org/node/60192575) "Kykkos Monastery" | [Q225373](https://www.wikidata.org/wiki/Q225373) | 14 m | the tag in OpenStreetMap | yes |
| Apostolos Andreas Monastery | 34.57422, 35.65935 | [way/193187864](https://www.openstreetmap.org/way/193187864) "Apostolos Andreas" | [Q2578745](https://www.wikidata.org/wiki/Q2578745) | 257 m | the tag in OpenStreetMap | yes |
| Limassol Castle | 33.04167, 34.67225 | [way/175830695](https://www.openstreetmap.org/way/175830695) "Limassol Medieval Castle" | [Q2247315](https://www.wikidata.org/wiki/Q2247315) | 7 m | the tag in OpenStreetMap | yes |
| Saint Hilarion Castle | 33.28058, 35.31218 | [relation/2740924](https://www.openstreetmap.org/relation/2740924) "Saint Hilarion Castle" | [Q2302532](https://www.wikidata.org/wiki/Q2302532) | 46 m | the tag in OpenStreetMap | yes |
| Bellapais Abbey | 33.3555, 35.30734 | [relation/2747685](https://www.openstreetmap.org/relation/2747685) "Bellapais Abbey" | [Q3014390](https://www.wikidata.org/wiki/Q3014390) | 13 m | the tag in OpenStreetMap | yes |
| Choirokoitia (Khirokitia) | 33.34398, 34.79712 | [way/1101925644](https://www.openstreetmap.org/way/1101925644) "Choirokoitia Neolithic Settlement" | [Q385086](https://www.wikidata.org/wiki/Q385086) | 50 m | the tag in OpenStreetMap | yes |
| Kolossi Castle | 32.93412, 34.66524 | [way/83759314](https://www.openstreetmap.org/way/83759314) "Castle of Kolossi" | [Q1584818](https://www.wikidata.org/wiki/Q1584818) | 27 m | the tag in OpenStreetMap | yes |
| Soli | 32.81254, 35.14067 | [node/296398875](https://www.openstreetmap.org/node/296398875) "Soloi" | [Q1757296](https://www.wikidata.org/wiki/Q1757296) | 31 m | the tag in OpenStreetMap | yes |
| Kantara Castle | 33.92328, 35.40639 | [way/102187375](https://www.openstreetmap.org/way/102187375) "Kantara Castle" | [Q1271457](https://www.wikidata.org/wiki/Q1271457) | 2 m | the tag in OpenStreetMap | yes |
| Paphos Castle | 32.40695, 34.75366 | [way/8052789](https://www.openstreetmap.org/way/8052789) "Paphos Castle" | [Q2505824](https://www.wikidata.org/wiki/Q2505824) | 2 m | the tag in OpenStreetMap | yes |
| Tombs of the Kings | 32.40577, 34.77596 | [relation/13970957](https://www.openstreetmap.org/relation/13970957) "Tombs of the Kings" | [Q1796353](https://www.wikidata.org/wiki/Q1796353) | 97 m | the tag in OpenStreetMap | yes |
| Larnaca Castle | 33.63767, 34.91029 | [way/116724647](https://www.openstreetmap.org/way/116724647) "Larnaca Castle" | [Q580797](https://www.wikidata.org/wiki/Q580797) | 26 m | the tag in OpenStreetMap | yes |
| Church of Saint Lazarus | 33.63483, 34.9115 | [way/244379359](https://www.openstreetmap.org/way/244379359) "Agios Lazaros Church" | [Q634112](https://www.wikidata.org/wiki/Q634112) | 20 m | the tag in OpenStreetMap | yes |
| Famagusta Gate | 33.37119, 35.17424 | [way/255063675](https://www.openstreetmap.org/way/255063675) "Famagusta Gate" | [Q6046232](https://www.wikidata.org/wiki/Q6046232) | 7 m | the tag in OpenStreetMap | yes |
| Shacolas Tower | 33.36145, 35.17177 | [way/629055089](https://www.openstreetmap.org/way/629055089) "no name" | [Q7460193](https://www.wikidata.org/wiki/Q7460193) | 15 m | the tag in OpenStreetMap | yes |
| Büyük Han (Great Inn) | 33.36258, 35.17627 | [relation/2580980](https://www.openstreetmap.org/relation/2580980) "Great Inn" | [Q2332172](https://www.wikidata.org/wiki/Q2332172) | 8 m | the tag in OpenStreetMap | yes |
| Kyrenia Gate | 33.3618, 35.18164 | [way/307764211](https://www.openstreetmap.org/way/307764211) "Kyrenia Gate" | [Q6452341](https://www.wikidata.org/wiki/Q6452341) | 31 m | the tag in OpenStreetMap | yes |
| Othello Castle | 33.94328, 35.12769 | [relation/20275426](https://www.openstreetmap.org/relation/20275426) "Othello's Tower" | [Q7108569](https://www.wikidata.org/wiki/Q7108569) | 3 m | the tag in OpenStreetMap | yes |
| Buffavento Castle | 33.41002, 35.2874 | [way/102190298](https://www.openstreetmap.org/way/102190298) "Buffavento Castle" | [Q301376](https://www.wikidata.org/wiki/Q301376) | 11 m | the tag in OpenStreetMap | yes |
| Sanctuary of Aphrodite, Palaepaphos | 32.57319, 34.70685 | [way/29372351](https://www.openstreetmap.org/way/29372351) "Sanctuary of the paphian Aphrodite" | [Q53556453](https://www.wikidata.org/wiki/Q53556453) | 101 m | the tag in OpenStreetMap | yes |
| Amathus | 33.14454, 34.7123 | [relation/20511621](https://www.openstreetmap.org/relation/20511621) "Amathus" | [Q2343313](https://www.wikidata.org/wiki/Q2343313) | 242 m | the tag in OpenStreetMap | yes |
| Kition | 33.6305, 34.92344 | [way/91295305](https://www.openstreetmap.org/way/91295305) "Ancient Kition" | [Q1743884](https://www.wikidata.org/wiki/Q1743884) | 16 m | name and place (no tag in OpenStreetMap) | yes |
| Idalion | 33.42309, 35.01583 | [way/190472832](https://www.openstreetmap.org/way/190472832) "Idalion" | [Q1656624](https://www.wikidata.org/wiki/Q1656624) | 3 m | the tag in OpenStreetMap | yes |
| Enkomi | 33.87063, 35.16564 | [way/259391074](https://www.openstreetmap.org/way/259391074) "Enkomi" | [Q22987223](https://www.wikidata.org/wiki/Q22987223) | 44 m | name and place (OpenStreetMap's tag says Q1343280) | yes |
| Monastery of Saint Barnabas | 33.88114, 35.17451 | [way/906948896](https://www.openstreetmap.org/way/906948896) "Monastery of Saint Barnabas" | [Q16677642](https://www.wikidata.org/wiki/Q16677642) | 82 m | the tag in OpenStreetMap | yes |
| Church of Christ Antiphonitis | 33.61911, 35.3273 | [node/316967243](https://www.openstreetmap.org/node/316967243) "Antifonitis" | [Q4775105](https://www.wikidata.org/wiki/Q4775105) | 14 m | the tag in OpenStreetMap | yes |
| Pano Lefkara | 33.30685, 34.86655 | [node/268651408](https://www.openstreetmap.org/node/268651408) "Pano Lefkara" | [Q2626623](https://www.wikidata.org/wiki/Q2626623) | 147 m | the tag in OpenStreetMap | yes |
| Machairas Monastery | 33.19073, 34.94035 | [way/1030455597](https://www.openstreetmap.org/way/1030455597) "Machairas Monastery" | [Q6723383](https://www.wikidata.org/wiki/Q6723383) | 32 m | the tag in OpenStreetMap | yes |
| Panagia tou Araka | 33.0072, 34.96544 | [way/277278246](https://www.openstreetmap.org/way/277278246) "Panagia tou Araka" | [Q12881190](https://www.wikidata.org/wiki/Q12881190) | 91 m | the tag in OpenStreetMap | yes |
| Agios Nikolaos tis Stegis (Saint Nicholas of the Roof) | 32.88955, 34.97727 | [way/277119889](https://www.openstreetmap.org/way/277119889) "Agios Nikolaos tis Stegis" | [Q31841104](https://www.wikidata.org/wiki/Q31841104) | 5 m | the tag in OpenStreetMap | yes |
| Kalopanagiotis | 32.82808, 34.99201 | [node/291069143](https://www.openstreetmap.org/node/291069143) "Kalopanagiotis" | [Q6354269](https://www.wikidata.org/wiki/Q6354269) | 104 m | the tag in OpenStreetMap | yes |
| Platres | 32.86486, 34.88862 | [node/1637523760](https://www.openstreetmap.org/node/1637523760) "Pano Platres" | [Q12883498](https://www.wikidata.org/wiki/Q12883498) | 32 m | the tag in OpenStreetMap | yes |

What a person should know about this table:
- **Large sites are farther apart, and that is expected.** Salamis (353 m), Apostolos Andreas (257 m), Kourion (245 m), Amathus (242 m), Pano Lefkara (147 m), Kalopanagiotis (104 m)
  and the Sanctuary of Aphrodite (101 m): a ruined city or a village has no single middle. For Apostolos Andreas the OpenStreetMap object is the monastery building itself
  (`building=monastery`), so I trust it over Wikidata's point, which lies 257 m to the west.
- **Hala Sultan Tekke** is the mosque building (`way/264921716`), the same object that the 3D model of main was built on, so that the pin stands at the model. The building
  has no `wikidata` tag; the grounds around it (`way/1492777202`, 31 m away) carry the tag of the same item, and Wikidata's point lies 22 m from the building.
- **Kition** has no `wikidata` tag in OpenStreetMap. The object is named "Ancient Kition", is tagged as an archaeological site, and lies 16 m from Wikidata's coordinate.
- **Enkomi**: OpenStreetMap's object is tagged as an archaeological site named "Enkomi" but carries the number of the village (Q1343280), not of the site (Q22987223).
  It lies 44 m from the coordinate of the site in Wikidata and 1.2 km from the village, so it is the site.
- **Salamis** is the point that OpenStreetMap has for the site, beside the gymnasium and the theatre, not the middle of the whole fenced area 700 m to the south.
- **Shacolas Tower** has no name in OpenStreetMap; the building carries the tower's Wikidata number and lies 15 m from its coordinate.
- **Not seen.** I could not look at any of these places on the real map: see "Not checked".

## Every landmark: its source

| # | Landmark | Side | Words | Page of the English Wikipedia | Greek and Turkish labels in Wikidata (searched, not shown) |
|---|---|---|---|---|---|
| 1 | Selimiye Mosque (Saint Sophia) | north | 56 | [Selimiye Mosque, Nicosia](https://en.wikipedia.org/wiki/Selimiye_Mosque,_Nicosia) | Τέμενος Σελιμιγιέ · Selimiye Camii |
| 2 | Kyrenia Castle | north | 47 | [Kyrenia Castle](https://en.wikipedia.org/wiki/Kyrenia_Castle) | Κάστρο της Κερύνειας · Girne Kalesi |
| 3 | Lala Mustafa Pasha Mosque (Saint Nicholas) | north | 61 | [Lala Mustafa Pasha Mosque](https://en.wikipedia.org/wiki/Lala_Mustafa_Pasha_Mosque) | Τέμενος Λαλά Μουσταφά Πασά · Lala Mustafa Paşa Camii |
| 4 | Nea Paphos (Paphos Archaeological Park) | south | 63 | [Nea Paphos (ancient city)](https://en.wikipedia.org/wiki/Nea_Paphos_(ancient_city)) | – · – |
| 5 | Kourion | south | 63 | [Kourion](https://en.wikipedia.org/wiki/Kourion) | Κούριο · Kourion |
| 6 | Salamis | north | 64 | [Salamis, Cyprus](https://en.wikipedia.org/wiki/Salamis,_Cyprus) | Σαλαμίνα Κύπρου · Salamis |
| 7 | Hala Sultan Tekke | south | 54 | [Hala Sultan Tekke](https://en.wikipedia.org/wiki/Hala_Sultan_Tekke) | Χαλά Σουλτάν Τεκκέ · Hala Sultan Tekkesi |
| 8 | Kykkos Monastery | south | 52 | [Kykkos Monastery](https://en.wikipedia.org/wiki/Kykkos_Monastery) | Ιερά Μονή Κύκκου · Cikko Manastırı |
| 9 | Apostolos Andreas Monastery | north | 60 | [Apostolos Andreas Monastery](https://en.wikipedia.org/wiki/Apostolos_Andreas_Monastery) | Μονή Αποστόλου Ανδρέα · Apostolos Andreas Manastırı |
| 10 | Limassol Castle | south | 61 | [Limassol Castle](https://en.wikipedia.org/wiki/Limassol_Castle) | Κάστρο της Λεμεσού · Limasol Kalesi |
| 11 | Saint Hilarion Castle | north | 55 | [Saint Hilarion Castle](https://en.wikipedia.org/wiki/Saint_Hilarion_Castle) | Κάστρο του Αγίου Ιλαρίωνα · Saint Hilarion Kalesi |
| 12 | Bellapais Abbey | north | 63 | [Bellapais Abbey](https://en.wikipedia.org/wiki/Bellapais_Abbey) | Αββαείο Μπελαπάις · Bellapais Manastırı |
| 13 | Choirokoitia (Khirokitia) | south | 55 | [Khirokitia](https://en.wikipedia.org/wiki/Khirokitia) | Χοιροκοιτία · Hirokitya |
| 14 | Kolossi Castle | south | 67 | [Kolossi Castle](https://en.wikipedia.org/wiki/Kolossi_Castle) | Κάστρο Κολοσσίου · Koloş Kalesi |
| 15 | Soli | north | 65 | [Soli, Cyprus](https://en.wikipedia.org/wiki/Soli,_Cyprus) | Σόλοι · Soli |
| 16 | Kantara Castle | north | 65 | [Kantara Castle](https://en.wikipedia.org/wiki/Kantara_Castle) | Κάστρο της Καντάρας · Kantara Kalesi |
| 17 | Paphos Castle | south | 62 | [Paphos Castle](https://en.wikipedia.org/wiki/Paphos_Castle) | Κάστρο της Πάφου · Baf Kalesi |
| 18 | Tombs of the Kings | south | 63 | [Tombs of the Kings (Paphos)](https://en.wikipedia.org/wiki/Tombs_of_the_Kings_(Paphos)) | Τάφοι των Βασιλέων · Kral Mezarları |
| 19 | Larnaca Castle | south | 57 | [Larnaca Castle](https://en.wikipedia.org/wiki/Larnaca_Castle) | Κάστρο της Λάρνακας · Larnaka Kalesi |
| 20 | Church of Saint Lazarus | south | 63 | [Church of Saint Lazarus, Larnaca](https://en.wikipedia.org/wiki/Church_of_Saint_Lazarus,_Larnaca) | Ναός του Αγίου Λαζάρου · Aziz Lazarus Kilisesi |
| 21 | Famagusta Gate | south | 62 | [Famagusta Gate](https://en.wikipedia.org/wiki/Famagusta_Gate) | – · Mağusa Kapısı |
| 22 | Shacolas Tower | south | 46 | [Shacolas Tower](https://en.wikipedia.org/wiki/Shacolas_Tower) | Πύργος Σιακόλα · – |
| 23 | Büyük Han (Great Inn) | north | 58 | [Büyük Han](https://en.wikipedia.org/wiki/B%C3%BCy%C3%BCk_Han) | Μπουγιούκ Χαν · Büyük Han |
| 24 | Kyrenia Gate | north | 61 | [Kyrenia Gate](https://en.wikipedia.org/wiki/Kyrenia_Gate) | Πύλη της Κερύνειας · Girne Kapısı |
| 25 | Othello Castle | north | 67 | [Othello Castle](https://en.wikipedia.org/wiki/Othello_Castle) | Κάστρο της Αμμοχώστου · Othello Kulesi |
| 26 | Buffavento Castle | north | 64 | [Buffavento Castle](https://en.wikipedia.org/wiki/Buffavento_Castle) | Βουφαβέντο · Bufavento Kalesi |
| 27 | Sanctuary of Aphrodite, Palaepaphos | south | 59 | [Sanctuary of Aphrodite Paphia](https://en.wikipedia.org/wiki/Sanctuary_of_Aphrodite_Paphia) | – · – |
| 28 | Amathus | south | 56 | [Amathus](https://en.wikipedia.org/wiki/Amathus) | Αμαθούντα · Amathus |
| 29 | Kition | south | 61 | [Kition](https://en.wikipedia.org/wiki/Kition) | Κίτιο · Kition |
| 30 | Idalion | south | 56 | [Idalion](https://en.wikipedia.org/wiki/Idalion) | Ιδάλιον · İdalium |
| 31 | Enkomi | north | 68 | [Enkomi (archaeological site)](https://en.wikipedia.org/wiki/Enkomi_(archaeological_site)) | Έγκωμη · Enkomi |
| 32 | Monastery of Saint Barnabas | north | 75 | [Monastery of Saint Barnabas](https://en.wikipedia.org/wiki/Monastery_of_Saint_Barnabas) | – · St. Barnabas Manastırı ve İkon Müzesi |
| 33 | Church of Christ Antiphonitis | north | 67 | [Antiphonitis](https://en.wikipedia.org/wiki/Antiphonitis) | Εκκλησία του Χριστού Αντιφωνητή · – |
| 34 | Pano Lefkara | south | 64 | [Pano Lefkara](https://en.wikipedia.org/wiki/Pano_Lefkara) | Πάνω Λεύκαρα · Lefkara |
| 35 | Machairas Monastery | south | 70 | [Machairas Monastery](https://en.wikipedia.org/wiki/Machairas_Monastery) | Ιερά Μονή Μαχαιρά · Maşera Manastırı |
| 36 | Panagia tou Araka | south | 70 | [Panagia tou Araka](https://en.wikipedia.org/wiki/Panagia_tou_Araka) | Μονή Παναγίας του Άρακα · Panayia tou Arakos |
| 37 | Agios Nikolaos tis Stegis (Saint Nicholas of the Roof) | south | 60 | [Church of St. Nicholas of the Roof](https://en.wikipedia.org/wiki/Church_of_St._Nicholas_of_the_Roof) | Εκκλησία Αγίου Νικολάου της Στέγης · Çatılı Aziz Nikolas Kilisesi |
| 38 | Kalopanagiotis | south | 55 | [Kalopanagiotis](https://en.wikipedia.org/wiki/Kalopanagiotis) | Καλοπαναγιώτης · Kalapanayot |
| 39 | Platres | south | 59 | [Platres](https://en.wikipedia.org/wiki/Platres) | Πλάτρες · Yukarı Platres |

The order is the order of the file, and it matters: from afar a pin shows only when it is 56 pixels away from every landmark before it. I put one well-known
landmark of each town and region first, from both sides. At the view of the whole island (zoom 9.3) 23 of the 39 pins show, 8 of them north of the buffer zone and 15 south
of it; all 39 show from zoom 14.3. Saint Hilarion and Bellapais give way to Kyrenia Castle from afar, and the landmarks of Nicosia to the Selimiye Mosque.

## Left out

- **Vouni**, the palace above Soli: the English Wikipedia has no page for it ("Vouni" is a village near Limassol), so there was no source of the kind the task allows.
- **Panagia Asinou** and **Saint John Lampadistis** have no page of their own. Lampadistis is named in the text of Kalopanagiotis, whose page describes it. Asinou is left out.
- **Omodos**: its page has 26 words. Platres took its place as the mountain village of the Limassol hills.
- **A ride as a stop of a tour.** `3d/ride.js` can follow a bus or a ship, and the task says that a stop can be such a ride of 20 seconds. No tour has one. A ride needs a bus
  on the road or a moving ship near the stop at that minute, it switches the layer of the buses on and loads their timetables, and I could not see one on the real map. What
  is done: a ride pauses a tour, and a tour that goes on ends the ride, so that the two never hold the camera together.
- **Landmarks for the city walls and the GSP Stadium.** They are models with a card of their own, and no text of this list.
- **Pictures, opening hours, entrance fees**: not asked for, or not on the pages.
- **Translations**: the texts are in English only. Task M5 brings the other languages.
- **A fourth tour of the two walled towns**, Nicosia and Famagusta, would use six landmarks that are in no tour now (Selimiye Mosque, Büyük Han, Shacolas Tower, Lala Mustafa
  Pasha Mosque, Hala Sultan Tekke and the Church of Saint Lazarus are pins only). It needs two or more new stops and their texts.

## Not checked

- **The real map.** `node tests/cyprus-3d/look.js` printed "No map: Mapbox could not be reached, or it refused the token" with status 403, twice. So nobody has seen a pin,
  a flight or a view of a stop on Mapbox's real ground. The `view` of each landmark (zoom, tilt, direction) is my estimate. Four of them (Kyrenia, Limassol, Larnaca and Paphos
  castles) reuse the direction and tilt of the views that the SPEC lists as seen on 26 December 2026. A view may look into a hillside or put a tall building in front of a landmark.
- **A pin above a model.** The test browser draws no letters and Mapbox refused the real map, so nobody has seen how the lifted pin and its name sit above a model's roof.
- **A real voice.** The test browser has none. "Read aloud" was tested with a made-up voice that records what it is told. How it sounds, which voice a phone picks, and whether
  a browser sends the text to its maker to make the sound, I do not know.
- **A real phone.** Sizes from 320 by 568 pixels up were tested in the test browser, with touch. No real device.
- **The Greek and Turkish labels.** Taken from Wikidata as they are. I cannot judge them.
- **Speed.** The layer is one source with 39 points. I did not measure frames on the owner's laptop.

## Decisions for the owner

1. **The source.** All texts rest on the English Wikipedia, so that both sides have the same kind of source. Its pages are uneven and anyone can change them. For the sites that
   UNESCO lists (Paphos, Choirokoitia, the painted churches) UNESCO's own pages would be a firmer source, but only for the south. Keep one source, or use the firmer one where it exists?
2. **Silence about the present.** The texts do not say who looks after a place or what happened to it in 1974. That keeps them acceptable to both sides, and it leaves out things a
   visitor may want to know: that Saint Barnabas lost its monks, that Antiphonitis lost paintings. Say so in neutral words, or stay silent? Antiphonitis is the hardest case.
3. **Kourion** lies in a British base area. The text does not say so. Should it?
4. **Greek and Turkish names.** The search box uses Wikidata's labels; the card does not show them. Show them once somebody who reads both has checked the list in the last table?
5. **The search list.** Matching place entries now lead to one landmark card, retaining the place's search names and rank. The match is by identical coordinates,
   or, for castles, ancient sites and monasteries, a shared name within 60 metres. Check the grounds and building of Hala Sultan Tekke in particular.
6. **The views.** Mapbox refused the token for the test page (status 403), so no view of a stop has been seen. If the token is limited to the published address, the views can be
   checked there after publishing; or allow `http://page.test` for the token, so that `look.js` works again.
7. **Pace.** A stop lasts 0.42 seconds a word and 4 seconds more (about 30 seconds for 60 words), and the map turns 3.5 degrees a second. A whole tour takes about seven minutes.
   Both numbers are at the top of `3d/tours.js`.
8. **On a phone** the tour hides the row of places and the buttons for the look and the time of day until it ends, and a card hides the tour until the card is closed. There is
   no room for all of them on a small screen.
9. **Read aloud** may send the text to the maker of the browser, where the browser makes its voices on a server. The text is public. If that is not wanted, the button must go.
10. **A fourth tour** of the walled towns would give the six landmarks that are in no tour a place.
11. **Two names for one place.** Four of the nine landmarks with a model are named differently in the two files: "Büyük Han (Great Inn)" here and "Great Inn" there, "Othello
    Castle" and "Othello's Tower", and the two mosques with and without the name of the former cathedral. The page shows the name of this list wherever both layers are on.
    Choose one name for each and put it in both files.
12. **Greek and Turkish names on the card.** For these nine the card now shows the Greek and Turkish names of `3d/models.json`, as the model's card did on `main`. They differ
    in places from Wikidata's labels in this list ("Kolossi Kalesi" there, "Koloş Kalesi" here; "Πύργος του Οθέλλου" there, "Κάστρο της Αμμοχώστου" here). The other thirty
    landmarks still show no Greek or Turkish name. See decision 4.
13. **A ride in a tour.** Should a tour stop for a ride with a bus or a ship? It would make the tours depend on the hour: see "Left out".
