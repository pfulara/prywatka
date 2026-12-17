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

export const metadata: Metadata = {
  title: "Prywatka",
  description: "Telewizor to wspólny ekran, a telefony gości są pilotami. Bez aplikacji i bez kont.",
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
