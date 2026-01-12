import * as vscode from 'vscode';

import { collectLocalContext } from '../context/localContext';
import { collectGitHubContext } from '../context/githubContext';
import type { RepoContext } from '../context/types';
import { buildPrompt } from '../prompt/buildPrompt';
import { ensureWorkspaceFilesExist } from '../storage/ensureWorkspaceFiles';
import { readWorkspaceConfig } from '../storage/config';
import { WORKSPACE_FILES, workspaceFileUri } from '../storage/paths';
import { getGitHubToken } from '../storage/secrets';
import { findLastLoggedSha } from '../storage/postsLog';
import type { SocialPlatform } from '../storage/types';
import { showCopilotInstructions, tryOpenCopilotChat } from '../ui/copilot';
import { isGitRepo } from '../context/localGit';
import type { ContextSnapshot } from '../storage/state';

type ContextChoice = 'auto' | 'local' | 'github';

const LAST_STATE_KEY = {
  platform: 'socialPostHelper.lastPlatform',
  tone: 'socialPostHelper.lastTone',
  contextSource: 'socialPostHelper.lastContextSource',
  contextSnapshot: 'socialPostHelper.lastContextSnapshot'
} as const;

export async function createPromptCommand(context: vscode.ExtensionContext): Promise<void> {
  return createPromptCommandInternal(context, undefined);
}

export async function createPromptCommandInternal(
  context: vscode.ExtensionContext,
  forcedContextChoice: ContextChoice | undefined
): Promise<void> {
  await ensureWorkspaceFilesExist();

  const config = await readWorkspaceConfig();

  const platform = await pickPlatform(context, config.defaultPlatform);
  if (!platform) return;

  const tone = await pickTone(context, config.defaultTone);
  if (!tone) return;

  const contextChoice = forcedContextChoice ?? (await pickContextSource(config.useGitHubContext));
  if (!contextChoice) return;

  const promptGuide = await readPromptGuide();

  const lastSha = await findLastLoggedSha();

  let repoContext: RepoContext;
  try {
    repoContext = await collectContext(
      context,
      config,
      contextChoice,
      {
        commitsCount: config.commitsCount,
        includeReadmeSummary: config.includeReadmeSummary,
        includeDiffStat: config.includeDiffStat,
        includeDiffText: config.includeDiffText,
        includeNotes: config.includeNotes,
        lastPostSha: lastSha?.sha
      }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await vscode.window.showErrorMessage(`Failed to collect context: ${msg}`);
    return;
  }

  if (config.includeNotes && !repoContext.notes?.length) {
    // notes are optional; no-op
  }

  const prompt = buildPrompt({
    platform,
    tone,
    promptGuideFullText: promptGuide,
    context: repoContext
  });

  await vscode.env.clipboard.writeText(prompt);

  await context.globalState.update(LAST_STATE_KEY.platform, platform);
  await context.globalState.update(LAST_STATE_KEY.tone, tone);
  await context.globalState.update(LAST_STATE_KEY.contextSource, repoContext.source);
  await context.globalState.update(LAST_STATE_KEY.contextSnapshot, createContextSnapshot(repoContext, config.includeNotes));

  const action = await vscode.window.showInformationMessage(
    'Prompt copied to clipboard.',
    'Open Copilot Chat',
    'Preview Prompt',
    'Open Draft Doc',
    'Cancel'
  );

  if (action === 'Open Copilot Chat') {
    const ok = await tryOpenCopilotChat();
    if (!ok) {
      await showCopilotInstructions();
    } else {
      void vscode.window.showInformationMessage('Prompt is on your clipboard. Paste it into Copilot Chat (Ctrl+V).');
    }
  } else if (action === 'Preview Prompt') {
    const doc = await vscode.workspace.openTextDocument({ content: prompt, language: 'markdown' });
    await vscode.window.showTextDocument(doc, { preview: false });
  } else if (action === 'Open Draft Doc') {
    await openOrUpdateDraftDoc(prompt);
  }
}

async function openOrUpdateDraftDoc(prompt: string): Promise<void> {
  const uri = workspaceFileUri(WORKSPACE_FILES.draft);
  const content = [
    '# Social Post Draft',
    '',
    '## PROMPT (reference)',
    '',
    prompt.trim(),
    '',
    '## OUTPUT (replace this section with the final post)',
    '',
    '<replace with final post>',
    ''
  ].join('\n');

  await vscode.workspace.fs.writeFile(uri, Buffer.from(content, 'utf8'));
  const doc = await vscode.workspace.openTextDocument(uri);
  const editor = await vscode.window.showTextDocument(doc, { preview: false });

  // Select the OUTPUT placeholder to make it easy to run inline Copilot on it.
  const placeholderLine = doc
    .getText()
    .split(/\r?\n/)
    .findIndex((l) => l.includes('<replace with final post>'));

  if (placeholderLine >= 0) {
    const pos = new vscode.Position(placeholderLine, 0);
    const end = new vscode.Position(placeholderLine, doc.lineAt(placeholderLine).text.length);
    editor.selection = new vscode.Selection(pos, end);
    editor.revealRange(new vscode.Range(pos, end), vscode.TextEditorRevealType.InCenter);
  }

  void vscode.window.showInformationMessage('Tip: run Copilot Inline Chat/Edit on the selected OUTPUT line to generate the post directly into this file.');
}

async function readPromptGuide(): Promise<string> {
  const uri = workspaceFileUri(WORKSPACE_FILES.promptGuide);
  const bytes = await vscode.workspace.fs.readFile(uri);
  return Buffer.from(bytes).toString('utf8');
}

async function pickPlatform(context: vscode.ExtensionContext, defaultPlatform: SocialPlatform): Promise<SocialPlatform | undefined> {
  const last = context.globalState.get<SocialPlatform | undefined>(LAST_STATE_KEY.platform);

  const options: SocialPlatform[] = ['X', 'LinkedIn', 'Instagram'];
  const ordered = last ? [last, ...options.filter((p) => p !== last)] : options;

  const picked = await vscode.window.showQuickPick(ordered, {
    title: 'Platform',
    placeHolder: `Pick a platform (default: ${defaultPlatform})`
  });

  return (picked ?? defaultPlatform) as SocialPlatform;
}

async function pickTone(context: vscode.ExtensionContext, defaultTone: string): Promise<string | undefined> {
  const last = context.globalState.get<string | undefined>(LAST_STATE_KEY.tone);

  const presets = [
    defaultTone,
    'Builder / hype',
    'Technical / calm',
    'Product / crisp',
    'Friendly / approachable',
    'Custom…'
  ];

  const ordered = last ? [last, ...presets.filter((t) => t !== last)] : presets;

  const picked = await vscode.window.showQuickPick(ordered, {
    title: 'Tone',
    placeHolder: 'Pick a tone'
  });

  if (!picked) return defaultTone;
  if (picked === 'Custom…') {
    const custom = await vscode.window.showInputBox({
      title: 'Custom tone',
      prompt: 'Enter a tone label (e.g., "Builder / hype")'
    });
    return custom?.trim() || undefined;
  }

  return picked;
}

async function pickContextSource(defaultMode: 'auto' | 'local' | 'github'): Promise<ContextChoice | undefined> {
  const items: Array<{ label: string; value: ContextChoice; description?: string }> = [
    { label: 'Auto (prefer local, fallback GitHub)', value: 'auto' },
    { label: 'Local workspace git', value: 'local' },
    { label: 'GitHub repo', value: 'github' }
  ];

  const fallback = items[0]!;
  const initial = (defaultMode === 'github' ? items[2] : defaultMode === 'local' ? items[1] : items[0]) ?? fallback;
  const picked = await vscode.window.showQuickPick(items, {
    title: 'Context source',
    placeHolder: 'Choose where to gather repo context',
    ignoreFocusOut: true
  });

  return picked?.value ?? initial.value;
}

async function collectContext(
  extContext: vscode.ExtensionContext,
  config: Awaited<ReturnType<typeof readWorkspaceConfig>>,
  choice: ContextChoice,
  opts: {
    commitsCount: number;
    includeReadmeSummary: boolean;
    includeDiffStat: boolean;
    includeDiffText: boolean;
    includeNotes: boolean;
    lastPostSha?: string;
  }
): Promise<RepoContext> {
  if (choice === 'local') {
    return collectLocalContext({
      config,
      commitsCount: opts.commitsCount,
      includeReadmeSummary: opts.includeReadmeSummary,
      includeDiffStat: opts.includeDiffStat,
      includeDiffText: opts.includeDiffText,
      includeNotes: opts.includeNotes,
      lastPostSha: opts.lastPostSha
    });
  }

  if (choice === 'github') {
    const token = await getGitHubToken(extContext);
    return collectGitHubContext({
      config,
      token,
      commitsCount: opts.commitsCount,
      includeReadmeSummary: opts.includeReadmeSummary,
      includeDiffStat: opts.includeDiffStat,
      includeDiffText: opts.includeDiffText,
      lastPostSha: opts.lastPostSha
    });
  }

  // auto: prefer local if git exists
  const localAvailable = await isGitRepo();
  if (localAvailable) {
    const local = await collectLocalContext({
      config,
      commitsCount: opts.commitsCount,
      includeReadmeSummary: opts.includeReadmeSummary,
      includeDiffStat: opts.includeDiffStat,
      includeDiffText: opts.includeDiffText,
      includeNotes: opts.includeNotes,
      lastPostSha: opts.lastPostSha
    });

    // if local gave us commits or a diff stat, treat it as successful
    if ((local.recentCommits && local.recentCommits.length) || local.diffStat) {
      return local;
    }
  }

  const token = await getGitHubToken(extContext);
  return collectGitHubContext({
    config,
    token,
    commitsCount: opts.commitsCount,
    includeReadmeSummary: opts.includeReadmeSummary,
    includeDiffStat: opts.includeDiffStat,
    includeDiffText: opts.includeDiffText,
    lastPostSha: opts.lastPostSha
  });
}

function createContextSnapshot(repoContext: RepoContext, notesEnabled: boolean): ContextSnapshot {
  return {
    source: repoContext.source,
    headSha: repoContext.github?.headSha ?? repoContext.local?.headSha,
    commits: repoContext.recentCommits?.slice(0, 10) ?? [],
    diffStat: repoContext.diffStat ?? '',
    notesIncluded: notesEnabled,
    notesCount: repoContext.notes?.length ?? 0,
    github: repoContext.github
      ? {
          repo: repoContext.github.repo,
          branch: repoContext.github.branch,
          compareBase: repoContext.github.compareBase,
          compareHead: repoContext.github.compareHead
        }
      : undefined,
    local: repoContext.local
      ? {
          compareBase: repoContext.local.compareBase,
          compareHead: repoContext.local.compareHead
        }
      : undefined
  };
}
