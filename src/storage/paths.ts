import * as path from 'path';
import * as vscode from 'vscode';

export const WORKSPACE_FILES = {
  promptGuide: 'SOCIAL_PROMPT_GUIDE.md',
  postsLog: 'SOCIAL_POSTS.md',
  notes: 'SOCIAL_NOTES.md',
  draft: 'SOCIAL_POST_DRAFT.md'
} as const;

export function getWorkspaceRootUri(): vscode.Uri {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) {
    throw new Error('Open a folder workspace to use Social Post Helper.');
  }
  return folder.uri;
}

export function workspaceFileUri(fileName: string): vscode.Uri {
  const root = getWorkspaceRootUri();
  return vscode.Uri.joinPath(root, fileName);
}

export function vscodeConfigUri(): vscode.Uri {
  const root = getWorkspaceRootUri();
  return vscode.Uri.joinPath(root, '.vscode', 'social-posts.json');
}

export function fsPathInWorkspace(...parts: string[]): string {
  const root = getWorkspaceRootUri().fsPath;
  return path.join(root, ...parts);
}
