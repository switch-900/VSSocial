import * as vscode from 'vscode';

import { WORKSPACE_FILES, workspaceFileUri } from './paths';

export interface LastPostShaInfo {
  sha: string;
  source: 'local' | 'github' | 'unknown';
}

export async function readPostsLogText(): Promise<string> {
  const uri = workspaceFileUri(WORKSPACE_FILES.postsLog);
  try {
    const bytes = await vscode.workspace.fs.readFile(uri);
    return Buffer.from(bytes).toString('utf8');
  } catch {
    return '';
  }
}

export async function findLastLoggedSha(): Promise<LastPostShaInfo | undefined> {
  const text = await readPostsLogText();
  // We store: "Context SHA: <sha>" optionally plus "Context Source: local|github"
  const shaRegex = /^Context SHA:\s*([0-9a-f]{7,40})\s*$/gim;
  const sourceRegex = /^Context Source:\s*(local|github)\s*$/gim;

  let lastSha: string | undefined;
  for (const match of text.matchAll(shaRegex)) {
    lastSha = match[1];
  }
  if (!lastSha) return undefined;

  let lastSource: LastPostShaInfo['source'] = 'unknown';
  for (const match of text.matchAll(sourceRegex)) {
    lastSource = match[1] as LastPostShaInfo['source'];
  }

  return { sha: lastSha, source: lastSource };
}

export async function appendToPostsLog(markdown: string): Promise<void> {
  const uri = workspaceFileUri(WORKSPACE_FILES.postsLog);
  const current = await readPostsLogText();
  const next = current.endsWith('\n') ? current + markdown : current + '\n' + markdown;
  await vscode.workspace.fs.writeFile(uri, Buffer.from(next, 'utf8'));
}
