# Prywatka

Gra imprezowa: telewizor (`/ekran`) to wspólny ekran, a telefony (`/[kod]`) są pilotami. Serwer Socket.IO trzyma cały stan w pamięci. Komendy, budowę i wdrożenie opisuje [README.md](README.md).

Aplikacja nazywała się kiedyś „Imprezownia”. Paczki `@imprezownia/*` i klucze `imprezownia:*` w localStorage celowo zachowały starą nazwę.

## Praca

- **Git tylko na polecenie użytkownika.** Bez wyraźnej prośby wolno wyłącznie czytać: `status`, `diff`, `log`, `show`, `blame`. Commit, push, gałąź, stash, reset, checkout, restore, PR i każda inna zmiana czekają na polecenie. Zgoda dotyczy tylko tej akcji, o którą chodziło. Skończoną pracę zostaw w plikach i opisz, co się zmieniło.
- Push na `main` od razu wdraża serwer i stronę, a restart serwera kasuje trwające pokoje. Przypomnij o tym, zanim wypchniesz zmiany na polecenie.
- Commity muszą być podpisane; konfiguracja jest w lokalnym `.git/config`. Opis commita jest po polsku i mówi, co się zmieniło dla graczy.
- **Subagentów używaj, gdy jest taka potrzeba**: przy szerokim przeszukiwaniu kodu, niezależnych częściach, które mogą iść równolegle, i przy sprawdzaniu większej zmiany świeżym okiem. Małe zadania rób bez nich. Każdemu podaj cel, pliki i reguły z tego dokumentu, w tym zakaz akcji git, a dwóm naraz nie dawaj tych samych plików. Wynik sprawdź przed oddaniem.
- Repozytorium jest publiczne: sekrety i dane prywatne zostają poza nim.

## Język

- Teksty w grze, komentarze, nazwy testów i README są po polsku. Identyfikatory w kodzie są po angielsku, a id gier to polskie słowa bez znaków diakrytycznych i spacji (`slowozaslowo`).
- Nie znamy płci graczy, więc teksty jej nie zakładają: „Punkty bierze {a}”, a nie „{a} zdobyła punkty”. Ksywka stoi zawsze w mianowniku. Żarty Wodzireja dotyczą wyłącznie wyniku i zwlekania z odpowiedzią.
- Liczebniki odmienia `plural()` z `packages/shared/src/text.ts`.
- Komentarz wyjaśnia powód, którego nie widać w kodzie.

## Serwer i gry

Kontrakt gry to `GameModule` w `apps/server/src/games/types.ts`, a przebieg wieczoru prowadzi `apps/server/src/rooms/Room.ts`.

- **Widoki nie zdradzają sekretów.** `screenView` i `playerView` trafiają do przeglądarki, więc poprawna odpowiedź ma w nich `null` aż do końca rundy, a cudza tajna informacja nie pojawia się wcale. Każda gra ma na to test.
- Logika gry jest odcięta od świata: czas bierze z `ctx.now`, losowość z `ctx.random`, a treści losuje przez `pickUnused` z `ctx.used`, żeby nie powtarzały się w pokoju.
- Termin bieżącej fazy trzymaj w polu stanu o nazwie `deadline`. `Room` przesuwa je po pauzie; pod inną nazwą zegar po wznowieniu się rozjedzie.
- Fazę z wynikiem rundy nazwij `reveal`, `recap` albo `result`, bo po tych nazwach Wodzirej poznaje, kiedy ją skomentować.
- Gdy gra czeka na odpowiedzi, `awaited` mówi, na czyj ruch, a Wodzirej zaczepia spóźnialskich. Pomiń tę metodę, gdy jego głos by przeszkadzał: przy muzyce, grze na głos i fazach bez zegara.
- Akcje z telefonu są niezaufane: sprawdza je schemat zod z `packages/shared`. Akcja niesie numer rundy lub kroku, a spóźniona zwraca `false`.
- Gracze wychodzą, wracają i dochodzą w trakcie gry. `onPlayersChanged` musi ruszyć grę dalej, gdy czekała na kogoś, kto wyszedł.
- Zanim napiszesz coś od nowa, sprawdź w `apps/server/src/games/`: `pick.ts` (losowanie), `match.ts` (porównywanie wpisanych odpowiedzi), `squads.ts` (drużyny) i `quizGame` w `quiz.ts` (pytania z czterema odpowiedziami).

### Nowa gra

Trzy kroki są w README, w sekcji „Nowa gra”. Oprócz nich potrzebne są:

- typy widoków w uniach w `packages/shared/src/protocol.ts` i eksport w `packages/shared/src/index.ts`,
- zapowiedzi w `INTROS` w `apps/server/src/rooms/narrator.ts`,
- treści w `packages/content/src/<id>.json` ze schematem w `index.ts`,
- test zasad w `apps/server/test/` i przejście całej gry w `e2e/`,
- liczba gier i tabela w README.

Lista gier w panelu telewizora ledwo się mieści, więc po dodaniu gry sprawdź `fits()` w poczekalni.

## Treści

- Limity długości w schematach `packages/content/src/index.ts` pilnują, żeby tekst mieścił się na ekranie. Za długi tekst skróć, a limit zostaw.
- W quizie pierwsza odpowiedź w pliku jest zawsze poprawna; serwer sam tasuje kolejność.
- Fakty w pytaniach sprawdź w źródle, a cytaty bierz z Wikicytatów.
- Część plików zasila kilka gier: `emotki.json` i `kalambury.json` także „Litera po literze”, a `tabu.json` także „Słowo za słowo”. Po zmianie uruchom testy wszystkich.
- `melodie.json` jest generowany. Zmieniaj `packages/content/scripts/melodie.txt` i uruchom `melodie.mjs`.

## Front

- Zanim napiszesz kod Next.js, przeczytaj [apps/web/AGENTS.md](apps/web/AGENTS.md): ta wersja różni się od tego, co znasz.
- Telewizor skaluje się jak obraz 16:9 przez wielkość `rem`, więc wymiary na `/ekran` podawaj w `rem` (klasy Tailwinda), nie w pikselach. Nic się tam nie przewija: musi się zmieścić najdłuższy tekst i 16 graczy.
- Na telefonie główne przyciski mają być widoczne bez przewijania przy 375 × 600.
- Kolory i kroje bierz z `@theme` w `apps/web/app/globals.css`, a przyciski, pasek czasu i pole odpowiedzi z `apps/web/components/`. Kolor nigdy nie jest jedyną informacją: odpowiedzi mają też literę i kształt.
- Czas do końca bierz z propsa `left` lub `useTimeLeft`, bo zegary urządzeń różnią się od serwera. Pauza musi zatrzymać także dźwięk i animacje.
- `localStorage` tylko przez `apps/web/lib/storage.ts`, bo w trybie prywatnym bywa zablokowany.

## Sprawdzanie

- Po każdej zmianie w kodzie lub treściach: `pnpm typecheck` i `pnpm test`. Po zmianie widoku, protokołu lub przebiegu gry także właściwy test, np. `pnpm e2e e2e/quiz.spec.ts`.
- `pnpm e2e` używa serwerów, które już działają na portach 3100 i 4100, więc przy włączonym `pnpm dev` sprawdza wersję deweloperską. Jeśli to `dev` użytkownika, poproś o jego zatrzymanie.
- **Testy i podgląd są bezgłośne.** Głosu Wodzireja nie wycisza `--mute-audio`, dlatego `playwright.config.ts` wyłącza syntezę mowy, a pilnuje tego `e2e/cisza.spec.ts`. Zachowaj oba, a we własnych skryptach i przed otwarciem `/ekran` w przeglądarce użytkownika zadbaj o to samo.
- Zmiany wyglądu obejrzyj na zrzutach: `SHOTS=/katalog pnpm e2e …` zapisuje telewizor i telefony. Katalog wybierz poza repozytorium.
