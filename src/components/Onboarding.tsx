"use client";
import { useState } from "react";
import { haptic } from "@/lib/tg";
import { IconChart, IconCloudCheck, IconColumns, IconListCheck, IconTimer } from "./icons";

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
  const next = () => {
    haptic.tap();
    if (page === 0) setPage(1);
    else onDone();
  };

  return (
    <main className="onboard">
      {page === 0 ? (
        <div key="p0" className="enter">
          <div className="app-icon"><IconColumns /></div>
          <h1 className="t-large">DARAJA&apos;ga xush kelibsiz</h1>
          <p className="lead t-sub">Tarix fanidan milliy sertifikat imtihoniga haqiqiy formatda tayyorlaning.</p>
          <ul className="features">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <div className="ficon"><Icon /></div>
                <div><b>{title}</b><span>{text}</span></div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div key="p1" className="enter">
          <h1 className="t-large" style={{ textAlign: "center" }}>Qanday ishlaydi</h1>
          <p className="lead t-sub">Uch qadam va bor-yo&apos;g&apos;i 90 daqiqa.</p>
          <ul className="features">
            {STEPS.map((s) => (
              <li key={s.n}>
                <div className="ficon"><div className="step-num">{s.n}</div></div>
                <div><b>{s.title}</b><span>{s.text}</span></div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="spacer" />
      <div className="onboard-foot">
      <div className="pager" aria-hidden="true"><i className={page === 0 ? "on" : ""} /><i className={page === 1 ? "on" : ""} /></div>
      {page === 1 && <p className="fine t-foot muted">Natija taxminiy: rasmiy Rasch hisobi emas.</p>}
      <button className="btn filled block" onClick={next}>{page === 0 ? "Davom etish" : "Boshladik"}</button>
      {page === 1 && <button className="btn plain block" style={{ marginTop: 6 }} onClick={() => setPage(0)}>Orqaga</button>}
      </div>
    </main>
  );
}
