import * as vscode from 'vscode';

export async function tryOpenCopilotChat(): Promise<boolean> {
  // Best-effort: Copilot Chat command IDs have changed over time; VS Code also has a built-in Chat view.
  const candidates = [
    'github.copilot.chat.open',
    // Built-in VS Code Chat (may or may not be Copilot-backed depending on setup)
    'workbench.action.chat.open',
    'workbench.action.chat.openInSidebar',
    'workbench.action.chat.openInNewWindow'
  ];

  for (const commandId of candidates) {
    try {
      await vscode.commands.executeCommand(commandId);
      return true;
    } catch {
      // try next
    }
  }

  return false;
}

export async function showCopilotInstructions(): Promise<void> {
  await vscode.window.showInformationMessage(
    'Could not open Chat automatically. Open the Chat view manually (View → Chat), ensure GitHub Copilot is installed and signed in, then paste the generated prompt from your clipboard.'
  );
}
