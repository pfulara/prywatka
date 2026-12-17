import type { AvatarId } from "@imprezownia/shared";

const B = "#2e1a12";
const K = "#f4e6c8";
const P = "#d8432b";
const M = "#e0a526";
const T = "#1f7a78";
const O = "#66702a";
const W = "#8a5430";

/** Tło, rysunek i miejsce na buzię [x, y, skala]. */
const ART: Record<AvatarId, { bg: string; face: [number, number, number]; art: React.ReactNode }> = {
  paprotka: {
    bg: M,
    face: [50, 74, 1],
    art: (
      <>
        <g fill="none" stroke={O} strokeWidth="7" strokeLinecap="round">
          <path d="M50 58C48 36 36 22 18 24" />
          <path d="M50 58C52 36 64 22 82 24" />
          <path d="M50 58C46 44 30 40 14 48" />
          <path d="M50 58C54 44 70 40 86 48" />
          <path d="M50 58V14" />
        </g>
        <path d="M26 56h48l-6 36H32z" fill={P} />
        <path d="M23 54h54v9H23z" fill={B} />
      </>
    ),
  },
  saturator: {
    bg: T,
    face: [50, 48, 1],
    art: (
      <>
        <circle cx="28" cy="84" r="9" fill={B} />
        <circle cx="72" cy="84" r="9" fill={B} />
        <rect x="16" y="28" width="68" height="52" rx="8" fill={K} />
        <path d="M16 62h68v10H16z" fill={P} />
        <path d="M10 22q40-18 80 0v8H10z" fill={M} />
      </>
    ),
  },
  autko: {
    bg: M,
    face: [50, 62, 1],
    art: (
      <>
        <path d="M26 46q4-24 14-24h20q10 0 14 24z" fill={T} />
        <path d="M33 44q3-15 9-15h16q6 0 9 15z" fill={K} />
        <rect x="12" y="44" width="76" height="32" rx="13" fill={T} />
        <rect x="18" y="74" width="15" height="13" rx="4" fill={B} />
        <rect x="67" y="74" width="15" height="13" rx="4" fill={B} />
        <circle cx="22" cy="58" r="6" fill={K} />
        <circle cx="78" cy="58" r="6" fill={K} />
      </>
    ),
  },
  galareta: {
    bg: O,
    face: [50, 56, 1],
    art: (
      <>
        <ellipse cx="50" cy="82" rx="42" ry="8" fill={K} />
        <path d="M18 80Q20 24 50 24T82 80Z" fill={M} />
        <path d="M30 72q2-34 18-40" fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" opacity=".8" />
        <circle cx="66" cy="72" r="5" fill={P} />
        <circle cx="36" cy="74" r="4" fill={O} />
      </>
    ),
  },
  pomarancza: {
    bg: T,
    face: [50, 58, 1.1],
    art: (
      <>
        <circle cx="50" cy="56" r="34" fill="#e8822a" />
        <path d="M50 24q4-16 24-14-4 16-24 14" fill={O} />
        <path d="M50 26v-8" stroke={B} strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  radio: {
    bg: P,
    face: [36, 56, 0.9],
    art: (
      <>
        <path d="M30 32 74 10" stroke={B} strokeWidth="4" strokeLinecap="round" />
        <rect x="10" y="30" width="80" height="52" rx="9" fill={W} />
        <rect x="17" y="38" width="38" height="36" rx="5" fill={K} />
        <circle cx="73" cy="50" r="9" fill={M} />
        <path d="M73 50v-7" stroke={B} strokeWidth="3" />
        <path d="M63 67h20M63 73h20" stroke={B} strokeWidth="3" />
      </>
    ),
  },
  telefon: {
    bg: K,
    face: [50, 66, 1],
    art: (
      <>
        <path d="M22 84 30 44h40l8 40z" fill={P} />
        <path d="M12 44q0-24 38-24t38 24q-2 6-12 5-8-1-8-11-18-5-36 0 0 10-8 11-10 1-12-5" fill={B} />
      </>
    ),
  },
  telewizor: {
    bg: M,
    face: [42, 54, 1.05],
    art: (
      <>
        <path d="M50 30 34 10M50 30 68 12" stroke={B} strokeWidth="4" strokeLinecap="round" />
        <rect x="10" y="28" width="80" height="54" rx="11" fill={W} />
        <rect x="17" y="35" width="50" height="40" rx="12" fill={K} />
        <circle cx="78" cy="44" r="5" fill={P} />
        <circle cx="78" cy="58" r="5" fill={T} />
        <path d="M24 82v8M76 82v8" stroke={B} strokeWidth="5" />
      </>
    ),
  },
  ogorek: {
    bg: P,
    face: [50, 50, 1],
    art: (
      <>
        <rect x="30" y="10" width="40" height="80" rx="20" fill={O} />
        <g fill={K} opacity=".55">
          <circle cx="40" cy="26" r="2.5" />
          <circle cx="58" cy="22" r="2.5" />
          <circle cx="40" cy="74" r="2.5" />
          <circle cx="59" cy="70" r="2.5" />
          <circle cx="50" cy="81" r="2.5" />
        </g>
      </>
    ),
  },
  pierog: {
    bg: T,
    face: [50, 54, 1.05],
    art: (
      <>
        <path d="M8 70Q12 24 50 24T92 70q-8 10-14 2-8 10-14 2-7 10-14 2-7 8-14 0-7 8-14-2-7 8-14-4" fill={K} />
        <path d="M22 62q6-24 28-26" fill="none" stroke={M} strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  krysztal: {
    bg: P,
    face: [50, 44, 1],
    art: (
      <>
        <path d="M14 24h72L70 64H30z" fill="#cfe3dc" />
        <path d="M14 24 34 64M86 24 66 64" stroke={T} strokeWidth="3" />
        <path d="M45 64h10v14H45z" fill="#cfe3dc" />
        <path d="M28 78h44v8H28z" fill={T} />
        <path d="m14 24 9-8 9 8 9-8 9 8 9-8 9 8 9-8 9 8z" fill={K} />
      </>
    ),
  },
  lampa: {
    bg: O,
    face: [50, 38, 1],
    art: (
      <>
        <path d="M34 14h32l18 42H16z" fill={M} />
        <path d="M18 50h64l2 7H16z" fill={P} />
        <path d="M46 57h8v24h-8z" fill={B} />
        <ellipse cx="50" cy="84" rx="20" ry="6" fill={B} />
      </>
    ),
  },
  kaseta: {
    bg: M,
    face: [50, 46, 1.15],
    art: (
      <>
        <rect x="8" y="22" width="84" height="58" rx="7" fill={B} />
        <rect x="16" y="29" width="68" height="34" rx="4" fill={K} />
        <path d="M16 56h68v7H16z" fill={P} />
        <path d="M28 80l5-12h34l5 12z" fill={W} />
      </>
    ),
  },
  szklanka: {
    bg: P,
    face: [50, 46, 1],
    art: (
      <>
        <path d="M26 14h48l-5 70H31z" fill="#cfe3dc" />
        <path d="M28 28h44l-4 52H32z" fill="#b5652a" />
        <path d="M29 58h42l-2 28H31z" fill={M} />
        <path d="M71 60q18 0 12 13-4 8-14 7" fill="none" stroke={M} strokeWidth="5" />
        <path d="M36 66v14M46 66v14M56 66v14M64 66v14" stroke={B} strokeWidth="3" />
      </>
    ),
  },
  jajko: {
    bg: T,
    face: [50, 64, 1],
    art: (
      <>
        <path d="M50 18c18 0 29 26 29 42a29 27 0 0 1-58 0c0-16 11-42 29-42" fill={K} />
        <path d="M28 40q22-32 44 0-4 10-10 2-6 10-12 1-6 9-12-1-6 8-10-2" fill={M} />
        <path d="M50 22q-2-10 6-12" fill="none" stroke={O} strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  budzik: {
    bg: K,
    face: [50, 60, 1],
    art: (
      <>
        <circle cx="28" cy="26" r="13" fill={M} />
        <circle cx="72" cy="26" r="13" fill={M} />
        <path d="m28 82-8 10M72 82l8 10" stroke={B} strokeWidth="6" strokeLinecap="round" />
        <circle cx="50" cy="56" r="33" fill={T} />
        <circle cx="50" cy="56" r="25" fill={K} />
        <path d="M50 35v10" stroke={P} strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
};

export function Avatar({ id, className = "", sad = false }: { id: AvatarId; className?: string; sad?: boolean }) {
  const { bg, art, face } = ART[id];
  const [x, y, s] = face;
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`block aspect-square ${className}`}>
      <rect width="100" height="100" rx="30" fill={bg} />
      {art}
      <g transform={`translate(${x} ${y}) scale(${s})`} fill={B}>
        <circle cx="-8" cy="-3" r="5" fill="#fff" />
        <circle cx="8" cy="-3" r="5" fill="#fff" />
        <circle cx="-7" cy="-2.5" r="2.6" />
        <circle cx="9" cy="-2.5" r="2.6" />
        <path
          d={sad ? "M-6 10q6-6 12 0" : "M-6 6q6 7 12 0"}
          fill="none"
          stroke={B}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
