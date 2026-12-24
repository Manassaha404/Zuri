import {
  pgTable,
  uuid,
  integer,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "../users";

export const quickNoteVaults = pgTable(
  "quick_note_vaults",
  {
    vaultId: uuid("vault_id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.userId, { onDelete: "cascade" }),
    version: integer("version").notNull().default(1),
    kdfIterations: integer("kdf_iterations").notNull().default(600000),
    passwordSalt: text("password_salt").notNull(),
    passwordWrapIv: text("password_wrap_iv").notNull(),
    wrappedKeyByPassword: text("wrapped_key_by_password").notNull(),
    recoverySalt: text("recovery_salt").notNull(),
    recoveryWrapIv: text("recovery_wrap_iv").notNull(),
    wrappedKeyByRecovery: text("wrapped_key_by_recovery").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("quick_note_vaults_user_idx").on(t.userId)],
);

export type QuickNoteVault = typeof quickNoteVaults.$inferSelect;
export type NewQuickNoteVault = typeof quickNoteVaults.$inferInsert;
