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
import { creditPacks } from "./packs";
export const orderStatus = pgEnum("credit_order_status", [
  "created",
  "paid",
  "failed",
  "refunded",
]);
export const creditOrders = pgTable(
  "credit_orders",
  {
    orderId: uuid("order_id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.userId, { onDelete: "cascade" }),
    packId: uuid("pack_id")
      .notNull()
      .references(() => creditPacks.packId),
    razorpayOrderId: text("razorpay_order_id").notNull().unique(),
    razorpayPaymentId: text("razorpay_payment_id").unique(),
    amountPaise: integer("amount_paise").notNull(),
    credits: bigint("credits", { mode: "bigint" }).notNull(),
    status: orderStatus("status").notNull().default("created"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [
    index("credit_orders_user_idx").on(t.userId),
    index("credit_orders_pack_idx").on(t.packId),
  ],
);

export type CreditOrder = typeof creditOrders.$inferSelect;
export type NewCreditOrder = typeof creditOrders.$inferInsert;
