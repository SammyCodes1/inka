type InvoiceTemplateProps = {
  number: string;
  clientName: string;
  currency: string;
  totalLabel: string;
};

export function InvoiceTemplate({
  number,
  clientName,
  currency,
  totalLabel,
}: InvoiceTemplateProps) {
  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-6">
      {/* TODO: match the public invoice page and the PDF. */}
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
        {number}
      </p>
      <h2 className="mt-2 text-2xl font-semibold">{clientName}</h2>
      <p className="mt-4 text-lg">
        {totalLabel} {currency}
      </p>
    </article>
  );
}
