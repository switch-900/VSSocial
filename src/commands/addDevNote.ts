import * as vscode from 'vscode';

import { ensureWorkspaceFilesExist } from '../storage/ensureWorkspaceFiles';
import { WORKSPACE_FILES, workspaceFileUri } from '../storage/paths';

function nowLocalIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function addDevNoteCommand(): Promise<void> {
  await ensureWorkspaceFilesExist();

  const note = await vscode.window.showInputBox({
    title: 'Add dev note',
    prompt: 'Enter a short note (will be appended as a bullet)'
  });
  if (!note?.trim()) return;

  const uri = workspaceFileUri(WORKSPACE_FILES.notes);
  const bytes = await vscode.workspace.fs.readFile(uri);
  const text = Buffer.from(bytes).toString('utf8');

  const line = `- [${nowLocalIso()}] ${note.trim()}\n`;
  const next = text.endsWith('\n') ? text + line : text + '\n' + line;
  await vscode.workspace.fs.writeFile(uri, Buffer.from(next, 'utf8'));

  void vscode.window.showInformationMessage('Dev note added to SOCIAL_NOTES.md.');
}
