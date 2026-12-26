import Link from "next/link";
import { href, langOf, SiteShell, type LangParams } from "@/components/Legal";
import { OpenInTelegram } from "@/components/OpenInTelegram";
import { BOT_URL, priceText } from "@/lib/legal";

export const metadata = { title: "Daraja Mock | tarixdan sinov imtihonlari", description: "Tarix fanidan milliy sertifikatga onlayn sinov imtihonlari." };

/** Ochiq bosh sahifa: xizmat, narx, to'lov va qaytarish (to'lov tizimi komplayensi va brauzerdan kelganlar uchun). Ilova — /exam. */
export default async function Home(p: LangParams) {
  const lang = await langOf(p);
  const two = (uz: string, ru: string) => (lang === "ru" ? ru : uz);
  return (
    <SiteShell lang={lang} path="/">
      <OpenInTelegram />
      <section className="site-hero">
        <h1>{two("Tarixdan milliy sertifikatga onlayn tayyorlaning", "Готовьтесь к национальному сертификату по истории онлайн")}</h1>
        <p>{two("45 topshiriq, 90 daqiqa. Yakunda taxminiy ball, daraja va xatolar tahlilini ko'rasiz.", "45 заданий, 90 минут. В конце вы увидите примерный балл, уровень и разбор ошибок.")}</p>
        <a className="btn filled" href={BOT_URL}>{two("Telegram'da ochish", "Открыть в Telegram")}</a>
      </section>
      <section className="site-sec">
        <h2>{two("Xizmatlar va narxlar", "Услуги и цены")}</h2>
        <dl className="site-prices">
          <div>
            <dt>{two("Haftalik Rasch Mock", "Недельный Rasch Mock")}<span>{two("Hamma bir vaqtda topshiradigan jonli imtihon. Rasch modeli bo'yicha natija, reyting va xatolar tahlili. Har bir imtihonning aniq narxi to'lovdan oldin ko'rsatiladi.", "Общий экзамен в назначенное время. Результат по модели Раша, рейтинг и разбор ошибок. Точная цена каждого экзамена показана до оплаты.")}</span></dt>
            <dd>{priceText(lang)}<span>{two("bir marta qatnashish", "одно участие")}</span></dd>
          </div>
          <div>
            <dt>{two("Variantlar, mashq va kunlik test", "Варианты, практика и ежедневный тест")}<span>{two("To'liq sinov variantlari, mavzular bo'yicha mashq, xatolar daftari va sana kartochkalari.", "Полные пробные варианты, практика по темам, тетрадь ошибок и карточки с датами.")}</span></dt>
            <dd>{two("Bepul", "Бесплатно")}</dd>
          </div>
        </dl>
      </section>
      <section className="site-sec">
        <h2>{two("To'lov va qaytarish", "Оплата и возврат")}</h2>
        <p>{two("Xizmat elektron shaklda ko'rsatiladi: to'lovdan keyin imtihonga kirish kaliti Telegram orqali keladi. Imtihon boshlanishidan oldin voz kechsangiz, to'liq summa qaytariladi.", "Услуга оказывается в электронном виде: после оплаты ключ для входа приходит в Telegram. При отказе до начала экзамена возвращается вся сумма.")}{" "}
          <Link href={href("/offer", lang)}>{two("To'liq shartlar ofertada", "Полные условия в оферте")}</Link>.</p>
        <p className="site-note">{two("Daraja Mock mustaqil tayyorgarlik xizmati. U rasmiy imtihon o'tkazmaydi va milliy sertifikat bermaydi.", "Daraja Mock является независимым сервисом подготовки. Он не проводит официальный экзамен и не выдаёт национальный сертификат.")}</p>
      </section>
    </SiteShell>
  );
}
