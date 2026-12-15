# Zbiórka na wspólne auto: backend w Google Apps Script

Strona `trebasiewicz.pl/zbiorka/` i formularz `trebasiewicz.pl/dla-firm/` zapisują zgłoszenia w arkuszu Google w koncie firmy. Wysyłają też e-maile z linkiem potwierdzającym. Wszystko jest darmowe i zostaje w koncie firmy. Nie trzeba serwera.

Dopóki w `js/zbiorka.js` pole `CFG.API` jest puste, strony działają w **trybie demo**: pokazują przykładowe auta i nic nie wysyłają.

## Jak to działa

1. Rolnik zakłada auto albo dołącza do istniejącego. Arkusz `Zgloszenia` dostaje nowy wiersz.
2. Jeśli podał e-mail, dostaje link `trebasiewicz.pl/zbiorka/potwierdz.html#t=…`. Na tej stronie klika „Potwierdzam udział”. Samo otwarcie linku niczego nie potwierdza, więc skanery poczty nie zrobią tego za niego.
3. Jeśli nie podał e-maila, rodzina dostaje mail „ZADZWOŃ”. Po rozmowie ustawia w arkuszu status `potwierdzone_tel`. Jeśli to dopełnia auto, komplet ustawia się sam.
4. Do auta liczą się tylko zgłoszenia potwierdzone. Gdy auto ma komplet, sam ustawia się status `pelne`, a rodzina dostaje listę telefonów do obdzwonienia.
5. Przed wyjazdem rodzina dzwoni do każdego, wpisuje datę w `potwierdzono_tel`, a w arkuszu `Auta` ustawia `zaplanowane`, potem `dostarczone`.
6. Codziennie o 3:00 skrypt kasuje niepotwierdzone zgłoszenia e-mailowe starsze niż 7 dni.

## Wdrożenie (jednorazowo, ok. 10 minut, w koncie firmy b.trebasiewicz@gmail.com)

1. Otwórz https://sheets.new i nazwij arkusz `Zbiórka wapna`.
2. W menu kliknij **Rozszerzenia → Apps Script**.
3. Usuń zawartość pliku `Kod.gs` i wklej cały plik `Code.gs` z tego katalogu. Zapisz (Ctrl+S).
4. Na górze wybierz funkcję `przygotuj` i kliknij **Uruchom**. Google poprosi o uprawnienia: **Przejrzyj uprawnienia → wybierz konto → Zaawansowane → Przejdź do projektu (niebezpieczne) → Zezwól**. Ostrzeżenie pojawia się dlatego, że to Twój własny, niezweryfikowany skrypt. Po tym kroku w arkuszu będą zakładki `Auta`, `Zgloszenia` i `Firmy`.
5. Kliknij **Wdróż → Nowe wdrożenie**. Przy „Wybierz typ” wybierz kółko zębate i **Aplikacja internetowa**. Ustaw:
   - Opis: `zbiorka`
   - Wykonaj jako: **Ja**
   - Kto ma dostęp: **Każdy**

   Kliknij **Wdróż** i skopiuj **URL aplikacji internetowej** (kończy się na `/exec`).
6. Wklej ten URL do `js/zbiorka.js` w `CFG.API: '…'`, zrób commit i push. Strony przestaną być w trybie demo.
7. Test: załóż auto z własnym e-mailem, potwierdź link, sprawdź arkusz i maile na biuro@. Potem usuń wiersze testowe z arkusza.

Po zmianie kodu w `Code.gs` trzeba wejść w **Wdróż → Zarządzaj wdrożeniami → ołówek → Wersja: Nowa wersja → Wdróż**. URL zostaje ten sam.

## Ustawienia (na górze `Code.gs`, obiekt `KONF`)

| Pole | Domyślnie | Znaczenie |
|---|---|---|
| `POWIADOM` | biuro@trebasiewicz.pl | dokąd idą powiadomienia |
| `KOMPLET_BB` | 42 | od tylu potwierdzonych big-bagów auto jedzie (25,2 t, bo cena jest liczona przy 25 t) |
| `AUTO_BB` | 45 | najwięcej big-bagów na aucie (27 t, lekki zestaw aluminiowy) |
| `MIN_BB` | 2 | najmniejszy udział |
| `WAZNOSC_H` | 72 | ile godzin rezerwacja czeka na kliknięcie |

Te same liczby są wpisane na stronie `zbiorka/index.html` (sekcja warunków). Zmieniasz je w obu miejscach.

Całe auto rozładowujemy na jednym placu, u gospodarstwa, które założyło auto. Pozostali odbierają stamtąd swoje big-bagi. Liczba gospodarstw nie ma limitu. Drugie miejsce rozładunku ustalamy tylko przez telefon (**do potwierdzenia przez TT**). Gdy wycofa się gospodarz placu, mail na biuro@ mówi, że trzeba ustalić nowe miejsce.

## Skrzynka dla panelu ariku.pl/wapno (opcjonalnie)

Panel rodziny może pobierać zgłoszenia bez danych osobowych: id, datę, miejscowość, liczbę big-bagów i ton, status oraz stan aut i liczbę nowych zapytań firm. Nie dostaje imion, telefonów, e-maili, kodów pocztowych, uwag ani tokenów.

1. W edytorze Apps Script: **Ustawienia projektu** (koło zębate) → **Właściwości skryptu** → **Dodaj właściwość**: nazwa `SKRZYNKA_SEKRET`, wartość: losowy ciąg co najmniej 32 znaków (np. `openssl rand -hex 32`). Ten sam sekret trafia do OpenBao dla panelu.
2. Nowe wdrożenie nie jest potrzebne, jeśli kod z operacją `skrzynka` był już wdrożony. Po zmianie kodu: **Wdróż → Zarządzaj wdrożeniami → Edytuj → Nowa wersja**.
3. Zapytanie: `POST` na adres `/exec`, treść `{"a":"skrzynka","sekret":"…","od":"2026-12-01T00:00:00Z"}` (`od` jest opcjonalne). Sekret idzie w treści, bo Apps Script nie widzi nagłówków żądania, a parametry adresu trafiają do logów.

Bez ustawionego sekretu (albo z krótszym niż 32 znaki) skrzynka odpowiada „Brak dostępu.”. Sekretu nie wpisujemy do `Code.gs`, bo ten plik jest w publicznym repozytorium.

## Ograniczenia

- Konto Gmail wysyła do 100 e-maili dziennie. Jedno zgłoszenie to 2 maile, potwierdzenie to 1. Wystarczy na ok. 30 zgłoszeń dziennie.
- Limit 40 zgłoszeń na godzinę chroni przed spamem. Do tego jest pułapka na boty w formularzu.
- Na publicznej liście aut widać tylko okolicę, miesiąc, tonaż i liczbę gospodarstw. Dane osobowe są tylko w arkuszu.
