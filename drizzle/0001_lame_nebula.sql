CREATE TABLE `auth_account` (
	`id` varchar(255) NOT NULL,
	`accountId` varchar(255) NOT NULL,
	`providerId` varchar(255) NOT NULL,
	`userId` varchar(255) NOT NULL,
	`accessToken` text,
	`refreshToken` text,
	`idToken` text,
	`accessTokenExpiresAt` timestamp,
	`refreshTokenExpiresAt` timestamp,
	`scope` text,
	`password` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `auth_account_id` PRIMARY KEY(`id`),
	CONSTRAINT `auth_account_provider_account_uq` UNIQUE(`providerId`,`accountId`)
);
--> statement-breakpoint
CREATE TABLE `auth_session` (
	`id` varchar(255) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`token` varchar(255) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`ipAddress` varchar(128),
	`userAgent` text,
	`userId` varchar(255) NOT NULL,
	CONSTRAINT `auth_session_id` PRIMARY KEY(`id`),
	CONSTRAINT `auth_session_token_uq` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `auth_user` (
	`id` varchar(255) NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(320) NOT NULL,
	`emailVerified` boolean NOT NULL DEFAULT false,
	`image` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `auth_user_id` PRIMARY KEY(`id`),
	CONSTRAINT `auth_user_email_uq` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `auth_verification` (
	`id` varchar(255) NOT NULL,
	`identifier` varchar(255) NOT NULL,
	`value` text NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `auth_verification_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `profile_consents` (
	`id` varchar(36) NOT NULL,
	`profileId` varchar(36) NOT NULL,
	`actorUserId` varchar(255) NOT NULL,
	`purpose` enum('ai_processing','member_summary_sharing','guardian_consent') NOT NULL,
	`granted` boolean NOT NULL,
	`policyVersion` varchar(32) NOT NULL,
	`grantedAt` timestamp,
	`revokedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `profile_consents_id` PRIMARY KEY(`id`),
	CONSTRAINT `profile_consents_profile_purpose_uq` UNIQUE(`profileId`,`purpose`)
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` varchar(36) NOT NULL,
	`ownerUserId` varchar(255) NOT NULL,
	`displayName` varchar(80) NOT NULL,
	`ageBand` varchar(24),
	`sexForEquation` enum('female','male'),
	`heightCm` int,
	`weightGrams` int,
	`activityLevel` varchar(32),
	`goal` varchar(40),
	`dietaryPreferences` text,
	`allergies` text,
	`units` enum('metric','imperial') NOT NULL DEFAULT 'metric',
	`language` varchar(8) NOT NULL DEFAULT 'en',
	`pinSalt` varchar(64) NOT NULL,
	`pinHash` varchar(128) NOT NULL,
	`pinFailedAttempts` int NOT NULL DEFAULT 0,
	`pinLockedUntil` timestamp,
	`onboardingCompletedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `profiles_id_owner_uq` UNIQUE(`id`,`ownerUserId`)
);
--> statement-breakpoint
CREATE TABLE `target_settings` (
	`profileId` varchar(36) NOT NULL,
	`energyReferenceLowKcal` int,
	`energyReferenceHighKcal` int,
	`targetCaloriesKcal` int,
	`carbohydratePercent` int,
	`proteinPercent` int,
	`fatPercent` int,
	`carbohydratesGrams` int,
	`proteinGrams` int,
	`fatGrams` int,
	`formulaVersion` varchar(64) NOT NULL DEFAULT 'mifflin-st-jeor-1990',
	`isUserEdited` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `target_settings_profileId` PRIMARY KEY(`profileId`)
);
--> statement-breakpoint
ALTER TABLE `auth_account` ADD CONSTRAINT `auth_account_userId_auth_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `auth_user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `auth_session` ADD CONSTRAINT `auth_session_userId_auth_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `auth_user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profile_consents` ADD CONSTRAINT `profile_consents_profileId_profiles_id_fk` FOREIGN KEY (`profileId`) REFERENCES `profiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profile_consents` ADD CONSTRAINT `profile_consents_actorUserId_auth_user_id_fk` FOREIGN KEY (`actorUserId`) REFERENCES `auth_user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profiles` ADD CONSTRAINT `profiles_ownerUserId_auth_user_id_fk` FOREIGN KEY (`ownerUserId`) REFERENCES `auth_user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `target_settings` ADD CONSTRAINT `target_settings_profileId_profiles_id_fk` FOREIGN KEY (`profileId`) REFERENCES `profiles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `auth_account_user_id_idx` ON `auth_account` (`userId`);--> statement-breakpoint
CREATE INDEX `auth_session_user_id_idx` ON `auth_session` (`userId`);--> statement-breakpoint
CREATE INDEX `auth_verification_identifier_idx` ON `auth_verification` (`identifier`);--> statement-breakpoint
CREATE INDEX `profile_consents_actor_idx` ON `profile_consents` (`actorUserId`);--> statement-breakpoint
CREATE INDEX `profiles_owner_user_id_idx` ON `profiles` (`ownerUserId`);