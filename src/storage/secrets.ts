import * as vscode from 'vscode';

const GITHUB_TOKEN_KEY = 'socialPostHelper.githubToken';

export async function getGitHubToken(context: vscode.ExtensionContext): Promise<string | undefined> {
  const token = await context.secrets.get(GITHUB_TOKEN_KEY);
  return token ?? undefined;
}

export async function setGitHubToken(context: vscode.ExtensionContext, token: string | undefined): Promise<void> {
  if (!token) {
    await context.secrets.delete(GITHUB_TOKEN_KEY);
    return;
  }
  await context.secrets.store(GITHUB_TOKEN_KEY, token);
}
