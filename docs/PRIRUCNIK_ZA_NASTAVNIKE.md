# LogicLab: priručnik za nastavnike

LogicLab je simulator digitalne logike za Moodle sa tri plugina: `filter_logiclab` (simulator), `tiny_logiclab` (umetanje kola iz
editora) i `qtype_logiclab` (automatski ocenjena pitanja sa kolom).

## 1. Kolo u stranici

1. Uključite filter (Administracija sajta, Dodaci, Filteri, LogicLab simulator digitalne logike).
2. U stranici, knjizi ili lekciji kliknite dugme LogicLab u editoru. Izaberite vežbu iz menija ili nacrtajte sopstveno kolo.
3. Odredite šta studenti smeju: **zaključaj izmenu kola** dozvoljava samo menjanje prekidača; **prikaži tablicu istinitosti** dodaje
   panel analize.

## 2. Rad na tabli

- **Komponente** dodajete iz palete; **žice** povlačite od izlaznog pina (desno) do ulaznog pina (levo), ili izaberite komponentu pa
  u panelu svojstava izaberite izvor za svaki ulaz (radi tastaturom i na telefonu).
- **Prekidači i taktovi** se menjaju klikom. **Impuls takta** daje rastuću i opadajuću ivicu; **Automatski takt** pokreće takt;
  **Korak po korak** pomera signale za jednu kapiju po kliku, što pokazuje prostiranje signala i hazarde.
- **Tablica istinitosti** (do šest prekidača, kombinaciona kola) ističe red koji odgovara prekidačima. Ispod su minimalni i kanonski
  Bulovi izrazi i, za dve do četiri promenljive, **Karnoova mapa** sa grupama minimalnog izraza.
- **Vremenski dijagram** beleži prekidače, taktove i LED diode posle svake promene.
- Vrednosti su 0, 1 ili **X** (nepoznato). Latch koji nije postavljen ili kapija sa nepovezanim ulazom prikazuju X. Kolo koje osciluje
  (NOR latch pušten iz S = R = 1) se prijavljuje, a signali koji se menjaju prikazuju X.

## 3. Pitanja sa kolom

Dodajte pitanje tipa **LogicLab kolo**.

1. **Nacrtajte početno kolo.** Izaberite komponentu i označite *Zaključano* da student ne može da je pomera, menja ni briše; za žicu
   koristite *Zaključaj ili otključaj ovu žicu*. Tipične polazne tačke: zaključani ulazi i izlazi (student gradi logiku između),
   nedovršeno kolo (dopuniti ga) ili kolo sa greškom (popraviti ga). Studenti i dalje mogu da povezuju žice na zaključane komponente.
2. **Ograničite komponente** poljem *Dozvoljeni tipovi komponenti* (na primer `INPUT, OUTPUT, NAND` za „napravi samo od NAND kapija").
3. **Dodajte provere.** Svaka provera ima težinu, a ocena je ponderisani udeo uspešnih provera:
   - *Dodaj proveru iz izraza*: napišite `S = A ^ B; C = A & B` koristeći oznake prekidača i LED dioda (svaki prekidač i svaka LED
     moraju imati jedinstvenu oznaku). Operatori: `!` ili `~` NOT, `&` ili `*` AND, `^` XOR, `|` ili `+` OR, zagrade, `0` i `1`;
     NOT je najjači, zatim AND, XOR, OR.
   - *Dodaj proveru tablice istinitosti iz kola koje je sada na tabli*: nacrtajte rešenje na tabli, dodajte proveru, pa obrišite
     delove koje studenti treba da naprave.
   - *Strukturna provera*: najviše kapija, najveća dubina, dozvoljene kapije, zabranjene kapije, nema nepovezanih ulaza.
   - Označite *Delimični bodovi prema udelu tačnih redova* da svaki tačan red nosi bodove.
   - *Dodaj proveru taktovanog niza* otvara tabelu koraka: ulazi, takt i očekivani izlazi za svaki korak.
   - *Dodaj proveru DC merenja* (DC kola): komponenta, veličina, očekivana vrednost i tolerancija. Struje su u mA.
   U obe forme *Preuzmi očekivane vrednosti sa table* upisuje ono što daje kolo koje je sada na tabli, pa prvo napravite rešenje.
   JSON polje ispod uvek prikazuje iste provere; format je u tabeli u engleskom vodiču (`TEACHER_GUIDE.md`).
4. Odlučite da li studenti vide tablicu istinitosti i izraze (na ispitu ih sakrijte).

### Kako je ocenjivanje zaštićeno

Studentov pregledač šalje samo kolo. Server ga parsira, proverava da je svaki zaključani deo nepromenjen, da su korišćene samo
dozvoljene komponente i da kolo nije veće od 256 KB, pa samo simulira kolo za svaku proveru. Nikad ne veruje oceni ni tablici iz
pregledača. Svaki red se simulira iz početnog stanja, pa latch mora da se dovede u poznato stanje ulazima tog reda.

## 4. Privatnost i ograničenja

U kursu LogicLab čuva radne kopije učenika za pregled odeljenja i prenos uživo za praćenje nastavnika; stari zapisi se brišu svakog dana,
a Moodle Privacy API ih izvozi i briše. Ne poziva spoljne servise. Kolo ima najviše 500 komponenti, 1000 žica i 256 KB JSON-a (64 KB kada
se ubacuje TinyMCE dugmetom).
