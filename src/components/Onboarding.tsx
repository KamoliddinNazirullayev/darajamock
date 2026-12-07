"use client";
import { useState } from "react";
import { haptic } from "@/lib/tg";
import { LANG_LABEL, LANGS, T } from "@/lib/i18n";
import { chooseLang, useLang } from "@/lib/lang";
import { IconChart, IconCloudCheck, IconListCheck, IconTimer } from "./icons";
import { Logo } from "./Brand";

const FEATURES = [
  { icon: IconTimer, title: "Haqiqiy format", text: "45 ta topshiriq va 90 daqiqa: xuddi milliy sertifikat imtihonidagidek." },
  { icon: IconCloudCheck, title: "Avtomatik saqlash", text: "Har bir javob darhol saqlanadi. Ilovani yopsangiz ham, qaytib kirib davom ettirasiz." },
  { icon: IconChart, title: "Ball va daraja", text: "Imtihon so'ngida 75 ballik shkala bo'yicha taxminiy ball va darajangizni ko'rasiz." },
  { icon: IconListCheck, title: "Xatolar tahlili", text: "Qaysi savolda adashganingiz va to'g'ri javob qanday ekanini bilib olasiz." },
];

const STEPS = [
  { n: 1, title: "Boshlang", text: "\"Imtihonni boshlash\" tugmasini bosing: 90 daqiqalik taymer ishga tushadi." },
  { n: 2, title: "Javob bering", text: "Savollar orasida erkin o'ting. Xarita tugmasi bilan istalgan savolga qayting." },
  { n: 3, title: "Yakunlang", text: "\"Yakunlash\" tugmasini bosing yoki vaqt tugashini kuting: natija darhol chiqadi." },
];

/** iOS "What's New" uslubidagi ikki sahifali tanishtiruv. */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState(0);
  const lang = useLang();
  const next = () => {
    haptic.tap();
    if (page === 0) setPage(1);
    else onDone();
  };

  return (
    <main className="onboard">
      {page === 0 ? (
        <div key="p0" className="enter">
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
      ) : (
        <div key="p1" className="enter">
          <h1 className="t-large" style={{ textAlign: "center" }}>{T("Qanday ishlaydi")}</h1>
          <p className="lead t-sub">{T("Uch qadam va bor-yo'g'i 90 daqiqa.")}</p>
          <ul className="features">
            {STEPS.map((s) => (
              <li key={s.n}>
                <div className="ficon"><div className="step-num">{s.n}</div></div>
                <div><b>{T(s.title)}</b><span>{T(s.text)}</span></div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="spacer" />
      <div className="onboard-foot">
      <div className="pager" aria-hidden="true"><i className={page === 0 ? "on" : ""} /><i className={page === 1 ? "on" : ""} /></div>
      {page === 1 && <p className="fine t-foot muted">{T("Natija taxminiy: rasmiy Rasch hisobi emas.")}</p>}
      <button className="btn filled block" onClick={next}>{page === 0 ? T("Davom etish") : T("Boshladik")}</button>
      {page === 1 && <button className="btn plain block" style={{ marginTop: 6 }} onClick={() => setPage(0)}>{T("Orqaga")}</button>}
      </div>
    </main>
  );
}
