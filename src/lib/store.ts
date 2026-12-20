import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DataFile } from "./types";

function normalizeRepo(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cleaned = value
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/^\/+|\/+$/g, "");
  return cleaned || undefined;
}

const GITHUB_TOKEN = process.env.GITHUB_TOKEN?.trim() || undefined;

const VERCEL_REPO =
  process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG
    ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`
    : undefined;

const GITHUB_REPO =
  normalizeRepo(process.env.GITHUB_REPO) || normalizeRepo(VERCEL_REPO);

const GITHUB_BRANCH = (process.env.GITHUB_BRANCH || "main").trim() || "main";
const DATA_PATH =
  (process.env.DATA_PATH || "data/bookings.json").trim() || "data/bookings.json";

const LOCAL_PATH = path.join(process.cwd(), "data", "bookings.json");

const useGithub = Boolean(GITHUB_TOKEN && GITHUB_REPO);
const isVercel = Boolean(process.env.VERCEL);

function missingEnv(): string[] {
  const missing: string[] = [];
  if (!GITHUB_TOKEN) missing.push("GITHUB_TOKEN");
  if (!GITHUB_REPO) missing.push("GITHUB_REPO");
  return missing;
}

function configError(): string {
  const missing = missingEnv();
  const detail = missing.length > 0 ? ` Missing: ${missing.join(", ")}.` : "";
  return `Storage is not configured.${detail} Add GITHUB_TOKEN and GITHUB_REPO (and optionally GITHUB_BRANCH, DATA_PATH) in your Vercel project's Environment Variables (Production), then redeploy.`;
}

function assertLocalAllowed(): void {
  if (isVercel) throw new Error(configError());
}

export function storageInfo() {
  return {
    storage: storageMode(),
    hasToken: Boolean(GITHUB_TOKEN),
    hasRepo: Boolean(GITHUB_REPO),
    repo: GITHUB_REPO ?? null,
    repoSource: process.env.GITHUB_REPO
      ? "env"
      : VERCEL_REPO
        ? "vercel-auto"
        : null,
    branch: GITHUB_BRANCH,
    dataPath: DATA_PATH,
    onVercel: isVercel,
    missing: missingEnv(),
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
        history: Array.isArray(booking.history) ? booking.history : [],
      })),
    };
  } catch {
    return emptyData();
  }
}

function githubHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    "User-Agent": "rajdhani-hotel-app",
  };
}

function contentsUrl(): string {
  const encoded = DATA_PATH.split("/").map(encodeURIComponent).join("/");
  return `https://api.github.com/repos/${GITHUB_REPO}/contents/${encoded}`;
}

interface GithubRead {
  data: DataFile;
  sha?: string;
}

async function readGithub(): Promise<GithubRead> {
  const response = await fetch(`${contentsUrl()}?ref=${encodeURIComponent(GITHUB_BRANCH)}`, {
    headers: githubHeaders(),
    cache: "no-store",
  });

  if (response.status === 404) {
    // The data file may simply not exist yet. Distinguish that from a wrong
    // repository, a missing branch, or a token without access.
    const repoCheck = await fetch(`https://api.github.com/repos/${GITHUB_REPO}`, {
      headers: githubHeaders(),
      cache: "no-store",
    });
    if (repoCheck.status === 404) {
      throw new Error(
        `GitHub repository "${GITHUB_REPO}" was not found, or GITHUB_TOKEN has no access to it. Check GITHUB_REPO and the token's repository access.`,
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
      `https://api.github.com/repos/${GITHUB_REPO}/branches/${encodeURIComponent(GITHUB_BRANCH)}`,
      { headers: githubHeaders(), cache: "no-store" },
    );
    if (branchCheck.status === 404) {
      throw new Error(
        `Branch "${GITHUB_BRANCH}" was not found in "${GITHUB_REPO}". Create an initial commit in that branch (for example add data/bookings.json) or change GITHUB_BRANCH.`,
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
      `GitHub access forbidden (403). Ensure GITHUB_TOKEN has "Contents: Read and write" permission on "${GITHUB_REPO}". ${detail.slice(0, 200)}`,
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
    return parseData(await readFile(LOCAL_PATH, "utf8"));
  } catch {
    return emptyData();
  }
}

export async function readData(): Promise<DataFile> {
  if (useGithub) return (await readGithub()).data;
  assertLocalAllowed();
  return readLocal();
}

export function storageMode(): "github" | "local" {
  return useGithub ? "github" : "local";
}

async function writeLocal(data: DataFile): Promise<void> {
  await mkdir(path.dirname(LOCAL_PATH), { recursive: true });
  await writeFile(LOCAL_PATH, `${JSON.stringify(data, null, 2)}\n`, "utf8");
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
  if (!useGithub) {
    assertLocalAllowed();
    const current = await readLocal();
    const next = mutator(current);
    if (next !== current) await writeLocal(next);
    return next;
  }

  const maxAttempts = 6;
  let lastError = "Unknown error";

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { data, sha } = await readGithub();
    const next = mutator(data);
    if (next === data) return data;

    const body: Record<string, string> = {
      message,
      content: encodeContent(next),
      branch: GITHUB_BRANCH,
    };
    if (sha) body.sha = sha;

    const response = await fetch(contentsUrl(), {
      method: "PUT",
      headers: githubHeaders(),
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
