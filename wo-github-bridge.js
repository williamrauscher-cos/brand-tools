/**
 * WO GitHub Bridge — Cloudflare Worker
 * 
 * A permanent API endpoint that accepts content updates from Claude
 * and writes them directly to any GitHub repository you own.
 * 
 * ENVIRONMENT VARIABLES (set in Cloudflare dashboard, never in code):
 *   GITHUB_TOKEN   — your GitHub Personal Access Token (repo scope)
 *   WORKER_SECRET  — a password you choose to protect this endpoint
 * 
 * ENDPOINT:
 *   POST https://wo-github-bridge.YOUR-SUBDOMAIN.workers.dev/update
 * 
 * REQUEST BODY (JSON):
 *   {
 *     "secret": "your-worker-secret",
 *     "owner": "your-github-username",
 *     "repo": "repository-name",
 *     "path": "index.html",
 *     "content": "<full file content as a string>",
 *     "message": "optional commit message"
 *   }
 */

export default {
  async fetch(request, env) {

    // ── CORS headers — allows Claude artifacts and any origin to call this
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Only accept POST
    if (request.method !== 'POST') {
      return json({ error: 'Method not allowed' }, 405, corsHeaders);
    }

    // ── Route: /update
    const url = new URL(request.url);
    if (url.pathname !== '/update') {
      return json({ error: 'Not found. Use POST /update' }, 404, corsHeaders);
    }

    // ── Parse body
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400, corsHeaders);
    }

    const { secret, owner, repo, path, content, message } = body;

    // ── Validate secret
    if (!secret || secret !== env.WORKER_SECRET) {
      return json({ error: 'Unauthorized' }, 401, corsHeaders);
    }

    // ── Validate required fields
    if (!owner || !repo || !path || !content) {
      return json({ 
        error: 'Missing required fields: owner, repo, path, content' 
      }, 400, corsHeaders);
    }

    // ── Validate token is configured
    if (!env.GITHUB_TOKEN) {
      return json({ 
        error: 'GITHUB_TOKEN not configured in Worker environment variables' 
      }, 500, corsHeaders);
    }

    // ── Get current file SHA (required by GitHub API to update an existing file)
    const githubBase = 'https://api.github.com';
    const fileUrl = `${githubBase}/repos/${owner}/${repo}/contents/${path}`;
    const headers = {
      'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'WO-GitHub-Bridge/1.0',
    };

    let sha = null;
    try {
      const getRes = await fetch(fileUrl, { headers });
      if (getRes.ok) {
        const fileData = await getRes.json();
        sha = fileData.sha;
      } else if (getRes.status !== 404) {
        // 404 means new file — that's fine. Anything else is a problem.
        const err = await getRes.text();
        return json({ 
          error: `GitHub API error fetching file: ${getRes.status}`,
          detail: err
        }, 502, corsHeaders);
      }
    } catch (e) {
      return json({ error: `Network error reaching GitHub: ${e.message}` }, 502, corsHeaders);
    }

    // ── Base64-encode the content (GitHub API requirement)
    const encoded = btoa(unescape(encodeURIComponent(content)));

    // ── Build commit payload
    const commitPayload = {
      message: message || `Dashboard update via WO bridge — ${new Date().toISOString()}`,
      content: encoded,
    };
    if (sha) commitPayload.sha = sha; // required when updating, omit when creating

    // ── Write to GitHub
    try {
      const putRes = await fetch(fileUrl, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(commitPayload),
      });

      const putData = await putRes.json();

      if (!putRes.ok) {
        return json({
          error: `GitHub write failed: ${putRes.status}`,
          detail: putData.message || putData
        }, 502, corsHeaders);
      }

      // ── Success
      return json({
        ok: true,
        commit: putData.commit?.sha?.slice(0, 7),
        url: putData.content?.html_url,
        message: `File ${path} updated in ${owner}/${repo}. Vercel will redeploy in ~20s.`
      }, 200, corsHeaders);

    } catch (e) {
      return json({ error: `Network error writing to GitHub: ${e.message}` }, 502, corsHeaders);
    }
  }
};

// ── Helper
function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
  });
}
