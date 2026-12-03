import { handle } from "@/server/http";
import { profile, saveProfile } from "@/server/me";
import { track } from "@/server/monitor";
import { defer } from "@/server/notify";

/** GET /api/profile — foydalanuvchi profili (registered=false bo'lsa anketa ko'rsatiladi). */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => {
    defer(() => track(db, userId, "app_open"));
    return profile(db, userId);
  });
}

/** PUT /api/profile { fullName, region, school?, grade, targetLevel? } — anketa / tahrirlash. */
export async function PUT(req: Request) {
  const body = await req.clone().json().catch(() => ({}));
  return handle(req, ({ db, userId }) => saveProfile(db, userId, body));
}
