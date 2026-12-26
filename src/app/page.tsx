import Link from "next/link";
import { href, langOf, SiteShell, type LangParams } from "@/components/Legal";
import { OpenInTelegram } from "@/components/OpenInTelegram";
import { SiteSkyline } from "@/components/SiteSkyline";
import { SiteTry } from "@/components/SiteTry";
import { BOT_URL, priceText, SUPPORT } from "@/lib/legal";
import { siteText } from "@/lib/site";

export async function generateMetadata(p: LangParams) {
  const t = siteText(await langOf(p));
  return { title: `Daraja Mock | ${t.hero.title}`, description: t.hero.text };
}

const Phone = ({ img, alt, eager }: { img: string; alt: string; eager?: boolean }) => (
  <div className="st-phone"><img src={`/site/${img}.jpg`} width={390} height={844} alt={alt} loading={eager ? "eager" : "lazy"} /></div>
);
/** Saytdan kelganlar manbasi Asoschi panelida ko'rinadi (src/lib/source.ts). */
const BOT = `${BOT_URL}?start=src_sayt`;

/** Ochiq sayt: mahsulot, jonli namuna, Rasch Mock narxi, markazlar, savollar. Ilova — /exam. Matnlar src/lib/site.ts. */
export default async function Home(p: LangParams) {
  const lang = await langOf(p);
  const t = siteText(lang);
  return (
    <SiteShell lang={lang} path="/">
      <OpenInTelegram />
      <section className="st-hero">
        <SiteSkyline />
        <div className="site-w">
          <div className="st-hero-t">
            <h1>{t.hero.title}</h1>
            <p>{t.hero.text}</p>
            <a className="st-btn" href={BOT}>{t.open}</a>
            <small>{t.hero.note}</small>
          </div>
          <Phone img="home" alt={t.hero.alt} eager />
        </div>
      </section>

      <section className="st-band"><div className="site-w"><h2>{t.tryIt.title}</h2><SiteTry lang={lang} /></div></section>

      <section className="st-band st-tint" id="exam">
        <div className="site-w">
          <h2>{t.exam.title}</h2>
          <div className="st-shots">
            {t.exam.items.map((i) => <article key={i.img}><Phone img={i.img} alt={i.alt} /><h3>{i.h}</h3><p>{i.p}</p></article>)}
          </div>
          <small>{t.exam.sample}</small>
        </div>
      </section>

      <section className="st-band st-blue" id="weekly">
        <div className="site-w st-weekly">
          <div>
            <h2>{t.weekly.title}</h2>
            <p>{t.weekly.text}</p>
            <ol>{t.weekly.steps.map(([h, x]) => <li key={h}><b>{h}</b>{x}</li>)}</ol>
          </div>
          <div className="st-ticket">
            <strong>{priceText(lang)}</strong><span>{t.weekly.per}</span>
            <p>{t.weekly.terms} <Link href={href("/offer", lang)}>{t.weekly.offer}</Link></p>
            <a className="st-btn" href={BOT}>{t.open}</a>
          </div>
        </div>
      </section>

      <section className="st-band" id="centers">
        <div className="site-w st-centers">
          <div><h2>{t.centers.title}</h2><p>{t.centers.text}</p><a className="st-btn st-quiet" href={`https://t.me/${SUPPORT.slice(1)}`}>{t.centers.cta}</a></div>
          <dl>{t.centers.items.map(([h, x]) => <div key={h}><dt>{h}</dt><dd>{x}</dd></div>)}</dl>
        </div>
      </section>

      <section className="st-band st-tint" id="faq">
        <div className="site-w st-faq"><h2>{t.faqTitle}</h2><div>{t.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></div>
      </section>

      <section className="st-end"><div className="site-w"><div><h2>{t.end.title}</h2><p>{t.end.text}</p></div><a className="st-btn" href={BOT}>{t.open}</a></div></section>
    </SiteShell>
  );
}
