import type { ContextSource } from '../context/types';

export interface ContextSnapshot {
  source: ContextSource;
  headSha?: string;
  commits: string[];
  diffStat: string;
  notesIncluded: boolean;
  notesCount: number;
  github?: {
    repo: string;
    branch: string;
    compareBase?: string;
    compareHead?: string;
  };
  local?: {
    compareBase?: string;
    compareHead?: string;
  };
}
