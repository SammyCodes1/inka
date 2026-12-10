export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      {/* TODO: business name, address, payment instructions, default currency, timezone. */}
      <p className="mt-3 text-sm leading-6 text-stone-600">
        Business details and the payment note on invoices will be edited here.
      </p>
    </main>
  );
}
