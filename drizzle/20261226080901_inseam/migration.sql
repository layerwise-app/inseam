CREATE TABLE `cut` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`version_id` text DEFAULT '' NOT NULL,
	`item_id` text DEFAULT '' NOT NULL,
	`out` integer DEFAULT false NOT NULL,
	`rank` real,
	`pos` real,
	`seen_at` real DEFAULT 0 NOT NULL,
	CONSTRAINT `cut_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_cut_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `email_day` (
	`day` text PRIMARY KEY,
	`count` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `entry` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`kind` text DEFAULT '' NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`org` text DEFAULT '' NOT NULL,
	`place` text DEFAULT '' NOT NULL,
	`start` text DEFAULT '' NOT NULL,
	`end` text DEFAULT '' NOT NULL,
	`order` real DEFAULT 0 NOT NULL,
	`prev` text DEFAULT '' NOT NULL,
	`changed_at` real DEFAULT 0 NOT NULL,
	CONSTRAINT `entry_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_entry_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `job_ad` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`org` text DEFAULT '' NOT NULL,
	`text` text DEFAULT '' NOT NULL,
	CONSTRAINT `job_ad_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_job_ad_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `line` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`entry_id` text DEFAULT '' NOT NULL,
	`text` text DEFAULT '' NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`order` real DEFAULT 0 NOT NULL,
	`prev` text DEFAULT '' NOT NULL,
	`changed_at` real DEFAULT 0 NOT NULL,
	CONSTRAINT `line_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_line_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `link` (
	`token` text PRIMARY KEY,
	`user_id` text NOT NULL,
	`sent_id` text NOT NULL,
	`on` integer DEFAULT false NOT NULL,
	`opens` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_link_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `page` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`name` text UNIQUE,
	`on` integer DEFAULT false NOT NULL,
	`version_id` text DEFAULT '' NOT NULL,
	`style` text DEFAULT '' NOT NULL,
	`intro` text DEFAULT '' NOT NULL,
	`shows` text DEFAULT '[]' NOT NULL,
	`searchable` integer DEFAULT false NOT NULL,
	`card` text,
	CONSTRAINT `page_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_page_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `photo` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`role` text DEFAULT '' NOT NULL,
	`alt` text DEFAULT '' NOT NULL,
	`caption` text DEFAULT '' NOT NULL,
	`w` real DEFAULT 0 NOT NULL,
	`h` real DEFAULT 0 NOT NULL,
	`order` real DEFAULT 0 NOT NULL,
	`src` text DEFAULT '' NOT NULL,
	`key` text,
	`small_key` text,
	CONSTRAINT `photo_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_photo_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `profile` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`headline` text DEFAULT '' NOT NULL,
	`city` text DEFAULT '' NOT NULL,
	`email` text DEFAULT '' NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`street` text DEFAULT '' NOT NULL,
	`links` text DEFAULT '[]' NOT NULL,
	`help_off` text DEFAULT '[]' NOT NULL,
	CONSTRAINT `profile_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_profile_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `sent_copy` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`version_id` text DEFAULT '' NOT NULL,
	`to` text DEFAULT '' NOT NULL,
	`sent_at` real DEFAULT 0 NOT NULL,
	`style` text DEFAULT '' NOT NULL,
	`paper` text DEFAULT '' NOT NULL,
	`doc` text,
	`letter` text,
	CONSTRAINT `sent_copy_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_sent_copy_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `style` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`style` text DEFAULT '' NOT NULL,
	`paper` text DEFAULT '' NOT NULL,
	CONSTRAINT `style_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_style_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `version` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`alts` text DEFAULT '[]' NOT NULL,
	`deleted` integer DEFAULT false NOT NULL,
	`rev` integer DEFAULT 1 NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`headline` text DEFAULT '' NOT NULL,
	`job_ad_id` text DEFAULT '' NOT NULL,
	`order` real DEFAULT 0 NOT NULL,
	`tape` real DEFAULT 0 NOT NULL,
	`contacts` text DEFAULT '[]' NOT NULL,
	`sections` text DEFAULT '[]' NOT NULL,
	`created_at` real DEFAULT 0 NOT NULL,
	`seen_at` real DEFAULT 0 NOT NULL,
	`letter_date` text DEFAULT '' NOT NULL,
	`letter_to` text DEFAULT '' NOT NULL,
	`letter_body` text DEFAULT '' NOT NULL,
	`letter_closing` text DEFAULT '' NOT NULL,
	CONSTRAINT `version_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_version_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `link_user_idx` ON `link` (`user_id`);