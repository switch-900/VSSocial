import * as vscode from 'vscode';

import { createPromptCommand } from './createPrompt';
import { createPromptFromGitHubCommand } from './createPromptFromGitHub';
import { openCopilotChatCommand } from './openCopilotChat';
import { appendPostCommand } from './appendPost';
import { editPromptGuideCommand } from './editPromptGuide';
import { addDevNoteCommand } from './addDevNote';
import { connectGitHubCommand } from './connectGitHub';
import { pickGitHubRepoCommand } from './pickGitHubRepo';

export function registerCommands(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand('socialPostHelper.createPrompt', () => createPromptCommand(context)),
    vscode.commands.registerCommand('socialPostHelper.createPromptFromGitHub', () => createPromptFromGitHubCommand(context)),
    vscode.commands.registerCommand('socialPostHelper.openCopilotChat', () => openCopilotChatCommand()),
    vscode.commands.registerCommand('socialPostHelper.appendPost', () => appendPostCommand(context)),
    vscode.commands.registerCommand('socialPostHelper.editPromptGuide', () => editPromptGuideCommand()),
    vscode.commands.registerCommand('socialPostHelper.addDevNote', () => addDevNoteCommand()),
    vscode.commands.registerCommand('socialPostHelper.connectGitHub', () => connectGitHubCommand(context)),
    vscode.commands.registerCommand('socialPostHelper.pickGitHubRepo', () => pickGitHubRepoCommand(context))
  );
}
