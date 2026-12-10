const cards = [
  { label: "Outstanding", value: "—" },
  { label: "Overdue", value: "—" },
  { label: "Paid this month", value: "—" },
  { label: "Chase next", value: "—" },
];

export function DashboardCards() {
  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.label}
          className="rounded-2xl border border-stone-200 bg-white p-4"
        >
          <p className="text-sm text-stone-500">{card.label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">
            {card.value}
          </p>
        </article>
      ))}
    </section>
  );
}
