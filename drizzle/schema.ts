import {
  boolean,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Legacy starter table. VitalTrack app accounts use Better Auth's separate
 * auth_* tables below; this table remains intact and is not used for login.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Better Auth account tables use independent names and IDs. They do not reuse
// the Manus OAuth `users` table or its webdev_app_session cookie.
export const authUsers = mysqlTable(
  "auth_user",
  {
    id: varchar("id", { length: 255 }).primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    emailVerified: boolean("emailVerified").default(false).notNull(),
    image: text("image"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("auth_user_email_uq").on(table.email)],
);

export const authSessions = mysqlTable(
  "auth_session",
  {
    id: varchar("id", { length: 255 }).primaryKey(),
    expiresAt: timestamp("expiresAt").notNull(),
    token: varchar("token", { length: 255 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    ipAddress: varchar("ipAddress", { length: 128 }),
    userAgent: text("userAgent"),
    userId: varchar("userId", { length: 255 })
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
  },
  table => [
    uniqueIndex("auth_session_token_uq").on(table.token),
    index("auth_session_user_id_idx").on(table.userId),
  ],
);

export const authAccounts = mysqlTable(
  "auth_account",
  {
    id: varchar("id", { length: 255 }).primaryKey(),
    accountId: varchar("accountId", { length: 255 }).notNull(),
    providerId: varchar("providerId", { length: 255 }).notNull(),
    userId: varchar("userId", { length: 255 })
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    accessToken: text("accessToken"),
    refreshToken: text("refreshToken"),
    idToken: text("idToken"),
    accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
    refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("auth_account_user_id_idx").on(table.userId),
    uniqueIndex("auth_account_provider_account_uq").on(table.providerId, table.accountId),
  ],
);

export const authVerifications = mysqlTable(
  "auth_verification",
  {
    id: varchar("id", { length: 255 }).primaryKey(),
    identifier: varchar("identifier", { length: 255 }).notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expiresAt").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("auth_verification_identifier_idx").on(table.identifier)],
);

export const profiles = mysqlTable(
  "profiles",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    ownerUserId: varchar("ownerUserId", { length: 255 })
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    displayName: varchar("displayName", { length: 80 }).notNull(),
    ageBand: varchar("ageBand", { length: 24 }),
    sexForEquation: mysqlEnum("sexForEquation", ["female", "male"]),
    heightCm: int("heightCm"),
    weightGrams: int("weightGrams"),
    activityLevel: varchar("activityLevel", { length: 32 }),
    goal: varchar("goal", { length: 40 }),
    dietaryPreferences: text("dietaryPreferences"),
    allergies: text("allergies"),
    units: mysqlEnum("units", ["metric", "imperial"]).default("metric").notNull(),
    language: varchar("language", { length: 8 }).default("en").notNull(),
    pinSalt: varchar("pinSalt", { length: 64 }).notNull(),
    pinHash: varchar("pinHash", { length: 128 }).notNull(),
    pinFailedAttempts: int("pinFailedAttempts").default(0).notNull(),
    pinLockedUntil: timestamp("pinLockedUntil"),
    onboardingCompletedAt: timestamp("onboardingCompletedAt").defaultNow().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("profiles_owner_user_id_idx").on(table.ownerUserId),
    uniqueIndex("profiles_id_owner_uq").on(table.id, table.ownerUserId),
  ],
);

export const targetSettings = mysqlTable("target_settings", {
  profileId: varchar("profileId", { length: 36 })
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  energyReferenceLowKcal: int("energyReferenceLowKcal"),
  energyReferenceHighKcal: int("energyReferenceHighKcal"),
  targetCaloriesKcal: int("targetCaloriesKcal"),
  carbohydratePercent: int("carbohydratePercent"),
  proteinPercent: int("proteinPercent"),
  fatPercent: int("fatPercent"),
  carbohydratesGrams: int("carbohydratesGrams"),
  proteinGrams: int("proteinGrams"),
  fatGrams: int("fatGrams"),
  formulaVersion: varchar("formulaVersion", { length: 64 })
    .default("mifflin-st-jeor-1990")
    .notNull(),
  isUserEdited: boolean("isUserEdited").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const profileConsents = mysqlTable(
  "profile_consents",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    profileId: varchar("profileId", { length: 36 })
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    actorUserId: varchar("actorUserId", { length: 255 })
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    purpose: mysqlEnum("purpose", [
      "ai_processing",
      "member_summary_sharing",
      "guardian_consent",
    ]).notNull(),
    granted: boolean("granted").notNull(),
    policyVersion: varchar("policyVersion", { length: 32 }).notNull(),
    grantedAt: timestamp("grantedAt"),
    revokedAt: timestamp("revokedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("profile_consents_profile_purpose_uq").on(table.profileId, table.purpose),
    index("profile_consents_actor_idx").on(table.actorUserId),
  ],
);

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
