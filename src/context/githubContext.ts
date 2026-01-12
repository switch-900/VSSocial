import { GitHubClient } from '../github/githubClient';
import type { SocialPostsConfig } from '../storage/types';

import type { RepoContext } from './types';

function parseOwnerRepo(full: string): { owner: string; repo: string } {
  const trimmed = full.trim();
  if (!trimmed || trimmed === 'owner/name') {
    throw new Error('GitHub repo is not configured. Run “Social Post: Connect GitHub Repo” and set it to owner/name.');
  }
  const [owner, repo] = trimmed.split('/');
  if (!owner || !repo) {
    throw new Error('GitHub repo must be in the form "owner/name".');
  }
  return { owner, repo };
}

function firstLines(text: string, maxLines: number): string {
  return text.split(/\r?\n/).slice(0, maxLines).join('\n').trim();
}

export interface GitHubContextOptions {
  config: SocialPostsConfig;
  token?: string;
  commitsCount: number;
  includeReadmeSummary: boolean;
  includeDiffStat: boolean;
  includeDiffText: boolean;
  // optional base sha/tag
  baseRef?: string;
  lastPostSha?: string;
}

export async function collectGitHubContext(options: GitHubContextOptions): Promise<RepoContext> {
  const { config, token, commitsCount } = options;

  const { owner, repo } = parseOwnerRepo(config.github.repo);
  const branch = config.github.branch || 'main';

  const client = new GitHubClient({ token });

  const ctx: RepoContext = { source: 'github' };

  let repoMeta: { full_name: string; description: string | null; default_branch: string; private: boolean };
  try {
    repoMeta = await client.getRepo(owner, repo);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('404')) {
      throw new Error(
        `GitHub repo not found or not accessible: ${owner}/${repo}. ` +
          'If this is a private repo, store a token with access using “Social Post: Connect GitHub Repo”.'
      );
    }
    throw err;
  }

  if (options.includeReadmeSummary) {
    try {
      const readme = await client.getReadmeRaw(owner, repo);
      ctx.projectSummary = firstLines(readme, 40);
    } catch {
      ctx.projectSummary = repoMeta.description ?? undefined;
    }
  }

  const commits = await client.listCommits(owner, repo, branch, commitsCount);
  ctx.recentCommits = commits
    .map((c) => `${c.sha.slice(0, 7)} ${c.commit.message.split(/\r?\n/)[0]}`)
    .filter(Boolean);

  const headSha = commits[0]?.sha;

  let base = options.baseRef;

  if (!base) {
    const mode = config.github.baseRefForCompare;
    if (mode === 'lastPost') {
      base = options.lastPostSha;
    } else if (mode === 'sha' || mode === 'tag') {
      base = config.github.compareFrom || undefined;
    } else {
      // auto
      base = options.lastPostSha ?? commits[1]?.sha;
    }
  }

  if (options.includeDiffStat && base && headSha && base !== headSha) {
    try {
      const compare = await client.compare(owner, repo, base, headSha);
      const topFiles = compare.files
        .slice()
        .sort((a, b) => b.changes - a.changes)
        .slice(0, 12)
        .map((f) => `${f.filename} (+${f.additions}/-${f.deletions})`);

      const additions = compare.files.reduce((sum, f) => sum + f.additions, 0);
      const deletions = compare.files.reduce((sum, f) => sum + f.deletions, 0);

      ctx.github = {
        repo: repoMeta.full_name,
        branch,
        compareBase: base,
        compareHead: headSha,
        compareUrl: compare.html_url,
        additions,
        deletions,
        filesChanged: compare.files.length,
        topFiles,
        rangeCommitsCount: compare.total_commits,
        headSha
      };

      ctx.diffStat = [
        `Compare: ${base}...${headSha}`,
        `Commits in range: ${compare.total_commits}`,
        `Files changed: ${compare.files.length}`,
        `Additions: ${additions}, Deletions: ${deletions}`,
        ...topFiles.map((f) => `- ${f}`)
      ].join('\n');

      // GitHub API returns patch per file, but spec only requires summary; includeDiffText not supported via compare here without extra calls.
      if (options.includeDiffText) {
        ctx.diffText = '[Diff text not included for GitHub context (summary only).]';
      }
    } catch {
      // ignore compare failures
      ctx.github = {
        repo: repoMeta.full_name,
        branch,
        headSha
      };
    }
  } else {
    ctx.github = {
      repo: repoMeta.full_name,
      branch,
      headSha
    };
  }

  return ctx;
}
