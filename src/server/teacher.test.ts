import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { assignments, invites } from "@/db/schema";
import { saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { createInvite, redeemInvite } from "./access";
import {
  assignmentMessages, createAssignment, dueReminders, groupXlsx, logPractice, myAssignments, teacherGroup, teacherOverview, teacherResult, teacherStudent,
} from "./teacher";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const KEY1 = json.questions[0].correct as string;
const T0 = new Date("2026-12-01T06:00:00Z");

let db: Db;
let teacher: { id: number }, other: { id: number }, codeA: string, codeB: string;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  delete process.env.ADMIN_TELEGRAM_IDS;
  teacher = await upsertUser(db, { id: 500 });
  other = await upsertUser(db, { id: 501 });
  codeA = (await createInvite(db, { maxUses: 10, note: "11-A" })).code;
  codeB = (await createInvite(db, { maxUses: 10, note: "11-B" })).code;
  await db.update(invites).set({ teacherId: 500 }).where(eq(invites.code, codeA));
  await db.update(invites).set({ teacherId: 501 }).where(eq(invites.code, codeB));
});

async function student(tg: number, code: string, name: string, given: Record<string, string> | null) {
  await redeemInvite(db, { id: tg, first_name: name }, code);
  const u = await upsertUser(db, { id: tg, first_name: name });
  let attemptId = 0;
  if (given) {
    ({ attemptId } = await startAttempt(db, u.id, "v07", T0));
    for (const [k, v] of Object.entries(given)) await saveAnswer(db, u.id, attemptId, k, v, T0);
    await submitAttempt(db, u.id, attemptId, new Date(T0.getTime() + 60_000));
  }
  return { u, attemptId };
}

describe("o'qituvchi paneli: ruxsat va ma'lumot", () => {
  it("o'qituvchi faqat o'z guruhini va o'quvchilarini ko'radi; o'quvchi 403", async () => {
    const ali = await student(1, codeA, "Ali", { "1": KEY1 });
    const begona = await student(2, codeB, "Begona", {});
    const ov = await teacherOverview(db, teacher.id);
    expect(ov.groups.map((g) => g.code)).toEqual([codeA]);
    await expect(teacherGroup(db, teacher.id, codeB)).rejects.toMatchObject({ status: 403 });
    await expect(teacherStudent(db, teacher.id, begona.u.id)).rejects.toMatchObject({ status: 403 });
    await expect(teacherResult(db, teacher.id, begona.attemptId)).rejects.toMatchObject({ status: 403 });
    await expect(teacherOverview(db, ali.u.id)).rejects.toMatchObject({ status: 403 });
    expect((await teacherResult(db, teacher.id, ali.attemptId)).units.find((u) => u.key === "1")!.correct).toBe(true);
    expect((await teacherStudent(db, teacher.id, ali.u.id)).history).toHaveLength(1);
    // admin (codeB o'qituvchisi): panel ro'yxatida faqat o'zinikilar, lekin istalgan guruh natijasini ochadi
    process.env.ADMIN_TELEGRAM_IDS = "501";
    expect((await teacherOverview(db, other.id)).groups.map((g) => g.code)).toEqual([codeB]);
    expect((await teacherGroup(db, other.id, codeA)).code).toBe(codeA);
    // o'qituvchi bo'lmagan admin: bo'sh ro'yxat (menyuda panel yo'q)
    const boss = await upsertUser(db, { id: 777 });
    process.env.ADMIN_TELEGRAM_IDS = "501,777";
    expect(await teacherOverview(db, boss.id)).toEqual({ admin: true, groups: [] });
    // o'chirilgan guruh o'qituvchi ro'yxatida ko'rinmaydi
    await db.update(invites).set({ disabled: true }).where(eq(invites.code, codeA));
    await expect(teacherOverview(db, teacher.id)).rejects.toMatchObject({ status: 403 });
  });

  it("issiqlik xaritasi: mavzular bo'yicha %, eng yaxshi natija bo'yicha tartib", async () => {
    await student(1, codeA, "Ali", { "1": KEY1 });
    await student(3, codeA, "Vali", {});
    await student(4, codeA, "Hali topshirmagan", null);
    const g = await teacherGroup(db, teacher.id, codeA);
    expect(g.members.map((m) => m.name)).toEqual(["Ali", "Vali", "Hali topshirmagan"]);
    const ali = g.members[0];
    expect(ali.topics.jahon_orta).toBeGreaterThan(0);
    expect(g.members[1].topics.jahon_orta).toBe(0);
    expect(g.members[2].attempts).toBe(0);
    expect(g.topics.length).toBeGreaterThan(3);
  });

  it("Excel fayl yaratiladi (xlsx zip imzosi)", async () => {
    await student(1, codeA, "Ali", { "1": KEY1 });
    const { buffer, fileName } = await groupXlsx(db, teacher.id, codeA);
    expect(fileName).toMatch(/^DARAJA_11-A_\d{4}-\d{2}-\d{2}\.xlsx$/);
    expect(buffer.subarray(0, 2).toString()).toBe("PK");
    await expect(groupXlsx(db, teacher.id, codeB)).rejects.toMatchObject({ status: 403 });
  });
});

describe("uyga vazifa", () => {
  it("variant va mavzu vazifalari, avtomatik bajarilish, xabarlar va muddat eslatmasi", async () => {
    const ali = await student(1, codeA, "Ali", null);
    const vali = await student(3, codeA, "Vali", null);
    await expect(createAssignment(db, teacher.id, { code: codeB, kind: "variant", variantId: "v07", dueDay: "2026-12-05" }, T0)).rejects.toMatchObject({ status: 403 });
    await expect(createAssignment(db, teacher.id, { code: codeA, kind: "variant", variantId: "v99", dueDay: "2026-12-05" }, T0)).rejects.toMatchObject({ status: 400 });
    await expect(createAssignment(db, teacher.id, { code: codeA, kind: "topic", topic: "jahon_orta", target: 3, dueDay: "2026-11-01" }, T0)).rejects.toThrow("Muddat");

    const av = await createAssignment(db, teacher.id, { code: codeA, kind: "variant", variantId: "v07", dueDay: "2026-12-02", note: "Dushanbagacha" }, T0);
    const at = await createAssignment(db, teacher.id, { code: codeA, kind: "topic", topic: "jahon_orta", target: 3, dueDay: "2026-12-05" }, T0);
    const msgs = await assignmentMessages(db, av);
    expect(msgs.map((m) => m.telegramId).sort()).toEqual([1, 3]);
    expect(msgs[0].text).toContain("1-variant");

    // Ali variantni yechadi, mavzudan 3 xil savol mashq qiladi (bittasi takror)
    const later = new Date(T0.getTime() + 3600_000);
    const { attemptId } = await startAttempt(db, ali.u.id, "v07", later);
    await submitAttempt(db, ali.u.id, attemptId, new Date(later.getTime() + 60_000));
    for (const l of ["1", "1", "11", "26"]) await logPractice(db, ali.u.id, "v07", l, "jahon_orta", true, later);
    await logPractice(db, vali.u.id, "v07", "1", "jahon_orta", false, later);

    const mine = await myAssignments(db, ali.u.id, later);
    expect(mine.map((a) => [a.kind, a.done, a.progress])).toEqual([["variant", true, 1], ["topic", true, 3]]);
    const vm = await myAssignments(db, vali.u.id, later);
    expect(vm.find((a) => a.kind === "topic")!.progress).toBe(1);
    const g = await teacherGroup(db, teacher.id, codeA);
    expect(g.assignments.find((a) => a.id === av.id)).toMatchObject({ done: 1, total: 2 });

    // muddatdan bir kun oldin: faqat bajarmaganlarga, bir marta
    const rem = await dueReminders(db, new Date("2026-12-01T10:00:00Z"));
    expect(rem.map((r) => r.telegramId)).toEqual([3]);
    expect(await dueReminders(db, new Date("2026-12-01T12:00:00Z"))).toHaveLength(0);
    void at; void assignments;
  });
});
