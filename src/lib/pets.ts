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

export function normalizePets(raw: unknown): Pets {
  const p = { ...START_PETS, billy: 0 };
  const r = (raw ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(p) as PetId[]) {
    const v = Number(r[k] ?? (k === "billy" ? 1 : 0));
    p[k] = Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }
  return p;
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
