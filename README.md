# QuickSpend

QuickSpend je mobilná PWA na rýchle zaznamenávanie osobných výdavkov a príjmov. Funguje bez účtu a všetky údaje zostávajú v `localStorage` daného zariadenia.

## Funkcie

- rýchle zadanie sumy, jednej z desiatich kategórií vrátane D/s, poznámky a času,
- týždenné, mesačné a ročné šablóny s náhľadom súm a samostatným potvrdením každého termínu,
- čiastočné úhrady, doplatky a odkaz na neuhradené platby z predchádzajúceho mesiaca,
- prijaté aj očakávané príjmy, mesačný rozdiel a výhľad po úhradách,
- svetlá a tmavá téma s uložením voľby,
- stále dostupné plávajúce tlačidlo na uloženie,
- mesačný prehľad s oddelenými sumami zaplatených a čakajúcich výdavkov, úpravou a zmazaním,
- transakčný export/import verziovaného JSON,
- offline PWA režim, návod na pridanie na plochu a samostatné ikony pre iOS,
- best-effort ochrana lokálnych dát cez Persistent Storage API,
- automatické zostavenie a nasadenie na GitHub Pages.

## Platby a šablóny

V spodnej lište sú štyri karty **+ (Nový)**, **Prehľad**, **Šablóny** a **Dáta**.
Tlačidlom **+** otvoríš nový výdavok z ktorejkoľvek karty. Ak už vypĺňaš formulár, **+** ťa vráti k sume a zachová rozpracované údaje. Výdavok aj príjem uložíš ikonou diskety vpravo nad spodnou lištou. Zostáva dostupná aj pri otvorenej klávesnici.

V karte **Nový** zaškrtni **Pridať ako šablónu**, keď už platba prebehla. Šablóna začne ponúkať ďalšie termíny po uloženej platbe. Cez **Šablóny → Nová šablóna** môžeš naplánovať aj prvú splátku alebo očakávaný príjem. Zmeny pravidla zachovajú históriu úhrad.

V **Prehľade** prepínaš mesiace šípkami alebo potiahnutím cez mesiac či sumy. Potiahnutie doľava otvorí ďalší mesiac.

**Spolu za mesiac** zahŕňa výdavky podľa dátumu úhrady. **Zostáva zaplatiť** sčíta neuhradené sumy podľa termínov vybraného mesiaca. Po úhrade 35 € zo 40 € ostáva doplatiť 5 €. Pri príjmoch sa do rozdielu započíta skutočne prijatá suma.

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

- Po zvolení kategórie **Iné** zobraziť rozbaľovaciu ponuku s ďalšími kategóriami. Prvých päť možností by tvorili najčastejšie používané kategórie. Ich poradie by si aplikácia pamätala lokálne v zariadení.
