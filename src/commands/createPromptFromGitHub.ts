import * as vscode from 'vscode';

import { createPromptCommandInternal } from './createPrompt';

export async function createPromptFromGitHubCommand(context: vscode.ExtensionContext): Promise<void> {
  await createPromptCommandInternal(context, 'github');
}
