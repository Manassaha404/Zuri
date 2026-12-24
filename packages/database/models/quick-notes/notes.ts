import {
  pgTable,
  uuid,
  integer,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { users } from "../users";

export const quickNotes = pgTable(
  "quick_notes",
  {
    noteId: uuid("note_id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.userId, { onDelete: "cascade" }),
    encryptedTitle: text("encrypted_title").notNull(),
    titleIv: text("title_iv").notNull(),
    encryptedContent: text("encrypted_content").notNull(),
    contentIv: text("content_iv").notNull(),
    encryptedTags: text("encrypted_tags").notNull(),
    tagsIv: text("tags_iv").notNull(),
    keyVersion: integer("key_version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("quick_notes_user_idx").on(t.userId),
    index("quick_notes_updated_idx").on(t.updatedAt),
  ],
);

export type QuickNote = typeof quickNotes.$inferSelect;
export type NewQuickNote = typeof quickNotes.$inferInsert;
