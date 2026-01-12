import * as vscode from 'vscode';

import { WORKSPACE_FILES, workspaceFileUri, vscodeConfigUri } from './paths';
import { DEFAULT_CONFIG } from './types';

const DEFAULT_PROMPT_GUIDE = `# Social Post Prompt Guide

This file is **yours**. Edit it to match your voice and posting rules.

## Posting rules (must follow)

- **No naked assets**: never post a naked link/image/video/screenshot/quote without a 1–2 sentence caption explaining *what it is* and *why it matters*.
- **Always add context**: assume the reader has not seen the repo before.
- **Safety / privacy**: do **not** include secrets, keys, tokens, credentials, private URLs, internal hostnames, customer data, or anything sensitive.
- **No misleading claims**: avoid "world's best", "guaranteed", or unsupported metrics.

## Structure preferences

- Start with a single strong hook.
- 2–5 short lines max (platform dependent).
- Include one clear CTA (comment, try it, star it, read docs, etc.).
- If you mention a link, describe what the reader gets from it.

## Content checklist

- What shipped?
- What problem does it solve?
- Why now / why it matters?
- Small proof point (result, constraint, or design choice)
- CTA
`;

const DEFAULT_POSTS_LOG = `# Social Posts Log

Append-only log of final posts created with Social Post Helper.

---
`;

const DEFAULT_NOTES = `# Social Dev Notes

Add short bullets here as you build. The extension can include the last ~10 bullets in the prompt.

---
`;

const DEFAULT_DRAFT = `# Social Post Draft

This file is meant to be edited by you (and Copilot).

## PROMPT (reference)

(Run "Social Post: Create Prompt" to regenerate this prompt.)

## OUTPUT (replace this section with the final post)

<replace with final post>
`;

export async function ensureWorkspaceFilesExist(): Promise<void> {
  await ensureFile(workspaceFileUri(WORKSPACE_FILES.promptGuide), DEFAULT_PROMPT_GUIDE);
  await ensureFile(workspaceFileUri(WORKSPACE_FILES.postsLog), DEFAULT_POSTS_LOG);
  await ensureFile(workspaceFileUri(WORKSPACE_FILES.notes), DEFAULT_NOTES);
  await ensureFile(workspaceFileUri(WORKSPACE_FILES.draft), DEFAULT_DRAFT);

  const cfgUri = vscodeConfigUri();
  // Parent folders are not auto-created by writeFile.
  await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(cfgUri, '..'));
  await ensureFile(cfgUri, JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n');
}

async function ensureFile(uri: vscode.Uri, defaultContent: string): Promise<void> {
  try {
    await vscode.workspace.fs.stat(uri);
  } catch {
    await vscode.workspace.fs.writeFile(uri, Buffer.from(defaultContent, 'utf8'));
  }
}
