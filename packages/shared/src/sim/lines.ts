/**
 * Mock content for the Stage 2 director: task titles and speech-bubble lines for the faceless
 * video studio. None of it comes from a model. With the station server the bubbles show real
 * status lines from LLM and tool calls. Subjects come from the two channel bibles' niches (rare
 * phenomena, space explainers). Keep lines short: bubbles wrap at about 22 characters.
 */

export interface RoleLines {
  /** Task title templates; "{x}" is filled from `subjects`. */
  tasks: readonly string[];
  subjects: readonly string[];
  /** Said while working. */
  work: readonly string[];
}

export const ROLE_LINES: Record<string, RoleLines> = {
  scout: {
    tasks: ["Trend scan: {x}", "Niche study: {x}", "Idea scoring: {x}", "Signal check: {x}"],
    subjects: [
      "ball lightning",
      "rogue waves",
      "red sprites",
      "singing dunes",
      "rogue planets",
      "diamond rain",
      "fast radio bursts",
      "Saturn's hexagon",
      "blue jets",
      "brinicles",
      "zombie stars",
    ],
    work: [
      "Reading Google Trends…",
      "Wikipedia's most-read…",
      "YouTube most-popular…",
      "Demand high, risk low.",
      "Scoring 12 ideas…",
      "Too crowded. Next!",
      "Does it fit the niche?",
      "Checking retention curve…",
      "Strong curiosity gap.",
    ],
  },
  wick: {
    tasks: ["Brief: {x}", "Long-form script: {x}", "Shot list: {x}", "Fact pass: {x}"],
    subjects: [
      "the Voyager probes",
      "the Carrington Event",
      "the Tunguska blast",
      "life on Europa",
      "the Wow! signal",
      "the deepest hole",
      "the Pale Blue Dot",
      "the Bootes Void",
      "the Chicxulub impact",
    ],
    work: [
      "Citing every source…",
      "Hook in 8 seconds…",
      "Drafting act two…",
      "Shot list: 40 beats…",
      "Cutting the filler…",
      "Title under 60 chars…",
      "Checking the brief…",
      "Tightening the reveal…",
      "Double-checking dates…",
    ],
  },
  gift: {
    tasks: ["Short: {x}", "Hook: {x}", "Script: {x}"],
    subjects: [
      "a day on Venus",
      "octopus hearts",
      "glass rain",
      "the loudest sound",
      "moonquakes",
      "Blood Falls",
      "starquakes",
      "ice volcanoes",
      "cosmic voids",
    ],
    work: [
      "Hook in 2 seconds…",
      "Under 45 seconds…",
      "One fact, one payoff.",
      "Loop the last line…",
      "Reading it aloud…",
      "Plain words only.",
      "Trimming to 38s…",
      "Sharp opening frame!",
    ],
  },
  frame: {
    tasks: ["Cut: {x}", "Voice-over: {x}", "Captions: {x}", "Render: {x}"],
    subjects: [
      "a day on Venus",
      "ball lightning",
      "octopus hearts",
      "the Voyager probes",
      "rogue waves",
      "glass rain",
    ],
    work: [
      "Syncing the voice…",
      "Pulling NASA footage…",
      "Captions on the beat…",
      "Ducking the music…",
      "Trimming dead air…",
      "Rendering 1080x1920…",
    ],
  },
  flash: {
    tasks: ['Thumbnail: "{x}"', 'Variant set: "{x}"'],
    subjects: [
      "IT RAINS GLASS",
      "3 HEARTS?!",
      "A DAY = 243 DAYS",
      "FLOATING LIGHTNING",
      "STILL CALLING HOME",
      "ICE VOLCANOES?!",
      "SPACE IS SILENT",
    ],
    work: [
      "Text: 4 words max.",
      "Best early frame…",
      "Variant B: more contrast",
      "Cutting out the subject…",
      "Readable at 168x94?",
      "Stroke + drop shadow…",
    ],
  },
  forge: {
    tasks: ["Pack: {x}", "Sprite sheet: {x}"],
    subjects: [
      "32 potion icons",
      "16px dungeon tiles",
      "sci-fi UI kit",
      "slime monsters",
      "pixel food set",
      "tiny spaceships",
    ],
    work: [
      "Palette lock: 16 colours",
      "Chroma key pass…",
      "Packing the sprite sheet…",
      "Outline cleanup…",
      "Style check: 32/32",
    ],
  },
  ledger: {
    tasks: ["{x}"],
    subjects: ["Views sync", "Daily KPIs", "Shadow cost report", "Model usage", "Budget check"],
    work: [
      "Syncing the views…",
      "Shadow cost: $0.42 today",
      "KPIs compiled.",
      "Watch time: +12%",
      "Calls used: 412 / 2,000",
      "Retention by second…",
      "CTR up 1.4% today.",
      "AVD looking steady.",
    ],
  },
};

export const WARDEN_LINES = {
  plan: [
    "Setting objectives…",
    "Reassigning load…",
    "Reviewing the board…",
    "2 shorts due today.",
    "Reading yesterday's KPIs…",
    "3 days in the pipeline.",
    "Queue looks healthy.",
  ],
  patrol: ["All systems nominal.", "Looking good, team.", "Status check.", "Carry on.", "Hmm."],
  nudge: ["Back to work, {name}.", "{name}, new task for you.", "Idle, {name}? Got a job."],
  reportThanks: ["Good find.", "Noted. Thanks.", "Adding it to the plan."],
};

export const CREW_REPLIES = {
  nudged: ["On it!", "Right away.", "Sorry, boss.", "Back to it."],
  delivered: ["Ready for QA.", "Draft for Lens.", "Here you go, Lens."],
  report: ["Report for WARDEN.", "Fresh numbers."],
  coffee: ["Rate limited. Coffee!", "429 again… coffee.", "Backing off. Coffee."],
  coffeeChat: ["Nice beans.", "Ahh.", "Quiet in here.", "One more minute."],
  coffeeDone: ["Back to it.", "Limit's clear.", "Recharged."],
  rework: ["Fixing it now.", "Reworking…"],
};

export const LENS_LINES = {
  idle: ["IP screen: 0 hits", "Policy checks…", "Queue is clear.", "Updating blocklist…"],
  review: [
    "Checking the sources…",
    "Black frames: none.",
    "Loudness: -14 LUFS",
    "Captions in sync.",
    "IP screen: 0 hits",
    "Readable on a phone?",
  ],
  pass: ["PASS. Nice work.", "Approved.", "PASS: on brief."],
  fail: [
    "Rework: weak hook",
    "Rework: unsourced claim",
    "Rework: off-brief",
    "Rework: frozen frame",
    "Rework: text too small",
  ],
};

/** Lines for a crew member: their own set for the starting crew, else their role's. */
const ROLE_DEFAULT: Record<string, string> = {
  researcher: "scout",
  operator: "wick",
  thumbnailer: "flash",
  forger: "forge",
  bookkeeper: "ledger",
};

export function linesFor(id: string, role: string): RoleLines {
  return (ROLE_LINES[id] ??
    ROLE_LINES[ROLE_DEFAULT[role] ?? "ledger"] ??
    ROLE_LINES.ledger) as RoleLines;
}

export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
}
