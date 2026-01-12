import { execFile } from 'child_process';
import * as vscode from 'vscode';

import { fsPathInWorkspace } from '../storage/paths';

function execGit(args: string[], cwd: string): Promise<{ stdout: string; stderr: string; code?: number }> {
  return new Promise((resolve, reject) => {
    execFile('git', args, { cwd, windowsHide: true, maxBuffer: 1024 * 1024 * 4 }, (err, stdout, stderr) => {
      if (err) {
        const anyErr = err as unknown as { code?: number };
        reject({ error: err, stdout: String(stdout ?? ''), stderr: String(stderr ?? ''), code: anyErr.code });
        return;
      }
      resolve({ stdout: String(stdout ?? ''), stderr: String(stderr ?? '') });
    });
  });
}

export async function isGitRepo(): Promise<boolean> {
  const cwd = fsPathInWorkspace();
  try {
    const res = await execGit(['rev-parse', '--is-inside-work-tree'], cwd);
    return res.stdout.trim() === 'true';
  } catch {
    return false;
  }
}

export async function getHeadSha(): Promise<string | undefined> {
  const cwd = fsPathInWorkspace();
  try {
    const res = await execGit(['rev-parse', 'HEAD'], cwd);
    return res.stdout.trim() || undefined;
  } catch {
    return undefined;
  }
}

export async function getRecentCommitsOneline(count: number): Promise<string[]> {
  const cwd = fsPathInWorkspace();
  const res = await execGit(['log', `-${count}`, '--oneline'], cwd);
  return res.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export async function getDiffStat(base?: string, head?: string): Promise<string | undefined> {
  const cwd = fsPathInWorkspace();
  const range = base && head ? [`${base}..${head}`] : [];
  const args = ['diff', '--stat', ...range];
  try {
    const res = await execGit(args, cwd);
    const text = res.stdout.trim();
    return text || undefined;
  } catch {
    return undefined;
  }
}

export async function getDiffTextCapped(base: string | undefined, head: string | undefined, maxChars: number): Promise<string | undefined> {
  const cwd = fsPathInWorkspace();
  const range = base && head ? [`${base}..${head}`] : [];
  const args = ['diff', ...range];
  try {
    const res = await execGit(args, cwd);
    const text = res.stdout.trim();
    if (!text) return undefined;
    if (text.length <= maxChars) return text;
    return text.slice(0, maxChars) + `\n\n[Diff truncated to ${maxChars} characters]`;
  } catch {
    return undefined;
  }
}

export async function getSecondCommitSha(branchOrHead: string = 'HEAD'): Promise<string | undefined> {
  const cwd = fsPathInWorkspace();
  try {
    const res = await execGit(['rev-list', '--max-count=2', branchOrHead], cwd);
    const lines = res.stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return lines[1];
  } catch {
    return undefined;
  }
}

export function friendlyGitMissingMessage(): string {
  return 'No git repository detected in the workspace. Initialize git or use GitHub context.';
}

export async function ensureGitAvailable(): Promise<boolean> {
  const cwd = fsPathInWorkspace();
  try {
    await execGit(['--version'], cwd);
    return true;
  } catch {
    void vscode.window.showWarningMessage('Git is not available on PATH. Install git or use GitHub context.');
    return false;
  }
}
