You are an expert VS Code extension engineer. Generate a complete, working VS Code extension repository (TypeScript) named "social-post-helper" that helps developers create social media posts by generating a high-quality prompt and handing it off to GitHub Copilot Chat. The extension itself does NOT write the final post; it generates the prompt and then the user uses Copilot to produce the post. The extension then helps store the final post into a project markdown log.

IMPORTANT:
- The extension must support BOTH local git context (workspace repo) AND remote GitHub repo context (via GitHub REST API).
- No external npm dependencies beyond VS Code extension essentials.
- Use Node 18+ built-in fetch (or VS Code fetch if needed), and child_process for git.
- Never store secrets in plaintext logs; tokens must be stored using VS Code SecretStorage.

REQUIREMENTS (must implement all):

1) Core concept
- The extension is a "prompt guide + context builder" for social posts.
- It must generate a prompt using:
  a) a user-editable prompt guide stored in the workspace: SOCIAL_PROMPT_GUIDE.md
  b) repository context (local OR GitHub remote):
     - README summary (or fallback)
     - recent commits
     - diff summary/stat
     - optional compare “since last post”
  c) optional dev notes stored in SOCIAL_NOTES.md
- It must copy the generated prompt to clipboard and attempt to open Copilot Chat.
- It must provide a command to append the final post into SOCIAL_POSTS.md with metadata.

2) Workspace files
On first run (or when commands are run), ensure these files exist in the workspace root:
- SOCIAL_PROMPT_GUIDE.md (create with a strong default template including posting rules like: no naked links/images/videos; always add context)
- SOCIAL_POSTS.md (append-only log, create with header)
- SOCIAL_NOTES.md (dev notes file, create with header)
- .vscode/social-posts.json (optional config defaults)
  Include fields:
  {
    "defaultPlatform": "X",
    "defaultTone": "Builder / hype",
    "commitsCount": 5,
    "includeDiffStat": true,
    "includeDiffText": false,
    "includeReadmeSummary": true,
    "includeNotes": true,
    "useGitHubContext": "auto" | "local" | "github",
    "github": {
      "repo": "owner/name",
      "branch": "main",
      "baseRefForCompare": "auto" | "lastPost" | "sha" | "tag",
      "compareFrom": "" // optional sha/tag when baseRefForCompare = sha/tag
    }
  }

3) Commands (Command Palette) — all must work
- "Social Post: Create Prompt" (id: socialPostHelper.createPrompt)
  * Collects context, reads prompt guide, asks the user for platform + tone using QuickPick
  * Also asks the user for context source using QuickPick:
    - "Auto (prefer local, fallback GitHub)"
    - "Local workspace git"
    - "GitHub repo"
  * Builds final prompt string (well formatted) and includes both the “why this matters” rules and platform constraints
  * Copies to clipboard
  * Shows an info message with actions: ["Open Copilot Chat", "Preview Prompt", "Cancel"]
  * "Open Copilot Chat" attempts to execute "github.copilot.chat.open" (best effort). If not available, show instructions.
  * "Preview Prompt" opens a new untitled document with the prompt content.

- "Social Post: Open Copilot Chat" (id: socialPostHelper.openCopilotChat)
  * Just tries to open Copilot chat and gives user instructions.

- "Social Post: Append Final Post to Log" (id: socialPostHelper.appendPost)
  * Prompts user to paste/enter the final post content.
    - Implement a good UX: open a new untitled doc seeded with placeholder text, let user edit, then confirm to capture its contents.
  * Asks for platform + tone (or uses last used)
  * Appends an entry to SOCIAL_POSTS.md including:
    - timestamp (local)
    - platform + tone
    - context source used (local/github)
    - context summary (commit lines + diff stat lines, and whether notes included)
    - if GitHub: repo + branch + compare range
    - the final post text
  * After appending, open SOCIAL_POSTS.md and reveal the new entry.

- "Social Post: Edit Prompt Guide" (id: socialPostHelper.editPromptGuide)
  * Opens SOCIAL_PROMPT_GUIDE.md.

- "Social Post: Add Dev Note" (id: socialPostHelper.addDevNote)
  * Asks user for a short note and appends as a bullet to SOCIAL_NOTES.md with timestamp.

NEW GITHUB COMMANDS (must implement):
- "Social Post: Connect GitHub Repo" (id: socialPostHelper.connectGitHub)
  * Lets user set GitHub repo (owner/name) and optional branch (default main).
  * Lets user choose auth method:
    - "Use GitHub token" (classic PAT) -> prompt to paste token, store securely in SecretStorage.
    - "No auth" (works for public repos with low rate limits).
  * Save repo + branch to .vscode/social-posts.json (workspace config).
  * Provide friendly warnings about rate limits if no auth.

- "Social Post: Pick GitHub Repo" (id: socialPostHelper.pickGitHubRepo)
  * If authenticated, allow the user to type a search query and show QuickPick results using GitHub search API:
    GET https://api.github.com/search/repositories?q=...
  * Selecting a repo stores "owner/name" in workspace config.

- "Social Post: Create Prompt from GitHub Repo" (id: socialPostHelper.createPromptFromGitHub)
  * Same as Create Prompt but forces GitHub context. Useful when no local repo exists.

4) Sidebar view (TreeView) — include in MVP
Add a contributed view container with a TreeView titled "Social Post Helper" that contains items:
- "Create Prompt"
- "Create Prompt (GitHub)"
- "Open Copilot Chat"
- "Append Final Post"
- "Edit Prompt Guide"
- "Add Dev Note"
- "Connect GitHub Repo"
- "Pick GitHub Repo"
Each item triggers the relevant command.

5) Prompt building rules (must be strong)
Implement prompt generation that is structured and includes the “posting rules” that prevent naked links/images/videos. Must include:

- Header:
  PLATFORM, TONE, LENGTH guidance, CTA guidance, hashtag guidance
- Context blocks (include whichever are available):
  - PROJECT SUMMARY
    - local: from README.md first ~40 lines
    - github: fetch README via API (prefer README.md; fallback repo description)
  - RECENT COMMITS
    - local: git log -N --oneline
    - github: list commits via API
  - DIFF SUMMARY
    - local: git diff --stat (+ optional capped diff)
    - github: compare API summary (files changed, additions, deletions) + list top changed files
  - DEV NOTES (last ~10 bullets)
  - PROMPT GUIDE EXCERPT (include full SOCIAL_PROMPT_GUIDE.md; users can edit it)

- Output instructions:
  - "Write the final post text only. No headings. No analysis."
  - Platform constraints:
    * X: <= 500 characters recommended; produce 2 variants
    * LinkedIn: 600–1200 chars recommended; produce 1 variant
    * Instagram: 300–1000 chars + a few hashtags; produce 1 variant
- Add a "SAFETY/PRIVACY" rule: do not include secrets, keys, private URLs, credentials; do not paste code blocks with sensitive data.
- Add "No naked assets" rule:
  - If the prompt includes a link/image/video/screenshot/quote mention, the post must include a short context caption explaining why it matters.

6) Local git context implementation
Use child_process to run git commands in the workspace folder:
- git rev-parse --is-inside-work-tree (detect if git repo; if not, degrade gracefully)
- git log -N --oneline
- git diff --stat
Optionally:
- git diff (cap output to 6k chars)

7) GitHub context implementation (REST API)
Implement a small GitHub client using fetch with:
- Base URL: https://api.github.com
- Headers:
  - Accept: application/vnd.github+json
  - Authorization: token <PAT> (if stored)
  - User-Agent: social-post-helper-vscode-extension

Must support:
- Get repo metadata:
  GET /repos/{owner}/{repo}
- Get README (prefer raw text):
  GET /repos/{owner}/{repo}/readme with appropriate Accept header or use contents API for README.md
- List commits:
  GET /repos/{owner}/{repo}/commits?sha={branch}&per_page={N}
- Compare two refs (for diff summary):
  GET /repos/{owner}/{repo}/compare/{base}...{head}

Compare strategy:
- If baseRefForCompare = "lastPost":
  - Parse SOCIAL_POSTS.md for the most recent entry that contains a stored SHA (store it when logging).
  - Compare from that SHA to HEAD.
- If baseRefForCompare = "auto":
  - Use lastPost SHA if available; else compare previous commit to HEAD (github: use commits list to get second item as base).
- If baseRefForCompare = "sha" or "tag":
  - Use compareFrom in config.

In the prompt, include:
- total commits in range (if compare)
- additions/deletions
- top changed files (cap to 12)
- commit messages list (cap to N)

8) Quality & structure
- TypeScript with strict settings.
- Clean folder structure:
  src/commands
  src/context
  src/storage
  src/prompt
  src/ui
  src/github
- Robust error handling and friendly messages.
- Graceful fallback if:
  - no git repo
  - GitHub repo not configured
  - GitHub rate-limited or token invalid
- Include README.md for the extension describing:
  - how to configure GitHub repo
  - token storage (SecretStorage)
  - workflow: Create Prompt -> Copilot -> Append Post

9) Deliverables
- Output the full repository content:
  - package.json (contributes: commands, views, activationEvents)
  - tsconfig.json
  - src files
  - extension README
- Ensure all command ids match exactly.
- Ensure activationEvents includes all commands.
- Ensure the extension compiles.

GOAL
This extension should feel like a practical tool that saves devs time by gathering context (local + GitHub) and providing a reusable prompt guide, while leaving the final writing to Copilot.

Now generate the complete repository code.
