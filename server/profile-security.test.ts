import { describe, expect, it } from "vitest";
import { createProfilePinHash, isValidProfilePin, verifyProfilePin } from "./profile-security";

describe("profile switch PIN security", () => {
  it("accepts only six digits", () => {
    expect(isValidProfilePin("031847")).toBe(true);
    expect(isValidProfilePin("31847")).toBe(false);
    expect(isValidProfilePin("03184a")).toBe(false);
  });

  it("stores a salted hash and verifies without retaining the entered PIN", () => {
    const first = createProfilePinHash("031847");
    const second = createProfilePinHash("031847");
    expect(first.salt).not.toBe(second.salt);
    expect(first.hash).not.toBe("031847");
    expect(verifyProfilePin("031847", first.salt, first.hash)).toBe(true);
    expect(verifyProfilePin("031848", first.salt, first.hash)).toBe(false);
    expect(verifyProfilePin("031847", "bad", first.hash)).toBe(false);
  });
});
