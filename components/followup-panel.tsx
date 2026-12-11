"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/button";

const tones = ["gentle", "firm", "final"] as const;
type Tone = (typeof tones)[number];

type Draft = {
  tone: Tone;
  message: string;
  link: string;
  balanceLabel: string;
  clientEmail: string | null;
  number: string;
  variant: number;
};

export function FollowupPanel({ invoiceId }: { invoiceId: string }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [more, setMore] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function load(input: { tone?: Tone; variant?: number; message?: string }) {
    setError("");
    const response = await fetch("/api/followups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invoiceId, ...input }),
    });
    const body = (await response.json()) as Draft & { error?: string };
    if (!response.ok) {
      setError(body.error ?? "The draft was not written.");
      return;
    }
    setDraft({ ...body, variant: input.variant ?? draft?.variant ?? 0 });
    setEditing(false);
  }

  useEffect(() => {
    void load({});
    // Load the default tone once per invoice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  async function copy(withLink: boolean) {
    if (!draft) return;
    const text =
      withLink && !draft.message.includes(draft.link)
        ? `${draft.message}\n${draft.link}\n${draft.balanceLabel}`
        : draft.message;
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied. Send it yourself.");
    } catch {
      setStatus("Select the note and copy it. Inka does not send it.");
    }
  }

  const mailto = draft
    ? `mailto:${draft.clientEmail ?? ""}?subject=${encodeURIComponent(`Invoice ${draft.number}`)}&body=${encodeURIComponent(draft.message)}`
    : "";

  return (
    <section className="panel" style={{ padding: 20 }}>
      <p className="page-lede">Inka never sends messages to your clients. You copy and send them yourself.</p>
      {error ? <p className="error">{error}</p> : null}
      {draft ? (
        <>
          <div className="chip-row" role="radiogroup" aria-label="Reminder tone" style={{ marginTop: 12 }}>
            {tones.map((tone) => (
              <label key={tone} className={tone === draft.tone ? "chip chip-on" : "chip"}>
                <input
                  className="sr-only"
                  type="radio"
                  name={`tone-${invoiceId}`}
                  value={tone}
                  checked={draft.tone === tone}
                  onChange={() => void load({ tone, variant: 0 })}
                />
                {tone[0].toUpperCase() + tone.slice(1)}
              </label>
            ))}
          </div>
          {editing ? (
            <label className="field" style={{ marginTop: 12 }}>
              <span>Edit the note</span>
              <textarea
                rows={6}
                value={draft.message}
                onChange={(event) => setDraft({ ...draft, message: event.target.value })}
              />
            </label>
          ) : (
            <p style={{ whiteSpace: "pre-wrap", marginTop: 12 }}>{draft.message}</p>
          )}
          <div className="action-row" style={{ marginTop: 12 }}>
            <Button type="button" size="lg" onClick={() => void copy(false)}>
              Copy message
            </Button>
            <Button type="button" variant="secondary" size="lg" onClick={() => void copy(true)}>
              Copy with invoice link
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={() => void load({ tone: draft.tone, variant: draft.variant + 1 })}
            >
              Another version
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={() => {
                if (editing) {
                  void load({ tone: draft.tone, message: draft.message });
                  return;
                }
                setEditing(true);
              }}
            >
              {editing ? "Save edit" : "Edit"}
            </Button>
          </div>
          <p style={{ marginTop: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setMore((value) => !value)}>
              More
            </button>
          </p>
          {more ? (
            <p className="page-lede">
              <a className="more-link" href={mailto}>
                Open in email app
              </a>
              . This opens your own mail app. Inka does not send it.
            </p>
          ) : null}
          {status ? <p role="status">{status}</p> : null}
        </>
      ) : (
        <p className="page-lede" aria-busy="true">
          Writing the note…
        </p>
      )}
    </section>
  );
}
