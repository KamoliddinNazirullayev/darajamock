/** SF Symbols uslubidagi oddiy chiziqli ikonkalar (currentColor, 24×24). */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = ({ size = 24, ...p }: P) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p,
});

export const IconColumns = (p: P) => (
  <svg {...base(p)}><path d="M3 9.5 12 4l9 5.5" /><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" /><path d="M3.5 20.5h17" /></svg>
);
export const IconTimer = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l2.5 2" /><path d="M9.5 2.5h5" /></svg>
);
export const IconCloudCheck = (p: P) => (
  <svg {...base(p)}><path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.75 4.75 0 0 0 7 18.5Z" /><path d="m9.5 13.5 2 2 3.5-3.5" /></svg>
);
export const IconChart = (p: P) => (
  <svg {...base(p)}><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></svg>
);
export const IconListCheck = (p: P) => (
  <svg {...base(p)}><path d="m3.5 6 1.5 1.5L8 4.5M3.5 12.5 5 14l3-3M3.5 19l1.5 1.5 3-3" /><path d="M12 6h8.5M12 12.5h8.5M12 19h8.5" /></svg>
);
export const IconLock = (p: P) => (
  <svg {...base(p)}><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
);
export const IconChevronLeft = (p: P) => <svg {...base(p)}><path d="m14.5 5-7 7 7 7" /></svg>;
export const IconChevronRight = (p: P) => <svg {...base(p)}><path d="m9.5 5 7 7-7 7" /></svg>;
export const IconGrid = (p: P) => (
  <svg {...base(p)}><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></svg>
);
export const IconCheck = (p: P) => <svg {...base(p)}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
export const IconInfo = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.1" /></svg>
);
export const IconDoc = (p: P) => (
  <svg {...base(p)}><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8Z" /><path d="M14 3.5V8h4.5M9 13h6M9 16.5h4" /></svg>
);
export const IconPencil = (p: P) => (
  <svg {...base(p)}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z" /><path d="m13.5 6.5 4 4" /></svg>
);
export const IconLink = (p: P) => (
  <svg {...base(p)}><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4L11.5 6" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.5-1.4" /></svg>
);
export const IconArrowRetry = (p: P) => (
  <svg {...base(p)}><path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L20 9.5" /><path d="M20 4.5v5h-5" /><path d="M19.5 12a7.5 7.5 0 0 1-13 5.1L4 14.5" /><path d="M4 19.5v-5h5" /></svg>
);
export const IconFlag = (p: P) => (
  <svg {...base(p)}><path d="M5 21V4.5" /><path d="M5 4.5c4.5-2.5 8.5 2.5 14 0v9c-5.5 2.5-9.5-2.5-14 0" /></svg>
);
export const IconTrophy = (p: P) => (
  <svg {...base(p)}><path d="M8 4h8v5a4 4 0 0 1-8 0Z" /><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5Z" /></svg>
);
export const IconTarget = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".8" /></svg>
);
export const IconShare = (p: P) => (
  <svg {...base(p)}><path d="M12 15V3.5M8 7.5l4-4 4 4" /><path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1" /></svg>
);
export const IconClock = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
export const IconBookmark = ({ filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(p)} fill={filled ? "currentColor" : "none"}><path d="M6.5 3.5h11v17l-5.5-4-5.5 4Z" /></svg>
);
export const IconStar = ({ filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(p)} fill={filled ? "currentColor" : "none"}><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z" /></svg>
);
export const IconHome = (p: P) => (
  <svg {...base(p)}><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6h-6v6H5.5A1.5 1.5 0 0 1 4 19Z" /></svg>
);
export const IconSidebar = (p: P) => (
  <svg {...base(p)}><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="M9.5 4.5v15" /></svg>
);
export const IconSun = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></svg>
);
export const IconMoon = (p: P) => (
  <svg {...base(p)}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>
);
export const IconCards = (p: P) => (
  <svg {...base(p)}><rect x="3.5" y="6.5" width="13" height="13" rx="2.5" /><path d="M8 3.5h10a2.5 2.5 0 0 1 2.5 2.5v10" /></svg>
);
export const IconBolt = (p: P) => (
  <svg {...base(p)}><path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12Z" /></svg>
);
export const IconUser = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></svg>
);

/*
 * Navigatsiya ikonkalari (yon menyu, pastki tablar, profil menyusi): har bir bo'limga o'z belgisi,
 * bir xil uslub — 1.8 chiziq, yumaloq uchlar, ichida kichik to'ldirilgan urg'u (currentColor, 20% shaffof).
 */
const nav = (p: P) => ({ ...base(p), strokeWidth: p.strokeWidth ?? 1.8 });
const accent = { fill: "currentColor", fillOpacity: 0.2, stroke: "none" } as const;

export const NavHome = (p: P) => (
  <svg {...nav(p)}><path d="M3.5 10.8 12 3.8l8.5 7" /><path d="M5.5 9.3V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.3" /><path {...accent} d="M10 20.5v-5a2 2 0 0 1 4 0v5Z" /><path d="M10 20.5v-5a2 2 0 0 1 4 0v5" /></svg>
);
/** Mashq: nishon va o'q */
export const NavPractice = (p: P) => (
  <svg {...nav(p)}><path d="M20.2 10.6A8.5 8.5 0 1 1 13.4 3.8" /><circle {...accent} cx="11.5" cy="12.5" r="4.6" /><path d="M15.4 9.8a4.6 4.6 0 1 1-2.2-1.7" /><path d="M11.5 12.5 19 5" /><path d="M16.5 4.6 19 5l.4 2.5" /><path d="M19 5l1.7-1.7" /></svg>
);
/** Kunlik test: taqvim varag'i va chaqmoq */
export const NavDaily = (p: P) => (
  <svg {...nav(p)}><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /><path {...accent} d="M12.8 11.5 9.5 16h3l-.6 3.2 3.4-4.6h-3Z" /><path d="M12.8 11.5 9.5 16h3l-.6 3.2 3.4-4.6h-3Z" /></svg>
);
/** Sana kartochkalari: ustma-ust kartalar, ustida yil */
export const NavCards = (p: P) => (
  <svg {...nav(p)}><path d="M7 4.5h10.5a2 2 0 0 1 2 2V16" /><rect {...accent} x="4" y="7.5" width="12.5" height="13" rx="2.2" /><rect x="4" y="7.5" width="12.5" height="13" rx="2.2" /><path d="M7.2 12.3h6.1M7.2 15.8h3.8" /></svg>
);
/** Reyting: shohsupa (1-2-3) */
export const NavRating = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M9 9.5h6v11H9Z" /><path d="M9 20.5v-11h6v11M3.5 20.5v-7H9M15 15.5h5.5v5M2.5 20.5h19" /><path d="m12 3.2.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 5.3l2-.3Z" /></svg>
);
/** Qo'llanmalar: ochiq kitob */
export const NavGuides = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M12 6.5c-2-1.6-4.9-2.1-8.5-1.8v13.6c3.6-.3 6.5.2 8.5 1.8Z" /><path d="M12 6.5c-2-1.6-4.9-2.1-8.5-1.8v13.6c3.6-.3 6.5.2 8.5 1.8 2-1.6 4.9-2.1 8.5-1.8V4.7c-3.6-.3-6.5.2-8.5 1.8Z" /><path d="M12 6.5v13.6" /></svg>
);
/** Natijalarim: belgilangan varaq (klipbord) */
export const NavResults = (p: P) => (
  <svg {...nav(p)}><path d="M9 4.5H7A2.5 2.5 0 0 0 4.5 7v11.5A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5V7A2.5 2.5 0 0 0 17 4.5h-2" /><rect {...accent} x="9" y="3" width="6" height="3.5" rx="1.2" /><rect x="9" y="3" width="6" height="3.5" rx="1.2" /><path d="m8.5 13.5 2.3 2.3 4.7-4.8" /></svg>
);
/** Statistika: o'sish chizig'i */
export const NavStats = (p: P) => (
  <svg {...nav(p)}><path d="M3.5 3.5v15a2 2 0 0 0 2 2h15" /><path {...accent} d="M7 16.5 10.5 12l3 2.5 5.5-6.5v8.5Z" /><path d="m7 16.5 3.5-4.5 3 2.5L19 8" /><path d="M15.5 8H19v3.5" /></svg>
);
/** Xatolar daftari: daftar va qizil chiziqli belgi */
export const NavNotebook = (p: P) => (
  <svg {...nav(p)}><path d="M6.5 3.5h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-11Z" /><path d="M6.5 3.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2M4.5 7.5H3M4.5 12H3M4.5 16.5H3" /><path {...accent} d="M11 3.5h4.5v7.5l-2.25-1.6L11 11Z" /><path d="M11 3.5v7.5l2.25-1.6 2.25 1.6V3.5" /></svg>
);
/** Saqlanganlar: yulduz */
export const NavSaved = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z" /><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z" /></svg>
);
/** Mening xabarlarim: undov belgili xabar */
export const NavReports = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5Z" /><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5Z" /><path d="M12 7.5v4M12 14.2v.1" /></svg>
);
/** Yutuqlar: medal */
export const NavBadges = (p: P) => (
  <svg {...nav(p)}><path d="M8.5 3h7l-2 6M8.5 3l2 6" /><circle {...accent} cx="12" cy="15" r="5.5" /><circle cx="12" cy="15" r="5.5" /><path d="m12 12.3.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.3Z" /></svg>
);
/** O'qituvchi paneli: bitiruv qalpog'i */
export const NavTeacher = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M2.5 9 12 4.5 21.5 9 12 13.5Z" /><path d="M2.5 9 12 4.5 21.5 9 12 13.5Z" /><path d="M6.5 11v4.5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3V11M21.5 9v5" /></svg>
);
/** Asoschi paneli: spidometr */
export const NavFounder = (p: P) => (
  <svg {...nav(p)}><path d="M4.2 17.5a8.5 8.5 0 1 1 15.6 0" /><path {...accent} d="M4.2 17.5a8.5 8.5 0 0 1 4-11.1L12 14Z" /><path d="m12 14 4-5" /><circle cx="12" cy="14" r="1.4" /><path d="M7 20.5h10" /></svg>
);
/** Guruhlar: ikki kishi */
export const NavGroups = (p: P) => (
  <svg {...nav(p)}><circle {...accent} cx="9" cy="8" r="3.5" /><circle cx="9" cy="8" r="3.5" /><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" /><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14a6.5 6.5 0 0 1 3.5 5.5" /></svg>
);
/** Kontent paneli: tahrir qilinayotgan varaq */
/** Hujjatlar va rekvizitlar: muhrli varaq */
export const NavDocs = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M5 5.5A2.5 2.5 0 0 1 7.5 3H14l5 5v10.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5Z" /><path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H14l5 5v10.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5ZM14 3v5h5M8.5 12h7M8.5 16h4" /></svg>
);
export const NavContent = (p: P) => (
  <svg {...nav(p)}><path d="M13 20.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5h7l4.5 4.5v3" /><path d="M8 9h5M8 12.5h3" /><path {...accent} d="M14 20.5v-2.6l5.2-5.2a1.8 1.8 0 0 1 2.6 2.6l-5.2 5.2Z" /><path d="M14 20.5v-2.6l5.2-5.2a1.8 1.8 0 0 1 2.6 2.6l-5.2 5.2Z" /></svg>
);
/** Telegram kanal: karnay */
export const NavChannel = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M4 10v4a1 1 0 0 0 1 1h3l7 4V5L8 9H5a1 1 0 0 0-1 1Z" /><path d="M4 10v4a1 1 0 0 0 1 1h3l7 4V5L8 9H5a1 1 0 0 0-1 1Z" /><path d="M8 15v3.5a1.5 1.5 0 0 0 3 0V16.7" /><path d="M18.5 9.5a3.5 3.5 0 0 1 0 5" /></svg>
);
/** Yordam: savol belgili xabar */
export const NavSupport = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A1.5 1.5 0 0 1 4 15.5Z" /><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A1.5 1.5 0 0 1 4 15.5Z" /><path d="M10 8.6a2 2 0 1 1 2.7 1.9c-.4.2-.7.6-.7 1v.3" /><path d="M12 14h.01" /></svg>
);
/** Tillalarim: tangalar ustuni */
export const NavTilla = (p: P) => (
  <svg {...nav(p)}><ellipse {...accent} cx="12" cy="6.5" rx="7" ry="2.8" /><ellipse cx="12" cy="6.5" rx="7" ry="2.8" /><path d="M5 6.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5" /><path d="M5 11.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5" /></svg>
);
/** Bozor: sovg'a qutisi */
export const NavBozor = (p: P) => (
  <svg {...nav(p)}><rect {...accent} x="3.5" y="9" width="17" height="11.5" rx="2" /><rect x="3.5" y="9" width="17" height="11.5" rx="2" /><path d="M2.5 6.5h19v2.5h-19zM12 6.5v14M12 6.5C10.5 3.5 7 3.5 7 5.3c0 1.2 2.4 1.2 5 1.2Zm0 0c1.5-3 5-3 5-1.2 0 1.2-2.4 1.2-5 1.2Z" /></svg>
);
/** E'lonlar: yulduzchali bayroq-banner */
export const NavAnnounce = (p: P) => (
  <svg {...nav(p)}><rect {...accent} x="3.5" y="4.5" width="17" height="11" rx="2.5" /><rect x="3.5" y="4.5" width="17" height="11" rx="2.5" /><path d="m12 7.3.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 9.4l2-.3Z" /><path d="M8 19.5h8M12 15.5v4" /></svg>
);
/** Xabar yuborish: qog'oz samolyot */
export const NavBroadcast = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M21 3 3 10.5l6.5 2.5L21 3Z" /><path d="M21 3 3 10.5l6.5 2.5L21 3Zm0 0-5.5 17-6-7M9.5 13v5.5l2.8-2.6" /></svg>
);
/** So'rovnomalar: belgilangan ro'yxatli planshet */
export const NavSurvey = (p: P) => (
  <svg {...nav(p)}><rect {...accent} x="4.5" y="4" width="15" height="17" rx="2.5" /><rect x="4.5" y="4" width="15" height="17" rx="2.5" /><path d="M9 2.8h6v2.6H9zM8 10l1.3 1.3L11.5 9M8 15.5l1.3 1.3 2.2-2.3M14 10.2h2.5M14 15.7h2.5" /></svg>
);
/** Haftalik Mock: soatli kalendar */
export const NavMock = (p: P) => (
  <svg {...nav(p)}><rect {...accent} x="3.5" y="5" width="17" height="15.5" rx="3" /><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /><circle cx="12" cy="15" r="2.6" /><path d="M12 13.9V15l.8.6" /></svg>
);
/** Sozlamalar: tishli g'ildirak */
export const NavSettings = (p: P) => (
  <svg {...nav(p)}><circle {...accent} cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5v.2a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1h-.2a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" /></svg>
);
/** Boshqaruv paneli: qalqon */
export const NavShield = (p: P) => (
  <svg {...nav(p)}><path {...accent} d="M12 3.5 5 6v5.5c0 4.3 3 7.8 7 9 4-1.2 7-4.7 7-9V6Z" /><path d="M12 3.5 5 6v5.5c0 4.3 3 7.8 7 9 4-1.2 7-4.7 7-9V6Z" /><path d="m9 12 2 2 4-4" /></svg>
);
/** Ota-ona: kattalar va bola */
export const NavFamily = (p: P) => (
  <svg {...nav(p)}><circle {...accent} cx="8" cy="7" r="2.8" /><circle cx="8" cy="7" r="2.8" /><circle cx="17" cy="9" r="2.2" /><path d="M3 19.5a5 5 0 0 1 10 0M13.5 19.5a3.5 3.5 0 0 1 7 0" /></svg>
);
