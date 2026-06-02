# WO GitHub Bridge — Setup Instructions

A one-time 20-minute setup. After this, Claude can update any of your
GitHub repositories (and therefore any Vercel deployment) directly from
conversation, permanently, with no tokens in chat.

---

## Step 1 — Create a Cloudflare account

Go to cloudflare.com → Sign Up. Free plan is sufficient.
You don't need a domain. Cloudflare Workers run on *.workers.dev for free.

---

## Step 2 — Create the Worker

1. Log into the Cloudflare dashboard
2. In the left sidebar → **Workers & Pages**
3. Click **Create** → **Create Worker**
4. Name it: `wo-github-bridge`
5. Click **Deploy** (deploys a placeholder — you'll replace it next)
6. Click **Edit code**
7. Delete all the placeholder code
8. Paste the entire contents of `wo-github-bridge.js`
9. Click **Deploy** (top right)

Your endpoint is now live at:
  https://wo-github-bridge.YOUR-SUBDOMAIN.workers.dev/update

---

## Step 3 — Add your environment variables

Still in your Worker settings:

1. Click **Settings** → **Variables and Secrets**
2. Add two variables — use **Secret** type for both:

   Name: GITHUB_TOKEN
   Value: (your GitHub Personal Access Token with repo scope)

   Name: WORKER_SECRET
   Value: (a password you make up — e.g. "orange-marble-2026")
        This is what protects the endpoint. Keep it somewhere safe.

3. Click **Save and deploy**

---

## Step 4 — Create your GitHub Personal Access Token

(Skip if you already have one)

1. GitHub → Profile photo → Settings → Developer settings
2. Personal access tokens → Tokens (classic)
3. Generate new token (classic)
4. Name: wo-bridge
5. Scopes: check **repo** (top-level)
6. Expiration: No expiration (or 1 year — your call)
7. Generate and copy — paste it as GITHUB_TOKEN above

---

## Step 5 — Test it

Run this in your terminal (or use a tool like Hoppscotch / Postman):

curl -X POST https://wo-github-bridge.YOUR-SUBDOMAIN.workers.dev/update \
  -H "Content-Type: application/json" \
  -d '{
    "secret": "your-worker-secret",
    "owner": "your-github-username",
    "repo": "idme-dashboard",
    "path": "index.html",
    "content": "<h1>test</h1>",
    "message": "test commit"
  }'

You should get back:
  { "ok": true, "commit": "abc1234", "message": "File index.html updated..." }

Check your GitHub repo — the commit will be there.
Check your Vercel URL — it will redeploy within 20 seconds.

---

## Step 6 — Tell Claude your details

In any conversation, give Claude:

- Your Worker URL: https://wo-github-bridge.YOUR-SUBDOMAIN.workers.dev/update
- Your Worker secret: (the WORKER_SECRET you set)
- Your GitHub username
- The repo name for each project

Claude uses these to call the Worker directly. The GitHub token never
appears in conversation — it stays in Cloudflare's environment.

---

## How it works going forward

You:    "Update the $152M figure to $180M and add a new voice card from the CFO."
Claude: Makes the edits, calls your Worker endpoint with the full updated file.
Worker: Writes the commit to GitHub.
Vercel: Detects the commit, redeploys in ~20 seconds.
Result: Live URL updated. No manual steps.

---

## Security notes

- The WORKER_SECRET prevents anyone else from using your endpoint
- The GITHUB_TOKEN never leaves Cloudflare's infrastructure
- The Worker only writes to repos owned by the GitHub account the token belongs to
- You can rotate either secret at any time in the Cloudflare dashboard

---

## Adding a new project

No new setup needed. Just tell Claude a different repo name.
The same Worker handles all your repositories.
