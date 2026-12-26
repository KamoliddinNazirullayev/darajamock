import { DocPage, langOf, type LangParams } from "@/components/Legal";
import { offerDoc } from "@/lib/legal";

export const metadata = { title: "Ommaviy oferta | Daraja Mock" };
export default async function Page(p: LangParams) {
  const lang = await langOf(p);
  return <DocPage doc={offerDoc(lang)} lang={lang} path="/offer" requisites />;
}
