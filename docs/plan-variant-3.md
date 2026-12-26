# QuickSpend · Variant 3 pre Astru

**Stav k 26. 12. 2026** — Všetkých 7 krokov je hotových na lokálnej vetve `feat/variant-3-skratky` z `main` (`4826f01`). Overené v testoch a mobilnej simulácii Chromium. Fyzické zariadenia neboli dostupné. Zlúčenie do `main` zostáva používateľovi.

### Pokyn pre nový chat v QuickSpend

```text
/goal Implementuj variant 3 podľa docs/plan-variant-3.md. Zachovaj štyri karty, desať výdavkových kategórií a disketu. Pokračuj od prvého nedokončeného kroku, zapisuj stav do plánu a over výsledok. Merge do main nechaj na mňa.
```

Po `/clear` otvor tento súbor a `AGENTS.md` v tom istom pracovnom adresári. Skontroluj `git status --short --branch`, `git diff`, `git diff --cached` a nové súbory. Porovnaj skutočný stav s kontrolnými bodmi na konci. Pokračuj od prvého nedokončeného kroku. Po každom kroku zaškrtni jeho políčko, aktualizuj stav hore a zapíš výsledok, overenie a ďalšiu prácu dole. Pri prerušení v polovici kroku zachovaj rozpracované zmeny.

## Čo používateľ vybral

- **Variant 3 so systémovou klávesnicou.** Po otvorení sa zadáva suma. Používateľ píše poznámku takmer vždy, preto musí byť priamo vo formulári. Vlastný číselník z variantu 4 je mimo rozsahu.
- **Jeden riadok štyroch tlačidiel pre výdavok.** Potraviny sú vždy prvé a pri novom výdavku predvolené. Druhé miesto patrí najčastejšej ďalšej kategórii za posledných 90 dní. Na treťom je spočiatku prázdne tlačidlo „Pripnúť“, neskôr používateľova kategória. Štvrté tlačidlo „Viac“ otvorí ostatné kategórie.
- **Prepočet raz denne pri prvom otvorení.** Poradie má počas dňa zostať predvídateľné aj po reštarte PWA.
- **Farby podľa systému.** Svetlá téma s Baby Pink, tmavá s Xbox Green. Výrazná farebná plocha so sumou. Zachovať možnosť ručnej voľby témy.
- **Uloženie je priorita.** Disketa nad spodnou navigáciou zostáva dostupná aj pri otvorenej klávesnici. Tlačidlo + zostáva dostupné zo všetkých štyroch kariet.

Vizuálna predloha je voliteľný lokálny súbor `../quickspend-artifact/03-skratky.html`. Použi jeho rozloženie. Ukážkové dáta, natvrdo nastavené skratky aj pôvodné farby nahrádzajú pravidlá v tomto dokumente. V `../quickspend-artifact/farby-porovnanie.png` sú relevantné iba farby prvého a tretieho telefónu. Implementácia musí fungovať aj bez oboch súborov.

## Východisko a hranice zmeny

Plán vznikol na `fix/mobile-entry-save` pri `956025f`. Pred začiatkom over opravu dostupnosti diskety z `d7ba8b8` a používateľovu zmenu `ds` na **❤️ Fetiš** z `956025f`. Po zlúčení sa môžu líšiť hashe, preto over aj obsah. Zachovaj zmeny používateľa a nedotýkaj sa `zadanie.md`. Pri implementácii pracuj na samostatnej vetve z aktuálneho stavu obsahujúceho obe zmeny, napr. `feat/variant-3-skratky`. Merge do `main` robí používateľ. Bez ďalšieho pokynu ponechaj prácu lokálne.

Starší opis troch kariet, deviatich kategórií a „✓ Hotovo“ v `AGENTS.md` nezodpovedá dnešnému produktu. Zachovaj Nový výdavok (+), Prehľad, Šablóny a Dáta, všetkých 10 výdavkových kategórií z `CATEGORIES`, 3 príjmové z `INCOME_CATEGORIES` a disketu. Ostatné pravidlá projektu platia. Bez zmien formátu dát, mien, routovania, ikon, nasadenia alebo verzie `0.0.1`.

## Ako sa zadá výdavok

| Poradie zhora | Správanie |
| --- | --- |
| QuickSpend a prepínač Výdavok / Príjem | Krátke záhlavie, globálne dostupná téma. Pri čerstvom otvorení Výdavok. |
| Veľká suma v EUR | Vstup s `inputMode="decimal"` a úvodným fokusom podľa možností prehliadača. Pri posúvaní kategórií a poznámky nechaj sumu hore na očiach. Prijmi čiarku aj bodku, najviac dve desatinné miesta, ulož kladné celé centy. |
| Potraviny · Najčastejšia · Pripnúť · Viac | Zobraz emoji a názov kategórie. Na úzkom displeji môžeš skrátiť dlhé názvy ako v predlohe, celý názov zachovaj pre čítačky aj pri aktuálnom výbere. Aktívna voľba musí byť zrejmá aj bez farby. Pri príjme zobraz priamo všetky tri príjmové kategórie. |
| Poznámka | Viditeľné textové pole a počítadlo do 64 jednotiek UTF-16. „Ďalej“ zo sumy presunie fokus sem bez uloženia. Otvorí sa systémová textová klávesnica. |
| Dátum a čas, voľba šablóny | Zachovať lokálnu validáciu a existujúce nastavenia opakovania. Rozbalenie šablóny nesmie prekryť uloženie. |
| Disketa a spodná navigácia | Široké tlačidlo s disketou a textom podľa variantu 3. Pri nedostatku miesta stačí ikona. Prístupný názov „Uložiť výdavok“ alebo „Uložiť príjem“. Tlačidlo musí zostať nad klávesnicou aj bezpečnou zónou. Úspešné uloženie otvorí Prehľad. Ďalšie stlačenie + na rozpracovanom formulári vráti fokus sume a zachová obsah. |

V `src/components/ExpenseForm.tsx` odlíš nový záznam od editácie a plánovania. Zachovaj bežné akcie v dialógoch aj úpravu existujúcej kategórie mimo skratiek. V `NewEntryScreen.tsx` zachovaj prepojenie `form={formId}`, akcie mimo posúvateľnej plochy a sledovanie viditeľnosti vstupu. Vychádzaj z `src/useVisualViewport.ts` a `src/styles.css`. Pri malej výške zmenši záhlavie a plochu sumy. Prioritu má viditeľnosť aktívneho poľa a diskety. Posúvaj iba vnútorný obsah. Otestuj aj súčasne zobrazený oznam PWA. Dotykové plochy majú aspoň 44 × 44 px.

## Pravidlá skratiek pre implementáciu

Nasledujúce detaily vrátane remíz, náhradných kategórií a správy pripnutia sú navrhnuté východiská pre situácie, ktoré používateľ neurčil.

1. Čistá funkcia v `src/shortcuts.ts` dostane záznamy a dnešný lokálny dátum. Použi `localDateTimeParts(now).date` a `shiftDate(today, -89)`. Pri otvorení 1. 1. 2027 sa počítajú záznamy od 4. 10. 2026 do 1. 1. 2027 vrátane oboch dní. Rozhoduje dátum výdavku.
2. Kategórie zoraď podľa počtu skutočných výdavkov zostupne. Každé UUID sa ráta raz vrátane zaúčtovaných úhrad zo šablón. Vynechaj Potraviny, príjmy, budúce dátumy, samotné šablóny a neuhradené či preskočené termíny. Pri remíze vyhráva novší dátum a čas výdavku, potom poradie v `CATEGORIES`. Ak nemáš dve rôzne ID, doplň chýbajúce miesta v poradí Stravovanie, Auto. Preskoč už zastúpené ID.
3. Ulož dnešný dátum, prvé dve rôzne ID z poradia bez Potravín a samostatne voliteľné pripnuté ID. Druhá skratka je prvé z týchto dvoch ID odlišné od pripnutého. Ak vedie Auto a nasleduje Domácnosť, po pripnutí Auta bude riadok **Potraviny · Domácnosť · Auto · Viac**. Odopnutie vráti Auto na druhé miesto bez nového výpočtu.
4. V `src/App.tsx` po úspešnom načítaní dát skontroluj dátum pri štarte a pri návrate PWA do popredia. Pri nepretržite otvorenej aplikácii ho skontroluj aj pri začatí ďalšieho formulára. Ak už existuje dnešné poradie, použi ho aj po opätovnom načítaní. Uloženie, úprava, vymazanie a import sa prejavia pri nasledujúcom dennom výpočte. Pri návrate cez polnoc zachovaj rozpracovanému formuláru výber, text, sumu aj rozloženie až do dokončenia.
5. „Pripnúť“ otvorí výber z deviatich kategórií okrem Potravín vrátane aktuálnej druhej skratky. Výber pripne kategóriu a vyberie ju pre výdavok. Ťuknutie na už pripnutú kategóriu ju vyberie. Cez „Viac → Spravovať pripnutie“ umožni zmenu aj odopnutie bez zmeny rozpracovaného výdavku. Správa musí fungovať aj bez dlhého podržania.
6. „Viac“ otvorí spodný dialóg so zvyšnými kategóriami, ôsmimi bez pripnutia alebo siedmimi po pripnutí. Výber platí iba pre tento výdavok. V riadku zvýrazni „Viac“ a ukáž celý vybraný názov napríklad pri nadpise Kategória. Zachovaj všetky tri skratky. Zrušenie výberu nič nemení. Využi `Sheet` v `src/components/EditDialog.tsx`, ošetri vstup a návrat fokusu, Escape, zatvorenie aj posúvanie dlhého obsahu. Ovládacie tlačidlá výberu majú `type="button"`.
7. Preferencie skratiek ulož cez modul úložiska, napríklad `quickspend:shortcuts:v1` podobne ako tému. Stačia ID a dátum, bez súm či poznámok. Validuj kategórie a deň. Pri nedostupnej alebo poškodenej preferencii použi bezpečný stav v pamäti. Nečitateľné dáta neprepisuj. Finančné dáta ostávajú výhradne v `quickspend:data:v1`. UI nepristupuje priamo k `localStorage`. Zachovaj `QuickSpendExportV1`, atomický import a pravidlá párovania záznamov.

### Príklad denného prepočtu

| Udalosť v testovacom zariadení | Očakávaný riadok |
| --- | --- |
| Prvé otvorenie, bez histórie | **Potraviny** · Stravovanie · Pripnúť · Viac |
| Cez Viac ulož dva výdavky na Auto. Znova otvor PWA v ten istý deň. | **Potraviny** · Stravovanie · Pripnúť · Viac |
| Prvýkrát otvor PWA nasledujúci deň. | **Potraviny** · Auto · Pripnúť · Viac |
| Pripni Auto. | Potraviny · Stravovanie · **Auto** · Viac |
| Cez Viac vyber Zdravie. | Potraviny · Stravovanie · Auto · **Viac**. Pri nadpise sa zobrazí „Zdravie“. |
| Ulož záznam a otvor ďalší výdavok. | **Potraviny** · Stravovanie · Auto · Viac |

## Farebné východisko

| Použitie | Svetlá | Tmavá |
| --- | --- | --- |
| Pozadie aplikácie | `#F4F9FF` | `#131219` |
| Povrch polí a dialógov | `#FFFFFF` | `#26252E` |
| Neutrálny text | `#18263E` | `#F8F5FA` |
| Plocha sumy | `#CDE7FF` | `#1B321D` |
| Číslice sumy | `#A41A60` | `#75DE48` |
| Uložiť a aktívny výber | `#FFB9D7` | `#75DE48` |
| Text a ikony na zvýraznení | `#18263E` | `#131219` |

Použi spoločné CSS premenné v `src/theme.css`, `src/styles.css` a `src/planning.css`. Skontroluj kontrast aj v Prehľade, Šablónach, Dátach, dialógoch, chybách a oznamoch. V `src/theme.ts` rozlíš preferenciu a výslednú tému. Bez kľúča `quickspend:theme` sleduj živé zmeny `prefers-color-scheme`. Rešpektuj uložené `light` a `dark`. Umožni návrat na „Podľa systému“ odstránením preferencie. Aktualizuj aj `meta[name="theme-color"]`.

## Kontrolné body pre Astru

- [x] **1. Východiskový stav.** Over vetvu a existujúce zmeny, prejdi referenciu a testy. Zaznamenaj prípadné chyby pred úpravami.
- [x] **2. Poradie a ukladanie.** Pridaj čisté funkcie a testy pre hranice 90 dní, polnoc, zmenu času, remízy, chýbajúce dáta, výdavky zo šablón, konflikt s pripnutím, opakovaný štart v ten istý deň a chyby úložiska.
- [x] **3. Formulár.** Zapoj skratky, oba režimy dialógu, poznámku a mobilné uloženie. V `src/test/ExpenseForm.test.tsx` a `src/test/App.test.tsx` over dostupnosť každej kategórie, návrat z dialógu, príjmy, editáciu a uchovanie rozpracovaných polí.
- [x] **4. Témy.** Zapoj paletu na všetkých kartách, ručnú voľbu a návrat k systému. Doplň `src/test/theme.test.ts` a test zmeny systémovej témy počas písania.
- [x] **5. Hypotéka.** V decembri ulož výdavok 600,00 € v kategórii 📅 Paušálne náklady s poznámkou „Hypotéka“ aj ako mesačnú šablónu. V januárovom pláne musí byť nadpis „Hypotéka“. „Potvrdiť“ otvorí detail s predvyplnenou sumou a termínom. Až „Potvrdiť úhradu“ vytvorí presne jeden januárový záznam na 60 000 centov s pôvodnou poznámkou. Zachovaj doplatky a preskakovanie. Pri prázdnej poznámke zobraz názov kategórie. Over `PaymentRow.tsx`, `PaymentSchedule.tsx` a `src/templates.ts`.
- [x] **6. Mobil a PWA.** V produkčnom zostavení otestuj 320 × 568, 390 × 844 aj zmenšený viditeľný priestor 390 × 456. Over sumu, poznámku, otvorenie a zatvorenie klávesnice, dlhé názvy, šablónu, oznam aktualizácie a uloženie v oboch témach. Skontroluj `/quickspend/`, manifest, service worker, offline reštart a kontrolu aktualizácie po štarte aj návrate. Zachovaj výzvu „Aktualizovať“ bez vynúteného obnovenia počas písania. Ak sú dostupné, použi aj nainštalované PWA na iOS a Androide. Rozlíš simuláciu a reálne zariadenia.
- [x] **7. Odovzdanie.** Aktualizuj dotknuté časti dokumentácie. Spusti `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` a `git diff --check`. Skontroluj výsledný diff vrátane nových súborov. Zhrň overené správanie a čo ostalo neoverené. Bez merge do `main`.

### Záznam pokračovania

| Dátum | Hotové a overené | Ďalší krok |
| --- | --- | --- |
| 26. 12. 2026 | Na `956025f` prešli lint, kontrola typov, 62 testov v 11 súboroch a produkčné zostavenie. Pri zostavení service workera sa už teraz zobrazuje upozornenie na `inlineDynamicImports`. Zdrojový kód bez úprav pre variant 3. | Začni krokom 1 a porovnaj pracovnú vetvu s týmto stavom. |
| 26. 12. 2026 | 1. `main` zodpovedá `d7ba8b8`, oproti `956025f` chýba len ❤️ Fetiš. Pred prácou bol nový iba tento plán. Obe lokálne predlohy skontrolované. Lint, typy, 62 testov a build prešli, zostáva pôvodné upozornenie `inlineDynamicImports`. | Obnoviť názov `ds`, implementovať a overiť denné skratky. |
| 26. 12. 2026 | 2. Obnovené ❤️ Fetiš. Denné poradie a pripnutie sú oddelené od financií. Výpočet pri štarte, návrate a novom formulári, validácia a ochrana poškodených preferencií. Lint, typy, 78 testov v pásme Europe/Bratislava a `git diff --check` prešli. | Zapojiť formulár, dialógy a uchovanie rozpracovaného výberu. |
| 26. 12. 2026 | 3a. Suma je mimo posúvateľnej časti, Enter vedie do poznámky. Skratky, pripnutie a správa cez Viac sú v novom zázname. Typy a 13 pôvodných testov formulára a aplikácie prešli po úprave výberu cez Viac. | Doplniť mobilné štýly a integračné testy. |
| 26. 12. 2026 | 3. Riadok skratiek, oba výbery, návrat fokusu, Escape, 10 výdavkových a 3 príjmové kategórie, správa pripnutia, editácia a rozpracovaný výdavok cez polnoc pokryté testami. Lint, typy, 84 testov a `git diff --check` prešli. Vývojový Chromium ukázal orezanú ikonu času pri 320 px, upravený pomer polí. | Zaviesť paletu, sledovať systém a overiť návrat k nemu. Rozmery opäť preveriť v produkcii. |
| 26. 12. 2026 | 4. Baby Pink a Xbox Green, živá systémová téma, ručný prepínač a voľba Podľa systému na karte Dáta. Lint, kontrola typov, 86 testov a `git diff --check` prešli. Kontrast 12 dvojíc farieb v každej téme dosiahol aspoň 5,69 : 1. V Chromium pri 320 px už vidno celý čas. Lokálnemu WebKitu chýbajú libicu74 a libflite. | Overiť decembrový výdavok a januárovú úhradu. |
| 26. 12. 2026 | 5. Integračný test od 15. 12. 2026 overil mesačnú šablónu v Paušálnych nákladoch, nadpis Hypotéka, sumu a termín 15. 1. 2027. Až druhé potvrdenie vytvorilo jedinú januárovú úhradu za 60 000 centov. Prázdny názov, doplatky a preskočenie prešli tiež. `PaymentSchedule` a `templates.ts` vyhoveli bez zmeny, `PaymentRow` má nadpis. Lint, typy, 86 testov a `git diff --check` prešli. | Produkčný build, mobilná simulácia, offline štart a aktualizácie. |
| 26. 12. 2026 | 6a. Na `/quickspend/` sú správne odkazy, manifest aj cache `quickspend-precache-v2-v0.0.1` s 10 položkami. Na 390 px presahovali dni týždňa o 7 px, preto sa teraz zalomia. V oboch témach prešli rozmery 320 × 568, 390 × 844 aj 390 × 456, simulácia VisualViewport, výber s dlhým názvom, šablóna, uloženie oboch typov a offline reload. Zmenu SW simuloval lokálny server. Kontroly pri štarte aj návrate prebehli bez automatického obnovenia. | Overiť otvorenie novej offline karty, ručnú aktiváciu aktualizácie a simulované bezpečné zóny. |
| 26. 12. 2026 | 6b. Produkčný Chromium s bezpečnými zónami 47 a 34 px overil zadanie lokálneho dátumu a času, klávesnicu, výzvu Aktualizovať, ručnú aktiváciu so zachovaním uložených dát a offline otvorenie po zatvorení pôvodnej karty. Opravené prekrytie sumy oznamom pri poškodených dátach. Simulácia, bez pripojeného iOS alebo Android zariadenia. Nainštalované PWA na zariadeniach ostávajú neoverené. | Aktualizovať dokumentáciu a preveriť výsledný diff aj všetky povinné kontroly. |
| 26. 12. 2026 | 7a. Doplnený návod k skratkám, témam, uloženiu a hypotéke. V produkcii znova prešlo všetkých šesť kombinácií rozmerov a tém aj skúšky offline štartu, ručnej aktualizácie a bezpečných zón. Pri viditeľnej ploche 320 × 300 px s aktualizáciou ostali dostupné poznámka a disketa vedľa sumy. | Dokončiť kontrolu nových súborov a zmien. Spustiť celú sadu príkazov. |
| 26. 12. 2026 | 7. Aktualizované README, návod na šablóny a opis produktu v AGENTS.md. Prešli `npm run lint`, `npm run typecheck`, `npm test` (87 testov v 12 súboroch), `npm run build` aj `git diff --check`. Skontrolované nové súbory, zmeny, výstup v `dist`, verzia `0.0.1` a existujúci postup GitHub Pages z `main`. Zostáva pôvodné upozornenie `inlineDynamicImports`. Súbor `zadanie.md` je nezmenený. | Bez ďalšieho implementačného kroku. Overenie nainštalovaných PWA na iOS a Androide vyžaduje zariadenia. Vetva zostáva lokálna bez zlúčenia. |
