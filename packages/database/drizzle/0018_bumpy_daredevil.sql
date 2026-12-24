CREATE TABLE "quick_note_vaults" (
	"vault_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"kdf_iterations" integer DEFAULT 600000 NOT NULL,
	"password_salt" text NOT NULL,
	"password_wrap_iv" text NOT NULL,
	"wrapped_key_by_password" text NOT NULL,
	"recovery_salt" text NOT NULL,
	"recovery_wrap_iv" text NOT NULL,
	"wrapped_key_by_recovery" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quick_notes" (
	"note_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"encrypted_title" text NOT NULL,
	"title_iv" text NOT NULL,
	"encrypted_content" text NOT NULL,
	"content_iv" text NOT NULL,
	"encrypted_tags" text NOT NULL,
	"tags_iv" text NOT NULL,
	"key_version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quick_note_vaults" ADD CONSTRAINT "quick_note_vaults_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quick_notes" ADD CONSTRAINT "quick_notes_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "quick_note_vaults_user_idx" ON "quick_note_vaults" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "quick_notes_user_idx" ON "quick_notes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "quick_notes_updated_idx" ON "quick_notes" USING btree ("updated_at");