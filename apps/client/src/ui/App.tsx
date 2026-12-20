import { useEffect, useRef, useState } from "react";
import type { SimClock } from "../sim/clock";
import type { LinkStatus, StationLink } from "../sim/link";
import type { World } from "../sim/world";
import { AgentInspector } from "./AgentInspector";
import { ArtifactViewer } from "./ArtifactViewer";
import { DeskPanel } from "./DeskPanel";
import { ForgePanel } from "./ForgePanel";
import { ACTIVITY_COLOR, ACTIVITY_LABEL, stationTime } from "./format";
import { GalleryPanel } from "./GalleryPanel";
import { Portrait } from "./Portrait";
import { RecruitmentBay } from "./RecruitmentBay";
import { RoomPanel } from "./RoomPanel";
import { StationLog } from "./StationLog";
import { StoresPanel } from "./StoresPanel";
import { StudioPanel } from "./StudioPanel";
import { ambientTint, muted, play, setMuted } from "./sound";
import { type UiStore, useUi } from "./store";
import { ThumbsPanel } from "./ThumbsPanel";
import { UplinkPanel } from "./UplinkPanel";
import { VaultPanel } from "./VaultPanel";
import { WorkPanel } from "./WorkPanel";

export interface Ctx {
  world: World;
  clock: SimClock;
  ui: UiStore;
  link: StationLink;
  /** Sim time at the last refresh. */
  now: number;
}

/** Re-renders the panels a few times a second instead of on every station event. */
function useTick(clock: SimClock, ms = 250): number {
  const [now, setNow] = useState(clock.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(clock.now()), ms);
    return () => window.clearInterval(id);
  }, [clock, ms]);
  return now;
}

function useLinkStatus(link: StationLink): LinkStatus {
  const [status, setStatus] = useState(link.status());
  useEffect(() => {
    // The link may have connected between the first render and this effect.
    setStatus(link.status());
    return link.onStatus(setStatus);
  }, [link]);
  return status;
}

export function App({
  world,
  clock,
  ui,
  link,
  seed,
}: {
  world: World;
  clock: SimClock;
  ui: UiStore;
  link: StationLink;
  seed: number | null;
}) {
  const now = useTick(clock);
  const selection = useUi(ui, (s) => s.selection);
  const panel = useUi(ui, (s) => s.panel);
  const viewing = useUi(ui, (s) => s.viewing);
  const status = useLinkStatus(link);
  const ctx: Ctx = { world, clock, ui, link, now };
  useCues(ctx);
  const tint = ambientTint();
  return (
    <div className="absolute inset-0 text-[12px] leading-snug">
      {/* Day and night over the station (local time); under the panels, over the map. */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none transition-[background-color,opacity] duration-[4000ms]"
        style={{ backgroundColor: tint.color, opacity: tint.opacity, mixBlendMode: "multiply" }}
      />
      <TopBar ctx={ctx} seed={seed} status={status} />
      <Roster ctx={ctx} />
      <StationLog ctx={ctx} />
      {panel === "hire" && <RecruitmentBay ctx={ctx} />}
      {panel === "work" && <WorkPanel ctx={ctx} />}
      {panel === "desk" && <DeskPanel ctx={ctx} />}
      {panel === "stores" && <StoresPanel ctx={ctx} />}
      {panel === "thumbs" && <ThumbsPanel ctx={ctx} />}
      {panel === "forge" && <ForgePanel ctx={ctx} />}
      {panel === "vault" && <VaultPanel ctx={ctx} />}
      {panel === "uplink" && <UplinkPanel ctx={ctx} />}
      {panel === "studio" && <StudioPanel ctx={ctx} />}
      {panel === null && selection?.kind === "agent" && (
        <AgentInspector key={selection.id} ctx={ctx} id={selection.id} />
      )}
      {panel === null && selection?.kind === "room" && (
        <RoomPanel key={selection.id} ctx={ctx} id={selection.id} />
      )}
      {panel === "gallery" && <GalleryPanel ctx={ctx} />}
      {viewing && <ArtifactViewer key={viewing} ctx={ctx} id={viewing} />}
      {(status === "offline" || (status === "connecting" && world.crew.size === 0)) && (
        <Offline status={status} />
      )}
    </div>
  );
}

export function Button({
  onClick,
  active = false,
  title,
  disabled = false,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  title: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`min-w-7 h-7 px-2 rounded-md border text-[12px] cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-default ${
        active
          ? "bg-cyan/20 border-cyan/60 text-cyan"
          : "border-white/10 text-ink hover:bg-white/10 hover:border-white/25"
      }`}
    >
      {children}
    </button>
  );
}

/** Set in the public demo build: the top bar links back to the repository. */
const REPO_URL: string | undefined = import.meta.env.VITE_REPO_URL || undefined;

const STATUS_BADGE: Record<LinkStatus, { label: string; color: string; title: string }> = {
  online: { label: "ONLINE", color: "#69e08a", title: "Connected to the station server" },
  connecting: { label: "CONNECTING", color: "#ffd166", title: "Connecting to the station server" },
  offline: {
    label: "OFFLINE",
    color: "#ff5f6d",
    title: "The station server is not reachable; retrying",
  },
  mock: {
    label: "MOCK",
    color: "#ff9f43",
    title: "Offline mode: a local sim runs the crew. No server, no models.",
  },
};

function TopBar({ ctx, seed, status }: { ctx: Ctx; seed: number | null; status: LinkStatus }) {
  const { world, ui, link, now } = ctx;
  const zoom = useUi(ui, (s) => s.zoom);
  const fps = useUi(ui, (s) => s.fps);
  const showNames = useUi(ui, (s) => s.showNames);
  const panel = useUi(ui, (s) => s.panel);
  const sim = world.sim;
  const badge = STATUS_BADGE[status];
  // Production runs the live lane (D-046); the badge says which one this station is in.
  const [lane, setLane] = useState<"live" | "sandbox">("sandbox");
  useEffect(() => {
    if (status !== "online") return;
    link.commands
      .lane()
      .then(setLane)
      .catch(() => {});
  }, [link, status]);
  const [parkedOpen, setParkedOpen] = useState(false);
  const parkedRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!parkedOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (parkedRef.current && !parkedRef.current.contains(e.target as Node)) {
        setParkedOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setParkedOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [parkedOpen]);
  const run = (change: { paused?: boolean; speed?: number }) => {
    link.commands.setSim(change).catch((err: unknown) => ui.toast(String(err)));
  };
  return (
    <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-3 pointer-events-none">
      <div className="panel rounded-xl px-4 py-2.5 flex items-center gap-3">
        <div>
          <div className="font-bold tracking-[0.2em] text-[14px] text-gold">ORBITAL FOUNDRY</div>
          <div className="text-dim text-[11px]">{stationTime(now)}</div>
        </div>
        {REPO_URL ? null : lane === "live" ? (
          <span
            className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest border border-[#ff9f43]/60 text-[#ff9f43] bg-[#ff9f43]/10"
            title="Production: the live lane. Real work for real customers; every external action waits for your approval."
          >
            PRODUCTION
          </span>
        ) : (
          <span
            className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest border border-cyan/40 text-cyan bg-cyan/10"
            title="Sandbox lane: nothing here reaches customers or marketplaces"
          >
            SANDBOX
          </span>
        )}
        <span
          className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest border"
          style={{
            color: badge.color,
            borderColor: `${badge.color}66`,
            background: `${badge.color}1a`,
          }}
          title={seed !== null ? `${badge.title} (seed ${seed})` : badge.title}
        >
          {badge.label}
        </span>
        {REPO_URL && (
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest border border-gold/60 text-gold bg-gold/10 hover:bg-gold/20"
            title="Get the code: open source under MIT"
          >
            ★ GITHUB
          </a>
        )}
      </div>
      <div className="panel rounded-xl px-2.5 py-2 flex items-center gap-1.5">
        <Button
          title="Studio: every video from idea to posted, the budgets and the schedule"
          onClick={() => ui.set({ panel: panel === "studio" ? null : "studio" })}
          active={panel === "studio"}
        >
          Studio
        </Button>
        <Button
          title="Objectives and the task board"
          onClick={() => ui.set({ panel: panel === "work" ? null : "work" })}
          active={panel === "work"}
        >
          Work
        </Button>
        <Button
          title="Owner's Desk: results, approvals and escalations waiting for you"
          onClick={() => ui.set({ panel: panel === "desk" ? null : "desk" })}
          active={panel === "desk"}
        >
          Desk
          {world.pendingApprovals().length > 0 && (
            <span className="ml-1 px-1 rounded bg-[#ff5f6d] text-white text-[10px] font-bold">
              {world.pendingApprovals().length}
            </span>
          )}
        </Button>
        <Button
          title="Thumbnails: Factory 2 turns a brief into three YouTube thumbnails"
          onClick={() => ui.set({ panel: panel === "thumbs" ? null : "thumbs" })}
          active={panel === "thumbs"}
        >
          Thumbs
        </Button>
        <Button
          title="Vault: money, KPIs, model usage and the weekly plan"
          onClick={() => ui.set({ panel: panel === "vault" ? null : "vault" })}
          active={panel === "vault"}
        >
          Vault
        </Button>
        <Button
          title="Uplink: the platform accounts, post plans, upload kits and the kill switch"
          onClick={() => ui.set({ panel: panel === "uplink" ? null : "uplink" })}
          active={panel === "uplink"}
        >
          Uplink
        </Button>
        <Button
          title="Gallery: the studio's images, the one-click pipeline, approve or reject"
          onClick={() => ui.set({ panel: panel === "gallery" ? null : "gallery" })}
          active={panel === "gallery"}
        >
          Gallery
        </Button>
        <Button
          title="Recruitment Bay: hire crew"
          onClick={() => ui.set({ panel: panel === "hire" ? null : "hire" })}
          active={panel === "hire"}
        >
          Hire
        </Button>
        <div ref={parkedRef} className="relative">
          <Button
            title="Parked factories: Stores (Etsy) and Forge (icon packs)"
            onClick={() => setParkedOpen((open) => !open)}
            active={parkedOpen || panel === "stores" || panel === "forge"}
          >
            Parked ▾
          </Button>
          {parkedOpen && (
            <div
              role="menu"
              className="panel absolute right-0 top-full mt-1.5 min-w-[130px] rounded-lg p-1 flex flex-col gap-1 z-30 shadow-lg"
            >
              <Button
                title="Stores: Factory 1's Etsy print-on-demand stores and their listing packages"
                onClick={() => {
                  ui.set({ panel: panel === "stores" ? null : "stores" });
                  setParkedOpen(false);
                }}
                active={panel === "stores"}
              >
                Stores
              </Button>
              <Button
                title="Forge: Factory 3 makes consistent pixel-art icon packs"
                onClick={() => {
                  ui.set({ panel: panel === "forge" ? null : "forge" });
                  setParkedOpen(false);
                }}
                active={panel === "forge"}
              >
                Forge
              </Button>
            </div>
          )}
        </div>
        <span className="w-px h-5 bg-white/15 mx-1" />
        <Button
          title={sim.paused ? "Resume" : "Pause"}
          onClick={() => run({ paused: !sim.paused })}
          active={sim.paused}
        >
          {sim.paused ? "▶" : "❚❚"}
        </Button>
        {[1, 2, 4].map((s) => (
          <Button
            key={s}
            title={`Speed ${s}×`}
            onClick={() => run({ paused: false, speed: s })}
            active={!sim.paused && sim.speed === s}
          >
            {s}×
          </Button>
        ))}
        <span className="w-px h-5 bg-white/15 mx-1" />
        <Button title="Zoom out (−)" onClick={() => ui.camera?.zoomBy(0.8)}>
          −
        </Button>
        <span className="w-11 text-center text-dim tabular-nums">{Math.round(zoom * 100)}%</span>
        <Button title="Zoom in (+)" onClick={() => ui.camera?.zoomBy(1.25)}>
          +
        </Button>
        <Button title="Fit the whole station (F)" onClick={() => ui.camera?.fit()}>
          Fit
        </Button>
        <Button
          title="Show name tags"
          onClick={() => ui.set({ showNames: !showNames })}
          active={showNames}
        >
          Names
        </Button>
        <SoundToggle />
        <span className="w-px h-5 bg-white/15 mx-1" />
        <span className="text-dim tabular-nums w-14 text-right" title="Frames per second">
          {fps > 0 ? fps : "–"} fps
        </span>
      </div>
    </div>
  );
}

function Roster({ ctx }: { ctx: Ctx }) {
  const { world, ui } = ctx;
  const selection = useUi(ui, (s) => s.selection);
  const crew = [...world.crew.values()];
  return (
    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 panel rounded-xl px-2 py-1.5 flex gap-1 max-w-[calc(100%-24px)] xl:max-w-[calc(100%-660px)] overflow-x-auto">
      {crew.map((c) => {
        const a = world.agents.get(c.id);
        const activity = a?.state.activity ?? "idle";
        const selected = selection?.kind === "agent" && selection.id === c.id;
        const label = ACTIVITY_LABEL[activity];
        return (
          <button
            key={c.id}
            type="button"
            title={`${c.name}, ${c.title}: ${label}${a?.state.status ? ` (${a.state.status})` : ""}`}
            onClick={() => {
              ui.set({ selection: { kind: "agent", id: c.id }, panel: null });
              ui.camera?.focusAgent(c.id);
            }}
            className={`flex flex-col items-center w-[64px] shrink-0 rounded-lg pt-1 pb-1 cursor-pointer border transition-colors ${
              selected ? "border-gold/70 bg-gold/10" : "border-transparent hover:bg-white/10"
            }`}
          >
            <Portrait look={c.look} scale={2} />
            <span
              className={`text-[11px] font-bold ${c.role === "overseer" ? "text-gold" : "text-ink"}`}
            >
              {c.name}
            </span>
            <span
              className="flex items-center gap-1 text-[10px]"
              style={{ color: ACTIVITY_COLOR[activity] }}
            >
              <span
                className="inline-block w-1.5 h-1.5 rounded-full"
                style={{ background: ACTIVITY_COLOR[activity] }}
              />
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Offline({ status }: { status: LinkStatus }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="panel rounded-xl px-5 py-4 max-w-[420px] text-center">
        <div className="text-[15px] font-bold mb-1" style={{ color: STATUS_BADGE[status].color }}>
          {status === "offline" ? "Station server offline" : "Connecting to the station…"}
        </div>
        <p className="text-dim">
          Start it with <code className="text-ink">npm run dev</code> (server and client) or{" "}
          <code className="text-ink">npm run server</code>. The client reconnects on its own.
        </p>
        <a href="?mock=1" className="inline-block mt-3 text-cyan hover:underline">
          Run offline with a local mock crew instead
        </a>
      </div>
    </div>
  );
}

/** Sounds for station moments: a new Desk item, real work finished, a crew member stuck. */
function useCues(ctx: Ctx): void {
  const { world, now } = ctx;
  const seen = useRef<{ desk: number; done: number; blocked: number } | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-checked on every clock tick
  useEffect(() => {
    const desk = world.pendingApprovals().length;
    const done = world.realTasks().filter((t) => t.status === "done").length;
    const blocked = [...world.agents.values()].filter((a) => a.state.activity === "blocked").length;
    const last = seen.current;
    seen.current = { desk, done, blocked };
    if (!last) return;
    if (blocked > last.blocked) play("alert");
    else if (desk > last.desk) play("desk");
    else if (done > last.done) play("done");
  }, [now]);
}

function SoundToggle() {
  const [off, setOff] = useState(muted());
  return (
    <Button
      title={off ? "Sounds are off" : "Sounds on (quiet from 23:00 to 07:00)"}
      onClick={() => {
        setMuted(!off);
        setOff(!off);
        if (off) play("done");
      }}
      active={!off}
    >
      {off ? "🔇" : "🔊"}
    </Button>
  );
}
