"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { PaymentRead } from "@/lib/ai/interpret";
import type { InvoiceDraft } from "@/lib/ai/schemas";
import { isCurrency, type Currency } from "@/lib/currencies";
import { addIsoDays, todayIso } from "@/lib/dates";
import { formatInvoiceNumber } from "@/lib/invoices/format-number";
import { isInvoiceStatus, type InvoiceStatus } from "@/lib/invoices/status";
import { lineTotal } from "@/lib/invoices/totals";
import { formatMinorUnits } from "@/lib/money";

const STORAGE_KEY = "inka-desk-v1";

export type SessionPayment = {
  id: string;
  amountMinor: number;
  paidOn: string;
};

export type SessionInvoice = {
  id: string;
  number: string;
  clientName: string;
  description: string;
  currency: Currency;
  quantity: string;
  unitPriceMinor: number;
  totalMinor: number;
  amountPaidMinor: number;
  status: InvoiceStatus;
  issuedOn: string;
  dueDate: string | null;
  notes: string;
  payments: SessionPayment[];
};

export type DeskSettings = {
  businessName: string;
  paymentNote: string;
  defaultCurrency: Currency;
  timezone: string;
  needsOnboarding: boolean;
};

type DeskState = {
  settings: DeskSettings;
  invoices: SessionInvoice[];
  nextSequence: number;
};

type Result = { ok: true; invoice: SessionInvoice } | { ok: false; message: string };

type WorkspaceValue = {
  ready: boolean;
  settings: DeskSettings;
  invoices: SessionInvoice[];
  saveSettings: (settings: DeskSettings) => void;
  issueInvoice: (draft: InvoiceDraft, notes: string, saved?: { id: string; number: string }) => SessionInvoice;
  syncPayment: (number: string, amountMinor: number) => void;
  recordPayment: (payment: PaymentRead) => Result;
  recordAmount: (id: string, amountMinor: number) => Result;
};

const emptySettings: DeskSettings = {
  businessName: "",
  paymentNote: "Pay from the details you already have, then tell me it arrived.",
  defaultCurrency: "USD",
  timezone: "Africa/Lagos",
  needsOnboarding: false,
};

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

function openBalance(invoice: SessionInvoice): number {
  return invoice.totalMinor - invoice.amountPaidMinor;
}

function isOpen(invoice: SessionInvoice): boolean {
  return invoice.status === "sent" || invoice.status === "partially_paid";
}

function withPayment(invoice: SessionInvoice, amountMinor: number, paidOn: string): SessionInvoice {
  const amountPaidMinor = invoice.amountPaidMinor + amountMinor;
  const status: InvoiceStatus = amountPaidMinor >= invoice.totalMinor ? "paid" : "partially_paid";
  return {
    ...invoice,
    amountPaidMinor,
    status,
    payments: [...invoice.payments, { id: crypto.randomUUID(), amountMinor, paidOn }],
  };
}

function readState(raw: string | null): DeskState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DeskState;
    if (!parsed || !Array.isArray(parsed.invoices) || !parsed.settings) return null;
    if (!isCurrency(parsed.settings.defaultCurrency)) return null;
    const invoices = parsed.invoices.filter((invoice) => {
      return (
        invoice &&
        typeof invoice.id === "string" &&
        typeof invoice.clientName === "string" &&
        isCurrency(invoice.currency) &&
        isInvoiceStatus(invoice.status) &&
        Number.isSafeInteger(invoice.totalMinor) &&
        Number.isSafeInteger(invoice.amountPaidMinor)
      );
    });
    return {
      settings: {
        businessName: parsed.settings.businessName || emptySettings.businessName,
        paymentNote: parsed.settings.paymentNote || emptySettings.paymentNote,
        defaultCurrency: parsed.settings.defaultCurrency,
        timezone: parsed.settings.timezone || emptySettings.timezone,
        needsOnboarding: false,
      },
      invoices: invoices.map((invoice) => ({
        ...invoice,
        payments: Array.isArray(invoice.payments) ? invoice.payments : [],
        notes: invoice.notes ?? "",
        dueDate: invoice.dueDate ?? null,
      })),
      nextSequence: Number.isInteger(parsed.nextSequence) ? parsed.nextSequence : invoices.length + 1,
    };
  } catch {
    return null;
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DeskState>({
    settings: emptySettings,
    invoices: [],
    nextSequence: 1,
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function load() {
      const stored = readState(localStorage.getItem(STORAGE_KEY));
      let invoices = stored?.invoices ?? [];
      let nextSequence = stored?.nextSequence ?? invoices.length + 1;
      let settings = stored?.settings ?? emptySettings;
      try {
        const settingsResponse = await fetch("/api/settings");
        if (settingsResponse.ok) {
          const profile = (await settingsResponse.json()) as DeskSettings;
          if (profile && typeof profile.defaultCurrency === "string") settings = { ...emptySettings, ...profile };
        }
      } catch {
        // Keep the studio details already stored in this browser.
      }
      try {
        const response = await fetch("/api/invoices");
        if (response.ok) {
          const body = (await response.json()) as { invoices?: SessionInvoice[] };
          const remote = Array.isArray(body.invoices) ? body.invoices : [];
          const remoteIds = new Set(remote.map((invoice) => invoice.id));
          const remoteNumbers = new Set(remote.map((invoice) => invoice.number));
          const localOnly = invoices.filter(
            (invoice) => !remoteIds.has(invoice.id) && !remoteNumbers.has(invoice.number),
          );
          invoices = [...remote, ...localOnly];
          const highest = remote.reduce((max, invoice) => {
            const match = /^INV-(\d+)$/.exec(invoice.number);
            return match ? Math.max(max, Number(match[1])) : max;
          }, 0);
          nextSequence = Math.max(nextSequence, highest + 1);
        }
      } catch {
        // Keep the copy already stored in this browser.
      }
      if (ignore) return;
      setState({ settings, invoices, nextSequence });
      setReady(true);
    }
    void load();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [ready, state]);

  const value = useMemo<WorkspaceValue>(() => {
    const replace = (invoice: SessionInvoice) => {
      setState((current) => ({
        ...current,
        invoices: current.invoices.map((item) => (item.id === invoice.id ? invoice : item)),
      }));
    };

    return {
      ready,
      settings: state.settings,
      invoices: state.invoices,
      saveSettings(settings) {
        setState((current) => ({ ...current, settings: { ...settings, needsOnboarding: false } }));
      },
      syncPayment(number, amountMinor) {
        setState((current) => ({
          ...current,
          invoices: current.invoices.map((invoice) => {
            if (invoice.number !== number) return invoice;
            const amountPaidMinor = invoice.amountPaidMinor + amountMinor;
            const status = amountPaidMinor >= invoice.totalMinor ? "paid" : "partially_paid";
            return {
              ...invoice,
              amountPaidMinor,
              status,
              payments: [
                ...invoice.payments,
                { id: crypto.randomUUID(), amountMinor, paidOn: todayIso() },
              ],
            };
          }),
        }));
      },
      issueInvoice(draft, notes, saved) {
        const issuedOn = todayIso();
        const totalMinor = lineTotal(draft.quantity, draft.unitPriceMinor);
        const created: SessionInvoice = {
          id: saved?.id ?? crypto.randomUUID(),
          number: saved?.number ?? formatInvoiceNumber(state.nextSequence),
          clientName: draft.clientName,
          description: draft.description,
          currency: draft.currency,
          quantity: draft.quantity,
          unitPriceMinor: draft.unitPriceMinor,
          totalMinor,
          amountPaidMinor: 0,
          status: "sent",
          issuedOn,
          dueDate: draft.dueInDays ? addIsoDays(issuedOn, draft.dueInDays) : null,
          notes,
          payments: [],
        };
        setState((current) => {
          if (current.invoices.some((item) => item.id === created.id)) return current;
          return {
            ...current,
            nextSequence: Math.max(current.nextSequence + 1, state.nextSequence + 1),
            invoices: [created, ...current.invoices],
          };
        });
        return created;
      },
      recordPayment(payment) {
        const matches = state.invoices.filter(
          (invoice) =>
            isOpen(invoice) && invoice.clientName.toLowerCase() === payment.clientName.toLowerCase(),
        );
        const invoice = [...matches].sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"))[0];
        if (!invoice) {
          return { ok: false, message: `No open invoice for ${payment.clientName}.` };
        }
        const balance = openBalance(invoice);
        let amount = balance;
        if (payment.portion === "half") {
          amount = Math.min(balance, Math.floor(invoice.totalMinor / 2));
        } else if (payment.portion === "amount") {
          if (payment.currency && payment.currency !== invoice.currency) {
            return {
              ok: false,
              message: `${invoice.number} is in ${invoice.currency}, not ${payment.currency}.`,
            };
          }
          amount = payment.amountMinor ?? 0;
          if (amount > balance) {
            return {
              ok: false,
              message: `${invoice.clientName} has ${formatMinorUnits(balance, invoice.currency)} open.`,
            };
          }
        }
        if (amount <= 0) {
          return { ok: false, message: `${invoice.number} is already paid.` };
        }
        const next = withPayment(invoice, amount, todayIso());
        replace(next);
        return { ok: true, invoice: next };
      },
      recordAmount(id, amountMinor) {
        const invoice = state.invoices.find((item) => item.id === id);
        if (!invoice || !isOpen(invoice)) {
          return { ok: false, message: "That invoice is not open." };
        }
        const balance = openBalance(invoice);
        if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
          return { ok: false, message: "Enter a payment greater than zero." };
        }
        if (amountMinor > balance) {
          return {
            ok: false,
            message: `The open balance is ${formatMinorUnits(balance, invoice.currency)}.`,
          };
        }
        const next = withPayment(invoice, amountMinor, todayIso());
        replace(next);
        return { ok: true, invoice: next };
      },
    };
  }, [ready, state]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return value;
}
