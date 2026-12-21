import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DataFile } from "./types";

interface StoreConfig {
  token?: string;
  tokenSource: string | null;
  repo?: string;
  branch: string;
  dataPath: string;
  isVercel: boolean;
  useGithub: boolean;
  repoSource: "env" | "vercel-auto" | null;
  missing: string[];
}

function normalizeRepo(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cleaned = value
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/^\/+|\/+$/g, "");
  return cleaned || undefined;
}

function cleanToken(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cleaned = value
    .trim()
    .replace(/^["'`]|["'`]$/g, "")
    .replace(/^bearer\s+/i, "")
    .replace(/^token\s+/i, "")
    .trim();
  return cleaned || undefined;
}

const TOKEN_PREFIX = /(ghp_|gho_|ghu_|ghs_|ghr_|github_pat_)/;

const TOKEN_ALIASES = [
  "GITHUB_KEY",
  "GH_TOKEN",
  "GH_PAT",
  "GITHUB_PAT",
  "GITHUB_API_TOKEN",
  "GITHUB_ACCESS_TOKEN",
  "GITHUB_SECRET",
  "GITHUB_TOKEN_KEY",
];

function detectToken(): { token?: string; source: string | null } {
  const direct = cleanToken(process.env.GITHUB_TOKEN);
  if (direct) return { token: direct, source: "GITHUB_TOKEN" };

  // Accept a token stored under any variable name, identified by its shape.
  for (const [key, raw] of Object.entries(process.env)) {
    const value = cleanToken(raw);
    const match = value?.match(TOKEN_PREFIX);
    if (value && match && match.index !== undefined) {
      return { token: value.slice(match.index).trim(), source: key };
    }
  }

  // Common alternative names for the token variable.
  for (const key of TOKEN_ALIASES) {
    const value = cleanToken(process.env[key]);
    if (value) return { token: value, source: key };
  }

  return { source: null };
}

/**
 * Reads the environment on every call (never cached at module load) so that
 * runtime environment variables are always honoured.
 */
export function getConfig(): StoreConfig {
  const { token, source: tokenSource } = detectToken();
  const envRepo =
    normalizeRepo(process.env.GITHUB_REPO) ||
    normalizeRepo(process.env.GITHUB_REPOSITORY);

  const vercelOwner = process.env.VERCEL_GIT_REPO_OWNER;
  const vercelSlug = process.env.VERCEL_GIT_REPO_SLUG;
  const vercelRepo =
    vercelOwner && vercelSlug
      ? normalizeRepo(`${vercelOwner}/${vercelSlug}`)
      : undefined;

  const repo = envRepo || vercelRepo;
  const branch = (process.env.GITHUB_BRANCH || "main").trim() || "main";
  const dataPath =
    (process.env.DATA_PATH || "data/bookings.json").trim() || "data/bookings.json";
  const isVercel = Boolean(process.env.VERCEL);

  const missing: string[] = [];
  if (!token) missing.push("GITHUB_TOKEN");
  if (!repo) missing.push("GITHUB_REPO");

  return {
    token,
    tokenSource,
    repo,
    branch,
    dataPath,
    isVercel,
    useGithub: Boolean(token && repo),
    repoSource: envRepo ? "env" : vercelRepo ? "vercel-auto" : null,
    missing,
  };
}

function configError(config: StoreConfig): string {
  const detail = config.missing.length > 0 ? ` Missing: ${config.missing.join(", ")}.` : "";
  return `Storage is not configured.${detail} Add GITHUB_TOKEN and GITHUB_REPO (and optionally GITHUB_BRANCH, DATA_PATH) in your Vercel project's Environment Variables (Production), then redeploy. Open /api/health for diagnostics.`;
}

const localPath = () => path.join(process.cwd(), "data", "bookings.json");

export function storageMode(): "github" | "local" {
  return getConfig().useGithub ? "github" : "local";
}

export function storageInfo() {
  const config = getConfig();
  const matchingEnvKeys = Object.keys(process.env)
    .filter((key) => /(github|token|repo|key|secret|(^|_)pat($|_))/i.test(key))
    .sort();

  return {
    storage: config.useGithub ? "github" : "local",
    hasToken: Boolean(config.token),
    tokenSource: config.tokenSource,
    hasRepo: Boolean(config.repo),
    repo: config.repo ?? null,
    repoSource: config.repoSource,
    branch: config.branch,
    dataPath: config.dataPath,
    onVercel: config.isVercel,
    vercelEnv: process.env.VERCEL_ENV ?? null,
    commitSha: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    commitRef: process.env.VERCEL_GIT_COMMIT_REF ?? null,
    deploymentUrl: process.env.VERCEL_URL ?? null,
    missing: config.missing,
    matchingEnvKeys,
    allEnvKeys: Object.keys(process.env).sort(),
  };
}

const emptyData = (): DataFile => ({ bookings: [] });

function parseData(raw: string): DataFile {
  if (!raw.trim()) return emptyData();
  try {
    const parsed = JSON.parse(raw) as Partial<DataFile>;
    if (!parsed || !Array.isArray(parsed.bookings)) return emptyData();
    return {
      bookings: parsed.bookings.map((booking) => ({
        ...booking,
        relation: typeof booking.relation === "string" ? booking.relation : "",
        roomCharge:
          typeof booking.roomCharge === "number" && Number.isFinite(booking.roomCharge)
            ? booking.roomCharge
            : 0,
        history: Array.isArray(booking.history) ? booking.history : [],
      })),
    };
  } catch {
    return emptyData();
  }
}

function githubHeaders(config: StoreConfig): Record<string, string> {
  return {
    Authorization: `Bearer ${config.token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    "User-Agent": "rajdhani-hotel-app",
  };
}

function contentsUrl(config: StoreConfig): string {
  const encoded = config.dataPath.split("/").map(encodeURIComponent).join("/");
  return `https://api.github.com/repos/${config.repo}/contents/${encoded}`;
}

interface GithubRead {
  data: DataFile;
  sha?: string;
}

async function readGithub(config: StoreConfig): Promise<GithubRead> {
  const response = await fetch(
    `${contentsUrl(config)}?ref=${encodeURIComponent(config.branch)}`,
    {
      headers: githubHeaders(config),
      cache: "no-store",
    },
  );

  if (response.status === 404) {
    // The data file may simply not exist yet. Distinguish that from a wrong
    // repository, a missing branch, or a token without access.
    const repoCheck = await fetch(`https://api.github.com/repos/${config.repo}`, {
      headers: githubHeaders(config),
      cache: "no-store",
    });
    if (repoCheck.status === 404) {
      throw new Error(
        `GitHub repository "${config.repo}" was not found, or GITHUB_TOKEN has no access to it. Check GITHUB_REPO and the token's repository access.`,
      );
    }
    if (repoCheck.status === 401) {
      throw new Error("GitHub authentication failed (401). Check GITHUB_TOKEN.");
    }
    if (!repoCheck.ok) {
      const detail = await repoCheck.text();
      throw new Error(
        `GitHub repo check failed (${repoCheck.status}): ${detail.slice(0, 300)}`,
      );
    }

    const branchCheck = await fetch(
      `https://api.github.com/repos/${config.repo}/branches/${encodeURIComponent(config.branch)}`,
      { headers: githubHeaders(config), cache: "no-store" },
    );
    if (branchCheck.status === 404) {
      throw new Error(
        `Branch "${config.branch}" was not found in "${config.repo}". Create an initial commit in that branch (for example add data/bookings.json) or change GITHUB_BRANCH.`,
      );
    }
    if (!branchCheck.ok) {
      const detail = await branchCheck.text();
      throw new Error(
        `GitHub branch check failed (${branchCheck.status}): ${detail.slice(0, 300)}`,
      );
    }

    return { data: emptyData() };
  }

  if (response.status === 401) {
    throw new Error("GitHub authentication failed (401). Check GITHUB_TOKEN.");
  }
  if (response.status === 403) {
    const detail = await response.text();
    throw new Error(
      `GitHub access forbidden (403). Ensure GITHUB_TOKEN has "Contents: Read and write" permission on "${config.repo}". ${detail.slice(0, 200)}`,
    );
  }
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`GitHub read failed (${response.status}): ${detail.slice(0, 300)}`);
  }

  const json = (await response.json()) as {
    content?: string;
    encoding?: string;
    sha: string;
    download_url?: string | null;
  };

  let raw = "";
  if (json.encoding === "base64" && json.content) {
    raw = Buffer.from(json.content, "base64").toString("utf8");
  } else if (json.download_url) {
    const download = await fetch(json.download_url, { cache: "no-store" });
    if (download.ok) raw = await download.text();
  }

  return { data: parseData(raw), sha: json.sha };
}

async function readLocal(): Promise<DataFile> {
  try {
    return parseData(await readFile(localPath(), "utf8"));
  } catch {
    return emptyData();
  }
}

export async function readData(): Promise<DataFile> {
  const config = getConfig();
  if (config.useGithub) return (await readGithub(config)).data;
  if (config.isVercel) throw new Error(configError(config));
  return readLocal();
}

async function writeLocal(data: DataFile): Promise<void> {
  const target = localPath();
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function encodeContent(data: DataFile): string {
  return Buffer.from(`${JSON.stringify(data, null, 2)}\n`, "utf8").toString("base64");
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Applies a mutation to the data store. There is intentionally no delete
 * operation: callers can only add or modify records. Every write is a new
 * commit in the data repository, so history can never be lost.
 */
export async function updateData(
  mutator: (data: DataFile) => DataFile,
  message: string,
): Promise<DataFile> {
  const config = getConfig();

  if (!config.useGithub) {
    if (config.isVercel) throw new Error(configError(config));
    const current = await readLocal();
    const next = mutator(current);
    if (next !== current) await writeLocal(next);
    return next;
  }

  const maxAttempts = 6;
  let lastError = "Unknown error";

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { data, sha } = await readGithub(config);
    const next = mutator(data);
    if (next === data) return data;

    const body: Record<string, string> = {
      message,
      content: encodeContent(next),
      branch: config.branch,
    };
    if (sha) body.sha = sha;

    const response = await fetch(contentsUrl(config), {
      method: "PUT",
      headers: githubHeaders(config),
      body: JSON.stringify(body),
      cache: "no-store",
    });

    if (response.ok) return next;

    const detail = await response.text();
    lastError = `GitHub write failed (${response.status}): ${detail.slice(0, 300)}`;

    if (response.status === 409 || response.status === 422) {
      await sleep(200 * (attempt + 1));
      continue;
    }
    throw new Error(lastError);
  }

  throw new Error(lastError);
}
