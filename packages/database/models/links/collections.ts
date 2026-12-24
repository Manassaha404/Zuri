import { pgTable, uuid, text, timestamp, index } from "drizzle-orm/pg-core";
import { users } from "../users";

export const linkCollections = pgTable(
  "link_collections",
  {
    collectionId: uuid("collection_id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.userId, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    color: text("color").notNull().default("#3b82f6"),
    icon: text("icon").notNull().default("folder"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("link_collections_user_idx").on(t.userId),
    index("link_collections_name_idx").on(t.name),
  ],
);

export type LinkCollection = typeof linkCollections.$inferSelect;
export type NewLinkCollection = typeof linkCollections.$inferInsert;
