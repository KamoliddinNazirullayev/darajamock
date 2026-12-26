"use client";
import { haptic } from "@/lib/tg";
import { LANG_LABEL, LANGS, T } from "@/lib/i18n";
import { chooseLang, useLang } from "@/lib/lang";
import { IconChart, IconListCheck, IconTimer } from "./icons";
import { Logo } from "./Brand";
import { LegalLine } from "./LegalLine";

const FEATURES = [
  { icon: IconTimer, title: "Haqiqiy format", text: "Milliy sertifikat imtihonidagidek: 90 daqiqa, 45 ta topshiriq." },
  { icon: IconChart, title: "Ball va daraja", text: "Yakunda taxminiy ball va darajangizni ko'rasiz." },
  { icon: IconListCheck, title: "Xatolar tahlili", text: "Qayerda adashganingiz va to'g'ri javob." },
];

/** Bitta sahifali tanishtiruv: til, nima beradi, "Boshlash". Kirish Telegram orqali avtomatik. */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const lang = useLang();
  return (
    <main className="onboard">
      <div className="enter">
        <div className="segmented lang-switch" role="radiogroup" aria-label="Til / Язык">
          {LANGS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => { haptic.select(); chooseLang(l); }}>{LANG_LABEL[l]}</button>
          ))}
        </div>
        <div className="onboard-logo"><Logo height={64} /></div>
        <h1 className="t-large">{T("DARAJA'ga xush kelibsiz")}</h1>
        <p className="lead t-sub">{T("Tarix fanidan milliy sertifikat imtihoniga haqiqiy formatda tayyorlaning.")}</p>
        <ul className="features">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <div className="ficon"><Icon /></div>
              <div><b>{T(title)}</b><span>{T(text)}</span></div>
            </li>
          ))}
        </ul>
      </div>

      <div className="spacer" />
      <div className="onboard-foot">
        <button className="btn filled block" onClick={() => { haptic.tap("medium"); onDone(); }}>{T("Boshlash")}</button>
        <p className="fine t-foot muted" style={{ marginTop: 12 }}>
          {T("Hisobingiz Telegram akkauntingizga bog'lanadi — parol kerak emas. Natija taxminiy: rasmiy Rasch hisobi emas.")}
        </p>
        <LegalLine text="«Boshlash»ni bosib, shartlarga rozilik bildirasiz. 18 yoshga to'lmagan bo'lsangiz, ota-onangiz roziligi kerak." />
      </div>
    </main>
  );
}
