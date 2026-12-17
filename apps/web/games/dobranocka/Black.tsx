import { Prompt } from "../sciema/Prompt";

/** Treść karty: pytanie albo zdanie z luką, którą wypełnia zwycięska odpowiedź. */
export function Black({ text, fill }: { text: string; fill?: string | null }) {
  return text.includes("____") ? <Prompt text={text} fill={fill} /> : <>{text}</>;
}
