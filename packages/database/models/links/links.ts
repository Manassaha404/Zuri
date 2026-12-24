import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "../users";
import { linkCollections } from "./collections";

export const savedLinks = pgTable(
  "saved_links",
  {
    linkId: uuid("link_id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.userId, { onDelete: "cascade" }),
    collectionId: uuid("collection_id").references(
      () => linkCollections.collectionId,
      { onDelete: "set null" },
    ),
    url: text("url").notNull(),
    normalizedUrl: text("normalized_url").notNull(),
    domain: text("domain").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    faviconUrl: text("favicon_url"),
    previewImageUrl: text("preview_image_url"),
    note: text("note"),
    isFavorite: boolean("is_favorite").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("saved_links_user_idx").on(t.userId),
    uniqueIndex("saved_links_user_normalized_uniq").on(
      t.userId,
      t.normalizedUrl,
    ),
    index("saved_links_collection_idx").on(t.collectionId),
    index("saved_links_favorite_idx").on(t.isFavorite),
    index("saved_links_created_idx").on(t.createdAt),
  ],
);

export type SavedLink = typeof savedLinks.$inferSelect;
export type NewSavedLink = typeof savedLinks.$inferInsert;
