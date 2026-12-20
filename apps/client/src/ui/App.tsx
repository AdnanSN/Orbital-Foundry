import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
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
import { type UiState, type UiStore, useUi } from "./store";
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
  const uiTop = useUi(ui, (s) => s.uiTop);
  const status = useLinkStatus(link);
  const ctx: Ctx = { world, clock, ui, link, now };
  useCues(ctx);
  const tint = ambientTint();
  return (
    <div
      className="absolute inset-0 text-[12px] leading-snug"
      style={{ "--ui-top": `${uiTop}px` } as CSSProperties}
    >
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
  expanded,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  title: string;
  disabled?: boolean;
  /** For a button that opens a menu: whether it's open. */
  expanded?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-expanded={expanded}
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

type PanelId = NonNullable<UiState["panel"]>;

/** The station's panels, in toolbar order. Below 1024 px wide they fold into the top bar's menu. */
const PANELS: { id: PanelId; label: string; hint: string; title: string }[] = [
  {
    id: "studio",
    label: "Studio",
    hint: "Every video from idea to posted",
    title: "Studio: every video from idea to posted, the budgets and the schedule",
  },
  {
    id: "work",
    label: "Work",
    hint: "Objectives and the task board",
    title: "Objectives and the task board",
  },
  {
    id: "desk",
    label: "Desk",
    hint: "Approvals waiting for you",
    title: "Owner's Desk: results, approvals and escalations waiting for you",
  },
  {
    id: "stores",
    label: "Stores",
    hint: "Etsy print-on-demand",
    title: "Stores: Factory 1's Etsy print-on-demand stores and their listing packages",
  },
  {
    id: "thumbs",
    label: "Thumbs",
    hint: "Thumbnails from a brief",
    title: "Thumbnails: Factory 2 turns a brief into three YouTube thumbnails",
  },
  {
    id: "forge",
    label: "Forge",
    hint: "Pixel-art icon packs",
    title: "Forge: Factory 3 makes consistent pixel-art icon packs",
  },
  {
    id: "vault",
    label: "Vault",
    hint: "Money, KPIs and model usage",
    title: "Vault: money, KPIs, model usage and the weekly plan",
  },
  {
    id: "uplink",
    label: "Uplink",
    hint: "Posting and the kill switch",
    title: "Uplink: the platform accounts, post plans, upload kits and the kill switch",
  },
  {
    id: "gallery",
    label: "Gallery",
    hint: "The studio's images",
    title: "Gallery: the studio's images, the one-click pipeline, approve or reject",
  },
  { id: "hire", label: "Hire", hint: "The Recruitment Bay", title: "Recruitment Bay: hire crew" },
];

/** The red count of Desk items waiting for the owner. */
function Count({ n }: { n: number }) {
  return (
    <span className="ml-1 px-1 rounded bg-[#ff5f6d] text-white text-[10px] font-bold">{n}</span>
  );
}

function Divider({ className = "" }: { className?: string }) {
  return <span className={`w-px h-5 bg-white/15 mx-1 ${className}`} />;
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" width="12" height="10" viewBox="0 0 12 10" className="inline-block">
      <path d="M0 1h12M0 5h12M0 9h12" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/**
 * The brand on the left, the toolbar on the right. From 1600 px wide it's one row. From 1024 px
 * the toolbar stacks the panel buttons over the controls. Narrower, the panels fold into a menu
 * (phones also move the name tags, sound and frame rate there), and the toolbar drops under the
 * brand when the two don't fit side by side. Pause, speed, zoom and Fit always stay in view.
 */
function TopBar({ ctx, seed, status }: { ctx: Ctx; seed: number | null; status: LinkStatus }) {
  const { world, ui, link, now } = ctx;
  const zoom = useUi(ui, (s) => s.zoom);
  const fps = useUi(ui, (s) => s.fps);
  const showNames = useUi(ui, (s) => s.showNames);
  const panel = useUi(ui, (s) => s.panel);
  const sim = world.sim;
  const badge = STATUS_BADGE[status];
  const pending = world.pendingApprovals().length;
  const [menuOpen, setMenuOpen] = useState(false);
  const [soundOff, setSoundOff] = useState(muted());
  const barRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  // Production runs the live lane (D-046); the badge says which one this station is in.
  const [lane, setLane] = useState<"live" | "sandbox">("sandbox");
  useEffect(() => {
    if (status !== "online") return;
    link.commands
      .lane()
      .then(setLane)
      .catch(() => {});
  }, [link, status]);
  // However many rows the bar wraps onto, the side panels and the camera keep clear of it.
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const measure = () => ui.set({ uiTop: Math.round(bar.getBoundingClientRect().bottom) });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [ui]);
  // The menu closes on Escape or a tap anywhere outside it.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !toggleRef.current?.contains(target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);
  const run = (change: { paused?: boolean; speed?: number }) => {
    link.commands.setSim(change).catch((err: unknown) => ui.toast(String(err)));
  };
  const open = (id: PanelId) => ui.set({ panel: panel === id ? null : id });
  const toggleSound = () => {
    setMuted(!soundOff);
    setSoundOff(!soundOff);
    if (soundOff) play("done");
  };
  const names = (
    <Button
      title="Show name tags"
      onClick={() => ui.set({ showNames: !showNames })}
      active={showNames}
    >
      Names
    </Button>
  );
  return (
    <div
      ref={barRef}
      className="absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-3 pointer-events-none"
    >
      <div className="panel rounded-xl px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-x-2 sm:gap-x-3 gap-y-1.5 max-w-full">
        <div className="whitespace-nowrap">
          <div className="font-bold tracking-[0.2em] text-[14px] text-gold">ORBITAL FOUNDRY</div>
          <div className="text-dim text-[11px]">{stationTime(now)}</div>
        </div>
        {REPO_URL ? null : lane === "live" ? (
          <span
            className="whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest border border-[#ff9f43]/60 text-[#ff9f43] bg-[#ff9f43]/10"
            title="Production: the live lane. Real work for real customers; every external action waits for your approval."
          >
            PRODUCTION
          </span>
        ) : (
          <span
            className="whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest border border-cyan/40 text-cyan bg-cyan/10"
            title="Sandbox lane: nothing here reaches customers or marketplaces"
          >
            SANDBOX
          </span>
        )}
        <span
          className="whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] font-bold tracking-widest border"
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
      <div className="panel ml-auto max-w-full rounded-xl px-1.5 sm:px-2.5 py-2 flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 lg:flex-col lg:flex-nowrap lg:items-end 3xl:flex-row 3xl:items-center">
        <div ref={toggleRef} className="lg:hidden">
          <Button
            title="Menu: the station's panels"
            onClick={() => setMenuOpen(!menuOpen)}
            active={menuOpen}
            expanded={menuOpen}
          >
            <MenuIcon />
            <span className="hidden sm:inline"> Menu</span>
            {pending > 0 && <Count n={pending} />}
          </Button>
        </div>
        <div className="hidden lg:flex flex-wrap items-center justify-end gap-1.5">
          {PANELS.map((p) => (
            <Button key={p.id} title={p.title} onClick={() => open(p.id)} active={panel === p.id}>
              {p.label}
              {p.id === "desk" && pending > 0 && <Count n={pending} />}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
          <Divider className="hidden sm:block lg:hidden 3xl:block" />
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
          <Divider className="hidden sm:block" />
          <Button title="Zoom out (−)" onClick={() => ui.camera?.zoomBy(0.8)}>
            −
          </Button>
          <span className="hidden sm:inline-block w-11 text-center text-dim tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <Button title="Zoom in (+)" onClick={() => ui.camera?.zoomBy(1.25)}>
            +
          </Button>
          <Button title="Fit the whole station (F)" onClick={() => ui.camera?.fit()}>
            Fit
          </Button>
          <div className="hidden sm:contents">
            {names}
            <SoundToggle off={soundOff} onToggle={toggleSound} />
            <Divider />
            <span className="text-dim tabular-nums w-14 text-right" title="Frames per second">
              {fps > 0 ? fps : "–"} fps
            </span>
          </div>
        </div>
      </div>
      {menuOpen && (
        <nav
          ref={menuRef}
          aria-label="Station menu"
          className="panel lg:hidden absolute right-0 top-[calc(100%_+_8px)] z-20 w-[min(300px,100%)] max-h-[calc(100dvh_-_var(--ui-top,68px)_-_20px)] overflow-y-auto rounded-xl p-1.5"
        >
          {PANELS.map((p) => (
            <button
              key={p.id}
              type="button"
              title={p.title}
              onClick={() => {
                open(p.id);
                setMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2 h-9 px-2.5 rounded-md border text-left cursor-pointer transition-colors ${
                panel === p.id
                  ? "bg-cyan/20 border-cyan/60 text-cyan"
                  : "border-transparent text-ink hover:bg-white/10"
              }`}
            >
              <span className="w-14 shrink-0 font-bold">{p.label}</span>
              <span className="min-w-0 truncate text-[11px] text-dim">{p.hint}</span>
              {p.id === "desk" && pending > 0 && (
                <span className="ml-auto">
                  <Count n={pending} />
                </span>
              )}
            </button>
          ))}
          <div className="sm:hidden mt-1.5 pt-1.5 px-1 border-t border-white/10 flex items-center gap-1.5">
            {names}
            <SoundToggle off={soundOff} onToggle={toggleSound} />
            <span className="ml-auto text-dim tabular-nums" title="Frames per second">
              {fps > 0 ? fps : "–"} fps
            </span>
          </div>
        </nav>
      )}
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

function SoundToggle({ off, onToggle }: { off: boolean; onToggle: () => void }) {
  return (
    <Button
      title={off ? "Sounds are off" : "Sounds on (quiet from 23:00 to 07:00)"}
      onClick={onToggle}
      active={!off}
    >
      {off ? "🔇" : "🔊"}
    </Button>
  );
}
