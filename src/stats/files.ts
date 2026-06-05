import type { Commit, FileStats, FileStat, DirStat } from "../types.js";

/** True if a path should be excluded from file stats (substring or prefix match). */
export function isExcluded(path: string, excludePaths: string[]): boolean {
  for (const token of excludePaths) {
    if (!token) continue;
    if (path === token || path.startsWith(token) || path.includes(token)) return true;
  }
  return false;
}

/** Top-level directory of a path, or "(root)" for a top-level file. */
function topDir(path: string): string {
  const slash = path.indexOf("/");
  return slash === -1 ? "(root)" : path.slice(0, slash);
}

export function computeFileStats(commits: Commit[], excludePaths: string[], top: number): FileStats {
  const fileMap = new Map<string, { commits: number; churn: number }>();
  const dirMap = new Map<string, number>();
  const touched = new Set<string>();

  for (const c of commits) {
    const dirsSeenThisCommit = new Set<string>();
    for (const f of c.files) {
      if (isExcluded(f.path, excludePaths)) continue;
      touched.add(f.path);

      const entry = fileMap.get(f.path) ?? { commits: 0, churn: 0 };
      entry.commits++;
      entry.churn += f.binary ? 0 : f.insertions + f.deletions;
      fileMap.set(f.path, entry);

      const dir = topDir(f.path);
      if (!dirsSeenThisCommit.has(dir)) {
        dirMap.set(dir, (dirMap.get(dir) ?? 0) + 1);
        dirsSeenThisCommit.add(dir);
      }
    }
  }

  const topFiles: FileStat[] = [...fileMap.entries()]
    .map(([path, v]) => ({ path, commits: v.commits, churn: v.churn }))
    .sort((a, b) => b.commits - a.commits || b.churn - a.churn || a.path.localeCompare(b.path))
    .slice(0, top);

  const topDirs: DirStat[] = [...dirMap.entries()]
    .map(([path, commits]) => ({ path, commits }))
    .sort((a, b) => b.commits - a.commits || a.path.localeCompare(b.path))
    .slice(0, top);

  return { topFiles, topDirs, totalFilesTouched: touched.size };
}
