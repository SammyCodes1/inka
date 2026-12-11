"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FollowupPanel } from "@/components/followup-panel";
import { Button } from "@/components/button";

type ReminderRow = {
  id: string;
  invoiceId: string;
  sentence: string;
};

type ReminderResponse = {
  reminders: ReminderRow[];
  unread: number;
};

function notify() {
  window.dispatchEvent(new Event("inka-reminders"));
}

export function ReminderPanel() {
  const [rows, setRows] = useState<ReminderRow[] | null>(null);
  const [followupId, setFollowupId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  async function refresh(action?: { action: string; id?: string }) {
    const response = await fetch("/api/reminders", {
      method: action ? "POST" : "GET",
      headers: action ? { "content-type": "application/json" } : undefined,
      body: action ? JSON.stringify(action) : undefined,
    });
    if (!response.ok) {
      setRows([]);
      setNote("Reminders could not be loaded.");
      return;
    }
    const body = (await response.json()) as ReminderResponse;
    setRows(body.reminders);
    setNote("");
    notify();
  }

  useEffect(() => {
    void refresh({ action: "read" });
  }, []);

  return (
    <section id="reminders" style={{ marginTop: 32 }}>
      <h2 className="page-title">Reminders</h2>
      <p className="page-lede">These stay in the app. Nothing is sent to a client.</p>
      {note ? <p className="page-lede">{note}</p> : null}
      {rows === null ? (
        <p className="page-lede" aria-busy="true">
          Loading reminders…
        </p>
      ) : rows.length === 0 ? (
        <p className="page-lede">No reminders due.</p>
      ) : (
        <ul style={{ margin: "12px 0 0", padding: 0, listStyle: "none" }}>
          {rows.map((row) => (
            <li key={row.id} className="tool-line" style={{ paddingBottom: 12 }}>
              <p style={{ margin: "8px 0" }}>{row.sentence}</p>
              <div className="action-row">
                <Button type="button" size="lg" onClick={() => setFollowupId(row.invoiceId)}>
                  Draft follow-up
                </Button>
                <Button href={`/app/invoices/${row.invoiceId}?pay=1`} variant="secondary" size="lg">
                  Record payment
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => void refresh({ action: "snooze", id: row.id })}
                >
                  Snooze 2 days
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => void refresh({ action: "dismiss", id: row.id })}
                >
                  Dismiss
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {followupId ? (
        <div style={{ marginTop: 16 }}>
          <FollowupPanel invoiceId={followupId} />
          <p style={{ marginTop: 8 }}>
            <Link href={`/app/invoices/${followupId}`}>Open invoice</Link>
          </p>
        </div>
      ) : null}
    </section>
  );
}
