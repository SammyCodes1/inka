"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CURRENCIES, type Currency } from "@/lib/currencies";
import { Button } from "@/components/button";
import { useWorkspace, type DeskSettings } from "@/components/workspace";

const zones = ["Africa/Lagos", "Africa/Accra", "Africa/Nairobi", "Europe/London", "America/New_York", "Asia/Kolkata", "UTC"];

export function SettingsForm({ welcome = false }: { welcome?: boolean }) {
  const workspace = useWorkspace();
  const router = useRouter();
  const [form, setForm] = useState<DeskSettings>(workspace.settings);
  const [seeded, setSeeded] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (workspace.ready && !seeded) {
      setForm(workspace.settings);
      setSeeded(true);
    }
  }, [seeded, workspace.ready, workspace.settings]);

  async function send(skip: boolean) {
    setError("");
    setSaved("");
    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...form, skip }),
    });
    const body = (await response.json()) as DeskSettings & { error?: string };
    if (!response.ok) {
      setError(body.error ?? "The details were not saved.");
      return;
    }
    workspace.saveSettings(body);
    setSaved(skip ? "Skipped. You can add the studio name later." : "Saved on your account.");
    if (welcome || workspace.settings.needsOnboarding) router.push("/app");
  }

  if (!workspace.ready) {
    return <p aria-busy="true">Loading settings…</p>;
  }

  const zoneChoices = zones.includes(form.timezone) ? zones : [form.timezone, ...zones];

  return (
    <section>
      <h1 className="page-title">{welcome || workspace.settings.needsOnboarding ? "Set up your desk" : "Settings"}</h1>
      <p className="page-lede">
        The studio name and currency are saved on your account. Sign-in stays Google only, and email stays off.
      </p>
      <form
        className="desk-grid"
        style={{ marginTop: 24, maxWidth: 720 }}
        onSubmit={(event) => {
          event.preventDefault();
          void send(false);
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
              onChange={(event) => setForm({ ...form, defaultCurrency: event.target.value as Currency })}
            >
              {CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          </label>
          <label className="field" style={{ marginTop: 16 }}>
            <span>Timezone</span>
            <select
              name="timezone"
              value={form.timezone}
              onChange={(event) => setForm({ ...form, timezone: event.target.value })}
            >
              {zoneChoices.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
            <p className="hint">Reminders become due at 9:00 in this timezone.</p>
          </label>
          {error ? <p className="error">{error}</p> : null}
          <div className="action-row" style={{ marginTop: 16 }}>
            <Button type="submit" size="lg">
              Save details
            </Button>
            {welcome || workspace.settings.needsOnboarding ? (
              <Button type="button" variant="ghost" size="lg" onClick={() => void send(true)}>
                Skip for now
              </Button>
            ) : null}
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
