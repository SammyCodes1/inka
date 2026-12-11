import { z } from "zod";
import { interpretCommand } from "@/lib/ai/interpret";
import { aiModel, createAiClient } from "@/lib/ai/client";
import { amountIsInText, resolveDueDate } from "@/lib/ai/due-date";
import { invoiceDraftSchema, type InvoiceDraft } from "@/lib/ai/schemas";
import { isCurrency, type Currency, CURRENCIES } from "@/lib/currencies";
import { toMinorUnits } from "@/lib/money";

const modelSchema = z.object({
  client_name: z.string().nullable().optional(),
  client_email: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  quantity: z.string().nullable().optional(),
  unit_price: z.string().nullable().optional(),
  currency: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  missing: z.enum(["client", "item", "amount"]).nullable().optional(),
  question: z.string().nullable().optional(),
});

export type ParsedCommand =
  | { kind: "draft"; draft: InvoiceDraft }
  | { kind: "question"; question: string }
  | { kind: "unclear"; message: string };

const UNCLEAR = "I didn't catch that. Try: Invoice Tunde $500 for logo design, due in 7 days.";

export function readModelInvoice(
  value: unknown,
  text: string,
  today: string,
  fallbackCurrency: Currency,
): ParsedCommand {
  const parsed = modelSchema.safeParse(value);
  if (!parsed.success) return { kind: "unclear", message: UNCLEAR };
  const row = parsed.data;
  const clientName = row.client_name?.trim() ?? "";
  const description = row.description?.trim() ?? "";
  if (!clientName) return { kind: "question", question: row.question?.trim() || "Who is the invoice for?" };
  if (!description) return { kind: "question", question: row.question?.trim() || "What is the work?" };
  if (!row.unit_price?.trim()) {
    return { kind: "question", question: row.question?.trim() || `How much should I invoice ${clientName}?` };
  }
  let unitPriceMinor = 0;
  try {
    const raw = row.unit_price.trim().replace(/,/g, "").replace(/[^\d.k]/gi, "");
    const thousands = /k$/i.test(raw);
    unitPriceMinor = toMinorUnits(raw.replace(/k$/i, ""));
    if (thousands) unitPriceMinor *= 1000;
  } catch {
    return { kind: "question", question: `How much should I invoice ${clientName}?` };
  }
  if (!amountIsInText(text, unitPriceMinor)) {
    return { kind: "question", question: `How much should I invoice ${clientName}?` };
  }
  const currency = row.currency && isCurrency(row.currency.toUpperCase()) ? row.currency.toUpperCase() : fallbackCurrency;
  const due = row.due_date && /^\d{4}-\d{2}-\d{2}$/.test(row.due_date) ? row.due_date : resolveDueDate(text, today);
  const dueInDays = due ? Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) : undefined;
  const draft = invoiceDraftSchema.safeParse({
    clientName,
    clientEmail: row.client_email || undefined,
    currency,
    description,
    quantity: row.quantity && /^\d+(\.\d{1,2})?$/.test(row.quantity) ? row.quantity : "1",
    unitPriceMinor,
    dueInDays: dueInDays && dueInDays > 0 ? dueInDays : undefined,
    notes: row.notes || undefined,
  });
  if (!draft.success) return { kind: "unclear", message: UNCLEAR };
  return { kind: "draft", draft: draft.data };
}

function prompt(today: string, timeZone: string, currency: Currency): string {
  return [
    "You turn one freelancer message into JSON. You never invent an amount.",
    `Today is ${today} in ${timeZone}. Default currency is ${currency}.`,
    "Resolve in N days, next Friday, and end of month to due_date YYYY-MM-DD.",
    `Currencies: ${CURRENCIES.join(", ")}.`,
    "unit_price is a decimal string such as 500.00. quantity is a decimal string.",
    "If the client, the work, or the amount is missing, set missing and ask one short question.",
    'Return only JSON: {"client_name","client_email","description","quantity","unit_price","currency","due_date","notes","missing","question"}.',
  ].join("\n");
}

async function askModel(text: string, today: string, timeZone: string, currency: Currency): Promise<unknown | null> {
  if (!process.env.LLM_API_KEY || !process.env.LLM_MODEL) return null;
  const client = createAiClient();
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await client.chat.completions.create({
        model: aiModel(),
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt(today, timeZone, currency) },
          { role: "user", content: attempt === 0 ? text : `${text}\n\nReply with one JSON object only.` },
        ],
      });
      const content = response.choices[0]?.message?.content;
      if (!content) continue;
      return JSON.parse(content) as unknown;
    } catch {
      continue;
    }
  }
  return null;
}

export async function parseCommand(
  command: string,
  options: { today: string; timeZone: string; currency: Currency },
): Promise<ParsedCommand> {
  const text = command.trim();
  if (!text) return { kind: "unclear", message: "Type an invoice in plain language." };
  const model = await askModel(text, options.today, options.timeZone, options.currency);
  if (model) {
    const read = readModelInvoice(model, text, options.today, options.currency);
    if (read.kind !== "unclear") return read;
  }
  const local = interpretCommand(text, options.currency);
  if (local.kind === "invoice") {
    const due = resolveDueDate(text, options.today);
    const dueInDays = due
      ? Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${options.today}T00:00:00Z`)) / 86_400_000)
      : local.draft.dueInDays;
    return { kind: "draft", draft: { ...local.draft, dueInDays: dueInDays && dueInDays > 0 ? dueInDays : undefined } };
  }
  if (local.kind === "unclear") return { kind: "unclear", message: UNCLEAR };
  return { kind: "unclear", message: UNCLEAR };
}
