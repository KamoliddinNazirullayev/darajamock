/**
 * Bozor — tangalarni sovg'aga almashtirish (2026-12-13: namunaviy ro'yxat, bo'lim yopiq).
 * Ochilish sharti: ~5 000 foydalanuvchi (asoschi qarori); ochiq/yopiq — `meta` "bozor.open", admin almashtiradi.
 * Narxlar taxminiy; sotib olish hali yo'q (to'lov/yetkazish keyin).
 */
export type Price = { kumush?: number; tilla?: number; olmos?: number };
export type Gift = { id: string; emoji: string; title: string; text: string; price: Price; tag?: "digital" | "merch" | "mock" };

export const BOZOR_GOAL = 5000;

export const GIFTS: Gift[] = [
  { id: "sticker", emoji: "🎨", title: "Daraja stikerlari", text: "Telegram uchun maxsus stikerlar to'plami", price: { kumush: 300 }, tag: "digital" },
  { id: "guide", emoji: "📘", title: "Maxsus qo'llanma (PDF)", text: "Sanalar va xaritalar bo'yicha qisqa konspekt", price: { kumush: 600, tilla: 50 }, tag: "digital" },
  { id: "notebook", emoji: "📓", title: "Daraja daftari", text: "Brendli daftar va ruchka", price: { tilla: 400 }, tag: "merch" },
  { id: "mock_discount", emoji: "🎟", title: "Haftalik Mock: 50% chegirma", text: "Keyingi Rasch Mock uchun kalit chegirmasi", price: { tilla: 300, olmos: 5 }, tag: "mock" },
  { id: "mock_free", emoji: "🏆", title: "Haftalik Mock: bepul kalit", text: "Bitta Rasch Mock'da bepul qatnashish", price: { olmos: 15 }, tag: "mock" },
  { id: "hoodie", emoji: "👕", title: "Daraja futbolkasi", text: "Faqat eng faol o'quvchilar uchun", price: { tilla: 1500, olmos: 25 }, tag: "merch" },
];
