import type { FollowupTone } from "@/lib/ai/followup-tone";
import { followupToneSchema } from "@/lib/ai/schemas";
import { createAiClient, aiModel } from "@/lib/ai/client";

export type { FollowupTone };

const OPENINGS: Record<FollowupTone, [string, string]> = {
  gentle: [
    "I hope you are well.",
    "A quick note when you have a moment.",
  ],
  firm: [
    "I am writing about the invoice below.",
    "I need to ask about the balance on this invoice.",
  ],
  final: [
    "This is my last note before I pause the work.",
    "I have not received the balance, so this is the last note I will write.",
  ],
};

export function renderFollowup(input: {
  tone: FollowupTone;
  clientName: string;
  invoiceNumber: string;
  balanceLabel: string;
  dueLabel: string;
  link: string;
  variant?: number;
}): string {
  followupToneSchema.parse(input.tone);
  const variant = input.variant ?? 0;
  const opening = OPENINGS[input.tone][variant % 2];
  const ask =
    input.tone === "gentle"
      ? `Please pay ${input.balanceLabel} when you can, or tell me if the date should move.`
      : input.tone === "firm"
        ? `Please pay ${input.balanceLabel} this week, or send the date you will.`
        : `Please pay ${input.balanceLabel}, or reply today.`;
  return `${input.clientName}, ${opening} ${input.invoiceNumber} for ${input.balanceLabel} was due ${input.dueLabel}. ${ask} ${input.link}`;
}

export function followupPrompt(input: {
  tone: FollowupTone;
  businessName: string;
  clientName: string;
  invoiceNumber: string;
  balanceLabel: string;
  dueLabel: string;
  daysOverdue: number;
  link: string;
}): string {
  return [
    "You write a short note the freelancer will copy and send themselves.",
    "You do not send it, and you do not say that you did.",
    `Tone: ${input.tone}.`,
    `Freelancer: ${input.businessName}`,
    `Client: ${input.clientName}`,
    `Invoice: ${input.invoiceNumber}`,
    `Open balance: ${input.balanceLabel}`,
    `Due date: ${input.dueLabel}`,
    `Days overdue: ${input.daysOverdue} (negative means it is not due yet)`,
    `Link: ${input.link}`,
    "Write 2 to 4 sentences in the first person, from the freelancer to the client.",
    "Gentle: warm, and assume they may have missed it.",
    "Firm: clear that it is late, and ask for payment this week.",
    "Final: say this is the last note before the work pauses.",
    "Include the balance and the link once. No subject line and no markdown.",
  ].join("\n");
}

export async function draftFollowup(input: {
  tone: FollowupTone;
  clientName: string;
  invoiceNumber: string;
  balanceLabel: string;
  dueLabel: string;
  link: string;
  businessName: string;
  daysOverdue: number;
  variant?: number;
}): Promise<string> {
  followupToneSchema.parse(input.tone);
  if (!input.clientName.trim() || !input.invoiceNumber.trim()) {
    throw new Error("Follow-up needs a client and an invoice number");
  }
  const fallback = renderFollowup(input);
  if (!process.env.LLM_API_KEY || !process.env.LLM_MODEL) return fallback;
  try {
    const client = createAiClient();
    const response = await client.chat.completions.create({
      model: aiModel(),
      temperature: 0.4,
      messages: [
        { role: "system", content: followupPrompt(input) },
        {
          role: "user",
          content: input.variant ? "Write a different version of the note." : "Write the note.",
        },
      ],
    });
    const text = response.choices[0]?.message?.content?.trim();
    if (!text) return fallback;
    const withLink = text.includes(input.link) ? text : `${text}\n${input.link}`;
    return withLink.includes(input.balanceLabel) ? withLink : `${withLink}\n${input.balanceLabel}`;
  } catch {
    return fallback;
  }
}
