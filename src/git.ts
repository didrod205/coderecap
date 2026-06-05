import { execFileSync } from "node:child_process";
import { basename, resolve } from "node:path";
import { GIT_LOG_ARGS } from "./parse.js";

const MAX_BUFFER = 1024 * 1024 * 512; // 512 MB — big histories produce a lot of numstat

function git(cwd: string, args: string[]): string {
  try {
    return execFileSync("git", ["-C", cwd, ...args], {
      encoding: "utf8",
      maxBuffer: MAX_BUFFER,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (err) {
    const e = err as NodeJS.ErrnoException & { stderr?: string };
    if (e.code === "ENOENT") {
      throw new Error("git is not installed or not on your PATH.");
    }
    const stderr = (e.stderr ?? "").toString().trim();
    throw new Error(stderr || e.message || "git command failed");
  }
}

export function isGitRepo(cwd: string): boolean {
  try {
    return git(cwd, ["rev-parse", "--is-inside-work-tree"]).trim() === "true";
  } catch {
    return false;
  }
}

export function repoName(cwd: string): string {
  try {
    const top = git(cwd, ["rev-parse", "--show-toplevel"]).trim();
    if (top) return basename(top);
  } catch {
    // fall through
  }
  return basename(resolve(cwd)) || "repository";
}

export function gitUserEmail(cwd: string): string | undefined {
  try {
    const v = git(cwd, ["config", "user.email"]).trim();
    return v || undefined;
  } catch {
    return undefined;
  }
}

export function gitUserName(cwd: string): string | undefined {
  try {
    const v = git(cwd, ["config", "user.name"]).trim();
    return v || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Run `git log` and return its raw output. `coarseSince` (a YYYY-MM-DD) is passed
 * to git as a cheap pre-filter; precise period filtering happens later on the
 * author-local date. Pass undefined to read the full history.
 */
export function readGitLog(cwd: string, coarseSince?: string): string {
  const args = [...GIT_LOG_ARGS];
  if (coarseSince) args.push(`--since=${coarseSince}`);
  return git(cwd, args);
}
