import { eq } from "drizzle-orm";
import { isCurrency } from "@/lib/currencies";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { requireUserId } from "@/lib/session";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  const db = getDb();
  const rows = await db
    .select({
      businessName: users.businessName,
      paymentInstructions: users.paymentInstructions,
      defaultCurrency: users.defaultCurrency,
      timezone: users.timezone,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const user = rows[0];
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  return Response.json({
    businessName: user.businessName ?? "",
    paymentNote: user.paymentInstructions ?? "",
    defaultCurrency: isCurrency(user.defaultCurrency) ? user.defaultCurrency : "USD",
    timezone: user.timezone || "UTC",
    needsOnboarding: user.businessName === null,
  });
}

export async function PATCH(request: Request) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "The details are missing." }, { status: 400 });
  const skip = body.skip === true;
  const businessName = typeof body.businessName === "string" ? body.businessName.trim() : "";
  if (!skip && !businessName) {
    return Response.json({ error: "Add the name that should appear on the invoice." }, { status: 400 });
  }
  const currency = typeof body.defaultCurrency === "string" ? body.defaultCurrency : "USD";
  if (!isCurrency(currency)) {
    return Response.json({ error: "Choose a currency from the list." }, { status: 400 });
  }
  const timezone = typeof body.timezone === "string" && body.timezone.trim() ? body.timezone.trim() : "UTC";
  const paymentNote = typeof body.paymentNote === "string" ? body.paymentNote.trim() : "";
  const db = getDb();
  await db
    .update(users)
    .set({
      businessName: skip ? "" : businessName,
      paymentInstructions: paymentNote,
      defaultCurrency: currency,
      timezone,
    })
    .where(eq(users.id, userId));
  return Response.json({
    businessName: skip ? "" : businessName,
    paymentNote,
    defaultCurrency: currency,
    timezone,
    needsOnboarding: false,
  });
}
