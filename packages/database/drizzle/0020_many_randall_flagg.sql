DROP INDEX "saved_links_read_later_idx";--> statement-breakpoint
ALTER TABLE "saved_links" DROP COLUMN "read_later";--> statement-breakpoint
ALTER TABLE "saved_links" DROP COLUMN "is_read";--> statement-breakpoint
ALTER TABLE "saved_links" DROP COLUMN "read_at";