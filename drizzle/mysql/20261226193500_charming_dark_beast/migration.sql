CREATE TABLE `rate_limit` (
	`key` varchar(191) PRIMARY KEY,
	`attempts` int NOT NULL,
	`expiresAt` bigint NOT NULL
);
--> statement-breakpoint
ALTER TABLE `user` RENAME COLUMN `email_verified` TO `emailVerified`;--> statement-breakpoint
ALTER TABLE `user` RENAME COLUMN `created_at` TO `createdAt`;--> statement-breakpoint
ALTER TABLE `user` RENAME COLUMN `updated_at` TO `updatedAt`;--> statement-breakpoint
ALTER TABLE `user` MODIFY COLUMN `createdAt` timestamp(3) NOT NULL;--> statement-breakpoint
ALTER TABLE `user` MODIFY COLUMN `updatedAt` timestamp(3) NOT NULL;--> statement-breakpoint
CREATE INDEX `rate_limit_expiresAt_idx` ON `rate_limit` (`expiresAt`);