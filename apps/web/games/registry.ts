import type { GameId } from "@imprezownia/shared";
import type { ComponentType } from "react";
import { AnislowaPhone } from "./anislowa/Phone";
import { AnislowaScreen } from "./anislowa/Screen";
import { SlowozaslowoPhone } from "./slowozaslowo/Phone";
import { SlowozaslowoScreen } from "./slowozaslowo/Screen";
import { BajkiScreen } from "./bajki/Screen";
import { DobranockaPhone } from "./dobranocka/Phone";
import { DobranockaScreen } from "./dobranocka/Screen";
import { KalamburyPhone } from "./kalambury/Phone";
import { KalamburyScreen } from "./kalambury/Screen";
import { LiteraPhone } from "./litera/Phone";
import { LiteraScreen } from "./litera/Screen";
import { MelodiaPhone } from "./melodia/Phone";
import { MelodiaScreen } from "./melodia/Screen";
import { NaokoPhone } from "./naoko/Phone";
import { NaokoScreen } from "./naoko/Screen";
import { JednymglosemPhone } from "./jednymglosem/Phone";
import { JednymglosemScreen } from "./jednymglosem/Screen";
import { EmotkiPhone } from "./emotki/Phone";
import { EmotkiScreen } from "./emotki/Screen";
import { RefleksPhone } from "./refleks/Phone";
import { RefleksScreen } from "./refleks/Screen";
import { QuizPhone } from "./quiz/Phone";
import { QuizScreen } from "./quiz/Screen";
import { SciemaPhone } from "./sciema/Phone";
import { SciemaScreen } from "./sciema/Screen";
import { SzpiegPhone } from "./szpieg/Phone";
import { SzpiegScreen } from "./szpieg/Screen";
import type { PhoneGameProps, ScreenGameProps } from "./types";

type Screen = ComponentType<ScreenGameProps>;
type Phone = ComponentType<PhoneGameProps>;

/** Każdy widok dostaje tylko dane swojej gry, bo wybieramy go po `view.game`. */
export const gameViews: Record<GameId, { Screen: Screen; Phone: Phone }> = {
  quiz: { Screen: QuizScreen as Screen, Phone: QuizPhone as Phone },
  melodia: { Screen: MelodiaScreen as Screen, Phone: MelodiaPhone as Phone },
  cytaty: { Screen: QuizScreen as Screen, Phone: QuizPhone as Phone },
  bajki: { Screen: BajkiScreen as Screen, Phone: QuizPhone as Phone },
  naoko: { Screen: NaokoScreen as Screen, Phone: NaokoPhone as Phone },
  jednymglosem: { Screen: JednymglosemScreen as Screen, Phone: JednymglosemPhone as Phone },
  emotki: { Screen: EmotkiScreen as Screen, Phone: EmotkiPhone as Phone },
  refleks: { Screen: RefleksScreen as Screen, Phone: RefleksPhone as Phone },
  sciema: { Screen: SciemaScreen as Screen, Phone: SciemaPhone as Phone },
  kalambury: { Screen: KalamburyScreen as Screen, Phone: KalamburyPhone as Phone },
  szpieg: { Screen: SzpiegScreen as Screen, Phone: SzpiegPhone as Phone },
  dobranocka: { Screen: DobranockaScreen as Screen, Phone: DobranockaPhone as Phone },
  anislowa: { Screen: AnislowaScreen as Screen, Phone: AnislowaPhone as Phone },
  litera: { Screen: LiteraScreen as Screen, Phone: LiteraPhone as Phone },
  slowozaslowo: { Screen: SlowozaslowoScreen as Screen, Phone: SlowozaslowoPhone as Phone },
};
