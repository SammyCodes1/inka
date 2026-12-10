export type StoredTurn = {
  role: "user" | "assistant";
  content: string;
};

export async function listConversation(userId: string): Promise<StoredTurn[]> {
  if (!userId) {
    return [];
  }
  // TODO: read agent_messages so the command box survives a reload.
  return [];
}
