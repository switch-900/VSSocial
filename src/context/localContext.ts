import type { SocialPostsConfig } from '../storage/types';

import { readLastNoteBullets } from './notes';
import { readLocalReadmeSummary } from './readme';
import { ensureGitAvailable, getDiffStat, getDiffTextCapped, getHeadSha, getRecentCommitsOneline, getSecondCommitSha, isGitRepo } from './localGit';
import type { RepoContext } from './types';

export interface LocalContextOptions {
  config: SocialPostsConfig;
  commitsCount: number;
  includeReadmeSummary: boolean;
  includeDiffStat: boolean;
  includeDiffText: boolean;
  includeNotes: boolean;
  lastPostSha?: string;
}

export async function collectLocalContext(options: LocalContextOptions): Promise<RepoContext> {
  const okGit = await ensureGitAvailable();
  if (!okGit) {
    return { source: 'local' };
  }

  const inside = await isGitRepo();
  if (!inside) {
    return { source: 'local' };
  }

  const ctx: RepoContext = { source: 'local' };

  if (options.includeReadmeSummary) {
    ctx.projectSummary = await readLocalReadmeSummary(40);
  }

  const headSha = await getHeadSha();
  ctx.local = { headSha };

  ctx.recentCommits = await getRecentCommitsOneline(options.commitsCount);

  // Compare base selection mirrors GitHub config options
  let base: string | undefined;
  const mode = options.config.github.baseRefForCompare;
  if (mode === 'lastPost') {
    base = options.lastPostSha;
  } else if (mode === 'sha' || mode === 'tag') {
    base = options.config.github.compareFrom || undefined;
  } else {
    base = options.lastPostSha ?? (await getSecondCommitSha('HEAD'));
  }

  const head = headSha;
  if (options.includeDiffStat) {
    ctx.diffStat = await getDiffStat(base, head);
    ctx.local = { ...ctx.local, compareBase: base, compareHead: head };
  }

  if (options.includeDiffText) {
    ctx.diffText = await getDiffTextCapped(base, head, 6000);
  }

  if (options.includeNotes) {
    ctx.notes = await readLastNoteBullets(10);
  }

  return ctx;
}
