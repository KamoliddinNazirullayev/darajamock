ALTER TABLE "users" ALTER COLUMN "show_in_rating" SET DEFAULT true;--> statement-breakpoint
-- Reytingda ism va rasm endi standart bo'yicha ko'rinadi (avval standart o'chiq edi, ko'pchilik tanlamagan)
UPDATE "users" SET "show_in_rating" = true;
