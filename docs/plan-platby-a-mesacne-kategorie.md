# QuickSpend · Čas, potvrdenie platieb a mesačné kategórie

**Stav k 26. 12. 2026** — Dokončené implementačné kroky **4 zo 4**. Všetky kroky sú overené na pracovnej vetve.

| Údaj pre pokračovanie | Aktuálny stav |
| --- | --- |
| Repozitár | QuickSpend, lokálne `/home/zrebec/Projects/quickspend` |
| Pracovná vetva | `feat/platby-a-mesacne-kategorie`, vytvorená z `main` na `1c98015` s dokončeným variantom 3 |
| Posledný dokončený bod | 4. Piata karta Kategórie |
| Rozpracované zmeny aplikácie | Žiadne |
| Ďalšia konkrétna úloha | Implementácia je dokončená. Zlúčenie do `main` zostáva používateľovi. |
| Hlavná kontrola | Astra kontroluje výsledky, vedie tento súbor a vytvára commity. Merge do `main` robí používateľ. |

**Poznámka k aktualizácii PWA.** V mobilnej simulácii Chromium sa už otvorená a opätovne načítaná verzia z kroku 2 po stlačení **Aktualizovať** sama obnovila na verziu s piatimi kartami. Ak nová verzia prišla ešte počas úplne prvého otvorenia, pôvodná aplikácia po aktivácii aktualizácie potrebovala ručné obnovenie stránky. V oboch prípadoch zostali dáta dostupné aj offline. Mechanizmus aktualizácie sa v tomto pláne nemenil.

## Pokračovanie po `/clear` alebo v novej session

Nasledujúci pokyn stačí vložiť do nového chatu v tomto repozitári, keď má začať alebo pokračovať implementácia. Vetva je lokálna. Na obnovenie nedokončeného kroku potrebuje nová session aj pracovný adresár s necommitnutými zmenami.

```text
/goal Pokračuj v implementácii QuickSpend na vetve feat/platby-a-mesacne-kategorie. Prečítaj AGENTS.md a docs/plan-platby-a-mesacne-kategorie.md. Ako Astra over stav podľa Gitu, obnov prácu od prvého nedokončeného kroku a rozdeľ úlohy medzi subagentov Terra a Luna podľa plánu. Priebežne zapisuj stav do plánu. Každý krok over a vytvor preň jeden samostatný lokálny commit vrátane testov a aktualizácie plánu. Bez pushu. Merge do main nechaj na mňa.
```

### Ako obnoviť stav

1. V koreni repozitára skontroluj pracovný strom, pripravené zmeny aj nové súbory. Ak je otvorená iná vetva, plán možno prečítať aj cez `git show feat/platby-a-mesacne-kategorie:docs/plan-platby-a-mesacne-kategorie.md`.

   ```bash
   git status --short --branch --untracked-files=all
   git branch -avv
   git diff
   git diff --cached
   git log --oneline --reverse 1c98015..feat/platby-a-mesacne-kategorie
   ```

2. Pracuj na existujúcej vetve `feat/platby-a-mesacne-kategorie`. Pri čistom strome ju podľa potreby otvor cez `git switch feat/platby-a-mesacne-kategorie`. Ak vetvu používa iný pracovný adresár, nájdi ho cez `git worktree list`. Zachovaj rozpracované aj používateľské zmeny. Vetvu nezakladaj znova a nepoužívaj reset ani čistenie pracovného stromu.
3. V cieľovom pracovnom adresári prečítaj `AGENTS.md`, aktuálny plán z disku vrátane denníka a súbory uvedené pri najbližšom kroku. Zopakuj kontrolu stavu z bodu 1. Otvor aj nové súbory označené `??`, lebo ich obsah v diffe ešte nevidno. Porovnaj zaškrtávacie políčka s obsahom commitov a aktuálnym diffom. Ak bol krok prerušený po zápise do plánu a pred commitom, skontroluj rozpracované súbory, zopakuj príslušné overenie a dokonči ten istý krok. Už existujúci commit neduplikuj.
4. Pokračuj prvým krokom bez overeného commitu. Obnov roly subagentov podľa tabuľky aj v novej session. Odovzdaj im číslo kroku, súbory, kritériá a stav z denníka. Nie je potrebný prístup k pôvodnému chatu ani k pôvodným procesom agentov.
5. Ak sú hotové všetky štyri kroky, porovnaj výsledok s akceptačnými kritériami, skontroluj čistotu stromu a odovzdaj používateľovi zoznam commitov a prípadné neoverené body.

## Rozdelenie práce a commitov

**Astra** riadi poradie, kontroluje diff aj testy a ako jediná zapisuje do plánu a vytvára commity. **Terra** rieši logiku platieb, súčty a prepojenie obrazoviek. **Luna** rieši menšie zmeny rozloženia, testy a mobilné kontroly. V jednom čase má každý otvorený súbor jediného autora. Ak subagenti nie sú dostupní, Astra prevezme ich úlohy a zapíše to do denníka.

| Krok | Implementácia | Nezávislé overenie | Predmet samostatného commitu |
| --- | --- | --- | --- |
| Príprava | Astra, podklady od Terry a Luny | Astra | `docs: plan payment actions and monthly category totals` |
| 1 | Luna | Astra | `fix: right-align the entry time` |
| 2 | Luna | Astra | `style: separate entry date and time with a vertical divider` |
| 3 | Terra | Luna pripraví testy, Astra skontroluje účtovanie | `feat: separate payment editing from quick confirmation` |
| 4 | Terra | Luna pripraví testy, Astra porovná súčty a navigáciu | `feat: add monthly spending totals by category` |

Príprava obsahuje iba tento dokument. Každý zo štyroch ďalších commitov obsahuje presne jeden krok vrátane jeho testov, dotknutej dokumentácie a záznamu o overení. Kroky 1 a 2 zostávajú samostatné, aj keď menia rovnaký súbor.

## Kontrolné body

### 1. Zarovnanie času

- [x] **Čas je zarovnaný doprava v novom výdavku aj príjme.**

V `src/components/ExpenseForm.tsx` a `src/entry.css` odlíš časové pole v `.entry-details .date-time-row`. Ikonu hodín aj hodnotu času zarovnaj spolu k pravému vnútornému okraju. Dátum s kalendárom ostáva vľavo. Obidve polia používajú prvok `time`, preto selektor obmedz na časové pole. Oddeľovač patrí až do kroku 2.

**Overenie.** Pri hodnotách `31. 12. 2026` a `23:59` skontroluj v prehliadači polohu aj čitateľnosť. Otvor natívne výbery, zmeň hodnoty, presuň fokus a ulož záznam. V `src/test/ExpenseForm.test.tsx` over hodnoty a názvy polí Dátum a Čas. Pri editácii a plánovaní zachovaj pôvodné ovládanie.

### 2. Zvislá čiara medzi dátumom a časom

- [x] **Ľavý okraj časového poľa oddeľuje dátum od času.**

V `src/entry.css` použi na časovom poli jemnú zvislú čiaru, napríklad `border-inline-start: 1px solid var(--line)`. Zachovaj odstup od obsahu, pravé zarovnanie z kroku 1 a viditeľný fokus. Použi farbu aktuálnej témy. V dialógoch s poľami pod sebou sa zvislá čiara nezobrazí.

**Overenie.** Skontroluj obe témy aj krátku výšku s klávesnicou. Čiara musí byť viditeľná medzi poľami bez prekrytia textu či ikon. Obe polia sa dajú samostatne otvoriť a majú dotykovú plochu aspoň 44 × 44 px. Rozloženie over vizuálne v produkčnom zostavení.

### 3. Úprava a rýchle potvrdenie platby v Prehľade

- [x] **Čakajúci výdavok má dve nezávislé ikonové tlačidlá, ceruzku a fajku.**

V časti **Čakajú na potvrdenie** nahraď súčasné tlačidlo **Potvrdiť** dvoma samostatnými tlačidlami. Každé má vlastnú akciu, `type="button"`, cieľ aspoň 44 × 44 px a slovenský prístupný názov s názvom platby a termínom. Ikony skry pred čítačkou cez `aria-hidden`.

| Akcia | Čo sa stane | Kedy vznikne záznam |
| --- | --- | --- |
| Ceruzka · Upraviť úhradu | Otvorí detail s predvyplnenou sumou a dátumom. Používateľ môže upraviť tento termín. Zrušenie, Escape a zatvorenie ponechajú údaje bez zmeny. | Až po stlačení **Potvrdiť úhradu** v detaile. |
| Fajka · Potvrdiť úhradu | Jedným ťuknutím zaúčtuje zobrazenú sumu konkrétneho termínu s dátumom splatnosti. | Ihneď, presne raz, bez otvárania dialógu. |

**Návrh pre premenlivé faktúry.** Pri prvej úhrade cez ceruzku predvoľ **Celá faktúra**. Aj nižšia konečná suma uzavrie daný termín. Pre skutočnú splátku ponúkni výslovnú voľbu **Čiastočná úhrada** so zobrazením zostatku. Zachovaj existujúci detail cez koliesko dňa, doplatky, preskočenie, obnovenie a vrátenie potvrdenia. Príjmy si zachovajú **Prijať**. Budúce termíny a šablóna zostanú nezmenené.

**Technické súvislosti.** Začni v `src/components/PaymentSchedule.tsx` pri `PaymentSchedule` a `PaymentSheet`. Skontroluj `PaymentRow.tsx`, `OverviewScreen.tsx`, `src/App.tsx`, `src/templates.ts` a `src/planValidation.ts`. Obe akcie majú používať rovnakú validáciu a cestu uloženia. Pri prvej celej faktúre ulož skutočné centy do `amountCents` aj `plannedCents` daného termínu. Pri čiastočnej úhrade zachovaj pôvodnú cenu a pri doplatkoch rovnaké `plannedCents` pre všetky platby s rovnakým `templateId` a `dueDate`. Zachovaj poznámku, kategóriu, pôvodný termín a skutočný dátum úhrady v `date`.

Ak riadok združuje viac termínov, pri akciách zobraz deň a sumu cieľového termínu. Prednostne vyber rozplatený, inak prvý otvorený termín. Ostatné dni zostanú dostupné cez kolieska. Fajka uhradí iba zostatok vybraného termínu. Ošetri rýchle dvojité ťuknutie aj pri presune na ďalší termín. Zlyhanie zápisu musí byť viditeľné a zachovať pôvodný stav.

Do tohto commitu zahrň úpravu návodu `docs/sablony-a-prijmy.md`. Ukáž, kedy použiť fajku, kedy ceruzku a ako zadať skutočnú čiastočnú úhradu.

**Overenie v `src/test/App.test.tsx`, `templates.test.ts` a `importExport.test.ts`.** Prispôsob existujúci scenár hypotéky z variantu 3 novým akciám. Over aj opätovné načítanie a export s následným importom.

| Vstup | Očakávaný výsledok |
| --- | --- |
| Hypotéka 600,00 € alebo životné poistenie s pevnou sumou, fajka | Jedna úhrada vo výške termínu. Pri hypotéke 60 000 centov. Ďalší mesiac zostáva nezmenený. |
| Telefón a internet 55,00 €, ceruzka, konečná cena 54,87 € alebo 55,16 € | Po potvrdení vznikne jedna úhrada za 5 487 alebo 5 516 centov. Zostatok je nula a ďalší mesiac sa ponúkne 55,00 €. |
| Zrušená úprava, nulová suma, neplatný dátum alebo chyba úložiska | Bez vytvorenia úhrady a bez zmeny šablóny. |
| Čiastočná úhrada 35 € zo 40 € v decembri | Ostane 5 €. Pri úhrade zvyšku v januári sa do januárových výdavkov započíta 5 €. |
| Viac týždenných termínov, dvojité ťuknutie, preskočený alebo uzavretý deň | Žiadna duplicitná ani hromadná úhrada. Preskočený deň možno obnoviť. |

### 4. Piata karta Kategórie

- [x] **Karta Kategórie zobrazí všetky výdavkové kategórie a sumy za vybraný mesiac.**

Navrhované poradie spodnej navigácie je **+ · Prehľad · Kategórie · Šablóny · Dáta**. Nová karta výslovne rozširuje doterajšie štyri karty. Po otvorení aplikácie zostáva predvolený nový výdavok. Tlačidlo **+**, prepínač témy a bezpečné zóny zostávajú dostupné. Kategórie slúžia na prezeranie mesačných súm bez filtrovania Prehľadu.

- V `src/App.tsx` doplň kartu a v `src/styles.css` päť miest v jednom riadku. Vytvor `src/components/CategoriesScreen.tsx`. Zdieľaj prepínanie mesiacov z `MonthHeader.tsx`, vrátane šípok a vodorovného gesta. Začni aktuálnym lokálnym mesiacom a podpor prechod cez hranicu roka.
- Zobraz **Spolu za mesiac** a všetkých 10 položiek v poradí `CATEGORIES` z `src/domain.ts`. Každý riadok má emoji, slovenský názov a sumu vpravo. Zachovaj aj kategórie s `0,00 €` a prázdny mesiac.
- V `src/overview.ts` priprav čistý výpočet v celých centoch. Zdieľaj pravidlá s `monthOverview`. Rozhoduje `record.date` a skutočná suma `amountCents`. Každý zaúčtovaný výdavok vrátane doplatku sa započíta raz. Príjmy, samotné šablóny a neuhradené alebo preskočené termíny nič nepridávajú. Výsledok odvoď z aktuálnych záznamov bez ďalšieho kľúča úložiska.
- V tomto commite aktualizuj údaj o počte kariet v `README.md` a `AGENTS.md`. V návode vysvetli prepínanie mesiacov a započítanie doplatkov.

**Overenie.** V nových testoch súčtov a obrazovky, v `src/test/App.test.tsx` a podľa vzoru `OverviewScreen.test.tsx` over nasledujúce prípady.

| Príklad | Očakávaný výsledok |
| --- | --- |
| Dva rovnaké výdavky Auto po 10 € s rôznymi UUID, Domácnosť 3,45 €, výplata 1 800 € | Auto 20,00 €, Domácnosť 3,45 €, ďalších osem kategórií 0,00 €. Spolu 23,45 €. |
| Doplatok decembrového termínu zaplatený v januári | Suma doplatku patrí do januára podľa dátumu úhrady. |
| Zmena kategórie, oprava sumy, vymazanie, vrátenie platby alebo import | Súčet riadkov za rovnaký mesiac sa vždy rovná `monthOverview(...).spent` v centoch. |
| Prázdny mesiac, december ↔ január, šípky, gesto a zvislé posúvanie | Vždy desať riadkov. Zvislé posúvanie nemení mesiac. Na šírke 320 px sú všetky karty a sumy čitateľné a ovládateľné. |

## Ako overiť a uzavrieť každý krok

1. Po začatí kroku, po významnej zmene a po overení aktualizuj stav hore a denník dole. Pri prerušení zapíš presné súbory, rozpracovanú časť, posledný príkaz s výsledkom, prípadnú prekážku a ďalšiu konkrétnu akciu. Nedokončený krok nechaj nezaškrtnutý a zachovaj jeho diff.
2. Spusti cielené testy a pred commitom `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` a `git diff --check`. Ak chýbajú závislosti, použi `npm ci`. Projekt používa npm a Node.js 22.13 alebo novší. Pri páde procesu Vitestu zaznamenaj chybu a zopakuj sadu cez `npm test -- --maxWorkers=1`.
3. Zostavenie z `dist` otvor napríklad cez `npm exec vite preview -- --host 127.0.0.1 --port 4173` na `http://127.0.0.1:4173/quickspend/`. Over dotknuté obrazovky v oboch témach pri 320 × 568, 390 × 844 a 390 × 456 px. Skontroluj aktívne pole, disketu, navigáciu, klávesnicu, bezpečné zóny a oznam aktualizácie. Pri záverečnej kontrole over aj offline obnovenie. Odlišuj simuláciu od skúšok nainštalovaných PWA na iOS a Androide, ak sú zariadenia dostupné.
4. Astra skontroluje zmeny i nové súbory, zaškrtne overený krok a do denníka zapíše výsledok a nasledujúcu úlohu. Priprav iba súbory daného kroku vrátane plánu. Skontroluj `git diff --cached` a `git diff --cached --check`. Vytvor jeden lokálny commit s predmetom z tabuľky. Potom over `git status --short --branch` a `git log -1 --oneline`. Hash posledného commitu vždy zistíš z Gitu.
5. Zachovaj existujúci formát `QuickSpendExportV1`, atomický import, ochranu nečitateľných dát, lokálne úložisko, slovenčinu, EUR, verziu `0.0.1`, denné skratky, disketu a fungovanie bez URL routovania. Súbor `zadanie.md` nechaj bez zmien. Bez pushu, nasadenia a zlúčenia do `main`.

## Denník pokračovania

| Dátum a krok | Súbory a vykonaná práca | Overenie a prípadná prekážka | Ďalšia konkrétna úloha |
| --- | --- | --- | --- |
| 26. 12. 2026 · Príprava | Astra založila vetvu z `main` na `1c98015`. Terra preverila spracovanie platieb, Luna testovacie scenáre a obnovu po `/clear`. Jediná zmena je tento plán. | Lint, kontrola typov a build prešli. V sandboxe paralelný Vitest opakovane zlyhal pri rôznych súboroch. V sandboxe s jedným procesom aj mimo sandboxu cez bežné `npm test` na Node.js 22.16 prešlo 87 testov v 12 súboroch. Build už hlási upozornenie `inlineDynamicImports`. | Po zadaní implementácie otvoriť krok 1 a skontrolovať časové pole v novom zázname. |
| 26. 12. 2026 · 1 | Luna upravuje `ExpenseForm.tsx`, `entry.css` a `ExpenseForm.test.tsx` pre nový výdavok aj príjem. | Astra overila čistú vetvu od `252ac52` a spoločný selektor oboch hodnôt `time`. | Skontrolovať diff, testy a zobrazenie dátumu a času v produkčnom zostavení. |
| 26. 12. 2026 · 1 | `ExpenseForm.tsx` označuje čas cez `.time-field`, `entry.css` zarovnáva čas s ikonou a `ExpenseForm.test.tsx` overuje polia v oboch režimoch. | 8 cielených a 89 všetkých testov, lint, typy, build aj `git diff --check` prešli. Náhľad beží na porte 4173 mimo sandboxu. | Overiť nový záznam v mobilnej simulácii a vytvoriť commit kroku 1. |
| 26. 12. 2026 · 1 hotovo | Luna pridala samostatný selektor času a testy pre výdavok aj príjem. Astra skontrolovala diff a produkčný náhľad. | 89 testov a všetky kontroly prešli. Chromium v oboch témach pri 320 × 568, 390 × 844 aj 390 × 456 px zobrazilo dátum vľavo a čas vpravo. Overené vyvolanie natívnych výberov, fokus, uloženie 31. 12. 2026 o 23:59 a nezmenený dialóg úpravy. Mobilné zariadenia sú simulované. | Krok 2 pridá zvislú čiaru na ľavý okraj `.time-field` iba v `.entry-details`. |
| 26. 12. 2026 · 2 | Luna pridáva zvislú čiaru v `src/entry.css`. | Krok 1 je v `348e91e`, pracovný strom bol po commite čistý. | Overiť v produkčnom zostavení farbu, odstup, fokus a veľkosť oboch polí. |
| 26. 12. 2026 · 2 | V `src/entry.css` má `.time-field` v novom zázname zvislý okraj `var(--line)` a vnútorný odstup 6 px. | 8 cielených testov `ExpenseForm` prešlo. | Skontrolovať všetky testy a zobrazenie čiary pri troch rozmeroch v oboch témach. |
| 26. 12. 2026 · 2 | `src/entry.css` je pripravené. Lint a typy prešli. | Vitest na Node.js 22 pri štarte pracovníkov hlásil `SIGSEGV` a prechodné syntaktické chyby v rôznych závislostiach aj s `--maxWorkers=1`. Kontrola súborov na disku chybu nezopakovala. | Zopakovať `npm test -- --maxWorkers=1` na Node.js 24, build a mobilnú kontrolu. |
| 26. 12. 2026 · 2 hotovo | Astra skontrolovala `src/entry.css` a vzhľad produkčného zostavenia v Chromium. | Na Node.js 24.22 prešlo všetkých 89 testov s jedným procesom aj paralelne, build a `git diff --check` prešli. Pri všetkých troch rozmeroch v oboch témach je čiara čitateľná, polia majú viditeľný fokus a aspoň 44 × 44 px. V úprave čiara chýba podľa plánu. | Krok 3 začne v `PaymentSchedule.tsx` a `templates.ts` oddelením úpravy a rýchleho potvrdenia úhrady. |
| 26. 12. 2026 · 3 | Terra upravuje `PaymentSchedule.tsx`, `OverviewScreen.tsx`, `App.tsx`, `templates.ts` a štýly. Luna pripravuje testy platieb. Astra aktualizuje `docs/sablony-a-prijmy.md`. | Krok 2 je v `828388b`. `occurrences` už preberá cenu z prvej platby, `resolveLinks` overuje zhodu plánovaných súm. | Overiť `confirmPayment` v režimoch `full` a `partial`, dvojité ťuknutie, chybu zápisu, import a mobilné zobrazenie. |
| 26. 12. 2026 · 3 | `templates.ts` rozlišuje celú faktúru, čiastočnú úhradu a doplatky. Pribudli testy v `templates.test.ts` a `importExport.test.ts` aj príklady v návode. | `npm test -- src/test/templates.test.ts src/test/importExport.test.ts` prešlo 21 z 21. Obidve konečné ceny uzavrú termín a rôzne plánované sumy toho istého termínu odmietne import. | Dokončiť tlačidlá a detail platby, overiť scenáre v `App.test.tsx` a mobilnom prehliadači. |
| 26. 12. 2026 · 3 | Prehľad a `PaymentSchedule` zobrazujú dve akcie s termínom. `App.tsx` ukladá oba režimy cez `confirmPayment`. Štýly upravuje `planning.css`, scenáre pokrýva `App.test.tsx`. | V Chromium pri všetkých troch rozmeroch v oboch témach prešli úhrada 54,87 €, čiastočná úhrada 35 €, dvojité ťuknutie na zvyšných 5 €, hypotéka, opätovné načítanie, export a import do prázdneho úložiska. | Spustiť záverečné testy, skontrolovať diff a uložiť krok 3. |
| 26. 12. 2026 · 3 hotovo | Terra dokončila účtovanie a ovládanie, Luna doplnila testy a Astra overila správanie a aktualizovala návod. Ochrana pred druhým ťuknutím trvá 450 ms po úspešnej fajke. | Prešlo 40 cielených a 97 všetkých testov, lint, typy, produkčný build aj `git diff --check`. Overené aj zrušenie, Escape, chyby zápisu, preskočenie, obnovenie, vrátenie potvrdenia a prijatie výplaty. | Krok 4 začne výpočtom mesačných súm v `overview.ts`, kartou Kategórie a navigáciou s piatimi položkami. |
| 26. 12. 2026 · 4 | Terra pripravuje `overview.ts`, `CategoriesScreen.tsx`, `MonthHeader.tsx`, `App.tsx` a `styles.css`, Luna testy v `src/test`. Astra aktualizuje `AGENTS.md`, `README.md` a návod. | Po commite `320f665` je pracovný strom čistý. Kontroly pokračujú s Node.js 24. | Porovnať mesačné súčty, overiť navigáciu, gestá, úzke rozloženie a aktualizáciu PWA s offline obnovením. |
| 26. 12. 2026 · 4 | `monthTotals` zdieľa výpočet medzi Prehľadom a Kategóriami. `CategoriesScreen.tsx` používa `MonthHeader.tsx`. Úpravy v `App.tsx`, návode, README a AGENTS dopĺňajú piatu kartu. Nové sú `overview.test.ts` a `CategoriesScreen.test.tsx`, upravený je `App.test.tsx`. | Prešlo 28 cielených testov v štyroch súboroch vrátane úprav, vymazania, importu, duplicitných výdavkov, doplatku a gest. | Overiť `styles.css`, zostaviť `dist`, skontrolovať rozmery navigácie, všetkých desať súm aj obnovenie po aktualizácii. |
| 26. 12. 2026 · 4 | `styles.css` obsahuje päť stĺpcov a upravené rozostupy pre malé zariadenia. | Lint a typy prešli. Pri `npm test` na Node.js 24 padol počas štartu jeden proces Vitestu pre `OverviewScreen.test.tsx` s `SIGSEGV`. Cielený beh tohto súboru prešiel. | Zopakovať `npm test -- --maxWorkers=1` a skontrolovať build v prehliadačoch. |
| 26. 12. 2026 · 4 | Pri posune na koniec zoznamu prepínač témy prekrýval hornú sumu. V `CategoriesScreen.tsx` a `styles.css` zostáva hlavička pri posúvaní pod prepínačom. | 102 testov prešlo s jedným procesom aj pri opakovanom paralelnom behu. Chromium overilo gestá, zhodu súm, aktualizáciu po opätovnom otvorení verzie z kroku 2 a offline načítanie. Playwright WebKit nemá potrebné knižnice. | Zopakovať kontroly po úprave hlavičky a použiť aj lokálny WebKitGTK. |
| 26. 12. 2026 · 4 hotovo | Astra skontrolovala všetky zmeny vrátane nových súborov a výstupu v `dist`. Overila cesty `/quickspend/`, ikony, verziu `0.0.1`, konfiguráciu GitHub Pages a zhodu súm oboch kariet. | Lint, typy, build a `git diff --check` prešli. Po ďalšom `SIGSEGV` pri štarte `domain.test.ts` prešlo 102 zo 102 testov v 14 súboroch cez `--maxWorkers=1` aj cez `npm test`. Build stále upozorňuje na `inlineDynamicImports`. V Chromium prešli obe témy pri všetkých troch rozmeroch, gestá, platby, import, bezpečné zóny a offline obnovenie. WebKitGTK overil rozloženie pri 320 px. Fyzické zariadenia iOS a Android neboli dostupné. | Implementácia je dokončená. Zlúčenie do `main` zostáva používateľovi. |
