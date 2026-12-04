# LogicLab TODO: predlozi i izmene

Ovde idu planirane izmene i predlozi za LogicLab (`filter_logiclab`, `tiny_logiclab`, `qtype_logiclab`).
Urađena stavka se briše odavde i upisuje u CHANGELOG. Kod, README i CHANGELOG su na engleskom; svaki novi string ide u
`en`, `sr_lt` i `sr_cr`.

---

## 1. Editor šeme: rotacija, spojnice, rutiranje i multiline veze (deljeno sa ElectroLab-om)

Predlog (2026-12-04) za unapređenje crtanja i preglednosti šema u oba plugina (`filter_logiclab` i `filter_electrolab`),
bez teških eksternih zavisnosti (čist JS/SVG, 100 % kompatibilno sa Moodle AMD i postojećim presetima / `qtype` ocenjivanjem).

### E1: Rotacija komponenata (`0°/90°/180°/270°`, S) **[dizajn]**

- **Model podataka**: opciono polje `rot: 0 | 90 | 180 | 270` na čvoru (podrazumevano `0`, pa svi postojeći preseti i
  pitanja rade bez izmena; simulacija i ocenjivanje ostaju nepromenjeni).
- **Geometrija i SVG** (`ui/geometry.js`, `ui/canvas.js`): `sizeOf(node)` zamenjuje `w` i `h` za `90°/270°`;
  `pinPositions(node)` rotira ulazne, izlazne i DC pinove na mreži `GRID = 20`. Rotira se samo simbol (ANSI/IEEE i IEC
  60617 kapije, DC delovi), dok **tekstualne oznake (`label`, nazivi pinova, vrednosti) ostaju uspravne**.
- **UX**: taster `R` (`Shift+R` za `-90°`) + dugme „Rotiraj 90°“ u toolbar-u / inspektoru (zbog tableta i pristupačnosti)
  + desni klik na komponentu (odlučiti: brza rotacija `+90°` ili mali kontekstni meni *Rotiraj / Flip / Obriši*).

### E2: Spojnice (čvorovi za grananje) i ortogonalni A\* ruter (M) **[dizajn]**

- **Spojnica (`NODE` / `WIRE_NODE`)**: pasivni čvor za grananje žice (mala puna tačka na `GRID = 20`, bez okvira —
  različito od postojeće tri-state `JUNCTION` sabirnice i `TUNNEL` oznake).
  - **Automatski UX**: spuštanje nove žice na postojeću žicu (ili povlačenje grane sa žice) automatski ubacuje spojnicu
    na najbližu tačku mreže i deli postojeću žicu na dva segmenta.
  - **Ručno**: dostupna i u paleti za uredno grananje signala (npr. takt `CLK`, reset, sabirnice, DC grane).
  - **Motor**: u digitalnom režimu pasivni razdelnik (1 ulaz → N izlaza) u `NON_GATES` (ne broji se u broj logičkih kola
    pri ocenjivanju); u DC režimu pasivni jednopinski net čvor.
- **Ortogonalni A\* ruter na retkoj mreži kanala** (zamena za `ui/dcroute.js` i za jednostavni `routeWire` u
  `ui/geometry.js`, bez WASM/`libavoid-js`/`elkjs`): čvorovi su preseci X/Y linija pinova i margina oko komponenata
  (~20×20 tačaka, `<1 ms`), podržava rotirane ulaze/izlaze i povratne sprege bez prolaska preko tela komponenata,
  kažnjava skretanja, ukrštanja i preklapanje različitih net-ova. Deljeni modul sa `electrolab`-om.
- **Vizuelno**: automatske tačke spoja (*junction dots*) na grananjima; opciono luk (*bridge/hop*) pri ukrštanju
  različitih signala.

### E3: Multiline / ručni prelomi žica (`waypoints`, M)

- **Hibridni model**: auto-ruter ostaje podrazumevan (brzo prevlačenje od pina do pina), a korisnik opciono može ručno
  da prilagodi trasu:
  1. **Povlačenje segmenta postojeće žice**: selektovana žica dobija ručice na segmentima; povlačenje snima
     `wire.waypoints: [{x, y}, ...]`.
  2. **Klik-po-klik crtanje (polyline)**: klik na pin pa klikovi na mrežu za ortogonalne prelome do ciljnog pina (`Esc`
     prekida).
  3. **Reset na auto**: dupli klik na žicu (ili dugme „Automatska trasa“) briše `waypoints` i vraća auto-ruter.
- **Kompatibilnost**: opciono polje `wire.waypoints` u JSON-u; postojeći preseti i ocenjivanje bez izmena.
