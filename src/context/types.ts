export type ContextSource = 'local' | 'github';

export interface RepoContext {
  source: ContextSource;

  projectSummary?: string;

  recentCommits?: string[];

  diffStat?: string;
  diffText?: string;

  notes?: string[];

  github?: {
    repo: string;
    branch: string;
    compareBase?: string;
    compareHead?: string;
    compareUrl?: string;
    additions?: number;
    deletions?: number;
    filesChanged?: number;
    topFiles?: string[];
    rangeCommitsCount?: number;
    headSha?: string;
  };

  local?: {
    headSha?: string;
    compareBase?: string;
    compareHead?: string;
  };
}
