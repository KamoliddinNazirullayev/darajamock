"use client";
import { useEffect, useState, type ReactNode } from "react";
import type { ProfileDto } from "@/lib/api-client";
import { haptic, prefs, setThemePref } from "@/lib/tg";
import { Avatar } from "./Account";
import { Logo, LogoMark } from "./Brand";
import { T } from "@/lib/i18n";
import {
  IconMoon, IconSidebar, IconSun, IconUser, NavBadges, NavCards, NavContent, NavDaily, NavFounder, NavGroups, NavGuides, NavHome, NavAnnounce, NavBroadcast, NavMock, NavNotebook, NavSurvey,
  NavPractice, NavRating, NavReports, NavResults, NavSaved, NavStats, NavTeacher, NavTilla, NavBozor,
} from "./icons";

/** Yon menyudan ochiladigan sahifalar (ExamApp phase nomlari bilan bir xil). */
export type NavId = "home" | "practice" | "daily" | "cards" | "results" | "stats" | "notebook" | "saved" | "reports" | "badges" | "rating" | "tilla" | "bozor" | "teacher" | "groups" | "founder" | "announce" | "broadcast" | "surveyAdmin" | "mockAdmin" | "guides" | "admin" | "profile";

type Item = { id: NavId; label: string; icon: ReactNode; count?: number };

const TITLES: Record<string, string> = {
  home: "Bosh sahifa", practice: "Mashq", daily: "Kunlik test", blits: "Diagnostika", cards: "Sana kartochkalari", guides: "Qo'llanmalar", results: "Natijalarim", result: "Natija",
  stats: "Statistika", notebook: "Xatolar daftari", saved: "Saqlanganlar", reports: "Mening xabarlarim", badges: "Yutuqlar", rating: "Reyting", tilla: "Hamyonim", bozor: "Bozor",
  teacher: "O'qituvchi paneli", groups: "Guruhlar", founder: "Asoschi paneli", announce: "E'lonlar", broadcast: "Xabar yuborish", surveyAdmin: "So'rovnomalar", mockAdmin: "Haftalik Mock", mockDone: "Haftalik Mock", mockResult: "Mock natijasi", admin: "Kontent paneli", profile: "Profil", editProfile: "Profilni tahrirlash",
};
/** Qaysi menyu bandi faol: ichki sahifalar ota bandini yoritadi. */
const ACTIVE: Record<string, NavId> = { result: "results", editProfile: "profile", blits: "home" };

/** Telefon/planshet pastki tab paneli (<1024px). Profil menyusidagi sahifalar "Profil" tabini yoritadi. */
const TABS: Array<{ id: NavId; label: string; icon: ReactNode }> = [
  { id: "home", label: "Asosiy", icon: <NavHome /> },
  { id: "practice", label: "Mashq", icon: <NavPractice /> },
  // "Kunlik test" tab emas: ochilishi bilan 15 daqiqalik taymer boshlanadi (bosh sahifadagi "Bugun" blokidan)
  { id: "notebook", label: "Xatolar", icon: <NavNotebook /> },
  { id: "results", label: "Natijalar", icon: <NavResults /> },
  { id: "profile", label: "Profil", icon: null },
];
const TAB_OF: Record<string, NavId> = {
  result: "results", cards: "home", guides: "home", rating: "home", daily: "home", blits: "home",
  stats: "profile", badges: "profile", tilla: "profile", saved: "profile", reports: "profile", teacher: "profile", groups: "profile", founder: "profile", announce: "profile", broadcast: "profile", surveyAdmin: "profile", mockAdmin: "profile", mockDone: "home", mockResult: "home", admin: "profile", editProfile: "profile",
};

/**
 * Kompyuter (≥1024px) uchun ilova qobig'i: chapda guruhlangan yon menyu, tepada sahifa nomi va tezkor tugmalar.
 * Telefon va planshetda CSS orqali yashirin — sahifalar avvalgidek ishlaydi. Imtihon yechish ekrani qobiqsiz.
 */
export function Shell({ phase, profile, streak, notebook, isTeacher, isEditor, isAdmin = false, onNav, children }: {
  phase: string; profile: ProfileDto | null; streak: number; notebook: number; isTeacher: boolean; isEditor: boolean; isAdmin?: boolean;
  onNav: (id: NavId) => void; children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setCollapsed(prefs.get("side") === "0");
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);
  const active = ACTIVE[phase] ?? (phase as NavId);
  const tab = TAB_OF[phase] ?? (phase as NavId);
  /** tab ildiz sahifasi: yuqoridagi "Orqaga" ortiqcha (telefonda ham) */
  const isRoot = TABS.some((t) => t.id === phase);

  const groups: Array<{ title?: string; items: Item[] }> = [
    { items: [
      { id: "home", label: "Bosh sahifa", icon: <NavHome /> },
      { id: "practice", label: "Mashq", icon: <NavPractice /> },
      { id: "daily", label: "Kunlik test", icon: <NavDaily /> },
      { id: "cards", label: "Sana kartochkalari", icon: <NavCards /> },
      { id: "rating", label: "Reyting", icon: <NavRating /> },
      { id: "guides", label: "Qo'llanmalar", icon: <NavGuides /> },
    ] },
    { title: "Mening o'qishim", items: [
      { id: "results", label: "Natijalarim", icon: <NavResults /> },
      { id: "stats", label: "Statistika", icon: <NavStats /> },
      { id: "notebook", label: "Xatolar daftari", icon: <NavNotebook />, count: notebook },
      { id: "saved", label: "Saqlanganlar", icon: <NavSaved /> },
      { id: "reports", label: "Mening xabarlarim", icon: <NavReports /> },
      { id: "badges", label: "Yutuqlar", icon: <NavBadges /> },
      { id: "tilla", label: "Hamyonim", icon: <NavTilla /> },
      { id: "bozor", label: "Bozor", icon: <NavBozor /> },
    ] },
  ];
  const admin: Item[] = [
    ...(isTeacher ? [{ id: "teacher" as const, label: "O'qituvchi paneli", icon: <NavTeacher /> }] : []),
    ...(isAdmin ? [{ id: "founder" as const, label: "Asoschi paneli", icon: <NavFounder /> }] : []),
    ...(isAdmin ? [{ id: "mockAdmin" as const, label: "Haftalik Mock", icon: <NavMock /> }] : []),
    ...(isAdmin ? [{ id: "announce" as const, label: "E'lonlar", icon: <NavAnnounce /> }] : []),
    ...(isAdmin ? [{ id: "broadcast" as const, label: "Xabar yuborish", icon: <NavBroadcast /> }] : []),
    ...(isAdmin ? [{ id: "surveyAdmin" as const, label: "So'rovnomalar", icon: <NavSurvey /> }] : []),
    ...(isAdmin ? [{ id: "groups" as const, label: "Guruhlar", icon: <NavGroups /> }] : []),
    ...(isEditor ? [{ id: "admin" as const, label: "Kontent paneli", icon: <NavContent /> }] : []),
  ];
  if (admin.length) groups.push({ title: "Boshqaruv", items: admin });

  const go = (id: NavId) => { haptic.select(); onNav(id); };
  const toggleSide = () => { const v = !collapsed; setCollapsed(v); prefs.set("side", v ? "0" : "1"); };
  const toggleTheme = () => { const next = dark ? "light" : "dark"; setThemePref(next); setDark(!dark); };

  return (
    <div className={`shell${collapsed ? " collapsed" : ""}${isRoot ? " tab-root" : ""}`}>
      <aside className="side" aria-label={T("Menyu")}>
        <button className="side-brand" onClick={() => go("home")} title="Daraja Mock">
          <Logo height={40} />
          <LogoMark size={30} />
        </button>
        <nav className="side-nav">
          {groups.map((g, gi) => (
            <div className="side-group" key={gi}>
              {g.title && <div className="side-h">{T(g.title)}</div>}
              {g.items.map((it) => (
                <button key={it.id} className={`side-item${active === it.id ? " on" : ""}`} onClick={() => go(it.id)} title={T(it.label)} aria-current={active === it.id ? "page" : undefined}>
                  <span className="si-icon">{it.icon}</span>
                  <span className="si-label">{T(it.label)}</span>
                  {!!it.count && <span className="si-count">{it.count}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        {profile && (
          <button className={`side-user${active === "profile" ? " on" : ""}`} onClick={() => go("profile")} title={T("Profil va sozlamalar")}>
            <Avatar p={profile} size={36} />
            <span className="su-text"><b>{profile.displayName}</b><span>{T("Profil va sozlamalar")}</span></span>
          </button>
        )}
      </aside>

      <div className="shell-main">
        <header className="topbar">
          <button className="tb-btn" onClick={toggleSide} aria-label={collapsed ? T("Menyuni ochish") : T("Menyuni yig'ish")}><IconSidebar size={20} /></button>
          <h1 className="tb-title">{TITLES[phase] ? T(TITLES[phase]) : "DARAJA"}</h1>
          <div className="tb-right">
            <button className="tb-pill" onClick={() => go("daily")} title={T("Kunlik test seriyasi")}>🔥 {streak}</button>
            <button className="tb-btn" onClick={toggleTheme} aria-label={dark ? T("Yorug' mavzu") : T("Qorong'i mavzu")}>{dark ? <IconSun size={20} /> : <IconMoon size={20} />}</button>
          </div>
        </header>
        {children}
      </div>

      <nav className="tabbar" aria-label={T("Menyu")}>
        {TABS.map((t) => (
          <button key={t.id} className={`tab${tab === t.id ? " on" : ""}`} aria-current={tab === t.id ? "page" : undefined}
            onClick={() => { if (phase === t.id) window.scrollTo({ top: 0, behavior: "smooth" }); else go(t.id); }}>
            <span className="tab-icon">
              {t.id === "profile" ? (profile ? <Avatar p={profile} size={26} /> : <IconUser />) : t.icon}
              {t.id === "notebook" && notebook > 0 && <span className="tab-badge">{notebook > 99 ? "99+" : notebook}</span>}
            </span>
            <span className="tab-label">{T(t.label)}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
