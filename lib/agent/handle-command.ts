export type CommandResult = {
  reply: string;
};

export async function handleCommand(
  userId: string,
  command: string,
): Promise<CommandResult> {
  if (!userId) {
    throw new Error("Missing user");
  }
  if (!command.trim()) {
    throw new Error("Command is empty");
  }
  // TODO: persist the turn, extract a draft, and return it for confirmation.
  return { reply: "The invoicing agent is not connected yet." };
}
