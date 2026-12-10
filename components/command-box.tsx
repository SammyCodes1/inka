"use client";

import { useState } from "react";

export function CommandBox() {
  const [command, setCommand] = useState("");
  const [note, setNote] = useState("");

  return (
    <form
      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        if (!command.trim()) {
          setNote("Type an invoice in plain language.");
          return;
        }
        // TODO: POST the command to /api/agent and show the draft card.
        setNote("The draft agent is not connected yet.");
      }}
    >
      <label htmlFor="command" className="text-sm font-semibold text-stone-800">
        Ask Inka
      </label>
      <textarea
        id="command"
        name="command"
        value={command}
        onChange={(event) => setCommand(event.target.value)}
        rows={3}
        placeholder="Invoice Tunde $500 for logo design, due in 7 days"
        className="mt-2 w-full resize-y rounded-xl border border-stone-200 px-3 py-2 text-base text-stone-900 outline-none focus:border-accent"
      />
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white"
        >
          Draft invoice
        </button>
        {note ? <p className="text-sm text-stone-600">{note}</p> : null}
      </div>
    </form>
  );
}
