import { GAMES, type GameId } from "@imprezownia/shared";

/**
 * Kwestie Wodzireja. Nie znamy płci graczy, więc żadna forma nie może jej zakładać
 * (nie: „Ola zdobyła”), a ksywka `{a}` stoi zawsze w mianowniku. Docinki dotyczą wyłącznie wyniku.
 */
const LINES = {
  open: [
    "Pokój otwarty. Kto pierwszy, ten gospodarz!",
    "Dobry wieczór państwu! Krzesła stoją, sałatka się chłodzi, brakuje tylko was.",
    "Halo, halo, próba mikrofonu. Zapraszam do stołu!",
    "Światło jest, obrus jest, prąd jeszcze jest. Wchodźcie!",
    "Telefony w dłoń i do stołu. Dziś nikt nie wychodzi przed północą!",
  ],
  joined: [
    "{a} już z nami. Proszę zdjąć buty i zająć miejsce.",
    "Witamy na pokładzie: {a}! Sałatka stoi na stole.",
    "{a} dołącza do zabawy. Robi się tłoczno!",
    "Wielkie wejście: {a}! Prezent proszę położyć przy drzwiach.",
    "Jest i {a}! Impreza właśnie zyskała na wartości.",
    "{a} przy stole. Proszę schować dobre kieliszki.",
    "Proszę o brawa: {a}! Dobrze, wystarczy.",
    "{a} zajmuje miejsce. To krzesło trochę się kiwa, ale nic nie mówiłem.",
    "Dzwonek do drzwi, a w drzwiach {a}. Z pustymi rękami, notuję.",
    "{a} melduje się na imprezie. Kto się przesunie?",
    "Uwaga, {a} wchodzi do gry. Konkurencja nerwowo poprawia obrus.",
    "{a} na liście gości. Było miejsce, nie ma miejsca.",
  ],
  returned: [
    "{a} wraca do gry. Balkon już wywietrzony?",
    "Jest i {a}! Miejsce czekało.",
    "{a} znowu z nami. Nikt nie ruszał talerza, słowo.",
    "Powrót wieczoru: {a}! Tęskniliśmy całe dziesięć sekund.",
    "{a} odzyskuje zasięg i godność.",
    "Proszę państwa, {a} żyje!",
  ],
  teams: [
    "Czas na drużyny! Ogórki czy Pomidory?",
    "Dzielimy się! Małżeństwa też można rozdzielić.",
    "Wybierzcie drużyny. Potem nie będzie na kogo zwalić winy.",
    "Ogórki na lewo, Pomidory na prawo. Mizeria zostaje w kuchni.",
    "Pora wybrać stronę. Przyjaźnie odkładamy na koniec wieczoru.",
  ],
  intro: [
    "Uwaga, uwaga! Przed nami {game}.",
    "Proszę odłożyć śledzia. Zaczynamy: {game}!",
    "Cisza na sali! Na stół wjeżdża {game}.",
    "Panie, panowie i wujku: {game}!",
    "Teraz {game}. Kto nie słucha zasad, ten pierwszy narzeka.",
  ],
  half: [
    "Półmetek! Kto chce dolewkę, ten ma sekundę.",
    "Połowa za nami. Wymówki można już przygotowywać.",
    "Jesteśmy w połowie. Jeszcze wszystko da się zepsuć.",
    "Półmetek. Sałatka też już w połowie.",
    "Druga połowa! Teraz gramy na poważnie. Żartowałem.",
  ],
  lastRound: [
    "Ostatnia runda! Teraz albo przy następnej imprezie.",
    "Ostatnia szansa, żeby uratować honor.",
    "Finał! Proszę odłożyć widelce.",
    "Ostatnia prosta. Kto prowadzi, niech się nie ogląda.",
    "To już koniec, czyli początek kłótni o wynik. Ostatnia runda!",
  ],
  nobody: [
    "Zero punktów. Piękna, równa robota.",
    "Nikt nic nie dostaje. Budżet imprezy ocalony.",
    "Cisza jak po pytaniu, kto zmywa.",
    "Bez punktów. Udajmy, że tego nie było.",
    "Okrągłe zero przy całym stole. Aż łza się kręci.",
    "Widzę tu same talenty. Ukryte.",
    "Pusto. Jak w lodówce po świętach.",
    "Punktów brak. Za to atmosfera bezcenna.",
    "Gratuluję wszystkim po równo, czyli wcale.",
    "To było trudne. Albo wy jesteście zmęczeni.",
  ],
  solo: [
    "Tylko {a}! Reszta patrzy w obrus.",
    "{a} i długo, długo nic.",
    "Jedna osoba punktuje i jest to {a}.",
    "{a} ratuje honor stołu.",
    "Punkty bierze {a}. Reszta bierze dokładkę.",
    "{a} solo, jak saksofon na weselu.",
    "Brawo, {a}! Pozostali, proszę się nie chować za paprotką.",
    "Samotny punkt na horyzoncie: {a}.",
    "{a} wie. Reszta wiedziała, tylko nie zdążyła powiedzieć, prawda?",
    "{a} i cała pula. Cóż, regulamin to regulamin.",
  ],
  best: [
    "Najwięcej w tej rundzie: {a}!",
    "Runda należy do: {a}.",
    "{a} zgarnia najwięcej. Proszę sprawdzić rękawy.",
    "Na czele tej rundy {a}. Sąsiedzi kiwają głową z zazdrością.",
    "{a} w formie! To pewnie ta galareta.",
    "Najlepiej poszło: {a}. Najgorzej? Z grzeczności przemilczę.",
    "{a} dziś nie bierze jeńców.",
    "Oklaski dla zwycięskiej osoby tej rundy: {a}!",
    "{a}! Ktoś tu się przygotowywał.",
    "Proszę zapisać w kronice rodzinnej: {a} wygrywa rundę.",
  ],
  some: [
    "Jedni mają punkty, inni mają poczucie humoru.",
    "Część stołu świętuje, część szuka winnych.",
    "Punkty rozdane, pretensje proszę zgłaszać na piśmie.",
    "Pięknie. No, powiedzmy, że u niektórych.",
    "Robi się ciekawie. Dolejcie mi kompotu.",
    "Punkty lecą jak konfetti, tylko nie na wszystkich.",
    "Kto dostał punkty, ten kiwa głową. Kto nie, ten kiwa się na krześle.",
    "Zapisane! Z wynikiem się nie dyskutuje. Z wujkiem też nie.",
  ],
  everyone: [
    "Wszyscy z punktami! Podejrzane.",
    "Komplet! Czy ktoś tu podpowiada?",
    "Cały stół trafił. Było za łatwo, poprawię się.",
    "Wszyscy dobrze! Zaraz się wzruszę.",
    "Pełna zgoda przy stole. To się w tej rodzinie nie zdarza.",
    "Punkty dla wszystkich, jak rosół w niedzielę.",
  ],
  leader: [
    "Zmiana na prowadzeniu! Teraz na czele {a}.",
    "{a} wychodzi na prowadzenie. Robi się gorąco!",
    "Mamy nowe prowadzenie: {a}!",
    "Uwaga na zakręcie: {a} na pierwszym miejscu.",
    "Na szczyt tabeli wjeżdża {a}. Bez kolejki!",
    "{a} na czele! Poprzednie prowadzenie idzie po sałatkę.",
  ],
  teamRound: [
    "Punkty biorą {a}!",
    "{a} górą w tej rundzie. Druga strona stołu milczy.",
    "Brawo, {a}! Przeciwnicy liczą na cud albo na przerwę.",
    "{a} nie zwalniają. Ktoś im dosypał witamin.",
    "Tę rundę wygrywają {a}. Głośniej się cieszyć proszę!",
  ],
  chatter: [
    "Ciekawe, bardzo ciekawe. Gramy dalej!",
    "Patrzcie sobie w oczy i wyciągajcie wnioski.",
    "Wiele się dziś o sobie dowiecie.",
    "Znacie się tyle lat i proszę.",
    "Oryginalność jest piękna, ale punktów nie daje.",
    "To zostaje między nami. I na ekranie.",
    "Wielkie umysły myślą podobnie. Pozostałe też bywają przy tym stole.",
    "Jeden stół, jedna myśl. No, prawie.",
  ],
  winner: [
    "{a} na pierwszym miejscu. Proszę o gromkie brawa!",
    "Pierwsze miejsce: {a}. Reszta może poćwiczyć do następnej imprezy.",
    "Wygrywa {a}! Kwiaty, wazon i uścisk dłoni wujka.",
    "Proszę wstać! Pierwsze miejsce: {a}.",
    "I wszystko jasne: {a}! Autografy w kuchni.",
    "{a} wygrywa i nie musi dziś zmywać.",
    "Złoto dla: {a}. Srebro zostaje w szufladzie na sztućce.",
    "Puchar wędruje prosto do: {a}. Puchar lodowy, oczywiście.",
  ],
  teamWinner: [
    "Wygrywają {a}. Przegrani zmywają!",
    "Górą {a}! Druga drużyna może już szukać wymówki.",
    "{a} triumfują! Proszę się nie śmiać za głośno, przegrani mają uszy.",
    "Koniec walki, wygrywają {a}. Podajcie sobie ręce. Umyte.",
    "{a} najlepsze przy tym stole i w tej sałatce!",
  ],
  tie: [
    "Remis na szczycie! Będzie dogrywka albo kłótnia przy stole.",
    "Remis! Pierwsze miejsce trzeba będzie pokroić na równe kawałki.",
    "Ex aequo! To po łacinie: i tak się pokłócicie.",
    "Równo na samej górze. Rozstrzygnie to ostatni pieróg.",
    "Remis. Najgorszy możliwy wynik dla plotek, najlepszy dla zgody.",
  ],
  last: [
    "{a} zamyka stawkę. Ktoś musi pilnować paprotki.",
    "{a} na końcu tabeli, ale za to z najlepszym widokiem na całą resztę.",
    "Ostatnie miejsce: {a}. Na pocieszenie dokładka sałatki.",
    "Na końcu {a}. Liczy się udział i ciasto.",
    "{a} trzyma tabelę od dołu. Bez tego wszystko by runęło.",
    "{a} oszczędza siły na następną grę. Na pewno.",
    "Tabelę zamyka {a}. Proszę nie gasić światła.",
  ],
  evening: [
    "A w całym wieczorze prowadzi {a}!",
    "Ranking wieczoru: na czele {a}. Jeszcze można to zmienić.",
    "Wieczór na razie należy do: {a}.",
    "Po podliczeniu wszystkiego na szczycie {a}. Liczyłem dwa razy.",
    "{a} prowadzi w całym wieczorze. Kto to zatrzyma?",
    "Klasyfikacja generalna: {a} w żółtej koszulce. Z plamą po barszczu.",
  ],
  eveningTie: [
    "W całym wieczorze remis na górze. Musimy zagrać jeszcze raz!",
    "Na szczycie wieczoru tłok. Następna gra to rozstrzygnie.",
    "Ranking wieczoru: remis. Nikt nie idzie do domu!",
  ],
  back: [
    "To co gramy dalej?",
    "Wracamy do stołu. Gospodarz wybiera następną grę!",
    "Przerwa na sałatkę. Pięć sekund i gramy dalej!",
    "Kto chce rewanż? Widzę po minach, że wszyscy.",
    "Noc jeszcze młoda. My trochę mniej. Następna gra?",
    "Dolewka i wracamy. Co teraz?",
  ],
} as const;

/** Zapowiedzi pisane pod konkretną grę; losują się razem z ogólnymi. */
const INTROS: Record<GameId, readonly string[]> = {
  quiz: [
    "Quiz! Wreszcie przydadzą się te wszystkie krzyżówki.",
    "Sprawdzimy, kto uważał w szkole, a kto patrzył w okno.",
    "Dziesięć pytań. Telefon do przyjaciela nieczynny, przyjaciel siedzi obok.",
  ],
  naoko: [
    "Na oko! Czyli tak, jak babcia sypie mąkę.",
    "Nie trzeba wiedzieć. Wystarczy trafić blisko i zrobić mądrą minę.",
    "Same liczby, ale bez obaw, to nie rozliczenie podatku.",
  ],
  sciema: [
    "Ściema! Wreszcie kłamstwo popłaca.",
    "Kto umie kłamać? Nikt? No proszę, już zaczynacie.",
    "Kamienne twarze na miejsca. Wciskamy kit!",
  ],
  emotki: [
    "Emotki! Czyli rozmowy z ciocią na komunikatorze, tylko z punktami.",
    "Obrazki jak w przedszkolu, emocje jak na weselu.",
    "Kto rozumie młodzież, ten ma przewagę.",
  ],
  kalambury: [
    "Kalambury! Kto mówi, że nie umie rysować, zaraz to udowodni.",
    "Picasso też był niezrozumiany. Rysujemy!",
    "Palce w ruch. Talent mile widziany, ale nie oczekujmy cudów.",
  ],
  szpieg: [
    "Ktoś przy tym stole kłamie. Tym razem mam na to dowód.",
    "Szpieg jest wśród nas. Proszę nie patrzeć na mnie.",
    "Zaufanie to podstawa. Dziś go nie będzie.",
  ],
  refleks: [
    "Refleks! Kto zwykle łapie spadający kieliszek?",
    "Palce rozgrzane? Paznokcie całe? Zaczynamy!",
    "Teraz liczy się szybkość. Rozum można odłożyć na obrus.",
  ],
  anislowa: [
    "Ani słowa! Dla niektórych to będzie najtrudniejsza gra w życiu.",
    "Mówimy tak, żeby nie powiedzieć. Politycy mają przewagę.",
    "Pilnujcie języka, bo przeciwnicy pilnują was.",
  ],
  melodia: [
    "Nastawiamy uszy. Nucenie dozwolone, śpiewanie na własną odpowiedzialność.",
    "Co to za nuta? Wujek mówi, że zna wszystkie. Sprawdzimy.",
    "Muzyka, maestro! Osiem sekund i wszystko jasne.",
  ],
  litera: [
    "Litera po literze. Kto zna alfabet, ten już ma połowę sukcesu.",
    "Hasło znam tylko ja i nie dam się przekupić. No, chyba że sernikiem.",
    "Puste pola czekają. Zupełnie jak krzesła przed przyjściem gości.",
  ],
  slowozaslowo: [
    "Jedno słowo i ani sylaby więcej. Ciociu, to do cioci.",
    "Słowo za słowo. Krótko i na temat, czyli nie jak toast wujka.",
    "Podpowiadamy swoim, ale rywale też mają uszy!",
  ],
  jednymglosem: [
    "Jednym głosem! Choć raz się ze sobą zgódźcie.",
    "Oryginalność zostawcie w przedpokoju, obok butów.",
    "Czytacie sobie w myślach? Zaraz się okaże, co tam jest.",
  ],
  cytaty: [
    "Cytaty! Kto mówi tekstami z filmów przy każdej okazji, ten ma dziś swój dzień.",
    "Kino, telewizja i bajki na dobranoc. Popcornu brak, jest sałatka.",
    "Zaraz padną kultowe teksty. Proszę nie kończyć ich na głos!",
  ],
  bajki: [
    "Postacie z bajek! Dzieci do przodu, dorośli udają, że nie wiedzą.",
    "Pora na bajkę. Kto ogląda najwięcej, ten ma dziś przewagę!",
    "Kto to taki? Kto pozna, ten dostaje punkty i dokładkę kisielu.",
  ],
  dobranocka: [
    "Dzieci śpią? Babcia śpi? No to zaczynamy.",
    "Od tej chwili nie znam was i nigdy tu nie było mikrofonu.",
    "Dobry smak proszę zostawić w szatni. Numerka nie wydajemy.",
  ],
};

export type LineKind = keyof typeof LINES;
export type Narrator = (kind: LineKind, vars?: { a?: string; game?: GameId | null }) => string;

/** Każda kwestia wraca dopiero wtedy, gdy padną wszystkie inne tego rodzaju. */
export function createNarrator(random: () => number): Narrator {
  const left = new Map<string, string[]>();
  return (kind, { a = "", game } = {}) => {
    const special = kind === "intro" && game ? game : null;
    const key = special ?? kind;
    let bag = left.get(key);
    if (!bag?.length) left.set(key, (bag = [...LINES[kind], ...(special ? INTROS[special] : [])]));
    const [text] = bag.splice(Math.floor(random() * bag.length), 1);
    return text!.replace("{a}", () => a).replace("{game}", () => (game ? GAMES[game].name : ""));
  };
}
