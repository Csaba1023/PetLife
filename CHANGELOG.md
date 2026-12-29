# Változásnapló – Petavira

Minden kiadás a `main` ágra kerül, és a Cloudflare automatikusan élesíti. A verziószám a `sw.js` `V` értéke (`petlife-vNN`), ugyanez az `index.html`-ben az `app.js?v=` paraméter.
A szerveroldali változások (Supabase Edge Functionök, SQL) nem ebben a tárolóban vannak; itt csak a dátumukkal szerepelnek.
A funkcióbővítéseket a nyilvános indulásig csak összefoglalóan soroljuk fel.

## 2026. december

### Kihagyható ajánlások (2026. dec. 29.)
- **12-29 – v116:** a nem kötelező ajánlásoknál „Nem kell” gomb (Főoldal, Életút, Oltások): az ajánlás kikerül a teendők közül, az Életútban „Kihagyva” jelöléssel megmarad, és visszaállítható. Évente ismétlődőnél csak az adott alkalom marad ki. A jogszabályban előírt teendők nem hagyhatók ki. Az állatorvosi összesítőben a kihagyott oltás is látszik. Az emlékeztető űrlapja kiírja, hogy az értesítés este 7-kor jön. Tesztelői javaslat.

### Eleségkészlet literben (2026. dec. 28.)
- **12-28 – v115:** a készletnél liter és ml is választható (pl. haltáp), a napi adag ml-ben, tizeddel is; grammra nem számoljuk át. Halaknál ez az alapértelmezett. Javítva: a darabos készlet napi adagja az átadó lapon és az állatorvosi kérdőívben tévesen grammként jelent meg. Tesztelői javaslat.

### Napi értesítés ajánlása, költség a kezeléseknél (2026. dec. 27.)
- **12-27 – v114:** a Főoldalon egy kártya felajánlja a napi (este 7 órai) értesítést; „Most nem” után 14 napig, a második után többé nem jelenik meg. Költség megadható a parazita elleni kezeléseknél és a kipipált mérföldköveknél is. Rejtett összegeknél az Életútban is van „Összegek mutatása” gomb.

### Költség az Életút-eseménynél, elrejthető összegek (2026. dec. 27.)
- **12-27 – v113:** az Életút eseményeinél (új és korábbi) költség is megadható; magától bekerül a Költségekbe, és a két helyen ugyanaz az összeg látszik. A Költségekben az összegek elrejthetők (csak ezen az eszközön). Érthetőbb üzenet sikertelen belépésnél. Adatkezelési tájékoztató: az appon belüli rövid változat kiegészült az Android-app ellenőrzésével és a nem kötelező azonosítókkal; a mentett adatok pontosabb felsorolása. Részben tesztelői javaslat.

### Tanácsadó: a kérdés újra szerkeszthető (2026. dec. 25.)
- **12-25 – v112:** a saját kérdés alatt „Szerkesztés” gomb: a szöveget visszateszi a mezőbe, az újraküldés új kérdésnek számít, a korábbi beszélgetés nem változik. A kérdésmezőnél rövid tipp: egyszerre egy témát érdemes kérdezni. Adatkezelési tájékoztató: a térképes kereséseknél a menhelyek és az állatbarát helyek is szerepelnek, és a kutyabarathelyek.hu is meg van nevezve. Tesztelői javaslat.

### Beírt értékek ellenőrzése (2026. dec. 23.)
- **12-23 – v111:** a szokatlan értékekre rákérdezünk, az irreálisakat nem engedjük menteni. Súly és életkor fajonként (felvételnél, a profilban és az Egészség lapon), továbbá testhossz, vízértékek és napi tápadag. Nagy eltérésnél az előző méréshez is viszonyítunk. A korábban mentett adatok megmaradnak; irreális súlyból nem számolunk napi adagot.

### Mindig látható „Új esemény” gomb (2026. dec. 23.)
- **12-23 – v110:** az Életút lapon az „Új esemény” gomb görgetés közben is látszik, a „Kérdezz” gombbal egy magasságban. Tesztelői javaslat.

### Megbízhatóbb szállás- és üzletkeresés (2026. dec. 22.)
- **12-22 – v109:** kutyánál a szállás és az üzlet gombja a Google Térkép helyett a kutyabarathelyek.hu gyűjteményét nyitja meg, mert a Térkép sok olyan helyet is mutatott, ahová nem biztos, hogy bevihető a kutya. A bevásárlóközpont-gomb ugyanezért kikerült. Macskánál új figyelmeztetés: sok szállás csak kutyát fogad.

### Állatbarát helyek országszerte (2026. dec. 22.)
- **12-22 – v108:** a kutyabarát kávézó, étterem, szállás és kutyafuttató mellé új Térkép-gombok: üzlet, bevásárlóközpont, strand; macskánál macskakávézó és macskabarát szállás. Település nélkül az egész országban keres, megadott településnél az „Országszerte keressen” kapcsolóval. Új „Állatbarát helyek” kártya a Főoldalon, saját képernyővel; a gombok az Állatorvosok és az Utazás oldalon is ott vannak. Saját helylista nincs, a helyeket nem ellenőrizzük (figyelmeztetés). Tesztelői javaslat.

### Tápkészlet darabban (2026. dec. 19.)
- **12-19 – v107:** a tápkészlet-figyelőnél („Zsák rögzítése”) a kiszerelés és a napi adag darabban (db) is megadható – rovareleséghez (pl. 50 db tücsök, napi 5 db). A kiírások, az értesítés, a költségnapló megjegyzése és a Tanácsadó is darabbal számol; a régi zsákok grammban maradnak. Tesztelői javaslat.

### Halak és növények (2026. dec. 19.)
- **12-19 – v106:** a halfajlapon új „Növények” sor ott, ahol a forrás kimondja: az aranyhal és a koi megeszi, a csókos gurámi csipkedi, a zebrasávos sügér kitúrja a növényeket (strapabíró növény-javaslattal); a kongólazacnál, mollinál, vitorlás fogaspontynál és szivárványsügérnél növényes akvárium ajánlott. Közös akváriumban a növényevő vagy túró társra figyelmeztetés jelenik meg. A Tanácsadó is megkapja. Források: PetMD, Seriously Fish. Tesztelői kérdés.

### Tudtad?, állatbarát helyek, 4 hetes emlékeztető (2026. dec. 18.)
- **12-18 – v105:** a kanári Tartás oldalán „Tudtad?” kártya a név eredetéről (Kanári-szigetek, latin Canaria; a kutyás magyarázat bizonytalanságával együtt; forrás: Etymonline); ugyanez a Tanácsadó útmutató-sorai közé is bekerül. Kutyánál „Állatbarát helyek” Térkép-gombok (kutyabarát kávézó, étterem, szállás, kutyafuttató) az Állatorvosok és az Utazás oldalon; saját lista nincs, a helyeket nem ellenőrizzük. A saját emlékeztetőknél „4 hetente” gyakoriság. Tesztelői javaslat.

### Szakállas agáma: források (2026. dec. 14.)
- **12-14 – v104:** az agámánál a ReptiFiles és a Merck kikerül a forrásokból (tesztelői javaslat); a szöveg az RSPCA-hoz igazítva: UV-index a sütkérezőhelyen kb. 3–5; fiatal kétszer, növendék és felnőtt naponta egyszer etetve, felnőttnél kb. 40% élő eleség és 60% zöld; az ürüléket azonnal, a terráriumot havonta tisztítsd.

### Saját azonosítókód, külön T5 és T8 UVB-cső (2026. dec. 14.)
- **12-14 – v103:** új, nem kötelező „Saját azonosítókód” mező az azonosítók között (betű, szám, / és -, legfeljebb 20 karakter, pl. tenyésztői jelölés); a fiókmentésbe kerül, a Tanácsadóhoz nem. Az állatorvosi kérdőív UVB-kérdésében a T5 (nagy teljesítményű) és a T8 fénycső külön választható (a régi összevont érték üresre áll). Agáma: a sütkérezőhely 38–42 °C-a a felület hőmérséklete, infrahőmérővel mérve; az UVB-útmutatóban a T8 és a T5 HO különbsége. Adatkezelési tájékoztató: saját azonosítókód, Supabase Pte. Ltd.; hatály: 2026. dec. 14. Tesztelői javaslat alapján.

### Adatkezelési tájékoztató frissítése (2026. dec. 13.)
- **12-13 – v102:** az adatkezelési tájékoztató kiegészül: a nem kötelező azonosítók (mikrochip-, útlevél-, oltásikönyv-szám) a fiókmentésben; az Android-app ellenőrzése (Google Play Integrity) mint adatkezelés és adatfeldolgozó; nem kérünk helyadatot, kamerát, mikrofont; a Google Térkép-keresés; új „A tájékoztató változásai” pont, hatály: 2026. dec. 13.

### Szakállas agáma: pontosabb hőmérséklet, vitamin, UVB, aljzat (2026. dec. 13.)
- **12-13 – v101:** a szakállas agáma célértékei az RSPCA szerint: sütkérezőhely 38–42 °C (eddig a felület 40–46 °C), hűvös oldal 22–26 °C (eddig 22–29 °C); ha nem napozik, ellenőrizni, nem túl meleg-e. Az élő eleség kalcium- és multivitaminporral (a gyártó utasítása szerint, állatorvossal egyeztetve). UVB: nagy teljesítményű fénycső, nem kompakt izzó, a terrárium hosszának legfeljebb a feléig; a termékajánlóból kikerültek az agámánál a kompakt UV-lámpás tételek, az aljzatokhoz bekerült az Arcadia EarthMix Arid. Tesztelői javaslat.

### Kérdőív fajcsoportonként, agáma felnőttméret, Malawi-sügérek (2026. dec. 10.)
- **12-10 – v100:** az állatorvosi kérdőív fajcsoportonként kiegészül a tartási körülményekkel (kutya, macska, görény; nyúl és rágcsálók; madarak; hüllők – terrárium, hő, UVB, aljzat, vedlés, tojás, származás –; vízi teknős; kétéltűek; akvárium; terráriumi gerinctelenek). Csak listaérték, szám vagy dátum; a terrárium- és víznaplóból előtöltve; a válaszok továbbra is csak az eszközön maradnak. A szakállas agáma profilján tájékoztató a felnőttkori méretről (forrás: Chewy), figyelmeztetés nélkül. Három új Malawi-tavi sügér fajlappal: arany sügér, demasoni, zebra sügér (Seriously Fish). Tesztelői javaslat.

### Egészségkártya és állatorvosi kérdőív (2026. dec. 9.)
- **12-09 – v99:** az Állatorvosi összesítő (PDF) nem kötelező azonosítókat kap (mikrochipszám, útlevélszám, oltási könyv száma – formátum-ellenőrzéssel, a profilban megmaradnak, választható, hogy rákerüljenek-e), és egy alap állatorvosi kérdőívet minden fajnak (honnan és mióta van, étrend, kiegészítők, korábbi betegség, tüneti ellenőrzőlista; az app adataiból előtöltve). A kérdőív válaszai csak az eszközön maradnak (fiókmentésbe, felhőbe, Tanácsadóhoz nem kerülnek). Felirat: tájékoztató összesítő, nem helyettesíti az oltási könyvet és a kisállatútlevelet. Tesztelői javaslat.

### A Tanácsadó látja a tápkészletet (2026. dec. 9.)
- **12-09 – v98:** ha az állatnál fut a készletfigyelés, a Tanácsadó egy sorban megkapja: a zsák neve és kiszerelése, a napi adag, a kibontás napja és hogy az app becslése szerint kb. hány napra elég. Ár nem kerül át, csak az aktuálisan kiválasztott állat adata. Felhasználói javaslat.

### Tápkészlet és költségek összekötve (2026. dec. 7.)
- **12-07 – v97:** Új zsáknál nem kötelező ár: megadva a Költségekbe is bekerül („Táp és eleség”), a készlet-kártyán napi költség, az előző zsákoknál ár és napi költség. Fordítva: táp kategóriájú új kiadásnál „Új zsákot bontottam” jelölő – kiszereléssel és napi adaggal elindítja a készletfigyelést. Egy zsák = egy kiadás (hivatkozással), szerkesztéskor szinkronban; a készletfigyelés törlésekor a kiadás megmarad. Felhasználói javaslat.

### Testhossz a súlynaplóban (2026. dec. 7.)
- **12-07 – v96:** hüllőknél és kétéltűeknél a súly mellé nem kötelező testhossz (teknősnél páncélhossz) rögzíthető, fajcsoportonkénti mérési útmutatóval; a Súly fülön külön testhossz-kártya és görbe, a mérések listájában és az állatorvosi összesítőben is látszik. Számszerű kondíció-becslés nincs (nincs megbízható hossz–súly forrás), csak a kettő együttes követését javasoljuk. Tesztelői javaslat.

### Még több akváriumi hal (2026. dec. 7.)
- **12-07 – v95:** 13 új édesvízi faj saját fajlappal (Seriously Fish): kongólazac, lángvörös pontylazac, gyémántlazac, rózsás lazac (H. rosaceus és H. bentosi közös lapja), ötöves díszmárna, kolibrihal, endler guppi, vitorlás fogasponty, kuli-kuli, üvegharcsa, tűzfejű tarkasügér, zebrasávos sügér (agresszív), szivárványsügér; új társítási szabályok (kereszteződő fajok, a sokkal kisebb halakat megevő sügér, agresszív sügér, kolibrihal–aranyhal), keresőszavak (pl. „rozsdalazac”, „foltos gurámi”, „konvikt”). Tesztelői javaslat.

### Agáma-pontosítások (2026. dec. 4.)
- **12-04 – v89:** terrárium-célértékeknél csak alsó határú éjszakai értéknél „éjjel legalább X” (eddig a nappali felső határral együtt jelent meg); agáma: UVB-szöveg a távolság helyett az UV-index mérésére épül (cső típusa, reflektor, rács; Zoo Med, LafeberVet), a hőlámpa-távolság pontosítva, a „Kinek való?” aljzat-mondata árnyaltabb; hüllő-kiegészítők között Arcadia EarthPro. Tesztelői javaslat.

### Letisztultabb szerkezet (2026. dec. 4.)
- **12-04 – v94:** Hosszú útmutató- és tipplisták: az első 3 látszik, a többi „Mutass többet”. Beállítások: Megjelenés (és böngészőben Telepítés) a „Továbbiak” alatt. Tartás és nevelés: a „Kinek való?” kártya kikerült (az állat már megvan), és csak az aktuális életszakasz útmutatója látszik. Semmi nem tűnt el. Tesztelői javaslat.

### Emberibb szövegek (2026. dec. 4.)
- **12-04 – v93:** melegebb, tegező hang a fő képernyőkön (szakaszváltás, üres állapot, profil, állatfelvétel, Gondozás, Életút, tápkészlet, Beállítások, termékek), kevesebb gondolatjel. Változatlan: fajadatok, források, egészségügyi és biztonsági figyelmeztetések, a tájékoztató és a személyesadat-figyelmeztetés, az AI-jelölés, a jogi oldalak. Tesztelői javaslat.

### Több morph egyszerre (2026. dec. 4.)
- **12-04 – v92:** agámánál, leopárdgekkónál, királypitonnál és kukoricasiklónál a fő morph mellé legfeljebb 3 további jelölhető (pl. Hypo + Translucent); az agáma listája bővült (Silkback, Dunner, Zero, Witblits – MorphMarket Morphpedia); a profilon silkback- és translucent-tudnivaló forrással. Csak listaérték menthető, betöltéskor is szűrve. Tesztelői javaslat.

### Beszédesebb csoportnevek (2026. dec. 4.)
- **12-04 – v91:** az állatfelvétel csempéin „Hal” helyett „Akváriumi állat” (hal, garnéla, rák, csiga), „Gerinctelen” helyett „Terráriumi gerinctelen” (pók, skorpió, sáska, csiga); a „Melyik állat illik hozzám?” csoportcímei ugyanígy. A mentett adatok és a fajcsoportok nem változnak. Tesztelői javaslat.

### Gurámik, törpesügérek, algaevők, nano razbórák (2026. dec. 4.)
- **12-04 – v90:** 13 új édesvízi díszhal saját fajlappal (Seriously Fish; az agassizi törpesügér pH-ja Practical Fishkeeping): mézgurámi, gyöngygurámi, paradicsomhal, csókos gurámi (nagyra nő – figyelmeztetéssel), kakadu és agassizi törpesügér, bolíviai pillangósügér, kribensis, otocinclus, algaevő márna (SAE), törpe razbóra, szúnyograzbóra, hengeli razbóra; új társítási szabályok (más sügér, két Apistogramma, hasonló testalkat), keresőszavak (pl. „kékpajzsos”, „bronz”, „kobalt”, „pillangó”, „SAE”). Tesztelői javaslat.

### Új rajhalak (2026. dec. 3.)
- **12-03 – v88:** 12 új édesvízi díszhal saját fajlappal (Seriously Fish): fekete neonhal, izzófényű pontylazac, rézlazac, vörösorrú pontylazac, citromlazac, vörös és fekete fantomlazac, vörösszemű pontylazac, fekete tetra, cseresznyemárna, rózsás díszmárna, gyöngydánió; társítási figyelmeztetések (úszócsipkedés, megevés, megfélemlítés, félénk apró faj nagyobb társ mellett), akváriumméret és létszám. Tesztelői javaslat.

### Jó társak (2026. dec. 3.)
- **12-03 – v87:** a hal- és gerinctelen-fajlapon új „Jó társak” sor a „Kivel nem tartható?” fölött: azok a fajok, amelyekkel nincs ütközés, azonos a víztípus, és a hőmérséklet (≥ 2 °C) és a pH (≥ 0,5) tartománya átfed; halak és gerinctelenek külön, 12 név fölött „+N további”.

### Új csigák és páncélosharcsák (2026. dec. 3.)
- **12-03 – v86:** akváriumi csiga: szellemcsiga (Filopaludina martensi), lávacsiga (Faunus ater), herkules csiga (Brotia herculea); édesvízi díszhal: borsos, panda, Sterba és törpe páncélosharcsa saját fajlappal (Seriously Fish); a régi „Páncélosharcsa” (bronz) megmarad, albínó megjegyzéssel. Tesztelői javaslat.

### Akváriumi gerinctelenek (2026. dec. 3.)
- **12-03 – v85:** új fajok a Hal csoportban: törpegarnéla (Neocaridina, kristálygarnéla, amano), akváriumi rák (kubai kék, floridai kék, mexikói törperák), akváriumi csiga (postakürt, nerita, tornyos, csigaevő) – fajlap, vízértékek, közös akvárium, társítási figyelmeztetések (hal ↔ garnéla, nagy rák, csigaevő), étrend, gondozás, otthon, „Kinek való?”, források, fajképek. Uniós tiltás miatt kimarad: márványrák, vörös mocsári rák, yabby, óriás tekercscsiga, almacsiga. Tesztelői javaslat.

### Vegyes halállomány útmutató (2026. dec. 2.)
- **12-02 – v84:** halaknál a „Vegyes állomány / nem tudom” választásakor útmutató jelenik meg (a fajokat egyenként, ugyanabba az akváriumba); a hal profilján „Halfaj hozzáadása ehhez az akváriumhoz” gomb (kitöltött akváriummal nyitja a felvételt). Tesztelői javaslat.

### Csúszós padló tipp (2026. dec. 2.)
- **12-02 – v83:** kutyáknál a Gondozás → Tartás és nevelés → Otthon listában új tétel: „Csúszós padló” (csúszásgátló szőnyeg, rövid karom, ne rohangáljon csúszós felületen); forrás: Dog Aging Project. Tesztelői tipp.

### Állataim oldal és Profil (2026. dec. 2.)
- **12-02 – v82:** a felső névgomb az új „Állataim” oldalra visz (kártyák: fotó, név, fajta, kor, életszakasz, következő teendő, „Bővebben”); a „Bővebben” a Profil oldalt nyitja (adatlap, emberi év, életszakasz-sáv, szerkesztés, „Ezt az állatot nézem”, Tanácsadó). A Főoldal tetején csak kis fejléc van („Profil ›”). Android vissza gomb: Profil → Állataim → Főoldal. Tesztelői javaslat.

### Összecsukható tájékoztatók (2026. dec. 1.)
- **12-01 – v81:** a képernyők alján lévő tájékoztató doboz összecsukva jelenik meg („Tájékoztató – fontos tudnivalók”), koppintásra nyílik; az „A Petavira nem helyettesíti az állatorvosi vizsgálatot.” mondat továbbra is látható. A helyzethez kötött figyelmeztetések nyitva maradnak. Tesztelői javaslat.

### Üres állapot és telepítés-rész (2026. dec. 1.)
- **12-01 – v80:** állat nélkül az alsó menü fülei (Életút, Tanácsadó, Gondozás, Egészség) nem a kezdőképernyőt ismétlik, hanem jelzik, hogy előbb állatot kell felvenni; a Beállítások „Telepítés” része telepített appban nem jelenik meg. Tesztelői javaslat.

### Visszajelzés gomb – pontosítás (2026. dec. 1.)
- **12-01 – v79:** a gomb felirata „Visszajelzés a Google Playen”, és útmutató: a Play-oldal alján írható a visszajelzés.

### Visszajelzés gomb (2026. dec. 1.)
- **12-01 – v78:** a Beállításokban új „Visszajelzés” rész: értékelés a Google Playen (a zárt teszt alatt csak a fejlesztő látja) és e-mail. A Tanácsadóból is elérhető.

## 2026. november

### Jelszó megjelenítése belépéskor (2026. nov. 27.)
- **11-27 – v77:** a belépésnél és a fióktörlésnél is van „Mutasd / Rejtsd” gomb a jelszómező mellett (eddig csak a regisztrációnál és az új jelszónál). Tesztelői javaslat.

### Play Integrity: indítási okkód (2026. nov. 27.)
- **11-27 – v76:** az Android-app következő változata (1.0.3) jelzi, ha induláskor nem sikerült igazolást kérnie (és mennyi ideig próbálta); ezt a Tanácsadó első kérése egyszer továbbviszi, csak a szerver naplójába (advisor Z12). A böngészős használat nem változik.

### Play Integrity: indításkori igazolás (2026. nov. 24.)
- **11-24 – v75:** az Android-app következő változata induláskor igazolja magát, és ezt a Tanácsadó kérései továbbviszik (szerveroldalon egyelőre csak naplózás, advisor Z10). A böngészős használat nem változik.

### Keresőből kivéve, Play Integrity előkészítés (2026. nov. 23.)
- **11-23 – v74:** az app nem kerül a keresők találatai közé (noindex). A Tanácsadó kérései jelzik, honnan jönnek (app vagy böngésző), és az Android-app következő változatától Play Integrity-igazolást is visznek; szerveroldalon egyelőre csak naplózás (advisor Z9).

### Nyílméregbéka-fajok (2026. nov. 21.)
- **11-21 – v73:** felvételkor választható a festett, a zöld-fekete, a sárgasávos és az arany nyílméregbéka. Mindegyik saját tartási adatokat (társak, terrárium, hőmérséklet, pára), terráriumnapló-céltartományt és fajkártyát kap; az arany nyílméregbékánál hűvösebb (18–24 °C) céltartomány. A régi, faj nélküli profilok az általános útmutatónál maradnak.

### Fajkártya felvételkor (2026. nov. 21.)
- **11-21 – v72:** állatfelvételkor, a faj kiválasztása után megjelenik az összecsukott „A fajról: kinek való?” kártya, mind a 67 fajnál.

### Fajtakártyák – nyúl, hörcsög, tengerimalac, pinty (2026. nov. 21.)
- **11-21 – v71:** 10 nyúlfajta, 5 hörcsögfaj, 9 tengerimalac-szőrtípus és 3 pintyfaj forrásolt kártyája a Tartás oldalon és az állatfelvételnél.

### Halak – közös akvárium, társítás, hímek száma (2026. nov. 21.)
- **11-21 – v70:** felvételkor „Melyik akváriumban van?” választó; a közös akvárium literszáma minden halcsoportnál egyezik. Ha egy akváriumban nem ajánlott társ van (vízigény, úszócsipkedés, ragadozás, agresszió, két harcoshal), figyelmeztetés felvételkor és a főoldalon. Ahol számít (harcoshal, guppi, platti, molli, Malawi-sügér, gurámi, mandarinhal, xifó), megadható a hímek száma. Pontosabb darabszám-kérdés („Hány harcoshal van?”). A halas figyelmeztetések sárgák, és eltűnnek, ha a helyzet rendeződik.

### Halak – akváriumméret, létszám, „Kivel nem tartható?” (2026. nov. 21.)
- **11-21 – v69:** a halfaj adatlapjára „Kivel nem tartható?” lista került (vízigény, úszócsipkedés, ragadozás, agresszió). Ha az akvárium kisebb a fajnak ajánlottnál, vagy kevesebb a hal a csapatminimumnál, figyelmeztetés jelenik meg felvételkor (élőben), a főoldalon és a Tartás oldalon. Csak figyelmeztet, a mentés mindig engedélyezett. A harcoshalnál is.

### Fajtakártyák – minden kutyafajta (2026. nov. 21.)
- **11-21 – v68:** a maradék 70 kutyafajta forrásolt kártyája, így mind a 101 kutyafajtának van leírása. Ahol csak fajtastandard érhető el, „kevés ellenőrzött forrás” jelzés.

### Fajtakártyák – 15 macska- és 30 kutyafajta (2026. nov. 21.)
- **11-21 – v67:** forrásolt fajtaleírás (jelleg, napi ritmus, egyedüllét, élettartam, kezdőknek, gyerek mellé, mire figyelj) a Tartás és nevelés oldalon a fajkártya alatt, a „Még nincs állatom” → Fajtatiszta fülön és állatfelvételkor a fajtaválasztó alatt. Európai rövidszőrűnél a házi macska kártyája; skót lógófülűnél állatjóléti figyelmeztetés; minden kártyán „tájékoztató jellegű” sor. A maradék kutyafajták később.

### „Melyik állat illik hozzám?” – hüllők, kétéltűek, halak, gerinctelenek (2026. nov. 21.)
- **11-21 – v66:** további 46 faj forrásolt kártyája (így mind a 67 faj); a kártyákon a meglévő jogi jelzés (védett, CITES, inváziós) és minden kártyán „tájékoztató jellegű” sor.

### „Melyik állat illik hozzám?” fajkártyák (2026. nov. 21.)
- **11-21 – v65:** a „Még nincs állatom” oldalon új nézet: 21 emlős- és madárfaj rövid, forrásolt jellemzése (milyen társ, napi ritmus, társigény, élettartam, gyerek mellé, mire figyelj), három szűrővel. A Tartás és nevelés oldal tetején összecsukható „A fajról” kártya. Hüllők, kétéltűek, halak és gerinctelenek később. Tesztelői ötlet (egy tesztelő).

### Tanácsadó – helyzethez illő tartalékszöveg (2026. nov. 19.)
- **11-19 – v64:** ha a Tanácsadó válasza nem jeleníthető meg, a vészhelyzeti (állatorvos/ügyelet) útmutatás csak tünetvizsgálatnál vagy tünetre utaló kérdésnél jelenik meg; tápajánlásnál, más feladatoknál és egyéb kérdéseknél semleges, a helyzethez illő szöveg. Kétes esetben marad a vészhelyzeti útmutatás.

### Biztonsági ellenőrzés – egyértelmű üzenet (2026. nov. 19.)
- **11-19 – v63:** ha a Cloudflare emberellenőrzése kattintást kér (megjelenik a „Igazolja, hogy Ön ember” négyzet), a hibaüzenet a négyzet bepipálását kéri a „Várj pár másodpercet” helyett. Tesztelői jelzés alapján (új jelszó kérése).

### Költségnapló – napi nézet (2026. nov. 19.)
- **11-19 – v62:** a Költségek grafikonja fölött váltó: „Havonta” (utolsó 12 hónap) és „Naponta” (az aktuális hónap napjai). A havi grafikonon a hónapszám helyett rövid hónapnév áll („nov.”), alatta felirat. A PDF-kimutatás változatlanul havi.

### Szabad tájolás (2026. nov. 19.)
- **11-19 – v61:** a webes manifestből kikerült a „csak álló” tájolás, így az app fekvő módban és táblagépen is forgatható. A Play-es (Android) változatban a következő csomaggal (versionCode 2) lép életbe.

### Életkor emberi években (2026. nov. 17.)
- **11-17 – v60:** kutyánál és macskánál 1 éves kortól a főoldali profilkártyán „≈ N emberi év (becslés)” is látszik. Forrás: AVMA korábra (macska, közepes kutya), PetMD állatorvosi ökölszabály (kis, nagy, óriás kutya – sávval). Keverék kutyánál a felvételkor megadott méret alapján; méret nélkül nem jelenik meg. Tesztelői ötlet alapján.

### Fajtakereső az állat felvételénél (2026. nov. 16.)
- **11-16 – v59:** a hosszú fajtalisták (kutya, macska) fölött kereső mező: ékezet nélkül és részszóra is talál, a „Keverék / nem tudom” mindig elöl marad, egyetlen találatnál a fajta kiválasztódik (kutyánál a méret is látszik). Tesztelői javaslat alapján.
- **11-16 – build:** a v59 Cloudflare-buildje nem indult el az összevonás után (elveszett értesítés), ez a bejegyzés indítja újra.
- **11-16 – szerver (advisor):** a Tanácsadó chatválaszai bővebbek (kb. 80–150 szó), felépítettek, és jobban figyelnek a magyar ragozásra. Tesztelői visszajelzés alapján.

### Tanácsadó – tartós jelzés (2026. nov. 13.)
- **11-13 – v58:** az „Emberek egészségéről nem adhatok tanácsot…” elutasítás a beszélgetésben marad (eddig eltűnt); az AI-nak nem megy el, és nem jelenthető.

### Adatvédelem – e-mail-lenyomat titkos kulccsal (B kör, 2026. nov. 13.)
- **11-13 – szerver (SQL) + tájékoztató:** a regisztrációs védelem e-mail-lenyomata sima SHA-256 helyett HMAC-SHA256, az adatbázisban generált, Vaultban tárolt kulccsal (J25); az élő fiókok lenyomata újraszámolva, a törölt fiókok régi lenyomatai törölve. Az adatvédelmi tájékoztató ennek megfelelően frissítve.

### Tanácsadó – javítások (A2–A3, 2026. nov. 13.)
- **11-13 – v57 + szerver:** ha a kimenet-ellenőrzés eldobja a választ, a semleges hiba helyett biztonsági útmutatás jelenik meg (sürgős tünetnél azonnal állatorvos/ügyelet). Szerver: a kimenet-ellenőrző indoklással dönt (eddig a chatválaszok nagy részét eldobta), pontosítva a mérgezéses és az emberre is átterjedő betegséges válaszokra; keret-visszaírás korláttal; a túl nagy kérés azonnali 413 (SZ22).

### Tanácsadó – adatminimalizálás (A kör, 2026. nov. 12.)
- **11-12 – v56 + szerver:** a Tanácsadó ember egészségéről szóló kérdést nem továbbít az AI-nak (semleges üzenet, tiltás nélkül); a naplóból az emberi egészségadatot tartalmazó sor kimarad, erről a válasz alatt jelzés jelenik meg; „nem állatorvos” jelölés; emberre is átterjedő betegségnél orvoshoz irányítás; a túl nagy kérés azonnali 413-at kap (SZ22).

### Biztonság (független szakértői átnézés feldolgozása, 2026. okt. 28. – nov. 7.)
- **11-07 – szerver:** az értesítés-időzítő jelszava a Supabase Vaultba és a függvény titkai közé került; a függvény minden adatbázishívás előtt, állandó idejű összevetéssel ellenőrzi (SZ16/17, 1. fázis).
- **11-07 – szerver:** sebességkorlát a csomaglekérdezés, a válaszjelentés és az értesítés be-/kikapcsolás útvonalán; a nyilvános értesítési kulcs gyorstárból (SZ4).
- **11-07:** biztonsági fejlécek ellenőrzése – securityheaders.com: A+.
- **11-05 – v54 (#93):** http-linkek: 6 https-re váltva, 6 jelölve („nem titkosított oldal”), védőháló-teszttel (F13).
- **11-05 – #92:** jelszó kétszeri megadása és „Mutasd” gomb a regisztrációnál és az új jelszónál.
- **11-05 – #91:** e-mail-linkek egyszer használatos kóddal (`token_hash` + `verifyOtp`), PKCE; a régi, URL-töredékes tokenek elutasítva (F12).
- **11-05 – #89 + szerver:** fióktörlésnél a jelszót a szerver ellenőrzi; az előzmény-aláírás külön kulccsal, verziózva (SZ6, SZ7).
- **11-05 – szerver:** a Tanácsadó kimenet-ellenőrzésének pontosítása (adagolás nélküli kiegészítő-típus megnevezése engedett).
- **11-03 – #86 + szerver:** adatbázis-jogok szigorítása (alapértelmezett jogosultságok), regisztrációs védelem párhuzamos kérések ellen, semleges hibaüzenet (SZ5, SZ8, SZ9–SZ11, SZ22, SZ23).
- **11-02 – #85:** kliens robusztusság: robotszűrő-állapotok, verziózott `app.js`, tárolt adat ellenőrzése, tizedesvessző (K3, K4, F7, F11, I5).
- **11-02 – #84 + szerver:** szinkronütközés kezelése: verziószám, feltételes írás, háromutas összefésülés (K1, SZ12, SZ13).
- **11-02 – #83:** felhőmentés hibakezelése, fiókváltás közös eszközön (K2, F5, F9, F10).
- **11-02 – szerver:** értesítések: eszközkorlát, adagolt kiküldés, időkeret, pótló futás (SZ1, SZ18, SZ19); napi mentés v2: hitelesített fejléc, 30 napos megőrzés, hibariasztás (SZ2, SZ25, SZ26).

### Jogi és adatvédelmi
- **11-05 – #88:** az ÁSZF és a hozzájárulások szétválasztása; a mentés megőrzése 30 nap a tájékoztatókban; ÁSZF-elfogadás előkészítve (kikapcsolva a jogászi jóváhagyásig).

### Javítások
- **11-05 – #90:** tévesen eltávolított források visszaállítása.
- **11-03 – #87:** a havi linkellenőrzés hibás linkjeinek javítása.

## 2026. október

### Biztonság és adatvédelem
- **10-29 – #82:** `.gitignore` a titkok és az aláírókulcs ellen.
- **10-26 – #64:** korhatár-kapu: a menü és a vezérlők a megerősítésig rejtve.
- **10-24 – #59–#62:** az egész app 18+; meg nem erősített regisztráció törlése 7 nap után; tárolt adat ellenőrzése betöltéskor; jelszócsere után kiléptetés a többi eszközön.
- **10-22 – #57:** CodeQL-lelet javítása.
- **10-21 – #52–#55:** szigorú CSP (`app.js` külön fájlban), értesítés-feliratkozás tulajdonvédelme, regisztrációs védelem.
- **10-17 – 10-18 – #41–#47:** személyes adat kitakarása a Tanácsadónál, válasz jelentése, nyilvános tájékoztató és fióktörlési oldal, impresszum, tájékoztató jelleg minden képernyőn.
- **10-14 – #31:** robotszűrő (Cloudflare Turnstile).
- **10-13 – #30:** biztonsági fejlécek, saját tárhelyről betöltött könyvtár SRI-vel, fotóellenőrzés, jelszószabály.
- **10-12 – #24, #27:** a Tanácsadó rétegzett AI-védelme és hozzájárulása; adatvédelmi funkciók (tájékoztató, adatletöltés, fióktörlés).

### Funkciók és tartalom (összefoglalva)
- **10-28 – 10-29 – #65–#81:** új funkciók és javítások.
- **10-15 – 10-21:** névcsere (PetVia → Petavira), új arculat, fajképek, Google Play-előkészítés.
- **10-10 – 10-12:** az első nyilvános változat: fajok és útmutatók forrásokkal, termékajánlások, örökbefogadási és fajtaklub-listák, naplók, értesítések, Tanácsadó.
