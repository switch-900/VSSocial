import * as vscode from 'vscode';

import { ensureWorkspaceFilesExist } from '../storage/ensureWorkspaceFiles';
import { WORKSPACE_FILES, workspaceFileUri } from '../storage/paths';

export async function editPromptGuideCommand(): Promise<void> {
  await ensureWorkspaceFilesExist();
  const uri = workspaceFileUri(WORKSPACE_FILES.promptGuide);
  const doc = await vscode.workspace.openTextDocument(uri);
  await vscode.window.showTextDocument(doc, { preview: false });
}
