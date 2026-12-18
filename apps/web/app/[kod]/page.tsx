import type { Metadata } from "next";
import { PhoneRoom } from "@/components/PhoneRoom";

type Props = { params: Promise<{ kod: string }> };

/** Link do pokoju wysłany na czacie od razu mówi, do czego zaprasza. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = (await params).kod.toUpperCase();
  const description = `Wbijaj na Prywatkę! Otwórz link na telefonie i dołącz do pokoju ${code}.`;
  return {
    title: `Pokój ${code}`,
    description,
    openGraph: { title: `Prywatka: pokój ${code}`, description, url: `/${code}` },
    twitter: { title: `Prywatka: pokój ${code}`, description },
  };
}

export default async function Page({ params }: Props) {
  const { kod } = await params;
  return <PhoneRoom key={kod} code={kod.toUpperCase()} />;
}
