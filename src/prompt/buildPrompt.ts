import type { RepoContext } from '../context/types';
import type { SocialPlatform } from '../storage/types';

export interface PromptOptions {
  platform: SocialPlatform;
  tone: string;
  promptGuideFullText: string;
  context: RepoContext;
}

function platformHeader(platform: SocialPlatform): string {
  switch (platform) {
    case 'X':
      return [
        'PLATFORM: X',
        'LENGTH: <= 500 characters recommended',
        'OUTPUT: produce 2 variants',
        'CTA: one clear CTA',
        'HASHTAGS: optional, keep minimal'
      ].join('\n');
    case 'LinkedIn':
      return [
        'PLATFORM: LinkedIn',
        'LENGTH: 600–1200 characters recommended',
        'OUTPUT: produce 1 variant',
        'CTA: invite comments or try the project',
        'HASHTAGS: optional, a few at end'
      ].join('\n');
    case 'Instagram':
      return [
        'PLATFORM: Instagram',
        'LENGTH: 300–1000 characters recommended',
        'OUTPUT: produce 1 variant',
        'CTA: light CTA',
        'HASHTAGS: include a few relevant hashtags'
      ].join('\n');
  }
}

function block(title: string, body?: string): string {
  if (!body || !body.trim()) return '';
  return [`\n## ${title}`, body.trim()].join('\n');
}

export function buildPrompt(options: PromptOptions): string {
  const { platform, tone, promptGuideFullText, context } = options;

  const postingRules = [
    'POSTING RULES (must follow):',
    '- SAFETY/PRIVACY: do not include secrets, keys, tokens, credentials, private URLs, internal hostnames, or sensitive data.',
    '- NO NAKED ASSETS: if you include a link/image/video/screenshot/quote mention, add a short caption explaining what it is and why it matters.',
    '- Always add context: assume the reader has not seen the project before.',
    '- Be honest and specific; avoid hype without proof.'
  ].join('\n');

  const outputInstructions = [
    'OUTPUT INSTRUCTIONS:',
    '- Write the final post text only. No headings. No analysis.',
    '- Do not include code blocks with sensitive data.',
    '- Use short lines and clear readability.'
  ].join('\n');

  const contextMeta = [
    `Context source: ${context.source}`,
    context.github?.repo ? `GitHub repo: ${context.github.repo} (branch: ${context.github.branch})` : undefined,
    context.github?.compareBase && context.github?.compareHead ? `Compare: ${context.github.compareBase}...${context.github.compareHead}` : undefined,
    context.local?.compareBase && context.local?.compareHead ? `Compare: ${context.local.compareBase}..${context.local.compareHead}` : undefined
  ]
    .filter(Boolean)
    .join('\n');

  const recentCommits = context.recentCommits?.length
    ? context.recentCommits.slice(0, 50).map((c) => `- ${c}`).join('\n')
    : undefined;

  const notes = context.notes?.length ? context.notes.map((n) => `- ${n}`).join('\n') : undefined;

  const prompt = [
    platformHeader(platform),
    `TONE: ${tone}`,
    '',
    postingRules,
    '',
    outputInstructions,
    block('CONTEXT META', contextMeta),
    block('PROJECT SUMMARY', context.projectSummary),
    block('RECENT COMMITS', recentCommits),
    block('DIFF SUMMARY', context.diffStat),
    block('DIFF (OPTIONAL)', context.diffText),
    block('DEV NOTES (last bullets)', notes),
    block('PROMPT GUIDE EXCERPT', promptGuideFullText)
  ]
    .filter((p) => p !== '')
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return prompt + '\n';
}
