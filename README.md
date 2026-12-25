# Prywatka

Gra imprezowa: laptop lub telewizor to wspólny ekran, a telefony gości są pilotami.

![Strona główna](apps/web/public/zrzuty/strona-glowna.png)

## Jak to wygląda

Ktoś otwiera pokój na telewizorze. Goście skanują kod QR albo wpisują czteroliterowy kod i wybierają postać. Zajęte miejsca widać na obrusie u dołu ekranu.

![Poczekalnia z kodem pokoju i czterema gośćmi](apps/web/public/zrzuty/poczekalnia.png)

Pytanie i odpowiedzi są na telewizorze, a telefon jest pilotem z dużymi przyciskami. Kolory i kształty są takie same na obu ekranach, więc nie trzeba czytać dwa razy.

<p>
  <img src="apps/web/public/zrzuty/quiz-ekran.png" alt="Pytanie w quizie na telewizorze" width="72%">
  <img src="apps/web/public/zrzuty/quiz-telefon.png" alt="Te same odpowiedzi na telefonie" width="25%">
</p>

Gier jest 15:

| Gra | Na czym polega | Od ilu osób |
|---|---|---|
| Quiz | dziesięć pytań, cztery odpowiedzi i zegar | 2 |
| Na oko | odpowiedź to liczba, wygrywa najbliższy strzał | 2 |
| Ściema | zmyślasz odpowiedzi i szukasz prawdziwej | 3 |
| Emotki | film, piosenka albo przysłowie zapisane emotkami | 2 |
| Kalambury | jedna osoba rysuje na telefonie, reszta zgaduje | 2 |
| Szpieg | wszyscy znają miejsce oprócz jednej osoby | 3 |
| Refleks | sześć szybkich konkurencji na telefonie | 2 |
| Ani słowa! | drużynowo: opisujesz hasło bez zakazanych słów | 4 |
| Co to za nuta? | osiem sekund piosenki i cztery tytuły | 2 |
| Słowo za słowo | drużynowo: naprowadzasz swoich jednym słowem | 4 |
| Jednym głosem | punkty za odpowiedź taką jak u innych | 3 |
| Litera po literze | odsłaniacie hasło po literze, a ryzyko się opłaca | 2 |
| Cytaty z filmów | kultowy tekst i cztery tytuły: film, serial albo bajka | 2 |
| Postacie z bajek | dla dzieci: obrazek na telewizorze i trzy imiona do wyboru | 2 |
| Po dobranocce | karty z odpowiedziami, tylko dla dorosłych | 3 |

<p>
  <img src="apps/web/public/zrzuty/kalambury.png" alt="Kalambury: rysunek z telefonu na telewizorze" width="49%">
  <img src="apps/web/public/zrzuty/melodia.png" alt="Co to za nuta?: głosowanie na kategorię" width="49%">
</p>

W „Słowo za słowo” po jednej osobie z każdej drużyny zna to samo hasło. Podpowiadają na zmianę, po jednym słowie, aż któraś drużyna zgadnie. Wszystko dzieje się na głos, nikt niczego nie wpisuje. Na turę jest 90 sekund. Gospodarz ma na telefonie przyciski „Przyznaj punkt” i „Zakończ turę”.

![Słowo za słowo: kto podpowiada, kto zgaduje i ile zostało czasu](apps/web/public/zrzuty/slowo-za-slowo.png)

W „Litera po literze” każdy gra za siebie. W swojej turze masz 30 sekund na jeden ruch: litera albo całe hasło. Im mniej liter widać, tym więcej punktów w puli, ale złe hasło wyklucza do następnego.

![Litera po literze: odsłonięte litery, pudło i pula punktów](apps/web/public/zrzuty/litera-po-literze.png)

Po każdej grze punkty trafiają do rankingu wieczoru, a Wodzirej komentuje wyniki. W trakcie rundy zaczepia też tych, którzy zwlekają z odpowiedzią. Milczy tylko tam, gdzie by przeszkadzał: w „Szpiegu”, przy piosenkach, w „Refleksie” i gdy podpowiadacie na głos.

Przycisk „Pauza” na laptopie i na telefonie gospodarza zatrzymuje u wszystkich zegar, muzykę i głos Wodzireja. Dopóki nikt nie wznowi gry, każdy ekran pokazuje napis „Gra spauzowana”.

![Ranking wieczoru](apps/web/public/zrzuty/ranking.png)

## Uruchomienie

```
pnpm install
pnpm dev
```

Otwórz `http://localhost:3100` na laptopie i kliknij „Otwórz pokój”. Kod QR prowadzi na adres laptopa w sieci domowej, więc telefony muszą być w tym samym Wi-Fi. Serwer gry działa na porcie 4100.

Strona `/status` pokazuje, ile pokoi jest otwartych i ile osób właśnie gra. Podaje same liczby, bez kodów i ksywek.

## Testy

| Polecenie | Co sprawdza |
|---|---|
| `pnpm test` | zasady gier i serwer pokoi |
| `pnpm e2e` | ekran i telefony w zainstalowanym Chrome |
| `pnpm typecheck` | typy |

Przed `pnpm e2e` zatrzymaj `pnpm dev`, bo oba używają tych samych portów.

Zrzuty w `apps/web/public/zrzuty` pochodzą z testów: `SHOTS=/jakis/katalog pnpm e2e` zapisuje ekran i telefony z każdej ważnej chwili gry. Wybrane kadry skopiuj do `zrzuty` pod dotychczasowymi nazwami.

## Budowa

- `packages/shared`: protokół, katalog gier i postaci
- `packages/content`: pytania i hasła
- `apps/server`: pokoje i logika gier (stan w pamięci, restart kasuje pokoje)
- `apps/web`: ekran, telefon i widoki gier

### Nowa gra

1. Dopisz grę do `GAME_IDS` i `GAMES` w `packages/shared/src/catalog.ts`, a jej widoki i akcje do osobnego pliku w `shared`.
2. Napisz logikę zgodną z `GameModule` (`apps/server/src/games/types.ts`) i dodaj ją do `registry.ts`.
3. Dodaj `Screen.tsx` i `Phone.tsx` w `apps/web/games/<id>/` i wpis w `apps/web/games/registry.ts`.

Widoki wysyłane na telefony nie mogą zawierać sekretów, np. poprawnej odpowiedzi przed końcem rundy.

### Piosenki

„Co to za nuta?” potrzebuje internetu: ekran pobiera 30-sekundowe fragmenty z serwerów Apple, a w projekcie są tylko odnośniki. Lista jest w `packages/content/scripts/melodie.txt`. Po jej zmianie, albo gdy odnośniki przestaną działać, uruchom `node packages/content/scripts/melodie.mjs`.

### Cytaty

Cytaty w `packages/content/src/cytaty.json` pochodzą z [Wikicytatów](https://pl.wikiquote.org) (licencja CC BY-SA 4.0). Pole `series` łączy części jednej serii, żeby nie trafiły razem do odpowiedzi.

### Postacie z bajek

Ekran pobiera rysunki postaci z Wikipedii i Fandomu, więc gra potrzebuje internetu. Rysunki należą do wytwórni, dlatego w `packages/content/src/bajki.json` są tylko odnośniki. Czy wszystkie działają, sprawdza `node packages/content/scripts/bajki.mjs`.

## Wdrożenie

1. **Railway:** usługa z głównego katalogu repozytorium; ustawienia są w `railway.json`. Zmienna `WEB_ORIGIN` to adres frontu, np. `https://prywatka.vercel.app`.
2. **Vercel:** katalog główny projektu `apps/web`. Zmienna `NEXT_PUBLIC_SERVER_URL` to publiczny adres usługi z Railway.
