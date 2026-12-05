CREATE TYPE "public"."credit_order_status" AS ENUM('created', 'paid', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."credit_ledger_reason" AS ENUM('purchase', 'usage', 'refund', 'adjustment');--> statement-breakpoint
CREATE TABLE "credit_packs" (
	"pack_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"amount_paise" integer NOT NULL,
	"credits" bigint NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_packs_key_unique" UNIQUE("key"),
	CONSTRAINT "credit_packs_credits_positive" CHECK ("credit_packs"."credits" > 0)
);
--> statement-breakpoint
CREATE TABLE "credit_orders" (
	"order_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"pack_id" uuid NOT NULL,
	"razorpay_order_id" text NOT NULL,
	"razorpay_payment_id" text,
	"amount_paise" integer NOT NULL,
	"credits" bigint NOT NULL,
	"status" "credit_order_status" DEFAULT 'created' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	CONSTRAINT "credit_orders_razorpay_order_id_unique" UNIQUE("razorpay_order_id"),
	CONSTRAINT "credit_orders_razorpay_payment_id_unique" UNIQUE("razorpay_payment_id")
);
--> statement-breakpoint
CREATE TABLE "credit_ledger" (
	"ledger_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"delta" bigint NOT NULL,
	"balance_after" bigint,
	"reason" "credit_ledger_reason" NOT NULL,
	"ref_id" text,
	"input_tokens" integer,
	"output_tokens" integer,
	"meta" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_ledger_ref_id_unique" UNIQUE("ref_id")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "credits" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_orders" ADD CONSTRAINT "credit_orders_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_orders" ADD CONSTRAINT "credit_orders_pack_id_credit_packs_pack_id_fk" FOREIGN KEY ("pack_id") REFERENCES "public"."credit_packs"("pack_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "credit_orders_user_idx" ON "credit_orders" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "credit_orders_pack_idx" ON "credit_orders" USING btree ("pack_id");--> statement-breakpoint
CREATE INDEX "credit_ledger_user_created_idx" ON "credit_ledger" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "access_token";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "refresh_token";--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "credits_non_negative" CHECK ("users"."credits" >= 0);