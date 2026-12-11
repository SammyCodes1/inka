import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { reminders, users } from "@/lib/db/schema";
import { listDueReminders, unreadReminderCount } from "@/lib/reminders/queries";
import { requireUserId } from "@/lib/session";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  const db = getDb();
  const user = await db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId)).limit(1);
  const timeZone = user[0]?.timezone || "UTC";
  const now = new Date();
  const [due, unread] = await Promise.all([
    listDueReminders(userId, now, timeZone),
    unreadReminderCount(userId, now),
  ]);
  return Response.json({ reminders: due, unread });
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { action?: unknown; id?: unknown } | null;
  const action = body?.action;
  const db = getDb();
  const now = new Date();
  if (action === "read") {
    await db
      .update(reminders)
      .set({ readAt: now })
      .where(
        and(
          eq(reminders.userId, userId),
          isNull(reminders.readAt),
          isNull(reminders.dismissedAt),
          sql`coalesce(${reminders.snoozedUntil}, ${reminders.scheduledFor}) <= ${now}`,
        ),
      );
  } else if (action === "dismiss" && typeof body?.id === "string") {
    await db
      .update(reminders)
      .set({ dismissedAt: now })
      .where(and(eq(reminders.id, body.id), eq(reminders.userId, userId)));
  } else if (action === "snooze" && typeof body?.id === "string") {
    await db
      .update(reminders)
      .set({ snoozedUntil: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000) })
      .where(and(eq(reminders.id, body.id), eq(reminders.userId, userId)));
  } else {
    return Response.json({ error: "Unknown reminder action." }, { status: 400 });
  }
  const user = await db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId)).limit(1);
  const due = await listDueReminders(userId, new Date(), user[0]?.timezone || "UTC");
  return Response.json({ reminders: due, unread: await unreadReminderCount(userId, new Date()) });
}
