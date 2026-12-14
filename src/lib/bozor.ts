/**
 * Bozor — tangalarni sovg'aga almashtirish (2026-12-14: texnika sovg'alari, narxlarsiz vitrina; bo'lim yopiq).
 * Ochilish sharti: ~5 000 foydalanuvchi (asoschi qarori); ochiq/yopiq — `meta` "bozor.open", admin almashtiradi.
 * Narxlar hali belgilanmagan — `price` ixtiyoriy, bo'lmasa ko'rsatilmaydi. Rasmlar `public/bozor/*.svg`
 * (sxematik illyustratsiya; haqiqiy suratlar kelganda shu yo'lni almashtirish kifoya).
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
  { id: "macbook", image: "/bozor/macbook.svg", category: "tech", stock: 1, featured: true, title: "MacBook Air 13″", text: "Bosh sovrin — eng faol va natijali o'quvchi uchun" },
  { id: "iphone", image: "/bozor/iphone.svg", category: "tech", stock: 1, title: "iPhone 16", text: "Yangi smartfon — kuchli natija uchun" },
  { id: "ipad", image: "/bozor/ipad.svg", category: "tech", stock: 1, title: "iPad", text: "O'qish va konspekt uchun planshet" },
  { id: "airpods", image: "/bozor/airpods.svg", category: "accessory", stock: 3, title: "AirPods Pro", text: "Shovqinni o'chiradigan simsiz quloqchin" },
  { id: "watch", image: "/bozor/watch.svg", category: "accessory", stock: 3, title: "Aqlli soat", text: "Kunlik faollik va eslatmalar bilakda" },
  { id: "speaker", image: "/bozor/speaker.svg", category: "accessory", stock: 5, title: "JBL kolonka", text: "Ixcham va baland ovozli kolonka" },
  { id: "headphones", image: "/bozor/headphones.svg", category: "accessory", stock: 5, title: "Simsiz quloqchin", text: "Darslar va musiqa uchun" },
  { id: "powerbank", image: "/bozor/powerbank.svg", category: "accessory", stock: 10, title: "Powerbank", text: "Telefon doim quvvatli bo'lsin" },
  { id: "books", image: "/bozor/books.svg", category: "study", stock: 20, title: "Tarix kitoblari to'plami", text: "Milliy sertifikatga tayyorlov uchun kitoblar" },
  { id: "mock_key", image: "/bozor/mock_key.svg", category: "daraja", title: "Haftalik Mock kaliti", text: "Bitta Rasch Mock'da bepul qatnashish" },
  { id: "hoodie", image: "/bozor/hoodie.svg", category: "daraja", stock: 10, title: "Daraja xudisi", text: "Faqat eng faol o'quvchilar uchun" },
];
