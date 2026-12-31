import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { authUsers, profiles, targetSettings } from "../drizzle/schema";
import { getDb } from "./db";
import { getOwnedProfile } from "./profile-service";

const database = await getDb();
if (!database) throw new Error("Isolated DATABASE_URL is required for this integration check.");

const ownerId = `vt-test-owner-${randomUUID()}`;
const otherId = `vt-test-other-${randomUUID()}`;
const profileId = randomUUID();

try {
  await database.insert(authUsers).values([
    { id: ownerId, name: "Test Owner", email: `${ownerId}@example.test`, emailVerified: true },
    { id: otherId, name: "Other Account", email: `${otherId}@example.test`, emailVerified: true },
  ]);
  await database.insert(profiles).values({
    id: profileId,
    ownerUserId: ownerId,
    displayName: "Private test profile",
    pinSalt: "a".repeat(32),
    pinHash: "b".repeat(128),
    units: "metric",
    language: "en",
  });
  await database.insert(targetSettings).values({
    profileId,
    formulaVersion: "mifflin-st-jeor-1990",
    isUserEdited: false,
  });

  assert.equal((await getOwnedProfile(profileId, ownerId))?.displayName, "Private test profile");
  assert.equal(await getOwnedProfile(profileId, otherId), null);
  console.log("Profile ownership isolation passed in the isolated database.");
} finally {
  try {
    await database.delete(targetSettings).where(eq(targetSettings.profileId, profileId));
    await database.delete(profiles).where(eq(profiles.id, profileId));
    await database.delete(authUsers).where(eq(authUsers.id, ownerId));
    await database.delete(authUsers).where(eq(authUsers.id, otherId));
  } finally {
    await database.$client.end();
  }
}
