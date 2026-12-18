import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Fraunces } from "next/font/google";
import { MotionRoot } from "@/components/MotionRoot";
import "./globals.css";

// Krój musi mieć komplet polskich znaków; Caprasimo np. nie ma „ł” ani „ą”.
const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  axes: ["SOFT", "WONK", "opsz"],
  variable: "--font-fraunces",
});
const sans = Familjen_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-familjen" });

const description =
  "Gry imprezowe na telewizor: quiz, kalambury, szpieg, Ściema i nie tylko. Telefony gości są pilotami. Bez aplikacji i bez kont.";

/** Na Vercel adres produkcyjny jest w zmiennej środowiskowej; obrazki w podglądach linków muszą mieć pełny adres. */
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3100";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Prywatka: gry imprezowe na telewizor", template: "%s · Prywatka" },
  description,
  applicationName: "Prywatka",
  openGraph: {
    type: "website",
    locale: "pl_PL",
    siteName: "Prywatka",
    title: "Prywatka: gry imprezowe na telewizor",
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Prywatka: gry imprezowe na telewizor", description },
};
export const viewport: Viewport = { themeColor: "#f4e6c8", viewportFit: "cover" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" className={`${display.variable} ${sans.variable}`}>
      <body>
        <MotionRoot>{children}</MotionRoot>
      </body>
    </html>
  );
}
