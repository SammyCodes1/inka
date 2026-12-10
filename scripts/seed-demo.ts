async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Demo seed did not run.");
    process.exit(1);
  }
  if (process.env.DEMO_MODE !== "true") {
    console.error("DEMO_MODE must be true to seed the demo account.");
    process.exit(1);
  }
  // TODO: insert the read-only demo user, clients, and invoices.
  console.log("Demo seed is not implemented yet.");
}

main().catch(() => {
  console.error("Demo seed failed.");
  process.exit(1);
});
