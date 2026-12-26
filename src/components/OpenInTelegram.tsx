"use client";
import { useEffect } from "react";
import { tg } from "@/lib/tg";

/** Bosh sahifa Telegram ichida ochilsa (eski havolalar), darhol ilovaga o'tadi; brauzerda hech narsa qilmaydi. */
export function OpenInTelegram() {
  useEffect(() => { if (tg()?.initData) window.location.replace(`/exam${window.location.search}${window.location.hash}`); }, []);
  return null;
}
