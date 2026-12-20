# CORANO STL Tools v0.5

Narzędzie CORANO DESIGN do przygotowania wielkogabarytowych modeli STL do druku FDM, z domyślnym profilem Bambu Lab P1S (256 × 256 × 256 mm; limit segmentu 245 mm).

## Uruchamianie

- GitHub Pages: [otwórz generator](https://thomascorano.github.io/Corano-/corano-stl-tools/).
- Lokalnie (Debian 13 lub inny system z Pythonem 3): przejdź do katalogu `corano-stl-tools` i wykonaj `python3 -m http.server 8080 --bind 127.0.0.1`. Otwórz `http://127.0.0.1:8080/`. Do użytku w sieci lokalnej można skonfigurować standardowy serwer HTTP.
- Nie otwieraj bezpośrednio przez `file://` — generator używa modułów JavaScript, Web Workera i WebAssembly.

## Model przykładowy

Przy uruchomieniu automatycznie wczytuje się `examples/Mary_demo.stl` — demonstracyjna, zredukowana kopia pliku `Mary_Low_STL.stl` dostarczonego przez użytkownika. Ma wysokość 1000 mm, oś Z ustawioną pionowo i około 44 tys. trójkątów (2,2 MB). Oryginał nie znajduje się w repozytorium. Pozostałe przykłady oraz import własnego STL pozostają dostępne.

## Funkcje

Import STL binarnego/ASCII, proporcjonalna zmiana X/Y/Z w mm, podgląd 3D WebGL, eksperymentalna skorupa, cięcie bryły, eksport poszczególnych STL i ZIP z danymi montażowymi. Modele są przetwarzane w przeglądarce; nie są wysyłane do serwera. Wszystkie biblioteki wykonawcze są w katalogu `vendor/`.

## Ograniczenia prototypu

Limit pliku: 500 MB i 5 mln trójkątów; maksymalnie 2048 pól rozkroju i 10 m w każdej osi. Metoda adaptacyjna skorupy: do 1,5 mln trójkątów; grubość ścianki przybliżona. Rzeczywista wydajność zależy od pamięci i mocy obliczeniowej urządzenia. Kołki i kołnierze montażowe nie są jeszcze zaimplementowane. Przed drukiem należy zweryfikować segmenty w slicerze.

Licencje bibliotek: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

### v0.6 – pozycjonowanie segmentów
Opcjonalne pary półkula/gniazdo z regulowaną średnicą, luzem promieniowym i liczbą punktów na styk. Przy wydrążaniu średnica jest ograniczona grubością ścianki. Algorytm sprawdza materiał po obu stronach płaszczyzny cięcia, pozostawia rezerwę gabarytu i raportuje styki z niepełnym pozycjonowaniem. `montaz.json` zawiera identyfikatory par, położenie, promień i luz. Pozycjonowanie nie zastępuje klejenia ani mocowania konstrukcyjnego. Sprawdź pasowanie na próbce.
