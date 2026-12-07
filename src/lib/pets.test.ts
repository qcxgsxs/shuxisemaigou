import { describe, it, expect } from "vitest";
import {
  PEN_CAPACITY,
  PEN_COST,
  PETS,
  START_PEN_COUNT,
  START_PETS,
  capacityForPens,
  distributePets,
  hasPetSpace,
  normalizePenCount,
  ratePerSecond,
  sellPrice,
  usernameToEmail,
} from "./pets";

describe("pets rules", () => {
  it("starts with one Billy Shanks", () => expect(START_PETS.billy).toBe(1));
  it("Billy costs 8 and makes 1/s", () => expect(PETS[0]).toMatchObject({ cost: 8, rate: 1 }));
  it("Shark Bait costs 131072 and makes 16384/s", () => expect(PETS[7]).toMatchObject({ cost: 131072, rate: 16384 }));
  it("rate sums pets", () => expect(ratePerSecond({ ...START_PETS, sticky: 2 })).toBe(9));
  it("username email is case-insensitive", () => expect(usernameToEmail("Abc")).toBe(usernameToEmail("abc")));
});

describe("pet pen rules", () => {
  it("gives each player two pens with ten spaces each", () => {
    expect(START_PEN_COUNT).toBe(2);
    expect(PEN_CAPACITY).toBe(10);
    expect(capacityForPens(START_PEN_COUNT)).toBe(20);
  });

  it("charges exactly 1048576 points for a new pen", () => expect(PEN_COST).toBe(1048576));

  it("blocks purchases when all twenty starting spaces are full", () => {
    expect(hasPetSpace({ ...START_PETS, billy: 20 }, 2)).toBe(false);
    expect(hasPetSpace({ ...START_PETS, billy: 19 }, 2)).toBe(true);
  });

  it("sells pets for exactly half their purchase price", () => {
    expect(sellPrice(PETS[0]!.cost)).toBe(4);
    expect(sellPrice(PETS[7]!.cost)).toBe(65536);
  });

  it("fills the first pen before putting pets in the next one", () => {
    const pens = distributePets({ ...START_PETS, billy: 11 }, 2);
    expect(pens.map((pen) => pen.length)).toEqual([10, 1]);
  });

  it("keeps enough pens for every pet in an existing save", () => {
    expect(normalizePenCount(2, { ...START_PETS, billy: 21 })).toBe(3);
  });
});
