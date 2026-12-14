CREATE TABLE "oss_doc_pages" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"section" text NOT NULL,
	"slug" text DEFAULT '' NOT NULL,
	"label" text NOT NULL,
	"title" text,
	"content" text DEFAULT '' NOT NULL,
	"source_path" text,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oss_projects" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tagline" text NOT NULL,
	"summary" text,
	"install" text,
	"version" text,
	"license" text,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"repo_url" text,
	"repo_branch" text DEFAULT 'main' NOT NULL,
	"package_url" text,
	"package_label" text,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "oss_doc_pages" ADD CONSTRAINT "oss_doc_pages_project_id_oss_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."oss_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "oss_doc_pages_project_slug_idx" ON "oss_doc_pages" USING btree ("project_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "oss_projects_slug_idx" ON "oss_projects" USING btree ("slug");