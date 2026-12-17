import { CANVAS, type Stroke } from "@imprezownia/shared";

export const PENS = [
  { name: "brązowy", color: "var(--color-braz)" },
  { name: "czerwony", color: "var(--color-pomidor)" },
  { name: "żółty", color: "var(--color-musztarda)" },
  { name: "niebieskozielony", color: "var(--color-morski)" },
  { name: "oliwkowy", color: "var(--color-oliwka)" },
] as const;

export function Drawing({ strokes }: { strokes: Stroke[] }) {
  return (
    <svg
      viewBox={`0 0 ${CANVAS} ${CANVAS}`}
      className="pointer-events-none block size-full"
      fill="none"
      strokeWidth="14"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="Rysunek"
    >
      {strokes.map((s, i) => (
        <polyline key={i} points={s.points.join(" ")} stroke={PENS[s.pen]?.color} />
      ))}
    </svg>
  );
}
