import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { DEMO_CODES, DEMO_EMAIL, DEMO_USER_ID } from "../lib/demo";
import { addIsoDays, todayIso } from "../lib/dates";
import { getDb } from "../lib/db/client";
import { clients, followups, invoiceItems, invoices, payments, reminders, users } from "../lib/db/schema";
import { reminderInstants } from "../lib/reminders/schedule";
import { renderFollowup } from "../lib/ai/followup";
import { formatMoney } from "../lib/invoices/format-money";
import { formatIsoDate } from "../lib/dates";

function loadLocalEnv() {
  const file = path.join(process.cwd(), ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator <= 0) continue;
    const key = trimmed.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || process.env[key]) continue;
    let value = trimmed.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

async function main(): Promise<void> {
  loadLocalEnv();
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Demo seed did not run.");
    process.exit(1);
  }
  if (process.env.DEMO_MODE !== "true") {
    console.error("DEMO_MODE must be true to seed the demo account.");
    process.exit(1);
  }
  const db = getDb();
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);
  if (existing[0] && existing[0].id !== DEMO_USER_ID) {
    console.error("A different user already uses the demo email.");
    process.exit(1);
  }
  await db
    .insert(users)
    .values({
      id: DEMO_USER_ID,
      email: DEMO_EMAIL,
      name: "Inka demo",
      businessName: "Studio North",
      defaultCurrency: "USD",
      timezone: "Africa/Lagos",
      paymentInstructions: "Demo only. No payment is due.",
    })
    .onConflictDoUpdate({
      target: users.id,
      set: { businessName: "Studio North", name: "Inka demo", timezone: "Africa/Lagos" },
    });
  const old = await db.select({ id: invoices.id }).from(invoices).where(eq(invoices.userId, DEMO_USER_ID));
  for (const invoice of old) {
    await db.delete(invoices).where(eq(invoices.id, invoice.id));
  }
  await db.delete(clients).where(eq(clients.userId, DEMO_USER_ID));

  const today = todayIso();
  const tundeDue = addIsoDays(today, 2);
  const adaDue = addIsoDays(today, -10);
  const [tunde] = await db.insert(clients).values({ userId: DEMO_USER_ID, name: "Tunde", email: "tunde@example.com" }).returning();
  const [ada] = await db.insert(clients).values({ userId: DEMO_USER_ID, name: "Ada", email: "ada@example.com" }).returning();
  const [logo] = await db
    .insert(invoices)
    .values({
      userId: DEMO_USER_ID,
      clientId: tunde.id,
      number: "INV-0104",
      publicCode: DEMO_CODES.tunde,
      currency: "USD",
      issueDate: today,
      dueDate: tundeDue,
      status: "sent",
      notes: "Demo invoice. No payment is due.",
      subtotal: 50000,
      total: 50000,
      amountPaid: 0,
    })
    .returning();
  const [site] = await db
    .insert(invoices)
    .values({
      userId: DEMO_USER_ID,
      clientId: ada.id,
      number: "INV-0105",
      publicCode: DEMO_CODES.ada,
      currency: "EUR",
      issueDate: addIsoDays(today, -20),
      dueDate: adaDue,
      status: "partially_paid",
      notes: "Demo invoice. Half is already recorded.",
      subtotal: 120000,
      total: 120000,
      amountPaid: 60000,
    })
    .returning();
  await db.insert(invoiceItems).values([
    { invoiceId: logo.id, description: "Logo design", quantity: "1", unitPrice: 50000, lineTotal: 50000 },
    { invoiceId: site.id, description: "Website", quantity: "1", unitPrice: 120000, lineTotal: 120000 },
  ]);
  await db.insert(payments).values({ invoiceId: site.id, amount: 60000, paidAt: new Date(`${addIsoDays(today, -3)}T12:00:00.000Z`), note: "Half" });
  const slots = [
    ...reminderInstants(tundeDue, "Africa/Lagos").map((slot) => ({ ...slot, invoiceId: logo.id })),
    ...reminderInstants(adaDue, "Africa/Lagos").map((slot) => ({ ...slot, invoiceId: site.id })),
  ];
  await db.insert(reminders).values(slots.map((slot) => ({ userId: DEMO_USER_ID, invoiceId: slot.invoiceId, kind: slot.kind, scheduledFor: slot.scheduledFor })));
  const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  await db.insert(followups).values({
    invoiceId: site.id,
    tone: "firm",
    message: renderFollowup({
      tone: "firm",
      clientName: "Ada",
      invoiceNumber: "INV-0105",
      balanceLabel: formatMoney(60000, "EUR"),
      dueLabel: formatIsoDate(adaDue),
      link: `${origin.replace(/\/$/, "")}/i/${DEMO_CODES.ada}`,
    }),
  });
  console.log("Demo invoices are ready.");
}

main().catch(() => {
  console.error("Demo seed failed.");
  process.exit(1);
});
