export function ReminderList() {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4">
      <h2 className="text-base font-semibold">Reminders</h2>
      {/* TODO: list in-app reminders. Nothing is sent to a client. */}
      <p className="mt-2 text-sm leading-6 text-stone-600">
        Reminders before and after the due date will show up here.
      </p>
    </section>
  );
}
