export type UseGitHubContextMode = 'auto' | 'local' | 'github';
export type GitHubBaseRefForCompare = 'auto' | 'lastPost' | 'sha' | 'tag';

export type SocialPlatform = 'X' | 'LinkedIn' | 'Instagram';

export interface SocialPostsConfig {
  defaultPlatform: SocialPlatform;
  defaultTone: string;
  commitsCount: number;
  includeDiffStat: boolean;
  includeDiffText: boolean;
  includeReadmeSummary: boolean;
  includeNotes: boolean;
  useGitHubContext: UseGitHubContextMode;
  github: {
    repo: string;
    branch: string;
    baseRefForCompare: GitHubBaseRefForCompare;
    compareFrom: string;
  };
}

export const DEFAULT_CONFIG: SocialPostsConfig = {
  defaultPlatform: 'X',
  defaultTone: 'Builder / hype',
  commitsCount: 5,
  includeDiffStat: true,
  includeDiffText: false,
  includeReadmeSummary: true,
  includeNotes: true,
  useGitHubContext: 'auto',
  github: {
    repo: 'owner/name',
    branch: 'main',
    baseRefForCompare: 'auto',
    compareFrom: ''
  }
};
