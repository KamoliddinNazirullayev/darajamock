import { DocPage, langOf, type LangParams } from "@/components/Legal";
import { privacyDoc } from "@/lib/legal";

export const metadata = { title: "Maxfiylik siyosati | Daraja Mock" };
export default async function Page(p: LangParams) {
  const lang = await langOf(p);
  return <DocPage doc={privacyDoc(lang)} lang={lang} path="/privacy" />;
}
