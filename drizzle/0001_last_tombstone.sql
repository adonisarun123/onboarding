CREATE TABLE `analytics_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`section_id` int,
	`event_type` enum('section_view','section_complete','search','login','logout') NOT NULL,
	`metadata` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `analytics_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `handbook_sections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(100) NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`content` text NOT NULL,
	`order_index` int NOT NULL,
	`icon` varchar(50),
	`estimated_read_time` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `handbook_sections_id` PRIMARY KEY(`id`),
	CONSTRAINT `handbook_sections_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `user_progress` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`section_id` int NOT NULL,
	`completed` boolean NOT NULL DEFAULT false,
	`completed_at` timestamp,
	`last_viewed_at` timestamp NOT NULL DEFAULT (now()),
	`time_spent_seconds` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_progress_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `analytics_user_id_idx` ON `analytics_events` (`user_id`);--> statement-breakpoint
CREATE INDEX `analytics_event_type_idx` ON `analytics_events` (`event_type`);--> statement-breakpoint
CREATE INDEX `analytics_created_at_idx` ON `analytics_events` (`createdAt`);--> statement-breakpoint
CREATE INDEX `user_id_idx` ON `user_progress` (`user_id`);--> statement-breakpoint
CREATE INDEX `section_id_idx` ON `user_progress` (`section_id`);