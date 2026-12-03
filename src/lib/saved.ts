"use client";
import { useSyncExternalStore } from "react";
import { api } from "./api-client";

/** Saqlangan savollar kalitlari ("v07:12") — barcha tugmalar uchun bitta umumiy holat. */
let keys = new Set<string>();
let loaded: Promise<void> | null = null;
const subs = new Set<() => void>();
const emit = () => { keys = new Set(keys); subs.forEach((f) => f()); };

function load() {
  loaded ??= api.savedKeys().then((r) => { keys = new Set(r.keys); emit(); }).catch(() => { loaded = null; });
  return loaded;
}

export const savedKey = (variantId: string, label: string) => `${variantId}:${label}`;

export function useSaved(variantId: string, label: string) {
  const set = useSyncExternalStore(
    (f) => { subs.add(f); load(); return () => subs.delete(f); },
    () => keys,
    () => keys,
  );
  return set.has(savedKey(variantId, label));
}

/** Optimistik: darhol o'zgaradi, xato bo'lsa qaytariladi. */
export async function toggleSaved(variantId: string, label: string) {
  const k = savedKey(variantId, label);
  const on = !keys.has(k);
  if (on) keys.add(k); else keys.delete(k);
  emit();
  try { await (on ? api.saveQuestion(variantId, label) : api.unsave(variantId, label)); return on; }
  catch (e) { if (on) keys.delete(k); else keys.add(k); emit(); throw e; }
}

export function forgetSaved(variantId: string, label: string) { keys.delete(savedKey(variantId, label)); emit(); }
