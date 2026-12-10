import type { InvoiceDraft } from "@/lib/ai/schemas";

type DraftCardProps = {
  draft: InvoiceDraft | null;
};

export function DraftCard({ draft }: DraftCardProps) {
  if (!draft) {
    return (
      <section className="rounded-2xl border border-dashed border-stone-300 bg-white p-4 text-sm text-stone-600">
        {/* TODO: show an editable invoice draft after the freelancer confirms the command. */}
        Invoice drafts will show up here.
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4">
      <h2 className="text-lg font-semibold">{draft.clientName}</h2>
      <p className="mt-2 text-sm text-stone-700">{draft.description}</p>
    </section>
  );
}
