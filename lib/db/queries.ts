// TODO: read and write invoices, clients, payments, and agent history for one user.

export async function listInvoiceSummaries(userId: string): Promise<[]> {
  if (!userId) {
    return [];
  }
  return [];
}
