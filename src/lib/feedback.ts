/** Imtihondan keyingi fikr belgilari (server va klient uchun umumiy). */
export const FEEDBACK_TAGS = {
  real: "Haqiqiy imtihonga o'xshaydi",
  hard: "Juda qiyin",
  easy: "Juda oson",
  time: "Vaqt yetmadi",
  unclear: "Chalkash savollar bor",
  ui: "Ilovada noqulaylik",
} as const;
export type FeedbackTag = keyof typeof FEEDBACK_TAGS;
export type FeedbackDto = { rating: number; tags: FeedbackTag[]; comment: string | null };
