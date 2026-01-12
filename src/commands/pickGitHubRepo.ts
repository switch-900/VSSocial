import * as vscode from 'vscode';

import { ensureWorkspaceFilesExist } from '../storage/ensureWorkspaceFiles';
import { readWorkspaceConfig, writeWorkspaceConfig } from '../storage/config';
import { getGitHubToken } from '../storage/secrets';
import { GitHubClient } from '../github/githubClient';

export async function pickGitHubRepoCommand(context: vscode.ExtensionContext): Promise<void> {
  await ensureWorkspaceFilesExist();

  const token = await getGitHubToken(context);
  if (!token) {
    await vscode.window.showWarningMessage('Pick GitHub Repo requires authentication (token) to use the search API. Run “Social Post: Connect GitHub Repo” first.');
    return;
  }

  const query = await vscode.window.showInputBox({
    title: 'Search GitHub repositories',
    prompt: 'Type a search query (e.g., "vscode extension")',
    ignoreFocusOut: true
  });
  if (!query?.trim()) return;

  const client = new GitHubClient({ token });

  let items: Array<{ full_name: string; description: string | null; stargazers_count: number }>;
  try {
    items = await client.searchRepositories(query.trim());
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await vscode.window.showErrorMessage(`GitHub search failed: ${msg}`);
    return;
  }

  const picked = await vscode.window.showQuickPick(
    items.slice(0, 20).map((r) => ({
      label: r.full_name,
      description: `${r.stargazers_count} ★`,
      detail: r.description ?? undefined
    })),
    { title: 'Pick a repo' }
  );

  if (!picked) return;

  const cfg = await readWorkspaceConfig();
  cfg.github.repo = picked.label;
  await writeWorkspaceConfig(cfg);

  void vscode.window.showInformationMessage(`Saved repo: ${picked.label}`);
}
