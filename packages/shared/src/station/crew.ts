import { z } from "zod";
import { TIERS } from "../llm";

/**
 * The starting crew from ROADMAP §5. Stage 3 moves hired agents into the database and Stage 4
 * adds role templates (config/roles/*.yaml); until then this list is the crew.
 */

export const CREW_TIERS = [...TIERS, "image"] as const;
export const crewTierSchema = z.enum(CREW_TIERS);
export type CrewTier = z.infer<typeof crewTierSchema>;

export const HAIR_STYLES = ["short", "long", "bun", "spiky", "swept"] as const;
export const ACCESSORIES = ["none", "cap", "headset", "goggles", "glasses", "visor"] as const;

const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "expected a #rrggbb colour");

/** Palette tokens for the code-drawn 16×16 sprite; the client derives shades from them. */
export const crewLookSchema = z.object({
  skin: hex,
  hair: hex,
  hairStyle: z.enum(HAIR_STYLES),
  suit: hex,
  accent: hex,
  eyes: hex.optional(),
  accessory: z.enum(ACCESSORIES),
});
export type CrewLook = z.infer<typeof crewLookSchema>;

/**
 * Behaviours the sim engine knows. A role template (config/roles/*.yaml) picks one of these; the
 * agent runtime (Stage 4) replaces the mock behaviour with real work.
 */
export const CREW_ROLES = [
  "overseer",
  "researcher",
  "operator",
  "thumbnailer",
  "forger",
  "reviewer",
  "bookkeeper",
] as const;
export const crewRoleSchema = z.enum(CREW_ROLES);
export type CrewRole = z.infer<typeof crewRoleSchema>;

export const crewMemberSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(8),
  role: crewRoleSchema,
  title: z.string().min(1),
  /** Home room id from the station map. */
  room: z.string(),
  job: z.string(),
  tiers: z.array(crewTierSchema).min(1),
  /** Anchor ids this crew member works at; the first one is home. */
  workstations: z.array(z.string()).min(1),
  /** The business line, for the factory crews. */
  business: z.string().optional(),
  look: crewLookSchema,
});
export type CrewMember = z.infer<typeof crewMemberSchema>;

export const OVERSEER_ID = "warden";

export const STARTING_CREW: readonly CrewMember[] = z.array(crewMemberSchema).parse([
  {
    id: "warden",
    name: "WARDEN",
    role: "overseer",
    title: "Overseer",
    room: "bridge",
    job: "Plans the day, assigns, reviews, nudges, runs the weekly retro",
    tiers: ["reasoning"],
    workstations: ["warden-command"],
    look: {
      skin: "#c8d3e6",
      hair: "#7f8aa8",
      hairStyle: "short",
      suit: "#27325a",
      accent: "#e3b341",
      eyes: "#3ee8ff",
      accessory: "cap",
    },
  },
  {
    id: "scout",
    name: "Scout",
    role: "researcher",
    title: "Trend researcher",
    room: "research",
    job: "Trend signals, niche studies and scored video ideas",
    tiers: ["reasoning"],
    workstations: ["scout-desk", "research-scope", "research-holo"],
    look: {
      skin: "#d9a066",
      hair: "#6b3d1f",
      hairStyle: "short",
      suit: "#3f8f5a",
      accent: "#d7c690",
      accessory: "headset",
    },
  },
  {
    id: "wick",
    name: "Wick",
    role: "operator",
    title: "Long-form writer",
    room: "factory-1",
    job: "Research briefs and long-form scripts, every claim sourced",
    tiers: ["creative", "image"],
    workstations: ["wick-desk", "f1-press"],
    business: "Writers' Room · long-form",
    look: {
      skin: "#f2c7a5",
      hair: "#a13a24",
      hairStyle: "bun",
      suit: "#d9772b",
      accent: "#f4e3c1",
      accessory: "none",
    },
  },
  {
    id: "gift",
    name: "Gift",
    role: "operator",
    title: "Shorts writer",
    room: "factory-1",
    job: "Hooks and scripts for the shorts",
    tiers: ["creative", "image"],
    workstations: ["gift-desk", "f1-packing"],
    business: "Writers' Room · shorts",
    look: {
      skin: "#8d5a3b",
      hair: "#1d1a22",
      hairStyle: "long",
      suit: "#c9487a",
      accent: "#7fe0c2",
      accessory: "none",
    },
  },
  {
    id: "frame",
    name: "Frame",
    role: "operator",
    title: "Video editor",
    room: "factory-1",
    job: "Turns approved scripts into finished cuts",
    tiers: ["creative", "image"],
    workstations: ["frame-desk", "f1-press"],
    business: "Edit Bay · video",
    look: {
      skin: "#e0ac7e",
      hair: "#f1d36b",
      hairStyle: "spiky",
      suit: "#7a55c7",
      accent: "#f0c44c",
      accessory: "none",
    },
  },
  {
    id: "flash",
    name: "Flash",
    role: "thumbnailer",
    title: "Thumbnail artist",
    room: "factory-2",
    job: "Thumbnails that read at phone size",
    tiers: ["creative", "image", "vision"],
    workstations: ["flash-edit", "flash-composite"],
    business: "Thumbnail Studio",
    look: {
      skin: "#b87850",
      hair: "#3f7df0",
      hairStyle: "swept",
      suit: "#e8c23a",
      accent: "#26232e",
      accessory: "headset",
    },
  },
  {
    id: "forge",
    name: "Forge",
    role: "forger",
    title: "Asset smith",
    room: "factory-3",
    job: "Game-asset packs",
    tiers: ["creative", "image"],
    workstations: ["forge-bench", "forge-furnace"],
    business: "Asset Forge",
    look: {
      skin: "#6e432b",
      hair: "#d6d6d6",
      hairStyle: "short",
      suit: "#a8452f",
      accent: "#4a4a55",
      accessory: "goggles",
    },
  },
  {
    id: "lens",
    name: "Lens",
    role: "reviewer",
    title: "QA inspector",
    room: "qa-bay",
    job: "Fact-checks scripts, screens every cut, IP and policy checks",
    tiers: ["vision", "reasoning"],
    workstations: ["lens-console"],
    look: {
      skin: "#f0c09a",
      hair: "#2b2440",
      hairStyle: "long",
      suit: "#e6eef2",
      accent: "#38c6d9",
      accessory: "glasses",
    },
  },
  {
    id: "ledger",
    name: "Ledger",
    role: "bookkeeper",
    title: "Bookkeeper",
    room: "vault",
    job: "Platform stats, costs, model usage, reports",
    tiers: ["fast"],
    workstations: ["ledger-desk", "ledger-count"],
    look: {
      skin: "#4f3122",
      hair: "#9a9aa3",
      hairStyle: "short",
      suit: "#2f5d50",
      accent: "#e3b341",
      accessory: "visor",
    },
  },
]);

export function crewMember(id: string): CrewMember {
  const c = STARTING_CREW.find((m) => m.id === id);
  if (!c) throw new Error(`Unknown crew member "${id}"`);
  return c;
}
