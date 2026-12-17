import { PhoneRoom } from "@/components/PhoneRoom";

export default async function Page({ params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params;
  return <PhoneRoom key={kod} code={kod.toUpperCase()} />;
}
