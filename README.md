<div align="center">

# 🛰️ Orbital Foundry

**Nine AI agents run a faceless YouTube, TikTok and Instagram channel from a pixel-art space station.**<br>
They find the ideas, write the scripts, voice them, cut the videos, check the facts and post them.<br>
You approve what goes out. It can all run on free tiers.

[![License: MIT](https://img.shields.io/badge/license-MIT-f5c542?style=flat-square)](LICENSE)
[![Node 22.12+](https://img.shields.io/badge/node-22.12%2B-3c873a?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.base.json)
[![Phaser 4](https://img.shields.io/badge/Phaser-4-8a63d2?style=flat-square)](https://phaser.io)
[![Built with Claude Code](https://img.shields.io/badge/built%20with-Claude%20Code-d97757?style=flat-square)](https://claude.com/claude-code)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2ea44f?style=flat-square)](#contributing)

### [▶ Try the live demo](https://adnansn.github.io/Orbital-Foundry/demo/)

<sub>It runs in your browser, with nothing to install and no keys. Or
<a href="https://adnansn.github.io/Orbital-Foundry/demo/station-short.mp4">watch the station's 43-second short</a>.</sub>

[Try it in two minutes](#try-it-in-two-minutes) ·
[How a video gets made](#how-a-video-gets-made) ·
[Can it make money?](#can-it-make-money) ·
[Meet the crew](#meet-the-crew) ·
[Run the real studio](#run-the-real-studio)

<img src="docs/media/station.gif" alt="The station in motion: pixel-art crew walk between the Writers' Room, the Command Bridge and the Thumbnail Studio, with speech bubbles showing what each is working on" width="100%">

<sub>Mock mode: no API keys, no server. Every sprite, tile and pixel-font letter is drawn in code.</sub>

</div>

---

## The pitch

A faceless channel is a production problem. Every upload needs an idea worth watching, research,
a script that holds attention past the first two seconds, a voice-over, footage, captions, music, a
thumbnail and a title. Then you do it again tomorrow, and every day for months, before a platform
pays you anything. That grind is where most channels stall.

**Orbital Foundry is a studio that doesn't get tired.** Nine AI crew members live on a space station
and do the jobs a real studio would, each in its own room. Scout reads the trends, the writers draft
scripts with sources, Lens fact-checks them, the Edit Bay turns them into finished videos, and the
Uplink posts them on schedule. You watch them walk the corridors, and when something needs a human
it lands on your **Owner's Desk**.

It isn't a mock-up. In November 2026 the station wrote, voiced and edited its own shorts, posted
them to YouTube and Instagram and left drafts in its TikTok inbox, all through the platforms'
official APIs.

## What you get

|  |  |
|---|---|
| 🎬 **Idea to posted, end to end** | Trend signals, research with sources, a script with a hook and a shot list, a voice-over with word timings, stock footage, AI stills and AI clips, captions, music, motion graphics, a thumbnail, and an MP4 in 9:16 and 16:9. Every long-form video is also cut into shorts. |
| 🧑‍🚀 **You stay in charge** | Scripts, cuts and post plans wait for your approval. Posting is a dry run until you switch it on, every platform has a daily cap, and one call to the kill switch stops everything. |
| 💸 **Free first** | Text models from free tiers (Groq, Cloudflare Workers AI), a free voice that runs on your machine (Kokoro) with ElevenLabs as an option, free footage (Pixabay, NASA, Openverse) and AI video on your own GPU. Every call goes through a rate limiter and into a log. |
| 🛡️ **Built around platform rules** | Official APIs only, never browser bots. Scripts are checked against the research brief, for banned phrases and for repetition. Finished files are checked for black or frozen frames, silence and loudness, and YouTube's AI-disclosure flag is set for you. |
| 📈 **It learns** | Platform stats come in every six hours. A weekly retro reads what worked and proposes new weights for scoring ideas; approve it and the backlog reorders itself. |
| 👾 **A studio you can watch** | Every agent is a pixel-art crew member with a desk, a job and opinions. Click one to see the task, the model tiers it uses and what it said last. |

## Try it in two minutes

No keys, no server. The crew runs on a local simulation. Quickest of all, the
**[live demo](https://adnansn.github.io/Orbital-Foundry/demo/)** is the same mock mode on GitHub
Pages. To run it yourself:

```bash
git clone https://github.com/AdnanSN/Orbital-Foundry.git
cd Orbital-Foundry
npm install
npm run client
```

Open **http://localhost:5173/?mock=1**. Drag to pan, scroll to zoom, press <kbd>F</kbd> to see the
whole station, and click anyone to read their mind.

<table>
  <tr>
    <td width="50%"><img src="docs/media/station-overview.png" alt="The whole station: Trend Lab, Owner's Desk, Uplink, Writers' Room, Command Bridge, Thumbnail Studio, Screening Room, Vault, Edit Bay, Crew Café and Airlock"></td>
    <td width="50%"><img src="docs/media/closeup.png" alt="A close-up of the Thumbnail Studio: Flash says 'Cutting out the subject…' while WARDEN says 'Carry on.'"></td>
  </tr>
  <tr>
    <td><sub><b>The whole station.</b> Eleven rooms, each one a step of the pipeline.</sub></td>
    <td><sub><b>Up close.</b> Flash cuts out a thumbnail subject while WARDEN does the rounds.</sub></td>
  </tr>
</table>

<img src="docs/media/inspector.png" alt="The crew inspector: Flash, the thumbnail artist, working on a thumbnail, with today's stats, model tiers and recent activity" width="100%">

<sub><b>The inspector.</b> What every crew member is doing, for how long, on which model tiers, and what they said.</sub>

## How a video gets made

```mermaid
flowchart TB
    subgraph make["🛠️ Make"]
        direction LR
        T["🔭 Trend Lab<br/>scored ideas"] --> W["✍️ Writers' Room<br/>a sourced script"]
        W --> A1{{"✅ You approve<br/>the script"}}
        A1 --> E["🎬 Edit Bay<br/>the finished video"]
    end
    subgraph ship["🚀 Ship"]
        direction LR
        S["🔍 Screening Room<br/>QA and policy checks"] --> A2{{"✅ You approve<br/>the cut and post plan"}}
        A2 --> U["📡 Uplink<br/>YouTube, TikTok, Instagram"]
        U --> V["📊 Vault<br/>stats, and a weekly retro<br/>that tunes the next ideas"]
    end
    make --> ship
```

1. **Trend Lab.** Scout pulls Google Trends, Wikipedia's most-read articles and YouTube's
   most-popular chart, then gives each idea an angle and scores it for demand, originality, risk
   and fit with your channel.
2. **Writers' Room.** Research with sources becomes a brief, then a script with hook options, a
   title and a shot list. Lens checks every number against the brief, flags weak openings, banned
   phrases and repetition, and sends beats back for a rewrite.
3. **Edit Bay.** The script is voiced, with word timings for the captions. Each shot gets footage
   from the clip library, stock sites, AI stills or AI video clips, music and sound effects come
   from the sound kit, and HyperFrames renders the lot to MP4.
4. **Screening Room.** Black frames, frozen frames, silence, loudness, an IP blocklist and the
   AI-disclosure decision. Problems hold the video back; the final call is yours.
5. **Uplink.** Approved videos post at your scheduled times (12:00 and 18:00 by default, long-form
   on Saturdays) within daily caps. TikTok gets inbox drafts until your app passes its audit.
6. **Vault.** Views, watch time, subscribers and costs, plus how far you are from each platform's
   payout threshold. Every Sunday a retro proposes what to change.

A daily run at 09:00 keeps three days of videos in the pipeline. Your job is a few minutes at the
Owner's Desk.

### The station's own short

<a href="https://adnansn.github.io/Orbital-Foundry/demo/station-short.mp4"><img src="docs/media/station-short.jpg" alt="The first frame of the short: '9 AI agents run this channel' over the station, with a play button" width="270" align="right"></a>

A 43-second vertical short about the station, made with the Edit Bay's own toolchain: a Kokoro
voice-over with word-timed captions, a music bed synthesized in code, a HyperFrames render brought to
-14 LUFS, and the Screening Room's checks. The script was written by hand rather than by the
Writers' Room, and the footage is the live demo, captured in headless Chrome.
[Watch it](https://adnansn.github.io/Orbital-Foundry/demo/station-short.mp4) or
[download the MP4](docs/media/station-short.mp4).

<br clear="right">

## Can it make money?

It makes the videos, cheaply, every day. Whether they make money depends on your niche, your taste
and time. Here's the honest version.

- **Platforms pay channels that clear their thresholds.** YouTube shares ad revenue with channels in
  its Partner Program, which you join after reaching a set number of subscribers plus either
  long-form watch hours or Shorts views. TikTok's Creator Rewards pay for original videos over a
  minute once you pass a follower and view bar. The station tracks your progress against each one
  ([`config/analytics.yaml`](config/analytics.yaml)); check the platforms' own pages for the current
  numbers.
- **Production cost is what Orbital Foundry removes.** On the free path a video costs nothing in API
  fees. The Vault keeps a *shadow cost*, what the same work would have cost on paid tiers, so you can
  see the savings. That makes it cheap to hold a daily cadence for the months a channel needs, and to
  test niches until one sticks.
- **The bigger money comes later, and it's yours to build.** Once a channel has an audience,
  sponsorships, affiliate links and your own products can pay more than ads. The parked factories
  below already include a print-on-demand merch pipeline.
- **AI slop doesn't get paid.** YouTube's inauthentic-content policy takes mass-produced, repetitive
  channels out of the Partner Program. The studio is built against that: one idea per video, with
  sources and a point of view, varied structure, capped volume, fact and repetition checks, and your
  approval on every script, cut and post. It's a production crew, not a spam cannon.

> [!IMPORTANT]
> **No promises.** Orbital Foundry is a tool, not an income scheme. Many channels never reach
> monetisation, and nothing here guarantees views or earnings. Read each platform's monetisation
> rules and terms before you start.

## Meet the crew

<p align="center"><img src="docs/media/crew.gif" alt="The nine crew members walking towards the viewer: WARDEN, Scout, Wick, Gift, Frame, Flash, Forge, Lens and Ledger" width="100%"></p>

| Crew | Job |
|---|---|
| **WARDEN** | The Overseer. Plans the day from the Command Bridge, hands out tasks, reviews deliverables and runs the weekly retro. |
| **Scout** | Works the Trend Lab: niche studies, trend signals and scored ideas. |
| **Wick** | Writes the long-form scripts. |
| **Gift** | Writes the shorts. |
| **Frame** | The editor. Turns approved scripts into finished cuts. |
| **Flash** | Designs thumbnails that read at phone size. |
| **Lens** | QA. Fact-checks scripts, flags weak hooks and repetition, screens the final file. |
| **Ledger** | Keeps the Vault: costs, model usage and platform stats. |
| **Forge** | The asset smith, from the station's game-asset days. |

The crew are agents with roles, tools and memory. They pick up tasks from WARDEN's board, call
models through the router and take coffee breaks in the Crew Café. New hires arrive through the
Airlock.

## Run the real studio

You'll need **Node 22.12+** and **Google Chrome** (HyperFrames renders in headless Chrome). FFmpeg,
SQLite and the local voice come with `npm install`.

1. **Keys.** Copy `.env.example` to `.env`. The minimum is one free text-model key: Groq, or a
   Cloudflare account ID and token. A free Pixabay key adds stock footage (NASA and Openverse need
   none), and ElevenLabs is optional because Kokoro speaks for free on your machine. Every variable
   is explained in the file.
2. **Check your models.** `npm run census` probes every candidate model and records which ones answer
   for your keys.
3. **Make a test short.** `npm run studio -- smoke --voice kokoro` renders a 20-second short into
   `data/artifacts/studio/smoke/`.
4. **Describe your channel.** Channel bibles live in [`config/channels/`](config/channels/): niche,
   audience, narrator persona, voice, style rules, banned phrases, formats and cadence. Copy the
   example, make it yours, set its `status` to `active` and pause the example.
5. **Open the station.** `npm run dev`, then http://localhost:5173. Click **Studio** for every video's
   board and **Desk** for what needs you.
6. **Connect your accounts.** `npm run auth:youtube`, `npm run uplink -- connect instagram` and
   `npm run uplink -- connect tiktok`. `.env.example` walks through each platform's developer app.
7. **Go live.** `ORBITAL_MODE=production` moves every model call to providers whose terms allow
   published output, and `PUBLISH_MODE=live` makes approved posts real. `POST /api/kill` stops it
   all.
8. **Leave it on.** `npm run station` supervises the server with restarts, health checks and daily
   logs, and `npm run backup` backs up the database. On Windows, `npm run up` starts the station,
   the UI and ComfyUI so they outlive your terminal. See [docs/OPERATIONS.md](docs/OPERATIONS.md).

Optional: AI video clips from Wan 2.2 in ComfyUI on your own GPU (a 6 GB laptop card works,
overnight) or on Modal's free monthly credits. See [infra/gpu/README.md](infra/gpu/README.md).

## What it costs

| Job | Free path | Upgrade if you want |
|---|---|---|
| Thinking and writing | Groq and Cloudflare Workers AI free tiers; NVIDIA NIM and a [FreeLLMAPI](infra/freellmapi/README.md) pool for development | Any OpenAI-compatible provider, in [`config/providers.yaml`](config/providers.yaml) |
| Voice-over | Kokoro-82M on your machine | ElevenLabs |
| Footage | Your own clip library, Pixabay, NASA, Openverse | Paid stock libraries |
| AI stills | Cloudflare Workers AI (FLUX.1-schnell) | Paid image APIs |
| AI video | Wan 2.2 in ComfyUI on your GPU, Modal's free credits | Paid video APIs, after a terms check |
| Render | HyperFrames and FFmpeg on your machine | |
| Posting | YouTube Data API, Instagram API, TikTok Content Posting API | |

Free allowances change; [docs/STUDIO-RESEARCH.md](docs/STUDIO-RESEARCH.md) has the numbers we
checked, the licences and the platform rules, with sources.

## Under the hood

```text
apps/server       Node 22, Fastify, WebSocket, SQLite: the sim, the agent runtime, the studio
apps/client       Vite, Phaser 4, React and Tailwind: renders station events, never calls a model
packages/shared   zod schemas, the station map, A* pathfinding, the deterministic sim engine
config/           models, tiers, lanes, channels, media providers, schedule, caps: all data
docs/             the roadmap and session log, 70+ decisions with their reasons, the research
```

- **A model router that respects terms of service.** Every call names a lane: `sandbox` for
  development, `live` for anything that gets published. Providers declare the lanes their terms
  allow, and both config validation and the router refuse the rest. Tiers (reasoning, creative,
  fast, vision, image, embed, safety) fall back across providers, with a rate gate and a circuit
  breaker per provider and JSON repair for sloppy models.
- **Models are data.** No model IDs in code. Add one to `config/tiers.yaml` and `npm run census`
  tells you whether it works.
- **Everything is logged.** Each model and media call lands in SQLite with its lane, latency, tokens
  and outcome, and the Vault turns that into usage and shadow cost.
- **Tested without spending a token.** About 340 Vitest tests, none of which call a real API.
  `npm run check` runs Biome, the type checker and the tests.
- **Written down.** [docs/ROADMAP.md](docs/ROADMAP.md) has the plan and a session log,
  [docs/DECISIONS.md](docs/DECISIONS.md) records every decision and why it was made, and
  [CLAUDE.md](CLAUDE.md) holds the house rules. The whole codebase was built stage by stage with
  Claude Code.

## Also on board: the parked factories

Before it became a video studio, the station ran online shops. Those factories are parked (D-049)
but still in the code and still tested:

- **Etsy print-on-demand through Printify:** designs, mockups, listing copy, compliance checks and
  pricing, with a dry run until you add a token.
- **Thumbnail Studio:** a video title becomes three YouTube thumbnails, with revisions and ZIP
  delivery. It now makes the channel's own thumbnails.
- **Asset Forge:** pixel-art icon packs with a licence and itch.io copy.

## Roadmap

Twenty stages in, the studio runs end to end. The plan, the status and a session log live in
[docs/ROADMAP.md](docs/ROADMAP.md). Next up:

- TikTok versions over one minute, since Creator Rewards only pays for those
- Lens checking claims against the source text, not only the brief
- Vision QA on sampled frames, and a caption-sync check
- Dubbing into other languages, and a second channel from the same pipeline
- Comment replies drafted by the crew and posted after your approval
- Facebook Reels, Threads, X and Pinterest
- A "TV mode" camera that tours the station as content in itself

## Contributing

Issues and pull requests are welcome. [CLAUDE.md](CLAUDE.md) doubles as the contributor guide: the
layout, the commands and the rules the codebase keeps (lanes, models as data, approvals for anything
external). Run `npm run check` before you open a PR, and record new decisions in
[docs/DECISIONS.md](docs/DECISIONS.md).

New here? The
[good first issues](https://github.com/AdnanSN/Orbital-Foundry/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22)
need no API keys: `npm install`, `npm run client`, and open `?mock=1`.

## Use it responsibly

What your channel posts is on you: each platform's terms, the licences of the footage, music and
models you use, and the rules on AI disclosure. The station helps by tracking a licence for every
asset, crediting where a licence asks, setting AI-disclosure flags and keeping you in the approval
loop, but it's your channel.

## Licence

[MIT](LICENSE). Third-party models, voices, footage and APIs keep their own terms.
