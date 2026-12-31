import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const PROFILE_PIN_PATTERN = /^\d{6}$/;
const HASH_BYTES = 64;

export function isValidProfilePin(pin: string): boolean {
  return PROFILE_PIN_PATTERN.test(pin);
}

export function createProfilePinHash(pin: string): { salt: string; hash: string } {
  if (!isValidProfilePin(pin)) {
    throw new RangeError("Profile PIN must contain exactly six digits.");
  }
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, HASH_BYTES).toString("hex");
  return { salt, hash };
}

export function verifyProfilePin(pin: string, salt: string, expectedHash: string): boolean {
  if (!isValidProfilePin(pin) || !/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(expectedHash)) {
    return false;
  }
  const actual = scryptSync(pin, salt, HASH_BYTES);
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
