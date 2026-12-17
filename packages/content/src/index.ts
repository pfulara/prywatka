import { z } from "zod";
import ankietyJson from "./ankiety.json";
import dobranockaJson from "./dobranocka.json";
import emotkiJson from "./emotki.json";
import jednymglosemJson from "./jednymglosem.json";
import kalamburyJson from "./kalambury.json";
import melodieJson from "./melodie.json";
import naokoJson from "./naoko.json";
import quizJson from "./quiz.json";
import sciemaJson from "./sciema.json";
import szpiegJson from "./szpieg.json";
import tabuJson from "./tabu.json";

/** W pliku pierwsza odpowiedź jest zawsze poprawna; serwer tasuje kolejność. */
export const quizQuestionSchema = z.object({
  id: z.string(),
  category: z.string(),
  question: z.string().max(140),
  answers: z.tuple([z.string(), z.string(), z.string(), z.string()]),
});
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

export const quizQuestions: QuizQuestion[] = z.array(quizQuestionSchema).parse(quizJson);

/** Odpowiedzi to liczby, które się nie zmieniają. Jednostka „rok” oznacza datę. */
export const naokoSchema = z.object({
  id: z.string(),
  question: z.string().max(90),
  answer: z.number().int().positive(),
  unit: z.string().max(14),
});
export const naokoQuestions = z.array(naokoSchema).parse(naokoJson);

export const jednymglosemSchema = z.object({ id: z.string(), prompt: z.string().max(60) });
export const jednymglosemPrompts = z.array(jednymglosemSchema).parse(jednymglosemJson);

export const emotkiSchema = z.object({
  id: z.string(),
  category: z.enum(["film", "bajka", "piosenka", "przysłowie", "miejsce"]),
  emoji: z.string(),
  answer: z.string().max(60),
  aliases: z.array(z.string()),
});
export const emotkiPuzzles = z.array(emotkiSchema).parse(emotkiJson);

/** Buduje je `scripts/melodie.mjs`. `url` prowadzi do fragmentu na serwerach Apple. */
export const melodiaSchema = z.object({
  id: z.string(),
  category: z.string(),
  artist: z.string().max(40),
  title: z.string().max(50),
  track: z.number().int(),
  url: z.url({ protocol: /^https$/, hostname: /\.itunes\.apple\.com$/ }),
});
export type Melodia = z.infer<typeof melodiaSchema>;
export const melodie: Melodia[] = z.array(melodiaSchema).parse(melodieJson);

/** Zdanie z luką „____”. `aliases` to inne zapisy prawdy, a `decoys` to ściemy Wodzireja na mały stół. */
export const sciemaPromptSchema = z.object({
  id: z.string(),
  prompt: z.string().max(120).regex(/^[^_]*____[^_]*$/),
  answer: z.string().max(36),
  aliases: z.array(z.string()),
  decoys: z.tuple([z.string().max(36), z.string().max(36), z.string().max(36)]),
});
export type SciemaPrompt = z.infer<typeof sciemaPromptSchema>;

export const sciemaPrompts: SciemaPrompt[] = z.array(sciemaPromptSchema).parse(sciemaJson);

export const kalamburySchema = z.object({
  id: z.string(),
  word: z.string().max(32),
  /** Inne nazwy tego samego, które też zaliczają trafienie. */
  aliases: z.array(z.string()),
});
export type KalamburyWord = z.infer<typeof kalamburySchema>;
export const kalamburyWords: KalamburyWord[] = z.array(kalamburySchema).parse(kalamburyJson);

/** Pytania widzi też szpieg, więc nie mogą wprost zdradzać miejsca. */
export const szpiegSchema = z.object({
  generic: z.array(z.string().max(80)),
  places: z.array(
    z.object({
      id: z.string(),
      name: z.string().max(24),
      /** Inne zapisy, które też zaliczają szpiegowi trafienie. */
      aliases: z.array(z.string()),
      questions: z.array(z.string().max(80)).min(3),
    }),
  ),
});
export type SzpiegPlace = z.infer<typeof szpiegSchema>["places"][number];
export const szpiegContent = szpiegSchema.parse(szpiegJson);

/** Gra 18+. Odpowiedzi są w mianowniku, więc karty muszą się z nim składać. */
export const dobranockaSchema = z.object({
  prompts: z.array(
    z.object({
      id: z.string(),
      text: z.string().max(90).regex(/^[^_]*(\?|____[^_]*)$/),
    }),
  ),
  cards: z.array(z.object({ id: z.string(), text: z.string().max(56) })),
});
export type DobranockaCard = z.infer<typeof dobranockaSchema>["cards"][number];
export const dobranockaContent = dobranockaSchema.parse(dobranockaJson);

/** Odpowiedzi od najwyżej punktowanej. Wyniki „ankiet” są wymyślone. */
export const ankietaSchema = z.object({
  id: z.string(),
  question: z.string().max(80),
  answers: z
    .array(z.object({ text: z.string().max(30), points: z.number().int().positive(), aliases: z.array(z.string()) }))
    .min(5)
    .max(6),
});
export type Ankieta = z.infer<typeof ankietaSchema>;
export const ankiety: Ankieta[] = z.array(ankietaSchema).parse(ankietyJson);

export const tabuCardSchema = z.object({
  id: z.string(),
  word: z.string().max(24),
  forbidden: z.array(z.string().max(20)).length(5),
});
export type TabuCard = z.infer<typeof tabuCardSchema>;
export const tabuCards: TabuCard[] = z.array(tabuCardSchema).parse(tabuJson);
