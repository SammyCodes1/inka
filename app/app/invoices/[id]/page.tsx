import { InvoiceScreen } from "@/components/db-invoice";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InvoiceScreen id={id} />;
}
