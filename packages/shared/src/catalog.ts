export const MAX_PLAYERS = 16;
export const NAME_MAX = 14;

/** Kolejność przycisków. W panelu ekranu są dwie kolumny, więc długie nazwy stoją parami na końcu. */
export const GAME_IDS = [
  "quiz",
  "naoko",
  "sciema",
  "emotki",
  "kalambury",
  "szpieg",
  "refleks",
  "anislowa",
  "melodia",
  "slowozaslowo",
  "jednymglosem",
  "litera",
  "cytaty",
  "bajki",
  "dobranocka",
] as const;
export type GameId = (typeof GAME_IDS)[number];

export interface GameInfo {
  id: GameId;
  name: string;
  pitch: string;
  rules: string[];
  minPlayers: number;
  minutes: string;
  /** Treści 18+. */
  adult?: boolean;
  /** Przed grą trzeba podzielić się na drużyny. */
  teams?: boolean;
}

export const GAMES: Record<GameId, GameInfo> = {
  quiz: {
    id: "quiz",
    name: "Quiz",
    pitch: "Dziesięć pytań, cztery odpowiedzi i zegar, który nie ma litości.",
    rules: [
      "Pytanie i odpowiedzi widać na ekranie.",
      "Na telefonie wybierasz A, B, C albo D. Bez poprawek!",
      "Im szybciej dobrze odpowiesz, tym więcej punktów.",
    ],
    minPlayers: 2,
    minutes: "ok. 4 min",
  },
  melodia: {
    id: "melodia",
    name: "Co to za nuta?",
    pitch: "Osiem sekund piosenki i cztery tytuły. Kto pierwszy pozna?",
    rules: [
      "Najpierw głosujecie na kategorię. Wybór jest dwa razy, po pięć piosenek.",
      "Telewizor gra osiem sekund utworu. Cisza przy stole!",
      "Wybierz tytuł na telefonie. Im szybciej dobrze, tym więcej punktów.",
    ],
    minPlayers: 2,
    minutes: "ok. 5 min",
  },
  naoko: {
    id: "naoko",
    name: "Na oko",
    pitch: "Same liczby. Nie trzeba wiedzieć, wystarczy dobrze strzelić.",
    rules: [
      "Każda odpowiedź to liczba. Wpisz na telefonie swój strzał.",
      "Najbliżej prawdy: 1000 punktów, potem 500 i 250. Ostatni strzał nie dostaje nic.",
      "Trafienie co do jednego to dodatkowe 500 punktów.",
    ],
    minPlayers: 2,
    minutes: "ok. 5 min",
  },
  jednymglosem: {
    id: "jednymglosem",
    name: "Jednym głosem",
    pitch: "Nie liczy się prawda, tylko to, co wpiszą inni.",
    rules: [
      "Na ekranie jest hasło, np. „Dodatek do pizzy”. Wpisz na telefonie jedną odpowiedź.",
      "Za każdą osobę, która wpisała to samo, dostajesz 100 punktów.",
      "Dwie odpowiedzi znaczą to samo? Gospodarz może je połączyć.",
    ],
    minPlayers: 3,
    minutes: "ok. 6 min",
  },
  emotki: {
    id: "emotki",
    name: "Emotki",
    pitch: "Film, bajka, piosenka, przysłowie albo miejsce zapisane emotkami.",
    rules: [
      "Odgadnij, co znaczą emotki, i wpisz odpowiedź na telefonie. Prób jest bez limitu.",
      "Po 15 sekundach pojawi się podpowiedź.",
      "Im szybciej trafisz, tym więcej punktów. Nie zdradzaj na głos!",
    ],
    minPlayers: 2,
    minutes: "ok. 6 min",
  },
  refleks: {
    id: "refleks",
    name: "Refleks",
    pitch: "Sześć szybkich konkurencji na telefonie. Wiedza zbędna.",
    rules: [
      "Przed każdą konkurencją przeczytaj zasady na ekranie.",
      "Potem patrz już tylko na telefon.",
      "Pierwsze miejsce to 1000 punktów, ostatnie zero.",
    ],
    minPlayers: 2,
    minutes: "ok. 3 min",
  },
  sciema: {
    id: "sciema",
    name: "Ściema",
    pitch: "Zmyślaj, nabieraj i nie daj się nabrać.",
    rules: [
      "Na ekranie jest prawdziwe, dziwne zdanie z luką. Masz 30 sekund, żeby wpisać w nią przekonującą ściemę.",
      "Potem znajdź prawdę wśród zmyśleń: 1000 punktów.",
      "Za każdą osobę, którą nabierzesz: 500 punktów.",
    ],
    minPlayers: 3,
    minutes: "ok. 8 min",
  },
  kalambury: {
    id: "kalambury",
    name: "Kalambury",
    pitch: "Jedna osoba rysuje na telefonie, reszta wpisuje, co to jest.",
    rules: [
      "Osoba z hasłem rysuje je palcem na telefonie. Bez liter i bez gadania!",
      "Reszta patrzy na ekran i wpisuje odpowiedzi na telefonach. Prób jest bez limitu.",
      "Kto pierwszy trafi, dostaje punkt. Drobna literówka nie szkodzi.",
    ],
    minPlayers: 2,
    minutes: "90 s / hasło",
  },
  szpieg: {
    id: "szpieg",
    name: "Szpieg",
    pitch: "Wszyscy znają miejsce oprócz jednej osoby. Kto udaje?",
    rules: [
      "Na telefonach są kartki: wszyscy mają to samo miejsce, a jedna osoba napis „Szpieg”.",
      "Odpowiadajcie po kolei na pytania. Nie zdradźcie miejsca, ale pokażcie, że je znacie.",
      "Wiesz, kto jest szpiegiem? Wskaż tę osobę na telefonie. Szpieg wpisuje miejsce. Trafienie +1, pudło −1.",
    ],
    minPlayers: 3,
    minutes: "bez zegara",
  },
  anislowa: {
    id: "anislowa",
    name: "Ani słowa!",
    pitch: "Drużynowo: opisz hasło, ale bez zakazanych słów.",
    rules: [
      "Jedna osoba opisuje hasła swojej drużynie. Pięciu słów użyć nie wolno!",
      "Przeciwnicy widzą hasło i pilnują. To oni klikają „Zgadnięte” albo „Zakazane słowo”.",
      "Zgadnięte +1, zakazane słowo −1. Tura trwa 60 sekund.",
    ],
    minPlayers: 4,
    minutes: "ok. 12 min",
    teams: true,
  },
  slowozaslowo: {
    id: "slowozaslowo",
    name: "Słowo za słowo",
    pitch: "Drużynowo: naprowadź swoich na hasło jednym słowem.",
    rules: [
      "Jedna osoba z każdej drużyny zna to samo hasło. Na zmianę podpowiadają jednym słowem.",
      "Drużyna zgaduje na głos i ma 90 sekund. Pudło? Kolej na rywali, więc zapamiętajcie podpowiedzi.",
      "Gospodarz przyznaje punkt albo kończy turę.",
    ],
    minPlayers: 4,
    minutes: "ok. 15 min",
    teams: true,
  },
  litera: {
    id: "litera",
    name: "Litera po literze",
    pitch: "Odsłaniajcie hasło po literze. Kto zaryzykuje wcześniej, zgarnie więcej.",
    rules: [
      "W swojej turze masz 30 sekund na jeden ruch: wybierasz literę albo wpisujesz całe hasło.",
      "Im mniej liter widać, tym więcej punktów za odgadnięcie.",
      "Złe hasło? Odpadasz do następnego.",
    ],
    minPlayers: 2,
    minutes: "ok. 12 min",
  },
  cytaty: {
    id: "cytaty",
    name: "Cytaty z filmów",
    pitch: "Kultowe teksty z filmów, seriali i bajek. Skąd to było?",
    rules: [
      "Na ekranie jest cytat i cztery tytuły.",
      "Wybierz na telefonie film, serial albo bajkę, z której pochodzi. Bez poprawek!",
      "Im szybciej dobrze odpowiesz, tym więcej punktów.",
    ],
    minPlayers: 2,
    minutes: "ok. 4 min",
  },
  bajki: {
    id: "bajki",
    name: "Postacie z bajek",
    pitch: "Dla dzieci: kto jest na obrazku? Do wyboru są trzy imiona.",
    rules: [
      "Na ekranie pojawia się postać z bajki.",
      "Wybierz na telefonie jedno z trzech imion. Bez poprawek!",
      "Im szybciej dobrze odpowiesz, tym więcej punktów.",
    ],
    minPlayers: 2,
    minutes: "ok. 4 min",
  },
  dobranocka: {
    id: "dobranocka",
    name: "Po dobranocce",
    pitch: "Dziwne pytania i jeszcze dziwniejsze odpowiedzi. Tylko dla dorosłych.",
    rules: [
      "Na ekranie jest karta. Wybierz na telefonie najlepszą, czyli najgorszą odpowiedź.",
      "W każdej rundzie sędziuje ktoś inny i wybiera zwycięską kartę.",
      "Zwycięska karta to punkt. Dzieci już śpią, prawda?",
    ],
    minPlayers: 3,
    minutes: "ok. 12 min",
    adult: true,
  },
};

export const AVATARS = [
  { id: "paprotka", name: "Paprotka" },
  { id: "saturator", name: "Saturator" },
  { id: "autko", name: "Autko" },
  { id: "galareta", name: "Galareta" },
  { id: "pomarancza", name: "Pomarańcza" },
  { id: "radio", name: "Radio" },
  { id: "telefon", name: "Telefon" },
  { id: "telewizor", name: "Telewizor" },
  { id: "ogorek", name: "Ogórek" },
  { id: "pierog", name: "Pieróg" },
  { id: "krysztal", name: "Kryształ" },
  { id: "lampa", name: "Lampa" },
  { id: "kaseta", name: "Kaseta" },
  { id: "szklanka", name: "Szklanka" },
  { id: "jajko", name: "Jajko" },
  { id: "budzik", name: "Budzik" },
] as const;
export type AvatarId = (typeof AVATARS)[number]["id"];
export const AVATAR_IDS = AVATARS.map((a) => a.id) as [AvatarId, ...AvatarId[]];
