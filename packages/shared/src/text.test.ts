import { expect, it } from "vitest";
import { normalizeAnswer, plural } from "./text";

it("porównuje odpowiedzi bez polskich znaków i interpunkcji", () => {
  expect(normalizeAnswer("  Żółta ŁÓDŹ-podwodna! ")).toBe("zolta lodz podwodna");
});
it("odmienia liczebniki", () => {
  const p = (n: number) => plural(n, "punkt", "punkty", "punktów");
  expect([1, 2, 5, 12, 22, 112].map(p)).toEqual([
    "1 punkt", "2 punkty", "5 punktów", "12 punktów", "22 punkty", "112 punktów",
  ]);
});
