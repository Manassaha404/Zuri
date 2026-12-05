// db/schema/credits.ts
import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  text,
  bigint,
  integer,
  boolean,
  jsonb,
  timestamp,
  index,
  check,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "../users";

export const creditPacks = pgTable(
  "credit_packs",
  {
    packId: uuid("pack_id").primaryKey().defaultRandom(),
    key: text("key").notNull().unique(),
    name: text("name").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    credits: bigint("credits", { mode: "bigint" }).notNull(),
    isActive: boolean("is_active").notNull().default(true), // hide a pack instead of deleting it
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [check("credit_packs_credits_positive", sql`${t.credits} > 0`)],
);

export type CreditPack = typeof creditPacks.$inferSelect;
export type NewCreditPack = typeof creditPacks.$inferInsert;
