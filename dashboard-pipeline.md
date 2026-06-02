# WO Brand Intelligence Dashboard — Pipeline

A reusable system for building, maintaining, and publishing living brand
intelligence dashboards for client engagements. Built by Will Rauscher,
Wolff Olins, June 2026.

---

## What This Is

A lightweight publishing pipeline that lets Claude update a live client-
facing URL from conversation, with no manual file handling or terminal
commands required after initial setup.

Each project gets:
- A **brand intelligence dashboard** — a single HTML file hosted on Vercel
- A **publisher page** — a browser-based deploy button at /publisher.html
- Shared infrastructure — one Cloudflare Worker that serves all projects

The dashboard evolves through the engagement: starting in WO visual language
as a team-internal intelligence tool, and eventually re-skinning into the
client's new identity as a brand portal handoff.

---

## Permanent Infrastructure (set up once, reused forever)

### Cloudflare Worker
**URL:** https://wo-github-bridge.williamrauscher.workers.dev/update  
**Purpose:** Accepts content updates and writes them as commits to any
GitHub repo owned by the connected account. The GitHub token lives in
Cloudflare's environment — it never appears in conversation.

**Environment variables (stored in Cloudflare dashboard):**
- `GITHUB_TOKEN` — GitHub Personal Access Token with `repo` scope
- `WORKER_SECRET` — password that gates the endpoint

**Worker code:** `wo-github-bridge.js` (in this repo)  
**Setup guide:** `wo-bridge-setup.md` (in this repo)

### GitHub Account
**Username:** williamrauscher-cos  
Each project gets its own repository. The Worker writes to whichever
repo you specify per request — no new infrastructure needed per project.

### Vercel Account
Connected to the GitHub account. Any repo pushed to GitHub auto-deploys
to a Vercel URL. No configuration needed per project beyond the initial
repo import.

---

## Per-Project Setup (one-time, ~15 minutes)

### 1. Create a GitHub repository

Go to github.com → New repository  
Name it: `[client]-dashboard` (e.g. `idme-dashboard`, `clio-dashboard`)  
Set to: Private  
Initialize with a README: Yes  

### 2. Import to Vercel

Go to vercel.com → Add New → Project  
Select the new repo → Deploy (no configuration changes needed)  
Note the live URL: `https://[client]-dashboard.vercel.app`

### 3. Tell Claude to initialize the project

In a new conversation, say:

> "Start a new brand intelligence dashboard for [Client Name].
> Use the WO pipeline. Repo is [repo-name]."

Claude will:
- Generate the dashboard HTML from the BI agent output you provide
- Generate the publisher HTML with the correct repo wired in
- Push both files to GitHub via the Cloudflare Worker
- Confirm the live URLs

That's it. The project is live.

---

## Dashboard Architecture

### Visual phases

The dashboard moves through three visual states across the engagement:

| Phase | Visual Language | Who Sees It |
|---|---|---|
| 1 — Intelligence | WO design system | Team internal (client can view) |
| 2 — Strategy | WO design system | Team + client |
| 3 — Brand Portal | Client's new identity | Client-owned |

The re-skin from WO to client identity happens when the new brand system
is locked. Claude updates the design tokens, typefaces, and color system
in the HTML. The content structure stays the same — only the skin changes.

### Section architecture

Sections have a status that controls visibility:

- **Active** — visible, content locked or near-locked
- **Draft** — visible but marked as in-progress
- **Internal** — collapsed, team-only, hidden from client view
- **Archived** — removed from nav, preserved in source

Status tags appear in the section label row. Claude manages these on
instruction: "move Strategic Synthesis to Draft" or "lock the Competitive
section."

### Standard sections (Phase 1 / Intelligence)

1. Brief / The Engagement — five key tension cards
2. Data / Client by the Numbers — six metric cells
3. Voices / Market Signals — live feed of quotes, pain clusters, leadership
4. Intel / Competitive Threat Map — competitor cards with contradictions
5. Performance vs. Perception Gap — 2×2 contrast grid
6. Precog / Cultural Tensions — FADING / HOLDING / GROWING + scored tensions
7. Leadership & Transitions — team grid + appointment timeline

### Standard sections (Phase 2 / Strategy)

8. Brand Idea Prototype — butterfly diagram + four extensions
9. JTBD / Proto-Briefs — functional / emotional / social per job
10. Architecture — how the brand stretches across segments
11. Voice Specimens — tone, register, sample copy

### Standard sections (Phase 3 / Brand Portal)

12. Brand Idea — locked, polished
13. Voice & Tone — canonical with examples
14. Visual System — token documentation
15. Asset Hub — link out to Frontify or equivalent
16. Guidelines — living document link

---

## The Publishing Workflow

### Normal update (no terminal required)

1. Tell Claude what to change in conversation
2. Claude updates the dashboard HTML
3. Claude generates a new publisher.html with the updated content embedded
4. Claude pushes both files to GitHub via the Cloudflare Worker
5. Vercel detects the commit and redeploys (~20 seconds)
6. Confirm at the live URL

For large structural updates, Claude may ask you to go to
`/publisher.html` and click Publish — this happens when the content is
too large to push directly from Claude's tooling.

### How Claude pushes files

Claude calls the Cloudflare Worker with:

```json
{
  "secret": "[WORKER_SECRET]",
  "owner": "williamrauscher-cos",
  "repo": "[repo-name]",
  "path": "index.html",
  "content": "[full HTML string]",
  "message": "Dashboard update — [timestamp]"
}
```

The Worker fetches the current file's SHA from GitHub (required by
GitHub's API), then writes the new content as a commit. Works for both
creating new files and updating existing ones.

### Publisher page

Every project has a publisher at `/publisher.html`. It:
- Renders the current dashboard in an iframe (preview)
- Has a single Publish to Live button
- Calls the Cloudflare Worker directly from the browser
- Shows commit hash and live confirmation on success

The publisher is regenerated automatically whenever the dashboard updates.
Bookmark `/publisher.html` for each project.

---

## Third-Party Integrations (future)

The dashboard is designed to link out to specialized platforms rather
than replicate their functionality. Planned integration points:

| Layer | Purpose | Platform |
|---|---|---|
| Generative Asset Hub | Brand expressions, moodboards, specimens | Frontify / Brandfolder |
| Synthetic Audience Portal | Persona agents, audience simulations | Custom Claude wrapper |
| Competitive Intelligence | Live competitor monitoring feed | CI agent pipeline |
| Brand Guidelines | Locked canonical system | Frontify subdomain |

Each integration appears in the dashboard as a linked section card, not
an embedded tool. The dashboard is connective tissue — it holds the
narrative and links out to functional layers.

---

## Design System Reference

### WO Phase (Phases 1–2)

The dashboard uses a web approximation of the WO Figma design system.

**Colors:**
- `#000000` Black — primary background
- `#FEFFFF` White — light content frames
- `#ABACB0` Silver — accent, zone fills, secondary text
- `#FFF84B` YellWO — labels, emphasis, status indicators

**Typography (web approximation):**
- ABC Monument Grotesk → DM Sans (400 only)
- Untitled Serif → DM Serif Display (400, italic for quotes)

**Key rules:**
- YellWO as text color: dark frames only, semantic labels only
- Section breakers: compact hairline rule format, not full-bleed yellow
- Evidence cards: #1C1C1C fill, YellWO headline, white body
- Fixed 34px footer band on every frame
- Fixed 48px nav band at top

### Client Phase (Phase 3)

When the new identity is ready, Claude updates the `:root` design tokens
in the HTML — replacing color variables, font imports, and spacing values.
The section and component structure stays identical. Only the skin changes.

Document the client's token values here when known:
- Primary color: TBD
- Secondary color: TBD  
- Primary typeface: TBD
- Secondary typeface: TBD

---

## Intelligence Agent Inputs

The dashboard is seeded by agent outputs, not manual research.
Standard input sources per engagement:

| Section | Source |
|---|---|
| Data / Numbers | Business Intelligence agent output (PDF) |
| Competitive Threat Map | Competitive Analysis agent output |
| Voices / Market Signals | Social listening + press monitoring agent |
| Cultural Tensions | Cultural foresight agent |
| Leadership | BI agent + LinkedIn monitoring |

### Handoff format

Paste agent output (PDF or text) into conversation with Claude and say:
"Update the [section name] with this." Claude extracts, edits, and
publishes. No manual formatting required.

---

## Project Registry

| Client | Repo | Live URL | Publisher | Phase | Status |
|---|---|---|---|---|---|
| ID.me | idme-dashboard | idme-dashboard.vercel.app | /publisher.html | 1 — Intelligence | Active |

Add new projects to this table as they are initialized.

---

## Troubleshooting

**Worker returns 401**
Wrong WORKER_SECRET. Check the value stored in Cloudflare dashboard
environment variables.

**Worker returns 502 / GitHub error**
GitHub token may be expired or have insufficient scope. Regenerate at
github.com → Settings → Developer settings → Personal access tokens.
Paste new token into Cloudflare → Worker → Settings → Variables and Secrets.

**Vercel not redeploying**
Check that the Vercel project is connected to the correct GitHub repo.
Go to Vercel → Project → Settings → Git and confirm the repo.

**Publisher fetch fails**
The publisher must be served from Vercel (or any non-sandboxed context)
to make outbound fetch calls. It will not work inside Claude artifacts
or local file:// URLs. Always use the live /publisher.html URL.

**Dashboard not found (404)**
The entry file must be named exactly `index.html` at the root of the
repo, not in a subfolder.

---

## Files in This Repo

| File | Purpose |
|---|---|
| `wo-github-bridge.js` | Cloudflare Worker source code |
| `wo-bridge-setup.md` | One-time Cloudflare setup instructions |
| `pipeline.md` | This document |
