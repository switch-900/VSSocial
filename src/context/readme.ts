import * as path from 'path';
import * as vscode from 'vscode';

import { getWorkspaceRootUri } from '../storage/paths';

export async function readLocalReadmeSummary(maxLines: number): Promise<string | undefined> {
  const root = getWorkspaceRootUri();
  const candidates = ['README.md', 'readme.md', 'Readme.md'];

  for (const file of candidates) {
    const uri = vscode.Uri.joinPath(root, file);
    try {
      const bytes = await vscode.workspace.fs.readFile(uri);
      const text = Buffer.from(bytes).toString('utf8');
      const lines = text.split(/\r?\n/).slice(0, maxLines);
      return lines.join('\n').trim();
    } catch {
      // keep trying
    }
  }

  // fallback: look for package.json "description" in root (best-effort)
  try {
    const pkgUri = vscode.Uri.joinPath(root, 'package.json');
    const bytes = await vscode.workspace.fs.readFile(pkgUri);
    const pkgText = Buffer.from(bytes).toString('utf8');
    const parsed = JSON.parse(pkgText) as { description?: string };
    if (parsed.description) {
      return `Project description: ${parsed.description}`;
    }
  } catch {
    // ignore
  }

  // fallback: workspace folder name
  const folderName = path.basename(root.fsPath);
  return `Project: ${folderName}`;
}
