import {
  pgTable,
  uuid,
  timestamp,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { savedLinks } from "./links";
import { linkTags } from "./tags";

export const savedLinkTags = pgTable(
  "saved_link_tags",
  {
    linkId: uuid("link_id")
      .notNull()
      .references(() => savedLinks.linkId, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => linkTags.tagId, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.linkId, t.tagId] }),
    index("saved_link_tags_tag_idx").on(t.tagId),
  ],
);

export type SavedLinkTag = typeof savedLinkTags.$inferSelect;
export type NewSavedLinkTag = typeof savedLinkTags.$inferInsert;
