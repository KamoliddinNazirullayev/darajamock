import Link from "next/link";
import { Onest } from "next/font/google";
import type { ReactNode } from "react";
import { BOT_URL, COMPANY, COMPANY_LABELS, SUPPORT, UPDATED, type LegalDoc, type LegalLang } from "@/lib/legal";
import { siteText } from "@/lib/site";
import { Logo } from "./Brand";
import "@/app/site.css";

const font = Onest({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--site-font", display: "swap" });

/** Telegram'siz ham ochiladigan ochiq sahifalar qobig'i (bosh sahifa, rekvizitlar, siyosat, oferta). Server komponentlari. */
export type LangParams = { searchParams: Promise<{ lang?: string | string[] }> };
export const langOf = async (p: LangParams): Promise<LegalLang> => ((await p.searchParams).lang === "ru" ? "ru" : "uz");
export const href = (path: string, lang: LegalLang) => (lang === "ru" ? `${path}?lang=ru` : path);
export const LEGAL_NAV = [
  { path: "/company", uz: "Rekvizitlar", ru: "Реквизиты" },
  { path: "/offer", uz: "Ommaviy oferta", ru: "Публичная оферта" },
  { path: "/privacy", uz: "Maxfiylik siyosati", ru: "Политика конфиденциальности" },
] as const;

export function SiteShell({ lang, path, children }: { lang: LegalLang; path: string; children: ReactNode }) {
  const home = path === "/";
  const t = siteText(lang);
  return (
    <div className={`site ${font.variable}`} lang={lang} data-theme="light">
      <header className={`site-head${home ? " on-sky" : ""}`}>
        <div className="site-w">
          <Link href={href("/", lang)} aria-label="Daraja Mock"><Logo height={38} /></Link>
          {home && <nav className="site-nav">{(Object.keys(t.nav) as Array<keyof typeof t.nav>).map((k) => <a key={k} href={`#${k}`}>{t.nav[k]}</a>)}</nav>}
          <nav className="site-lang" aria-label="Til / Язык">
            <Link href={path} aria-current={lang === "uz" || undefined} lang="uz">O&apos;z</Link>
            <Link href={`${path}?lang=ru`} aria-current={lang === "ru" || undefined} lang="ru">Ру</Link>
          </nav>
        </div>
      </header>
      <main className={home ? "" : "site-w site-read"}>{children}</main>
      <footer className="site-foot">
        <div className="site-w">
          <nav>{LEGAL_NAV.map((l) => <Link key={l.path} href={href(l.path, lang)}>{l[lang]}</Link>)}<a href="https://t.me/darajamock">{lang === "ru" ? "Telegram-канал" : "Telegram kanal"}</a></nav>
          <p>{COMPANY.name ?? <Missing lang={lang} />} · {lang === "ru" ? "Свидетельство" : "Guvohnoma"}: {COMPANY.registration ?? <Missing lang={lang} />}</p>
          <p>{COMPANY.phone} · {COMPANY.email} · <a href={`https://t.me/${SUPPORT.slice(1)}`}>{SUPPORT}</a></p>
        </div>
      </footer>
    </div>
  );
}

const Missing = ({ lang }: { lang: LegalLang }) => <mark className="site-missing">{lang === "ru" ? "НЕ ЗАПОЛНЕНО" : "TO'LDIRILMAGAN"}</mark>;

export function Requisites({ lang }: { lang: LegalLang }) {
  return (
    <dl className="site-req">
      {(Object.keys(COMPANY) as Array<keyof typeof COMPANY>).map((k) => {
        const v = COMPANY[k];
        const to = v && k === "phone" ? `tel:${v.replace(/[^+\d]/g, "")}` : v && k === "email" ? `mailto:${v}` : null;
        return <div key={k}><dt>{COMPANY_LABELS[k][lang]}</dt><dd>{!v ? <Missing lang={lang} /> : to ? <a href={to}>{v}</a> : v}</dd></div>;
      })}
      <div><dt>Telegram</dt><dd><a href={`https://t.me/${SUPPORT.slice(1)}`}>{SUPPORT}</a>, <a href={BOT_URL}>@darajamock_bot</a></dd></div>
    </dl>
  );
}

export function DocPage({ doc, lang, path, requisites }: { doc: LegalDoc; lang: LegalLang; path: string; requisites?: boolean }) {
  return (
    <SiteShell lang={lang} path={path}>
      <article className="site-doc">
        <h1>{doc.title}</h1>
        <p className="site-date">{lang === "ru" ? "Обновлено" : "Yangilangan"}: {UPDATED[lang]}</p>
        <p>{doc.intro}</p>
        {doc.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.li && <ul>{s.li.map((x) => <li key={x}>{x}</li>)}</ul>}
            {s.p?.map((x) => <p key={x}>{x}</p>)}
          </section>
        ))}
        {requisites && <section><h2>{lang === "ru" ? "12. Реквизиты Исполнителя" : "12. Ijrochi rekvizitlari"}</h2><Requisites lang={lang} /></section>}
      </article>
    </SiteShell>
  );
}
