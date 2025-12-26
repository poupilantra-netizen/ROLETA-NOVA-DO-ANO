CREATE TABLE "admin_security_token" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_id" integer NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "affiliate_commissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"affiliate_id" integer NOT NULL,
	"referred_user_id" integer NOT NULL,
	"deposit_id" integer NOT NULL,
	"deposit_amount" integer NOT NULL,
	"commission_rate" integer NOT NULL,
	"commission_amount" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manager_commissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"manager_id" integer NOT NULL,
	"affiliate_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"deposit_id" integer NOT NULL,
	"deposit_amount" integer NOT NULL,
	"manager_rate" integer NOT NULL,
	"affiliate_rate" integer NOT NULL,
	"manager_amount" integer NOT NULL,
	"affiliate_amount" integer NOT NULL,
	"admin_amount" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_gateway_config" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider" text DEFAULT 'bspay' NOT NULL,
	"client_id" text NOT NULL,
	"client_secret" text NOT NULL,
	"split_username" text,
	"split_percentage" integer DEFAULT 5,
	"is_active" boolean DEFAULT true,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "spins" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"wheel_type" text NOT NULL,
	"prize_label" text NOT NULL,
	"payout" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"type" text NOT NULL,
	"amount" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"pix_key" text,
	"is_skipped" boolean DEFAULT false NOT NULL,
	"bspay_transaction_id" text,
	"qr_code" text,
	"qr_code_text" text,
	"expires_at" timestamp,
	"paid_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"full_name" text,
	"email" text,
	"phone" text,
	"role" text DEFAULT 'user' NOT NULL,
	"balance" integer DEFAULT 0 NOT NULL,
	"balance_rollover" integer DEFAULT 0 NOT NULL,
	"balance_bonus" integer DEFAULT 0 NOT NULL,
	"balance_blocked" integer DEFAULT 0 NOT NULL,
	"balance_affiliate" integer DEFAULT 0 NOT NULL,
	"balance_demo" integer DEFAULT 0 NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"demo_multiplier" integer DEFAULT 300 NOT NULL,
	"affiliate_commission" integer DEFAULT 0 NOT NULL,
	"manager_commission" integer DEFAULT 0 NOT NULL,
	"manager_id" integer,
	"referral_code" text,
	"referred_by" text,
	"is_admin" boolean DEFAULT false NOT NULL,
	"skip_ratio" integer DEFAULT 0 NOT NULL,
	"skip_counter" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_referral_code_unique" UNIQUE("referral_code")
);
--> statement-breakpoint
CREATE TABLE "wheel_config" (
	"id" serial PRIMARY KEY NOT NULL,
	"wheel_type" text NOT NULL,
	"sector_number" integer NOT NULL,
	"weight" integer DEFAULT 0 NOT NULL,
	"user_type" text DEFAULT 'normal' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_security_token" ADD CONSTRAINT "admin_security_token_admin_id_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_gateway_config" ADD CONSTRAINT "payment_gateway_config_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;