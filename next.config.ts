import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PDF natija uchun shriftlar (o'zbekcha ʻ ʼ belgilari) serverless funksiyaga qo'shilsin
  outputFileTracingIncludes: {
    "/api/attempts/*/pdf": ["./assets/fonts/*.ttf"],
  },
};
export default nextConfig;
