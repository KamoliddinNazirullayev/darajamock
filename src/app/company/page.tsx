import { langOf, Requisites, SiteShell, type LangParams } from "@/components/Legal";

export const metadata = { title: "Rekvizitlar | Daraja Mock" };
export default async function Page(p: LangParams) {
  const lang = await langOf(p);
  return (
    <SiteShell lang={lang} path="/company">
      <article className="site-doc">
        <h1>{lang === "ru" ? "Реквизиты и контакты" : "Rekvizitlar va aloqa"}</h1>
        <p>{lang === "ru" ? "Сведения о юридическом лице, которое оказывает услуги Daraja Mock." : "Daraja Mock xizmatlarini ko'rsatuvchi yuridik shaxs haqida ma'lumot."}</p>
        <Requisites lang={lang} />
      </article>
    </SiteShell>
  );
}
