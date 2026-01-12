import * as vscode from 'vscode';

import { DEFAULT_CONFIG, type SocialPostsConfig } from './types';
import { vscodeConfigUri } from './paths';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function readWorkspaceConfig(): Promise<SocialPostsConfig> {
  const uri = vscodeConfigUri();
  try {
    const bytes = await vscode.workspace.fs.readFile(uri);
    const text = Buffer.from(bytes).toString('utf8');
    const parsed = JSON.parse(text) as unknown;
    if (!isObject(parsed)) {
      return DEFAULT_CONFIG;
    }

    const parsedGithub = isObject(parsed['github']) ? (parsed['github'] as Record<string, unknown>) : undefined;

    const merged: SocialPostsConfig = {
      ...DEFAULT_CONFIG,
      ...parsed,
      github: {
        ...DEFAULT_CONFIG.github,
        ...(parsedGithub ?? {})
      }
    } as SocialPostsConfig;

    return merged;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function writeWorkspaceConfig(config: SocialPostsConfig): Promise<void> {
  const uri = vscodeConfigUri();
  const pretty = JSON.stringify(config, null, 2) + '\n';
  await vscode.workspace.fs.writeFile(uri, Buffer.from(pretty, 'utf8'));
}
