CREATE TABLE "link_collections" (
	"collection_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"color" text DEFAULT '#3b82f6' NOT NULL,
	"icon" text DEFAULT 'folder' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "link_tags" (
	"tag_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text DEFAULT '#64748b' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_links" (
	"link_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"collection_id" uuid,
	"url" text NOT NULL,
	"normalized_url" text NOT NULL,
	"domain" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"favicon_url" text,
	"preview_image_url" text,
	"note" text,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"read_later" boolean DEFAULT false NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_link_tags" (
	"link_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_link_tags_link_id_tag_id_pk" PRIMARY KEY("link_id","tag_id")
);
--> statement-breakpoint
ALTER TABLE "link_collections" ADD CONSTRAINT "link_collections_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "link_tags" ADD CONSTRAINT "link_tags_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_links" ADD CONSTRAINT "saved_links_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_links" ADD CONSTRAINT "saved_links_collection_id_link_collections_collection_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."link_collections"("collection_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_link_tags" ADD CONSTRAINT "saved_link_tags_link_id_saved_links_link_id_fk" FOREIGN KEY ("link_id") REFERENCES "public"."saved_links"("link_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_link_tags" ADD CONSTRAINT "saved_link_tags_tag_id_link_tags_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."link_tags"("tag_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "link_collections_user_idx" ON "link_collections" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "link_collections_name_idx" ON "link_collections" USING btree ("name");--> statement-breakpoint
CREATE INDEX "link_tags_user_idx" ON "link_tags" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "link_tags_user_name_uniq" ON "link_tags" USING btree ("user_id","name");--> statement-breakpoint
CREATE INDEX "saved_links_user_idx" ON "saved_links" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_links_user_normalized_uniq" ON "saved_links" USING btree ("user_id","normalized_url");--> statement-breakpoint
CREATE INDEX "saved_links_collection_idx" ON "saved_links" USING btree ("collection_id");--> statement-breakpoint
CREATE INDEX "saved_links_favorite_idx" ON "saved_links" USING btree ("is_favorite");--> statement-breakpoint
CREATE INDEX "saved_links_read_later_idx" ON "saved_links" USING btree ("read_later");--> statement-breakpoint
CREATE INDEX "saved_links_created_idx" ON "saved_links" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "saved_link_tags_tag_idx" ON "saved_link_tags" USING btree ("tag_id");