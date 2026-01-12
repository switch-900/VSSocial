export interface GitHubClientOptions {
  token?: string;
}

export class GitHubClient {
  private readonly token?: string;
  private readonly baseUrl = 'https://api.github.com';

  constructor(options: GitHubClientOptions) {
    this.token = options.token;
  }

  private headers(extra?: Record<string, string>): HeadersInit {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'social-post-helper-vscode-extension'
    };
    if (this.token) {
      headers['Authorization'] = `token ${this.token}`;
    }
    return { ...headers, ...(extra ?? {}) };
  }

  private async requestJson<T>(path: string, extraHeaders?: Record<string, string>): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'GET',
      headers: this.headers(extraHeaders)
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const msg = `GitHub API error ${res.status} ${res.statusText}${text ? `: ${text}` : ''}`;
      throw new Error(msg);
    }

    return (await res.json()) as T;
  }

  private async requestText(path: string, extraHeaders?: Record<string, string>): Promise<string> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'GET',
      headers: this.headers(extraHeaders)
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const msg = `GitHub API error ${res.status} ${res.statusText}${text ? `: ${text}` : ''}`;
      throw new Error(msg);
    }
    return await res.text();
  }

  async getRepo(owner: string, repo: string): Promise<{ full_name: string; description: string | null; default_branch: string; private: boolean }> {
    return this.requestJson(`/repos/${owner}/${repo}`);
  }

  async getReadmeRaw(owner: string, repo: string): Promise<string> {
    // Raw README text
    return this.requestText(`/repos/${owner}/${repo}/readme`, { Accept: 'application/vnd.github.raw' });
  }

  async listCommits(owner: string, repo: string, branch: string, perPage: number): Promise<Array<{ sha: string; commit: { message: string } }>> {
    const path = `/repos/${owner}/${repo}/commits?sha=${encodeURIComponent(branch)}&per_page=${encodeURIComponent(String(perPage))}`;
    return this.requestJson(path);
  }

  async compare(owner: string, repo: string, base: string, head: string): Promise<{
    html_url: string;
    total_commits: number;
    files: Array<{ filename: string; additions: number; deletions: number; changes: number }>;
    commits: Array<{ sha: string; commit: { message: string } }>;
    base_commit: { sha: string };
    merge_base_commit: { sha: string };
  }> {
    const path = `/repos/${owner}/${repo}/compare/${encodeURIComponent(base)}...${encodeURIComponent(head)}`;
    return this.requestJson(path);
  }

  async searchRepositories(query: string): Promise<Array<{ full_name: string; description: string | null; stargazers_count: number }>> {
    const path = `/search/repositories?q=${encodeURIComponent(query)}`;
    const res = await this.requestJson<{ items: Array<{ full_name: string; description: string | null; stargazers_count: number }> }>(path);
    return res.items;
  }
}
