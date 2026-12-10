import type { InvoiceDraft } from "@/lib/ai/schemas";

export async function parseCommand(command: string): Promise<InvoiceDraft | null> {
  if (!command.trim()) {
    throw new Error("Command is empty");
  }
  // TODO: ask the model for invoice fields and validate them with invoiceDraftSchema.
  return null;
}
