// TODO: list unread in-app reminders for the signed-in user.

export async function listOpenReminders(userId: string): Promise<[]> {
  if (!userId) {
    return [];
  }
  return [];
}
