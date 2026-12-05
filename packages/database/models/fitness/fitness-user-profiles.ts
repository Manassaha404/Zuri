import {
  pgTable,
  uuid,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
import { users } from "../users";

export const fitnessUserProfiles = pgTable("fitness_user_profiles", {
  profileId: uuid("profile_id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.userId, { onDelete: "cascade" }),
  heightCm: doublePrecision("height_cm"),
  weightKg: doublePrecision("weight_kg"),
  age: integer("age"),
  gender: text("gender"),
  activityLevel: text("activity_level").notNull().default("moderate"),
  fitnessGoal: text("fitness_goal").notNull().default("maintain"),
  dailyStepGoal: integer("daily_step_goal").notNull().default(10000),
  strideLengthCm: doublePrecision("stride_length_cm"),
  isOnboarded: boolean("is_onboarded").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type FitnessUserProfileRow = typeof fitnessUserProfiles.$inferSelect;
export type NewFitnessUserProfileRow = typeof fitnessUserProfiles.$inferInsert;
