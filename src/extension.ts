import * as vscode from 'vscode';

import { registerCommands } from './commands/registerCommands';
import { SocialPostTreeDataProvider } from './ui/treeView';

export function activate(context: vscode.ExtensionContext) {
  registerCommands(context);

  const tree = new SocialPostTreeDataProvider();
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('socialPostHelperView', tree)
  );
}

export function deactivate() {
  // no-op
}
