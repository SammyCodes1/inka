import { Button } from "@/components/button";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-5 py-12 sm:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
        Inka
      </p>
      <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl sm:leading-[1.05]">
        Inka: get paid without the awkward chasing.
      </h1>
      <p className="mt-5 max-w-lg text-base leading-7 text-stone-600 sm:text-lg">
        Plain-language invoices, a public payment page, and in-app reminders
        for freelancers.
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row">
        <Button href="/login">Get started</Button>
        <Button variant="secondary" type="button" disabled>
          View demo
        </Button>
      </div>
    </main>
  );
}
