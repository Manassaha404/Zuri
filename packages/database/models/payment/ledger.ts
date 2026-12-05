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
export const ledgerReason = pgEnum("credit_ledger_reason", [
  "purchase",
  "usage",
  "refund",
  "adjustment",
]);
export const creditLedger = pgTable(
  "credit_ledger",
  {
    ledgerId: uuid("ledger_id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.userId, { onDelete: "cascade" }),
    delta: bigint("delta", { mode: "bigint" }).notNull(), // + purchase, - usage
    balanceAfter: bigint("balance_after", { mode: "bigint" }), // balance after this entry
    reason: ledgerReason("reason").notNull(),
    refId: text("ref_id").unique(), // paymentId or requestId                                          // usage only
    inputTokens: integer("input_tokens"), // usage only
    outputTokens: integer("output_tokens"), // usage only
    meta: jsonb("meta").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("credit_ledger_user_created_idx").on(t.userId, t.createdAt)],
);

export type CreditLedgerEntry = typeof creditLedger.$inferSelect;
export type NewCreditLedgerEntry = typeof creditLedger.$inferInsert;
