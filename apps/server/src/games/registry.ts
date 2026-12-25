import type { GameId } from "@imprezownia/shared";
import { anislowa } from "./anislowa";
import { bajki } from "./bajki";
import { cytaty } from "./cytaty";
import { litera } from "./litera";
import { slowozaslowo } from "./slowozaslowo";
import { dobranocka } from "./dobranocka";
import { kalambury } from "./kalambury";
import { melodia } from "./melodia";
import { naoko } from "./naoko";
import { jednymglosem } from "./jednymglosem";
import { emotki } from "./emotki";
import { refleks } from "./refleks";
import { quiz } from "./quiz";
import { sciema } from "./sciema";
import { szpieg } from "./szpieg";
import type { GameModule } from "./types";

export const registry: Record<GameId, GameModule> = {
  quiz: quiz as GameModule,
  melodia: melodia as GameModule,
  naoko: naoko as GameModule,
  jednymglosem: jednymglosem as GameModule,
  emotki: emotki as GameModule,
  refleks: refleks as GameModule,
  sciema: sciema as GameModule,
  kalambury: kalambury as GameModule,
  szpieg: szpieg as GameModule,
  cytaty: cytaty as GameModule,
  bajki: bajki as GameModule,
  dobranocka: dobranocka as GameModule,
  anislowa: anislowa as GameModule,
  slowozaslowo: slowozaslowo as GameModule,
  litera: litera as GameModule,
};
