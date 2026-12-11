import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { agentMessages } from "@/lib/db/schema";

export type StoredMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  payload: unknown;
  createdAt: string;
};

export function assistantText(payload: Record<string, unknown>): string {
  if (payload.kind === "message" && typeof payload.text === "string") return payload.text;
  if (payload.kind === "question" && typeof payload.question === "string") return payload.question;
  if (payload.kind === "draft") return "Here is the draft. Check it, then approve it. Nothing is sent.";
  if (payload.kind === "confirm") return "Confirm this payment. Nothing is recorded until you do.";
  if (payload.kind === "pick" || payload.kind === "followup-pick") return "Which invoice?";
  if (payload.kind === "followup") return "Here is a follow-up you can copy. Inka does not send it.";
  return "Done.";
}

export async function saveTurn(userId: string, message: string, payload: Record<string, unknown>) {
  const db = getDb();
  await db.insert(agentMessages).values([
    { userId, role: "user", content: message },
    { userId, role: "assistant", content: assistantText(payload), payloadJson: payload },
  ]);
}

export async function listTurns(userId: string): Promise<StoredMessage[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(agentMessages)
    .where(eq(agentMessages.userId, userId))
    .orderBy(asc(agentMessages.createdAt))
    .limit(80);
  return rows.map((row) => ({
    id: row.id,
    role: row.role === "user" ? "user" : "assistant",
    content: row.content,
    payload: row.payloadJson,
    createdAt: new Date(row.createdAt).toISOString(),
  }));
}
