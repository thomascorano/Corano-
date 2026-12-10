# CORANO 3D LETTER CAD

**Wersja interfejsu: 4.5.3 · ULTRA SVG / PROJECT SAVE**  
Dokumentacja użytkownika i projektu · 10.12.2026 · prototyp

## 1. Przeznaczenie

Generator przeglądarkowy do parametrycznego projektowania przestrzennych liter, napisów i logotypów, w tym obudów reklamowych z przeznaczeniem do druku 3D. Z jednego projektu powstają korpusy, lica, opcjonalne osobne dna, segmenty, kontury 2D i szablon montażowy. Podgląd LED jest uproszczoną wizualizacją, nie obliczeniem oświetlenia ani projektem instalacji elektrycznej.

## 2. Uruchomienie

- Repozytorium: https://github.com/thomascorano/Corano-
- Aplikacja: https://thomascorano.github.io/Corano-/ (adres docelowy po udanym wdrożeniu Pages).
- Plik aplikacji: `index.html`, gałąź `main`, katalog główny.
- W GitHub: Settings → Pages → Deploy from a branch → main → / (root) → Save.
- Stan wdrożenia można sprawdzić w Pages oraz Actions. Repozytorium jest publiczne; jego kod i historia są dostępne publicznie.
- Można także otworzyć pobrany index.html w aktualnej przeglądarce z WebGL. Biblioteki są pobierane z CDN, dlatego potrzebny jest internet. Na telefonie należy otworzyć aplikację w przeglądarce, a nie w podglądzie kodu GitHub.

## 3. Instrukcja krok po kroku

1. W sekcji **01 / Kształt** wybierz napis i czcionkę albo import logotypu SVG/DXF.
2. Ustaw nadrzędną wysokość lub długość oraz odstępy. Wybierz osobne znaki lub scalony napis (Boolean Union).
3. W **02 / Korpus i lico** wybierz typ dna, grubości, głębokość, pasowanie, kolory, filament i liczbę otworów montażowych.
4. W **03 / Wzory** ustaw opcjonalne wzory lica i boków.
5. W **04 / CORANO SEGMENT** ustaw pole robocze drukarki, limit segmentu, zakładki i marginesy.
6. W **05 / Wycena orientacyjna** ustaw ceny oraz wydajność druku.
7. Naciśnij **Przelicz geometrię**. Sprawdź komunikaty, wymiary, model 3D i rozstrzelenie części.
8. W **06 / Eksport** wybierz **ZIP projektu**. Zachowaj całe archiwum jako dokumentację zlecenia.
9. Aby zmienić projekt w przyszłości, wybierz **Wczytaj projekt JSON / ZIP**, wskaż zapisany plik, zmień parametry i ponownie przelicz geometrię.

## 4. Parametry konstrukcyjne

Wymiary geometryczne podawane są w milimetrach.

| Parametr | Wartość domyślna |
|---|---:|
| Wysokość napisu | 150 mm |
| Długość napisu (alternatywny wymiar nadrzędny) | 600 mm |
| Odstęp | 8 mm |
| Głębokość | 40 mm |
| Ścianka | 2 mm |
| Podstawa dna | 3 mm |
| Lico | 1,4 mm |
| Próg lica | 2 mm |
| Luz lica na stronę | 0,25 mm |
| Próg dna | 2 mm |
| Luz dna na stronę | 0,25 mm |
| Wysokość / grubość kołnierza | 4 / 2 mm |
| Średnica otworu montażowego | 4,5 mm |
| Średnica otworu na przewód | 6 mm |
| Rama dna | 8 mm |
| Gniazdo montażowe | 12 mm |

Typy dna: pełne zintegrowane, pełne osobne, ażurowe z wpustem, pełne z kołnierzem oraz ażurowe z kołnierzem. W wariancie B obudowa nasuwa się na kołnierz dna. Całkowita głębokość obejmuje podstawę.

Lico: pełne, perforacja, romby, kratka, plaster miodu, żebra. Boki: pełne, szczeliny pionowe, kratka prostokątna. Parametry wzoru obejmują rozstaw, średnicę/mostek, kąt i margines. Dla korpusu, lica i osobnego dna dostępny jest niezależny wybór koloru i rodzaju PLA (Basic, Matte, Silk, Transparent, Translucent).

## 5. Import geometrii

- Napis: wbudowane zestawy znaków lub własna czcionka TTF/OTF.
- SVG: zamknięte, wypełnione kontury; obsługiwane są m.in. path, polygon, polyline, rect, circle, ellipse i transformacje. Tekst i efekty graficzne najlepiej zamienić wcześniej na zamknięte krzywe; maski i przycięcia nie są obsługiwane.
- DXF: zamknięte polilinie i okręgi według opisu interfejsu.
- Krzywe SVG są adaptacyjnie dzielone na odcinki. Kod stosuje próg błędu próbkowania 0,005 mm i maksymalną długość odcinka 0,2 mm w metryce skalowania. Są to kryteria algorytmu, nie gwarancja dokładności całego modelu. Limity złożoności mogą przerwać import.
- Oryginalna treść pliku wektorowego jest przechowywana w projekcie JSON; przy zmianie wymiaru SVG może być ponownie przeliczany z oryginału.
- Po imporcie sprawdź otwory, zamknięcie konturów i płynność łuków w powiększeniu.

## 6. CORANO SEGMENT

Automatyczny podział dostosowuje elementy do pola roboczego drukarki. Domyślne parametry: stół X/Y 255 mm, limit segmentu 230 mm, zakładka 15 mm, margines 5 mm na stronę, luz zakładki 0,2 mm. Podział można wyłączyć. Dno i lico wykorzystują zakładki schodkowe, ścianki dzielone są na styk. Sprawdzaj ostrzeżenia o przekroczeniu pola roboczego i pasowanie części w slicerze.

## 7. Podgląd 3D

Dopasuj, Przód i 3D zmieniają widok. Rozstrzelenie ułatwia kontrolę części; przełączniki pozwalają pokazać segmenty, lico, korpus i dno. LED, jasność i kolor służą wizualizacji. Podgląd nie zastępuje walidacji modelu ani rzeczywistych prób.

## 8. Wycena

Domyślnie: PLA 60 PLN/kg, gęstość 1,24 g/cm³, wydajność 5 mm³/s, stawka druku 8 PLN/h.
- Masa netto [g] = objętość geometrii [mm³] / 1000 × gęstość.
- Czas [h] = objętość [mm³] / wydajność [mm³/s] / 3600.
- Koszt [PLN] = masa [kg] × cena filamentu + czas [h] × stawka godzinowa.

Wynik jest orientacyjny; nie uwzględnia wszystkich parametrów slicera, podpór, odpadów, dodatkowych komponentów ani pełnego kosztu handlowego.

## 9. Eksport i archiwizacja

```text
CORANO_PROJECT.zip
├── BODY/        modele STL korpusów
├── FACE/        modele STL lic
├── BOTTOM/      modele STL osobnych den (jeśli występują)
├── SVG/         rzuty obwiedni poszczególnych części
├── SZABLON/
│   └── SZABLON_MONTAZOWY_1-1.svg
├── PROJECT.json
├── MATERIALS.csv
└── README.txt
```

Foldery STL powstają zależnie od wygenerowanych elementów. Identyfikator części zawiera numer grupy, znak, typ części i numer segmentu. SVG części jest rzutem obwiedni warstw, a nie kompletnym rysunkiem przekrojowym.

**PROJECT.json** jest edytowalnym zapisem projektu: parametry formularza, geometria wektorowa, oryginalna treść importu, dane własnej czcionki (jeżeli użyto), pozycja kamery, cel kamery i dane części. Nie jest samodzielnym programem CAD; wczytuje się go w generatorze.

**MATERIALS.csv** zawiera ID, nazwę koloru, HEX i rodzaj filamentu. **README.txt** w ZIP zawiera krótkie uwagi i ostrzeżenia konkretnego projektu; nie jest tym samym co niniejsza dokumentacja repozytorium.

Eksport ZIP jest blokowany, gdy geometria jest nieaktualna lub nie została przeliczona. Osobno można zapisać STL, SVG wybranej części, JSON i szablon.

## 10. Szablon montażowy 1:1

Szablon SVG zawiera widok od przodu, obrysy całego napisu, czerwone znaczniki montażowe, niebieskie znaczniki przewodów, wymiary całkowite, linię odniesienia i odcinek kontrolny 100 mm. Drukuj w skali 100%, bez dopasowania do strony. Zmierz odcinek kontrolny i zweryfikuj rozmieszczenie oznaczeń przed użyciem. SVG można otworzyć w programie wektorowym.

## 11. Architektura techniczna

Aplikacja jednoplikowa HTML/CSS/JavaScript, bez wymaganego własnego backendu. Biblioteki CDN: Three.js r128 i OrbitControls (scena 3D), Clipper 6.4.2 (operacje na konturach), OpenType.js 1.3.4 (czcionki), JSZip 3.10.1 (archiwa).

Najważniejsze funkcje w index.html:
- importSVG, svgSegments, curveEvaluator, flattenCurve, importDXF — import i aproksymacja geometrii;
- textGroups, vectorGroups, layout, boolean, offset — grupowanie, rozmieszczanie i operacje 2D;
- makeLayers, holes, pattern, sideCuts — przygotowanie warstw konstrukcyjnych;
- segmentPlan, splitLayers — podział na segmenty;
- geometry, rebuild — triangulacja i generowanie modelu;
- updateCost — wycena;
- stl, svg, installationSVG, project — eksport;
- loadProject.onchange — ponowne wczytanie projektu.

## 12. Stan i dalszy rozwój

Potwierdzono obecność opisanych funkcji w kodzie v4.5.3; nie przeprowadzono w ramach tego audytu testów przeglądarkowych ani wydruków. Znane ograniczenia i propozycje:
- Tytuł HTML i pole version w JSON nadal wskazują 4.5.2; interfejs wskazuje 4.5.3.
- Źródłowy SVG/DXF jest w JSON, ale nie jest eksportowany jako osobny plik w ZIP.
- Raport kosztów i dokumentacja PDF nie są obecnie automatycznie dodawane do ZIP.
- Do rozważenia: folder SOURCE z oryginalną grafiką, osobny raport wyceny i karta techniczna projektu, wersjonowanie formatu JSON.
- Testy odbiorcze: napis i własna czcionka, SVG z łukami i otworami, DXF, każdy typ dna, podział segmentów, zgodność szablonu 1:1, eksport i ponowne wczytanie ZIP, zgodność parametrów i geometrii przed/po zapisie, otwarcie na telefonie, kontrola STL w slicerze.

Projekt pozostaje prototypem. Przed produkcją należy zweryfikować geometrię, pasowanie, skale i ostrzeżenia. Publiczne repozytorium nie oznacza automatycznie przyznania licencji na dowolne wykorzystanie kodu; dokumentacja nie ustanawia licencji.


## 13. Licencja

CORANO SOFTWARE LICENSE v1.0 — bezpłatne użytkowanie, także zawodowe, i komercyjne wykorzystanie własnych wygenerowanych projektów; ograniczenia dotyczą redystrybucji chronionego kodu programu. Szczegóły: [LICENSE.md](LICENSE.md). Biblioteki i czcionki: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Audyt pochodzenia osadzonych czcionek pozostaje otwarty. Projekt rozwijany z pomocą AI.

## 14. Aktualizacja v4.5.4 — SMART UI

Menu kontekstowe ukrywa parametry nieistotne dla wybranego źródła geometrii, wymiaru nadrzędnego, typu dna, segmentacji, wzorów i wizualizacji LED. Zachowuje wartości ukrytych pól i synchronizuje widoczność po imporcie oraz wczytaniu projektu JSON/ZIP. Pole stołu i margines pozostają dostępne również bez segmentacji, ponieważ służą kontroli wymiarów części. Ujednolicono numer wersji HTML, interfejsu i JSON; dodano oznaczenie licencji. Silnik geometrii i struktura eksportu ZIP bez zmian. Sprawdzono składnię JavaScript; testy w przeglądarce pozostają do wykonania.
