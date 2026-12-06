import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PDF natija uchun shriftlar (o'zbekcha ʻ ʼ belgilari) serverless funksiyaga qo'shilsin
  outputFileTracingIncludes: {
    "/api/attempts/*/pdf": ["./assets/fonts/*.ttf"],
    // qo'llanmalar (PDF) — public emas, faqat API orqali
    "/api/guides": ["./assets/guides/*.pdf"],
    "/api/guides/*": ["./assets/guides/*.pdf"],
  },
};
export default nextConfig;
