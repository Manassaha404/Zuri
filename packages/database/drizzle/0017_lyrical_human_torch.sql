CREATE TABLE "fitness_user_profiles" (
	"profile_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"height_cm" double precision,
	"weight_kg" double precision,
	"age" integer,
	"gender" text,
	"activity_level" text DEFAULT 'moderate' NOT NULL,
	"fitness_goal" text DEFAULT 'maintain' NOT NULL,
	"daily_step_goal" integer DEFAULT 10000 NOT NULL,
	"stride_length_cm" double precision,
	"is_onboarded" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fitness_user_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "fitness_cardio_sessions" ADD COLUMN "steps" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "fitness_cardio_sessions" ADD COLUMN "pace_min_per_km" double precision;--> statement-breakpoint
ALTER TABLE "fitness_cardio_sessions" ADD COLUMN "stride_length_cm" double precision;--> statement-breakpoint
ALTER TABLE "fitness_cardio_sessions" ADD COLUMN "is_auto_calculated" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "fitness_user_profiles" ADD CONSTRAINT "fitness_user_profiles_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;