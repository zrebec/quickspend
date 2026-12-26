# QuickSpend

QuickSpend je mobilná PWA na rýchle zaznamenávanie osobných výdavkov a príjmov. Funguje bez účtu a všetky údaje zostávajú v `localStorage` daného zariadenia.

## Funkcie

- rýchle zadanie sumy, jednej z desiatich kategórií vrátane ❤️ Fetiš, poznámky a času,
- týždenné, mesačné a ročné šablóny s náhľadom súm a samostatným potvrdením každého termínu,
- čiastočné úhrady, doplatky a odkaz na neuhradené platby z predchádzajúceho mesiaca,
- prijaté aj očakávané príjmy, mesačný rozdiel a výhľad po úhradách,
- svetlá a tmavá téma podľa systému alebo vlastného výberu,
- stále dostupné plávajúce tlačidlo na uloženie,
- mesačný prehľad s oddelenými sumami zaplatených a čakajúcich výdavkov, úpravou a zmazaním,
- mesačné súčty výdavkov vo všetkých desiatich kategóriách,
- transakčný export/import verziovaného JSON,
- offline PWA režim, návod na pridanie na plochu a samostatné ikony pre iOS,
- best-effort ochrana lokálnych dát cez Persistent Storage API,
- automatické zostavenie a nasadenie na GitHub Pages.

## Nový záznam

V spodnej lište je päť kariet **+ (Nový)**, **Prehľad**, **Kategórie**, **Šablóny** a **Dáta**.
Tlačidlom **+** otvoríš nový výdavok z ktorejkoľvek karty. Ak už vypĺňaš formulár, **+** ťa vráti k sume a zachová rozpracované údaje.

Začni sumou v eurách. Môžeš použiť čiarku aj bodku a najviac dve desatinné miesta. **Ďalej** presunie kurzor zo sumy do poznámky. Počítadlo pri poznámke má limit 64. Niektoré emoji zaberú viac ako jedno miesto. Výdavok aj príjem uložíš tlačidlom s disketou nad spodnou lištou. Pri veľmi malej výške nájdeš disketu vedľa sumy. Uloženie otvorí **Prehľad**.

### Skratky kategórií

- **Potraviny** sú vždy prvé a pri novom výdavku už vybrané.
- Na druhom mieste je najčastejšia ďalšia kategória za posledných 90 kalendárnych dní vrátane dneška. Bez histórie tu nájdeš **Stravovanie**.
- Cez **Pripnúť** obsadíš tretie miesto a zároveň vyberieš kategóriu pre tento výdavok. Ak pripneš druhú skratku, nahradí ju ďalšia v poradí.
- Cez **Viac** vyberieš inú kategóriu iba pre tento výdavok. Jej celý názov uvidíš pri nadpise **Kategória**. Cez **Viac → Spravovať pripnutie** zmeníš alebo odstrániš pripnutie a aktuálny výber ti zostane.

Poradie sa prepočíta pri prvom otvorení v daný deň. Uloženie, úprava, vymazanie ani import ho počas dňa nezmenia. Po návrate cez polnoc zostanú skratky rozpracovaného záznamu na mieste. Počítajú sa skutočné výdavky vrátane potvrdených úhrad zo šablón. Pri príjme sú všetky tri kategórie dostupné priamo.

### Farebná téma

QuickSpend sleduje systémovú tému aj počas písania. Tlačidlom mesiaca alebo slnka na každej karte prepneš medzi svetlou témou Baby Pink a tmavou Xbox Green. Na automatické prepínanie sa vrátiš cez **Dáta → Farebná téma → Podľa systému**.

Finančné údaje sú v `quickspend:data:v1`. Zariadenie si osobitne pamätá dátum a identifikátory skratiek v `quickspend:shortcuts:v1` a ručne zvolenú tému v `quickspend:theme`. Tieto nastavenia sa do JSON zálohy nezahŕňajú.

## Platby a šablóny

Na karte **Nový** zapni **Pridať ako šablónu**, keď už platba prebehla. Šablóna začne ponúkať ďalšie termíny po uloženej platbe. Cez **Šablóny → Nová šablóna** môžeš naplánovať aj prvú splátku alebo očakávaný príjem. Zmeny pravidla zachovajú históriu úhrad.

V **Prehľade** fajkou hneď zaúčtuješ výdavok v deň splatnosti. Cez ceruzku môžeš zmeniť sumu alebo dátum. Pri prvej platbe ponechaj **Celá faktúra**, ak zadávaš konečnú cenu. Keď budeš ešte doplácať, vyber **Čiastočná úhrada**.

**Spolu za mesiac** zahŕňa výdavky podľa dátumu úhrady. **Zostáva zaplatiť** sčíta neuhradené sumy podľa termínov vybraného mesiaca. Po úhrade 35 € zo 40 € ostáva doplatiť 5 €. Pri príjmoch sa do rozdielu započíta skutočne prijatá suma.

## Mesačné výdavky podľa kategórie

Karta **Kategórie** ukazuje, koľko si v danom mesiaci minul v každej kategórii. Nájdeš tu aj kategórie s nulovou sumou. Doplatok za december uhradený v januári sa započíta do januára.

V **Prehľade** aj v **Kategóriách** prepínaš mesiace šípkami alebo potiahnutím cez názov mesiaca či sumu. Potiahnutie doľava otvorí ďalší mesiac, doprava predchádzajúci.

Podrobnosti a príklady nájdeš v [návode na šablóny a príjmy](docs/sablony-a-prijmy.md).

## Aktualizácie na mobile

QuickSpend kontroluje dostupnosť novej verzie pri spustení, pri návrate do popredia a po obnovení pripojenia. Ak sa zobrazí ponuka aktualizácie, najprv ulož rozpracovaný záznam. Tlačidlom **Aktualizovať** načítaš novú verziu hneď.

Ak ponuku zavrieš, už stiahnutá aktualizácia sa aktivuje po úplnom zatvorení všetkých okien a kariet QuickSpend. Pri ďalšom otvorení sa spustí nová verzia. Samotné prepnutie do inej aplikácie nemusí stačiť.

## Lokálny vývoj

Vyžaduje Node.js 22.13 alebo novší a npm.

```bash
npm ci
npm run dev
```

Pred odoslaním zmeny spusti nasledujúce kontroly.

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Produkčný build používa base path `/quickspend/`. GitHub Pages musí mať v **Settings → Pages → Build and deployment** zvolený zdroj **GitHub Actions**.

[Predloha ikony](docs/artwork/README.md) má varianty v `public/icons/`. Cesty k ikonám v HTML začínajú lomkou. Vite k nim pri vývoji aj zostavení pridá `/quickspend/`.

## JSON import

Záloha zachováva formát `QuickSpendExportV1`, menu EUR a pole `records`. Voliteľné pole `templates` nesie aj históriu pravidiel a preskočené termíny. Potvrdené platby majú väzbu na šablónu `templateId`, pôvodný termín `dueDate` a plánovanú sumu v centoch `plannedCents`. Staršie exporty bez šablón aj pôvodné mesačné šablóny sa načítajú automaticky.

Pri ručnom dopĺňaní záznamov možno vynechať `id`, `createdAt` a `updatedAt`. Suma `amount` v eurách môže byť JSON číslo alebo reťazec s bodkou či čiarkou. Kategória určuje typ záznamu.

| Typ | Povolené kategórie |
|---|---|
| Výdavok | `dining`, `household`, `groceries`, `health`, `car`, `pets`, `entertainment`, `recurring`, `ds`, `other` |
| Príjem | `salary`, `sideIncome`, `otherIncome` |

Import overí celý súbor. Záznamy páruje podľa UUID, potom podľa sumy, kategórie, dátumu a času. Pri konflikte vyhráva importovaný záznam. Pri chybe alebo nejednoznačnej zhode sa nič nezapíše.

## Nápady do budúcnosti

- V ponuke **Viac** uprednostniť päť najčastejšie používaných kategórií a ich poradie si pamätať lokálne v zariadení.
