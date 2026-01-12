import * as vscode from 'vscode';

interface TreeItemSpec {
  label: string;
  command: string;
}

const ITEMS: TreeItemSpec[] = [
  { label: 'Create Prompt', command: 'socialPostHelper.createPrompt' },
  { label: 'Create Prompt (GitHub)', command: 'socialPostHelper.createPromptFromGitHub' },
  { label: 'Open Copilot Chat', command: 'socialPostHelper.openCopilotChat' },
  { label: 'Append Final Post', command: 'socialPostHelper.appendPost' },
  { label: 'Edit Prompt Guide', command: 'socialPostHelper.editPromptGuide' },
  { label: 'Add Dev Note', command: 'socialPostHelper.addDevNote' },
  { label: 'Connect GitHub Repo', command: 'socialPostHelper.connectGitHub' },
  { label: 'Pick GitHub Repo', command: 'socialPostHelper.pickGitHubRepo' }
];

export class SocialPostTreeDataProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
  private readonly _onDidChangeTreeData = new vscode.EventEmitter<vscode.TreeItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(): vscode.ProviderResult<vscode.TreeItem[]> {
    return ITEMS.map((spec) => {
      const item = new vscode.TreeItem(spec.label, vscode.TreeItemCollapsibleState.None);
      item.command = { command: spec.command, title: spec.label };
      return item;
    });
  }
}
