#!/usr/bin/env node
/**
 * One-time Google sign-in for the admin dashboard's Google Analytics panels.
 *
 *   node scripts/ga-connect.mjs path/to/client_secret_XXXX.json
 *
 * The JSON is the "Desktop app" OAuth client downloaded from Google Cloud
 * (APIs & Services -> Credentials). The script opens Google's consent page;
 * sign in with the account that can see the GA4 property and click Allow.
 * It then writes GA_OAUTH_CLIENT_ID, GA_OAUTH_CLIENT_SECRET and
 * GA_REFRESH_TOKEN into .env.local (never committed). Copy the same three
 * values into the hosting provider's environment variables.
 *
 * Read-only access (analytics.readonly). Revoke any time at
 * https://myaccount.google.com/permissions.
 */
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { exec } from "node:child_process";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/ga-connect.mjs path/to/client_secret.json");
  process.exit(1);
}
const json = JSON.parse(readFileSync(file, "utf8"));
const client = json.installed ?? json.web;
if (!client?.client_id || !client?.client_secret) {
  console.error("That file doesn't look like an OAuth client JSON (no client_id / client_secret).");
  process.exit(1);
}

const PORT = 53682;
const redirect = `http://127.0.0.1:${PORT}/`;
const authUrl =
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id: client.client_id,
    redirect_uri: redirect,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/analytics.readonly",
    access_type: "offline",
    prompt: "consent",
  });

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", redirect);
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");
  if (!code && !error) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  if (error) {
    res.end(`<h2>Not connected: ${error}</h2><p>You can close this tab.</p>`);
    console.error("Google returned:", error);
    server.close();
    process.exit(1);
  }
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: client.client_id,
      client_secret: client.client_secret,
      redirect_uri: redirect,
      grant_type: "authorization_code",
    }),
  });
  const body = await tokenRes.json();
  if (!body.refresh_token) {
    res.end("<h2>Something went wrong.</h2><p>Check the terminal.</p>");
    console.error("No refresh token in Google's reply:", body.error_description || body.error || body);
    server.close();
    process.exit(1);
  }

  const envPath = new URL("../.env.local", import.meta.url);
  let env = readFileSync(envPath, "utf8");
  const nl = env.includes("\r\n") ? "\r\n" : "\n";
  const values = {
    GA_OAUTH_CLIENT_ID: client.client_id,
    GA_OAUTH_CLIENT_SECRET: client.client_secret,
    GA_REFRESH_TOKEN: body.refresh_token,
  };
  const lines = env.split(/\r?\n/).filter((l) => !Object.keys(values).some((k) => l.startsWith(`${k}=`)));
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  for (const [k, v] of Object.entries(values)) lines.push(`${k}=${v}`);
  writeFileSync(envPath, lines.join(nl) + nl);

  res.end("<h2>Connected ✓</h2><p>Google Analytics is linked to the dashboard. You can close this tab.</p>");
  console.log("Connected. GA_OAUTH_CLIENT_ID, GA_OAUTH_CLIENT_SECRET and GA_REFRESH_TOKEN saved to .env.local.");
  server.close();
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Opening Google sign-in. If no browser opens, visit:\n" + authUrl + "\n");
  const opener = process.platform === "win32" ? `start "" "${authUrl}"` : process.platform === "darwin" ? `open "${authUrl}"` : `xdg-open "${authUrl}"`;
  exec(opener);
});
