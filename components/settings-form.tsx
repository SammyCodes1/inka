"use client";

import { useEffect, useState } from "react";
import { CURRENCIES, type Currency } from "@/lib/currencies";
import { Button } from "@/components/button";
import { useWorkspace, type DeskSettings } from "@/components/workspace";

export function SettingsForm() {
  const workspace = useWorkspace();
  const [form, setForm] = useState<DeskSettings>(workspace.settings);
  const [seeded, setSeeded] = useState(false);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (workspace.ready && !seeded) {
      setForm(workspace.settings);
      setSeeded(true);
    }
  }, [seeded, workspace.ready, workspace.settings]);

  if (!workspace.ready) {
    return <p aria-busy="true">Loading settings…</p>;
  }

  return (
    <section>
      <h1 className="page-title">Settings</h1>
      <p className="page-lede">
        These details print on the invoice preview. Sign-in stays Google only, and email stays off.
      </p>
      <form
        className="desk-grid"
        style={{ marginTop: 24, maxWidth: 720 }}
        onSubmit={(event) => {
          event.preventDefault();
          const businessName = form.businessName.trim();
          if (!businessName) {
            setSaved("Add the name that should appear on the invoice.");
            return;
          }
          workspace.saveSettings({ ...form, businessName });
          setSaved("Saved in this browser.");
        }}
      >
        <div>
          <label className="field">
            <span>Studio name</span>
            <input
              name="organization"
              autoComplete="organization"
              value={form.businessName}
              onChange={(event) => setForm({ ...form, businessName: event.target.value })}
            />
          </label>
          <label className="field" style={{ marginTop: 16 }}>
            <span>Payment note</span>
            <textarea
              name="payment-note"
              rows={4}
              value={form.paymentNote}
              onChange={(event) => setForm({ ...form, paymentNote: event.target.value })}
            />
            <p className="hint">Shown on the invoice. Inka does not collect the money.</p>
          </label>
          <label className="field" style={{ marginTop: 16 }}>
            <span>Default currency</span>
            <select
              name="currency"
              value={form.defaultCurrency}
              onChange={(event) =>
                setForm({ ...form, defaultCurrency: event.target.value as Currency })
              }
            >
              {CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
            <p className="hint">Used when a line has an amount and no symbol.</p>
          </label>
          <div className="action-row" style={{ marginTop: 16 }}>
            <Button type="submit" size="lg">
              Save details
            </Button>
            {saved ? <p role="status">{saved}</p> : null}
          </div>
        </div>
        <aside>
          <h2 className="page-title">What stays off</h2>
          <p className="page-lede">Inka never sends email. Reminders are copied by you.</p>
          <p className="page-lede">Google is the only sign-in.</p>
        </aside>
      </form>
    </section>
  );
}
