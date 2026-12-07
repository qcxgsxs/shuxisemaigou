import billy from "@/assets/billy.jpg.asset.json";
import sticky from "@/assets/sticky.jpg.asset.json";
import mango from "@/assets/mango.jpg.asset.json";
import coral from "@/assets/coral.jpg.asset.json";
import sally from "@/assets/sally.jpg.asset.json";
import byron from "@/assets/byron.jpg.asset.json";
import fondue from "@/assets/fondue.jpg.asset.json";
import shark from "@/assets/shark.jpg.asset.json";

export type PetId = "billy" | "sticky" | "mango" | "coral" | "sally" | "byron" | "fondue" | "shark";
export type Pets = Record<PetId, number>;

export const PETS: { id: PetId; name: string; rate: number; cost: number; img: string }[] = [
  { id: "billy", name: "Billy Shanks", rate: 1, cost: 8, img: billy.url },
  { id: "sticky", name: "Sticky Licky", rate: 4, cost: 32, img: sticky.url },
  { id: "mango", name: "Mango Tango", rate: 16, cost: 128, img: mango.url },
  { id: "coral", name: "Coral Crocodile", rate: 64, cost: 512, img: coral.url },
  { id: "sally", name: "Slurpee Sall", rate: 256, cost: 2048, img: sally.url },
  { id: "byron", name: "Byron", rate: 1024, cost: 8192, img: byron.url },
  { id: "fondue", name: "Fondue", rate: 4096, cost: 32768, img: fondue.url },
  { id: "shark", name: "Shark Bait", rate: 16384, cost: 131072, img: shark.url },
];

export const START_PETS: Pets = { billy: 1, sticky: 0, mango: 0, coral: 0, sally: 0, byron: 0, fondue: 0, shark: 0 };
export const PEN_CAPACITY = 10;
export const START_PEN_COUNT = 2;
export const PEN_COST = 1048576;

export function normalizePets(raw: unknown): Pets {
  const p = { ...START_PETS, billy: 0 };
  const r = (raw ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(p) as PetId[]) {
    const v = Number(r[k] ?? (k === "billy" ? 1 : 0));
    p[k] = Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }
  return p;
}

export function countPets(pets: Pets) {
  return Object.values(pets).reduce((sum, count) => sum + count, 0);
}

export function capacityForPens(penCount: number) {
  return penCount * PEN_CAPACITY;
}

export function requiredPenCount(pets: Pets) {
  return Math.max(START_PEN_COUNT, Math.ceil(countPets(pets) / PEN_CAPACITY));
}

export function normalizePenCount(raw: unknown, pets: Pets) {
  const value = Number(raw);
  const saved = Number.isFinite(value) && value >= START_PEN_COUNT ? Math.floor(value) : START_PEN_COUNT;
  return Math.max(saved, requiredPenCount(pets));
}

export function hasPetSpace(pets: Pets, penCount: number) {
  return countPets(pets) < capacityForPens(penCount);
}

export function sellPrice(cost: number) {
  return cost / 2;
}

export function distributePets(pets: Pets, penCount: number): PetId[][] {
  const pens = Array.from({ length: penCount }, () => [] as PetId[]);
  let penIndex = 0;
  for (const pet of PETS) {
    for (let i = 0; i < pets[pet.id]; i += 1) {
      while (penIndex < penCount && pens[penIndex]!.length >= PEN_CAPACITY) penIndex += 1;
      if (penIndex >= penCount) return pens;
      pens[penIndex]!.push(pet.id);
    }
  }
  return pens;
}

export function ratePerSecond(pets: Pets) {
  return PETS.reduce((s, p) => s + p.rate * pets[p.id], 0);
}

export function usernameToEmail(username: string) {
  const bytes = new TextEncoder().encode(username.trim().toLowerCase());
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `u${hex}@qicai.app`;
}

export const fmt = (n: number) => Math.floor(n).toLocaleString("zh-CN");
