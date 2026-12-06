import { describe, it, expect } from "vitest";
import { PETS, START_PETS, ratePerSecond, usernameToEmail } from "./pets";

describe("pets rules", () => {
  it("starts with one Billy Shanks", () => expect(START_PETS.billy).toBe(1));
  it("Billy costs 8 and makes 1/s", () => expect(PETS[0]).toMatchObject({ cost: 8, rate: 1 }));
  it("Shark Bait costs 131072 and makes 16384/s", () => expect(PETS[7]).toMatchObject({ cost: 131072, rate: 16384 }));
  it("rate sums pets", () => expect(ratePerSecond({ ...START_PETS, sticky: 2 })).toBe(9));
  it("username email is case-insensitive", () => expect(usernameToEmail("Abc")).toBe(usernameToEmail("abc")));
});
