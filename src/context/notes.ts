import * as vscode from 'vscode';

import { WORKSPACE_FILES, workspaceFileUri } from '../storage/paths';

export async function readLastNoteBullets(maxBullets: number): Promise<string[]> {
  const uri = workspaceFileUri(WORKSPACE_FILES.notes);
  try {
    const bytes = await vscode.workspace.fs.readFile(uri);
    const text = Buffer.from(bytes).toString('utf8');
    const bullets = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith('- '))
      .map((l) => l.replace(/^\-\s+/, ''));

    return bullets.slice(-maxBullets);
  } catch {
    return [];
  }
}
