import { showCopilotInstructions, tryOpenCopilotChat } from '../ui/copilot';

export async function openCopilotChatCommand(): Promise<void> {
  const ok = await tryOpenCopilotChat();
  if (!ok) {
    await showCopilotInstructions();
  }
}
