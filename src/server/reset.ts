import { eq } from "drizzle-orm";
import { attempts, blits, cardProgress, dailyTests, notebook, practiceLog, ratingMedals, tillaLog, userBadges } from "@/db/schema";
import type { Db } from "./attempts";

/**
 * Admin o'z akkauntini sinovdan keyin "toza" holatga qaytaradi: imtihonlar (javoblar, fikrlar — cascade),
 * xatolar daftari, kunlik testlar, mashq, diagnostika/vaqtli mashq, kartochkalar, yutuqlar, Tilla, medallar.
 * Qoladi: profil, maqsad, saqlanganlar, xato xabarlari, haftalik mock (natijalari e'lon qilingan bo'lishi mumkin).
 * Faqat admin route orqali va faqat o'z userId si bilan chaqiriladi.
 */
export async function resetMyActivity(db: Db, userId: number) {
  return db.transaction(async (tx) => {
    const n = async (p: Promise<unknown[]>) => (await p).length;
    return {
      attempts: await n(tx.delete(attempts).where(eq(attempts.userId, userId)).returning({ id: attempts.id })),
      notebook: await n(tx.delete(notebook).where(eq(notebook.userId, userId)).returning({ id: notebook.userId })),
      daily: await n(tx.delete(dailyTests).where(eq(dailyTests.userId, userId)).returning({ id: dailyTests.userId })),
      practice: await n(tx.delete(practiceLog).where(eq(practiceLog.userId, userId)).returning({ id: practiceLog.userId })),
      blits: await n(tx.delete(blits).where(eq(blits.userId, userId)).returning({ id: blits.userId })),
      cards: await n(tx.delete(cardProgress).where(eq(cardProgress.userId, userId)).returning({ id: cardProgress.userId })),
      badges: await n(tx.delete(userBadges).where(eq(userBadges.userId, userId)).returning({ id: userBadges.userId })),
      tilla: await n(tx.delete(tillaLog).where(eq(tillaLog.userId, userId)).returning({ id: tillaLog.userId })),
      medals: await n(tx.delete(ratingMedals).where(eq(ratingMedals.userId, userId)).returning({ id: ratingMedals.userId })),
    };
  });
}
