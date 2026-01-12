import * as vscode from 'vscode';

import { ensureWorkspaceFilesExist } from '../storage/ensureWorkspaceFiles';
import { readWorkspaceConfig, writeWorkspaceConfig } from '../storage/config';
import { setGitHubToken } from '../storage/secrets';

export async function connectGitHubCommand(context: vscode.ExtensionContext): Promise<void> {
  await ensureWorkspaceFilesExist();
  const config = await readWorkspaceConfig();

  const repo = await vscode.window.showInputBox({
    title: 'GitHub repo',
    prompt: 'Enter repo as owner/name',
    value: config.github.repo && config.github.repo !== 'owner/name' ? config.github.repo : ''
  });
  if (!repo?.trim()) return;

  const normalizedRepo = repo.trim();
  if (!/^[^/\s]+\/[^/\s]+$/.test(normalizedRepo)) {
    await vscode.window.showErrorMessage('Invalid repo. Use the form owner/name (example: microsoft/vscode).');
    return;
  }

  const branch = await vscode.window.showInputBox({
    title: 'Branch',
    prompt: 'Enter branch name (default main)',
    value: config.github.branch || 'main'
  });
  if (branch === undefined) return;

  const auth = await vscode.window.showQuickPick(
    [
      { label: 'Use GitHub token', value: 'token' as const, description: 'Classic PAT stored in SecretStorage' },
      { label: 'No auth', value: 'none' as const, description: 'Public repos only; low rate limits' }
    ],
    { title: 'GitHub authentication' }
  );
  if (!auth) return;

  if (auth.value === 'token') {
    const token = await vscode.window.showInputBox({
      title: 'GitHub token (PAT)',
      prompt: 'Paste a classic PAT. It will be stored securely in VS Code SecretStorage.',
      password: true,
      ignoreFocusOut: true
    });
    if (!token?.trim()) return;
    await setGitHubToken(context, token.trim());
  } else {
    await setGitHubToken(context, undefined);
    void vscode.window.showWarningMessage('No-auth GitHub requests are rate-limited. For best results, store a token.');
  }

  config.github.repo = normalizedRepo;
  config.github.branch = branch.trim() || 'main';
  await writeWorkspaceConfig(config);

  void vscode.window.showInformationMessage(`Saved GitHub repo to .vscode/social-posts.json: ${config.github.repo}`);
}
