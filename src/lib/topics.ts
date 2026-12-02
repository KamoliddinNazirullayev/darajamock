/** Savol mavzulari (variant JSON'idagi `topic`). Tartib natija ekranidagi tartib. */
export const TOPICS = {
  jahon_qadimgi: "Jahon: qadimgi dunyo",
  jahon_orta: "Jahon: o'rta asrlar",
  jahon_yangi: "Jahon: yangi davr",
  jahon_eng_yangi: "Jahon: eng yangi davr",
  vatan_orta: "O'zbekiston: qadimgi va o'rta asrlar",
  vatan_xonlik: "O'zbekiston: xonliklar davri",
  vatan_xx: "O'zbekiston: XX asr va mustaqillik",
  atamalar: "Tarixiy atamalar",
  aralash: "Aralash",
} as const;

export type TopicId = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as [TopicId, ...TopicId[]];
export const topicLabel = (id: string | null | undefined) => (id && id in TOPICS ? TOPICS[id as TopicId] : "Boshqa");
