/**
 * Bozor — tangalarni sovg'aga almashtirish (2026-12-14: texnika sovg'alari, narxlarsiz vitrina; bo'lim yopiq).
 * Ochilish sharti: ~5 000 foydalanuvchi (asoschi qarori); ochiq/yopiq — `meta` "bozor.open", admin almashtiradi.
 * Narxlar hali belgilanmagan — `price` ixtiyoriy, bo'lmasa ko'rsatilmaydi. Rasmlar `public/bozor/*.jpg` — asoschi
 * internetdan topib bergan mahsulot suratlari (oq fon; klientda oq plitkada ko'rsatiladi). Yangi sovg'alar keyin qo'shiladi.
 */
export type Price = { kumush?: number; tilla?: number; olmos?: number };
export type GiftCategory = "tech" | "accessory" | "study" | "daraja";
export type Gift = {
  id: string; title: string; text: string; image: string; category: GiftCategory;
  /** nechta dona (ko'rsatish uchun) */ stock?: number;
  /** bosh sovrin — katalog tepasida katta karta (bittasi) */ featured?: boolean;
  price?: Price;
};

export const BOZOR_GOAL = 5000;

export const GIFT_CATEGORIES: Array<{ id: GiftCategory; label: string }> = [
  { id: "tech", label: "Texnika" },
  { id: "accessory", label: "Aksessuarlar" },
  { id: "study", label: "O'qish uchun" },
  { id: "daraja", label: "Daraja" },
];

export const GIFTS: Gift[] = [
  { id: "macbook", image: "/bozor/macbook.jpg", category: "tech", stock: 1, featured: true, title: "MacBook Air 13″", text: "Bosh sovrin — eng faol va natijali o'quvchi uchun" },
  { id: "iphone", image: "/bozor/iphone.jpg", category: "tech", stock: 1, title: "iPhone", text: "Yangi smartfon — kuchli natija uchun" },
  { id: "ipad", image: "/bozor/ipad.jpg", category: "tech", stock: 1, title: "iPad Pro", text: "O'qish va konspekt uchun planshet" },
  { id: "airpods", image: "/bozor/airpods.jpg", category: "accessory", stock: 3, title: "AirPods Pro", text: "Shovqinni o'chiradigan simsiz quloqchin" },
  { id: "watch", image: "/bozor/watch.jpg", category: "accessory", stock: 3, title: "Apple Watch", text: "Kunlik faollik va eslatmalar bilakda" },
];
