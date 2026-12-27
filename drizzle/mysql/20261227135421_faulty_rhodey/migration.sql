ALTER TABLE `account` MODIFY COLUMN `accountId` varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE `account` MODIFY COLUMN `providerId` varchar(64) NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `account_provider_unique` ON `account` (`providerId`,`accountId`);