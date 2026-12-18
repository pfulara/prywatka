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

Gier jest 12: od quizów i zgadywania piosenek, przez kalambury rysowane palcem na telefonie, po gry drużynowe.

<p>
  <img src="apps/web/public/zrzuty/kalambury.png" alt="Kalambury: rysunek z telefonu na telewizorze" width="49%">
  <img src="apps/web/public/zrzuty/melodia.png" alt="Co to za nuta?: głosowanie na kategorię" width="49%">
</p>

Po każdej grze punkty trafiają do rankingu wieczoru, a Wodzirej komentuje wyniki.

![Ranking wieczoru](apps/web/public/zrzuty/ranking.png)

## Uruchomienie

```
pnpm install
pnpm dev
```

Otwórz `http://localhost:3100` na laptopie i kliknij „Otwórz pokój”. Kod QR prowadzi na adres laptopa w sieci domowej, więc telefony muszą być w tym samym Wi-Fi. Serwer gry działa na porcie 4100.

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

## Wdrożenie

1. **Railway:** usługa z głównego katalogu repozytorium; ustawienia są w `railway.json`. Zmienna `WEB_ORIGIN` to adres frontu, np. `https://prywatka.vercel.app`.
2. **Vercel:** katalog główny projektu `apps/web`. Zmienna `NEXT_PUBLIC_SERVER_URL` to publiczny adres usługi z Railway.
