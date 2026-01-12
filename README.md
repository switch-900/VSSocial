# Social Post Helper (VS Code Extension)

A practical "prompt guide + context builder" for creating social media posts about your project.

This extension **does not write the final post**. It generates a high-quality prompt (using your repo context + your rules), copies it to clipboard, and then hands off to **GitHub Copilot Chat**. After you finalize the post, the extension helps append it into a project log.

## Workflow

1. Run **Social Post: Create Prompt**
2. Choose platform + tone, then copy prompt into Copilot Chat
3. Run **Social Post: Append Final Post to Log** to store the final text in `SOCIAL_POSTS.md`

## Workspace files

On first run, the extension ensures these exist in your workspace root:

- `SOCIAL_PROMPT_GUIDE.md` — editable prompt rules/template
- `SOCIAL_NOTES.md` — developer notes (bullets)
- `SOCIAL_POSTS.md` — append-only log of final posts
- `.vscode/social-posts.json` — optional defaults

## GitHub context (optional)

You can pull context from a remote GitHub repo using the GitHub REST API:

- Run **Social Post: Connect GitHub Repo**
- Optionally store a classic GitHub token (PAT) securely using VS Code **SecretStorage**

Tokens are **never** written to plaintext files or logs.

## Commands

- Social Post: Create Prompt
- Social Post: Create Prompt from GitHub Repo
- Social Post: Open Copilot Chat
- Social Post: Append Final Post to Log
- Social Post: Edit Prompt Guide
- Social Post: Add Dev Note
- Social Post: Connect GitHub Repo
- Social Post: Pick GitHub Repo

## Notes

- Local context uses `git` via `child_process`.
- GitHub context uses Node 18+ built-in `fetch`.
- Graceful fallback for missing git repos, missing GitHub config, or API rate limits.
