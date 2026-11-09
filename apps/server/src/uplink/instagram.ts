import { randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Instagram through the Instagram API with Unified Login (D-066), the only setup Meta offers new
 * apps since 2026 (the Instagram Login setup of D-059 is closed to them). Sign-in is Facebook
 * Login for Business with the app's configuration (`config_id`): the owner logs in with Instagram
 * or Facebook, picks the business portfolio and the Instagram account, and the code comes back
 * through the website's callback page. It becomes a Business Integration System User access
 * token, whose lifetime the configuration sets ("Never" means no renewals), and
 * /me/assigned_instagram_accounts names the account shared. Everything after that is
 * graph.facebook.com: Reels from the local file (a resumable upload to rupload.facebook.com, so
 * no public video URL is needed), the publishing limit, the account's numbers and Reel insights.
 * Tokens live in data/secrets/instagram.json.
 */

/** What the configuration should grant: profile, publishing, and the numbers for the retro. */
export const INSTAGRAM_PERMISSIONS = [
  "instagram_basic",
  "instagram_content_publish",
  "instagram_manage_insights",
] as const;

const DIALOG_URL = "https://www.facebook.com/dialog/oauth";
const GRAPH = "https://graph.facebook.com";
const VERSION = "v27.0";
const RUPLOAD = `https://rupload.facebook.com/ig-api-upload/${VERSION}`;
const STATE_TTL_MS = 10 * 60_000;
const DAY_MS = 86_400_000;

export interface InstagramAccount {
  /** The professional account id that content is published under. */
  id: string;
  username: string;
}

interface StoredTokens {
  /** The Unified Login setup; anything else on disk (an older setup's token) doesn't count. */
  kind: "unified";
  accessToken: string;
  /** Epoch milliseconds, or null for a token that never expires. */
  expiresAt: number | null;
  issuedAt: number;
  /** As debug_token reports them; empty when it couldn't say. */
  scopes: string[];
  /** The client business id, kept for the token management API. */
  businessId?: string;
}

export interface InstagramStatus {
  configured: boolean;
  connected: boolean;
  account: InstagramAccount | null;
  scopes: string[];
  /** When the sign-in stops working, or null if it never does. */
  expiresAt: string | null;
  /** Within 10 days of expiring: sign in again. */
  renewSoon: boolean;
  redirectUri: string;
}

export interface ReelInput {
  file: string;
  caption: string;
  shareToFeed?: boolean;
  /** Where the cover frame is taken from, in milliseconds. */
  thumbOffsetMs?: number;
  /** Meta's "AI info" label (`is_ai_generated`). It can't be added after publishing. */
  aiGenerated?: boolean;
}

export interface ReelResult {
  mediaId: string;
  url?: string;
}

export interface InstagramOptions {
  /** The Meta app's ID and secret (App settings → Basic), not the Instagram app's. */
  appId?: string;
  appSecret?: string;
  /** The Facebook Login for Business configuration made on the Unified login page. */
  configId?: string;
  /** The configuration's redirect URL: an https page on the website that hands the code back. */
  redirectUri: string;
  /** The station's HTTP port, carried in `state` so the callback page knows where to send you. */
  stationPort: number;
  secretsDir: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  log?: (message: string) => void;
}

function localReturn(returnTo: string): string {
  const url = new URL(returnTo);
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    !/^https?:$/.test(url.protocol)
  ) {
    throw new Error("Sign-in can only return to the station on this computer.");
  }
  url.search = "";
  url.hash = "";
  return url.toString();
}

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export class InstagramConnector {
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly pending = new Map<string, { returnTo: string; expires: number }>();
  private readonly tokenFile: string;

  constructor(private readonly opts: InstagramOptions) {
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.now = opts.now ?? Date.now;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.tokenFile = path.join(opts.secretsDir, "instagram.json");
  }

  get configured(): boolean {
    return Boolean(this.opts.appId && this.opts.appSecret && this.opts.configId);
  }

  status(): InstagramStatus {
    const saved = this.saved();
    const expiresAt = saved?.tokens.expiresAt ?? null;
    return {
      configured: this.configured,
      connected: saved !== null && this.live(saved.tokens),
      account: saved?.account ?? null,
      scopes: saved?.tokens.scopes ?? [],
      expiresAt: expiresAt === null ? null : new Date(expiresAt).toISOString(),
      renewSoon: expiresAt !== null && expiresAt - this.now() < 10 * DAY_MS,
      redirectUri: this.opts.redirectUri,
    };
  }

  /** Meta's login dialog for the configuration: Instagram or Facebook, then the account to share. */
  startConnect(returnTo: string): string {
    if (!this.configured) {
      throw new Error(
        "Add INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET (the Meta app's) and INSTAGRAM_CONFIG_ID to .env, then restart the station.",
      );
    }
    const back = localReturn(returnTo);
    for (const [key, entry] of this.pending)
      if (entry.expires < this.now()) this.pending.delete(key);
    const state = `${this.opts.stationPort}.${randomBytes(18).toString("hex")}`;
    this.pending.set(state, { returnTo: back, expires: this.now() + STATE_TTL_MS });
    const q = new URLSearchParams({
      client_id: this.opts.appId ?? "",
      config_id: this.opts.configId ?? "",
      redirect_uri: this.opts.redirectUri,
      response_type: "code",
      state,
      // Always offer both the Instagram and the Facebook login, rather than carrying on as
      // whoever is logged in to Facebook in this browser.
      prompt: "login",
    });
    return `${DIALOG_URL}?${q}`;
  }

  /** Meta's redirect, forwarded by the website's callback page. */
  async finishConnect(
    query: Record<string, string | undefined>,
  ): Promise<{ returnTo: string; error?: string }> {
    const state = query.state ?? "";
    const entry = [...this.pending.entries()].find(([key]) => sameText(key, state))?.[1];
    if (!entry || entry.expires < this.now()) {
      throw new Error(
        "This sign-in link has expired or was already used. Press Connect Instagram again.",
      );
    }
    this.pending.delete(state);
    if (query.error || query.error_message || !query.code) {
      return {
        returnTo: entry.returnTo,
        error:
          query.error_description ||
          query.error_message ||
          query.error_reason ||
          query.error ||
          "No code came back.",
      };
    }
    const code = query.code.replace(/#_=?_?$/, "");
    const got = await this.exchange(code);
    const issuedAt = this.now();
    // The token's lifetime comes from the configuration; debug_token says which, and what it may do.
    const info = await this.debugToken(got.access_token).catch((err: unknown) => {
      this.log(`couldn't read the token's details: ${String(err)}`);
      return null;
    });
    const expiresAt = got.expires_in
      ? issuedAt + Number(got.expires_in) * 1000
      : info?.expires_at
        ? info.expires_at * 1000
        : null;
    const tokens: StoredTokens = {
      kind: "unified",
      accessToken: got.access_token,
      expiresAt,
      issuedAt,
      scopes: info?.scopes ?? [],
    };
    this.save(tokens, null);
    // With this token, /me is the business's system user; the Instagram account is an asset of it.
    const me = await this.graph<{ client_business_id?: string }>("GET", "/me", {
      fields: "client_business_id",
    }).catch(() => ({ client_business_id: undefined }));
    if (me.client_business_id) tokens.businessId = me.client_business_id;
    const shared = await this.graph<{ data?: { id: string; username?: string }[] }>(
      "GET",
      "/me/assigned_instagram_accounts",
      { fields: "id,username" },
    );
    const accounts = (shared.data ?? []).map((a) => ({ id: a.id, username: a.username ?? "" }));
    const account = accounts[0];
    if (!account) {
      this.disconnect();
      throw new Error(
        "The sign-in didn't share an Instagram account. Connect again and pick the channel's Instagram account (it has to be a professional account in your business portfolio).",
      );
    }
    this.save(tokens, account);
    if (accounts.length > 1) {
      this.log(
        `shared ${accounts.length} accounts; posting as @${account.username} (the first). Share only the channel's account to change it.`,
      );
    }
    this.log(`connected @${account.username || account.id}`);
    return { returnTo: entry.returnTo };
  }

  disconnect(): void {
    fs.rmSync(this.tokenFile, { force: true });
    this.log("disconnected");
  }

  /** Publishes a Reel from the local file and returns its media id and permalink. */
  async publishReel(input: ReelInput): Promise<ReelResult> {
    const account = this.requireAccount();
    const size = fs.statSync(input.file).size;
    const container = await this.graph<{ id: string; uri?: string }>(
      "POST",
      `/${account.id}/media`,
      {
        media_type: "REELS",
        upload_type: "resumable",
        caption: input.caption.slice(0, 2200),
        share_to_feed: String(input.shareToFeed ?? true),
        ...(input.thumbOffsetMs !== undefined
          ? { thumb_offset: String(Math.round(input.thumbOffsetMs)) }
          : {}),
        ...(input.aiGenerated ? { is_ai_generated: "true" } : {}),
      },
    );
    const token = this.accessToken();
    const upload = await this.fetchImpl(container.uri ?? `${RUPLOAD}/${container.id}`, {
      method: "POST",
      headers: {
        authorization: `OAuth ${token}`,
        offset: "0",
        file_size: String(size),
        "content-type": "application/octet-stream",
      },
      body: fs.readFileSync(input.file),
    });
    if (!upload.ok) {
      throw new Error(`Instagram refused the video file (${upload.status}).`);
    }
    // Meta asks for gentle polling: the container usually finishes within a minute or two.
    for (let i = 0; ; i++) {
      const state = await this.graph<{ status_code?: string; status?: string }>(
        "GET",
        `/${container.id}`,
        { fields: "status_code,status" },
      );
      if (state.status_code === "FINISHED") break;
      if (state.status_code === "ERROR" || state.status_code === "EXPIRED") {
        throw new Error(
          `Instagram couldn't process the Reel: ${state.status ?? state.status_code}`,
        );
      }
      if (i >= 40) throw new Error("Instagram is still processing the Reel after 10 minutes.");
      await this.sleep(15_000);
    }
    const published = await this.graph<{ id: string }>("POST", `/${account.id}/media_publish`, {
      creation_id: container.id,
    });
    const link = await this.graph<{ permalink?: string }>("GET", `/${published.id}`, {
      fields: "permalink",
    }).catch(() => ({ permalink: undefined }));
    this.log(`published Reel ${published.id}`);
    return { mediaId: published.id, url: link.permalink };
  }

  /** How many posts the API has published in the last 24 hours (the cap is 100). */
  async publishingLimit(): Promise<{ used: number; total: number }> {
    const account = this.requireAccount();
    const res = await this.graph<{
      data?: { quota_usage?: number; config?: { quota_total?: number } }[];
    }>("GET", `/${account.id}/content_publishing_limit`, { fields: "quota_usage,config" });
    const row = res.data?.[0];
    return { used: Number(row?.quota_usage ?? 0), total: Number(row?.config?.quota_total ?? 100) };
  }

  /** Followers and posts on the account (Stage 19). The account itself, since /me isn't it. */
  async account(): Promise<{ followers: number; media: number }> {
    const account = this.requireAccount(false);
    const ig = await this.graph<{
      followers_count?: number;
      media_count?: number;
      username?: string;
    }>("GET", `/${account.id}`, { fields: "followers_count,media_count,username" });
    // A renamed account shows its new name in the Uplink panel without signing in again; the id,
    // which posting uses, never changes.
    const saved = this.saved();
    if (saved && ig.username && ig.username !== account.username) {
      this.save(saved.tokens, { ...account, username: ig.username });
      this.log(`the account is now @${ig.username}`);
    }
    return { followers: Number(ig.followers_count ?? 0), media: Number(ig.media_count ?? 0) };
  }

  /** A Reel's numbers for the learning loop (Stage 19). */
  async insights(mediaId: string): Promise<Record<string, number>> {
    const res = await this.graph<{ data?: { name: string; values?: { value?: number }[] }[] }>(
      "GET",
      `/${mediaId}/insights`,
      { metric: "views,reach,likes,comments,shares,saved,ig_reels_avg_watch_time" },
    );
    const out: Record<string, number> = {};
    for (const m of res.data ?? []) out[m.name] = Number(m.values?.[0]?.value ?? 0);
    return out;
  }

  /** The stored token, while it lasts. A system-user token isn't refreshed: sign in again. */
  accessToken(): string {
    const saved = this.saved();
    if (!saved) throw new Error("Connect Instagram first.");
    if (!this.live(saved.tokens)) {
      throw new Error("The Instagram sign-in has expired. Press Connect Instagram again.");
    }
    return saved.tokens.accessToken;
  }

  /** The code for a token; the redirect URL goes along only if Meta asks for it. */
  private async exchange(code: string): Promise<{ access_token: string; expires_in?: number }> {
    const params: Record<string, string> = {
      client_id: this.opts.appId ?? "",
      client_secret: this.opts.appSecret ?? "",
      code,
    };
    try {
      return await this.graph("GET", "/oauth/access_token", params, { token: false });
    } catch (err) {
      if (!/redirect_uri/i.test(String(err))) throw err;
      return await this.graph(
        "GET",
        "/oauth/access_token",
        { ...params, redirect_uri: this.opts.redirectUri },
        { token: false },
      );
    }
  }

  private async debugToken(
    token: string,
  ): Promise<{ scopes: string[]; expires_at: number } | null> {
    const res = await this.graph<{ data?: { scopes?: string[]; expires_at?: number } }>(
      "GET",
      "/debug_token",
      {
        input_token: token,
        access_token: `${this.opts.appId ?? ""}|${this.opts.appSecret ?? ""}`,
      },
      { token: false },
    );
    if (!res.data) return null;
    return { scopes: res.data.scopes ?? [], expires_at: Number(res.data.expires_at ?? 0) };
  }

  private live(tokens: StoredTokens): boolean {
    return (
      tokens.kind === "unified" && (tokens.expiresAt === null || tokens.expiresAt > this.now())
    );
  }

  private requireAccount(publishing = true): InstagramAccount {
    const saved = this.saved();
    if (!saved || !this.live(saved.tokens)) throw new Error("Connect Instagram first.");
    if (!saved.account?.id) throw new Error("The Instagram account id is missing; connect again.");
    const scopes = saved.tokens.scopes;
    if (publishing && scopes.length > 0 && !scopes.includes("instagram_content_publish")) {
      throw new Error(
        "The Instagram configuration doesn't grant instagram_content_publish. Add it to the configuration on Meta's Unified login page, then connect again.",
      );
    }
    return saved.account;
  }

  private async graph<T>(
    method: "GET" | "POST",
    apiPath: string,
    params: Record<string, string>,
    opts: { token?: boolean } = {},
  ): Promise<T> {
    const fields = { ...params };
    if (opts.token !== false) fields.access_token = this.accessToken();
    const base = `${GRAPH}/${VERSION}${apiPath}`;
    const q = new URLSearchParams(fields);
    const res =
      method === "GET"
        ? await this.fetchImpl(`${base}?${q}`)
        : await this.fetchImpl(base, {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: q,
          });
    const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
    if (!res.ok || body.error) {
      throw new Error(`Instagram: ${body.error?.message ?? `HTTP ${res.status}`}`);
    }
    return body;
  }

  private saved(): { tokens: StoredTokens; account: InstagramAccount | null } | null {
    try {
      const data = JSON.parse(fs.readFileSync(this.tokenFile, "utf8"));
      return data?.tokens?.kind === "unified" ? data : null;
    } catch {
      return null;
    }
  }

  private save(tokens: StoredTokens, account: InstagramAccount | null): void {
    fs.mkdirSync(this.opts.secretsDir, { recursive: true });
    fs.writeFileSync(this.tokenFile, JSON.stringify({ tokens, account }, null, 2), { mode: 0o600 });
  }

  private log(message: string): void {
    this.opts.log?.(message);
  }
}
