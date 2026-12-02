"use client";
import { IconCloudCheck, IconDoc, IconInfo, IconListCheck, IconPencil, IconTimer } from "./icons";

const STRUCTURE = [
  { range: "1–32", title: "Test topshiriqlari", text: "To'rt variantdan bittasini tanlang" },
  { range: "33–35", title: "Moslashtirish bloki", text: "Umumiy variantlardan mosini tanlang" },
  { range: "36–45", title: "Ochiq topshiriqlar", text: "Javobni o'zingiz yozasiz (a va b qismlar)" },
];

const RULES = [
  { icon: IconTimer, color: "bg-orange", text: "Vaqt serverda hisoblanadi va to'xtamaydi" },
  { icon: IconListCheck, color: "bg-green", text: "Noto'g'ri javob uchun jarima yo'q: bo'sh qoldirmang" },
  { icon: IconCloudCheck, color: "bg-blue", text: "Javoblar avtomatik saqlanadi" },
  { icon: IconInfo, color: "bg-purple", text: "Natija taxminiy: rasmiy Rasch hisobi emas" },
];

/** Imtihondan oldingi bosh sahifa: variant haqida, tuzilishi va qoidalar. */
export function Home({ busy, onStart, onReplayIntro }: { busy: boolean; onStart: () => void; onReplayIntro: () => void }) {
  return (
    <>
      <main className="screen enter">
        <p className="t-foot muted" style={{ margin: "8px 0 0", textTransform: "uppercase", fontWeight: 600 }}>Tarix · Milliy sertifikat</p>
        <h1 className="t-large">Mock imtihon</h1>

        <section className="hero">
          <div className="eyebrow">Variant 07</div>
          <h2 className="t-title2">Tarix fanidan sinov imtihoni</h2>
          <p>Bilimingizni haqiqiy imtihon sharoitida sinab ko&apos;ring.</p>
          <div className="stats">
            <div className="stat"><b>45</b><span>topshiriq</span></div>
            <div className="stat"><b>90</b><span>daqiqa</span></div>
            <div className="stat"><b>75</b><span>maks. ball</span></div>
          </div>
        </section>

        <section className="section">
          <h2 className="section-h">Tuzilishi</h2>
          <div className="group">
            {STRUCTURE.map((s) => (
              <div className="row" key={s.range}>
                <span className="range">{s.range}</span>
                <div className="grow">
                  <div>{s.title}</div>
                  <div className="t-foot muted">{s.text}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2 className="section-h">Qoidalar</h2>
          <div className="group">
            {RULES.map(({ icon: Icon, color, text }) => (
              <div className="row with-icon" key={text}>
                <span className={`tile ${color}`}><Icon /></span>
                <div className="grow t-sub">{text}</div>
              </div>
            ))}
          </div>
          <p className="section-f">Agar imtihonni avval boshlagan bo&apos;lsangiz, qolgan joyidan davom etadi.</p>
        </section>

        <section className="section">
          <div className="group">
            <button className="row with-icon" onClick={onReplayIntro}>
              <span className="tile bg-teal"><IconDoc /></span>
              <span className="grow">Tanishtiruvni qayta ko&apos;rish</span>
            </button>
          </div>
        </section>
      </main>

      <div className="dock">
        <div>
          <button className="btn filled block" onClick={onStart} disabled={busy}>
            {busy ? <span className="spinner" style={{ width: 20, height: 20, borderTopColor: "#fff" }} /> : <><IconPencil size={20} /> Imtihonni boshlash</>}
          </button>
          <span className="hint t-foot muted">Bosganingizdan so&apos;ng 90 daqiqalik vaqt boshlanadi</span>
        </div>
      </div>
    </>
  );
}
