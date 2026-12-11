"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BellIcon, ClientIcon, DeskIcon, InvoiceIcon, SettingsIcon } from "@/components/icons";
import { useWorkspace } from "@/components/workspace";

const links = [
  { href: "/app", label: "Desk", icon: DeskIcon },
  { href: "/app/invoices", label: "Invoices", icon: InvoiceIcon },
  { href: "/app/clients", label: "Clients", icon: ClientIcon },
  { href: "/app/settings", label: "Settings", icon: SettingsIcon },
];

function current(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { settings, ready } = useWorkspace();
  const businessName = ready ? settings.businessName : "Inka";
  return (
    <div className="app-shell">
      <aside className="app-side">
        <Link href="/app" className="wordmark" aria-label="Inka desk">
          Inka
        </Link>
        <nav className="side-nav" aria-label="Desk">
          {links.map((link) => {
            const Icon = link.icon;
            const active = current(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className="side-link"
                aria-current={active ? "page" : undefined}
                aria-label={link.label}
              >
                <Icon />
                <span className="side-label">{link.label}</span>
              </Link>
            );
          })}
        </nav>
        <p className="side-foot">
          {businessName}. Email is off.{" "}
          <Link href="/#reminders">Reminders stay in the app.</Link>
        </p>
      </aside>
      <div className="app-main">
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <ReminderBell />
        </div>
        {children}
      </div>
      <nav className="tabbar" aria-label="Desk">
        {links.map((link) => {
          const Icon = link.icon;
          const active = current(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
            >
              <Icon />
              {link.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function ReminderBell() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let ignore = false;
    async function load() {
      const response = await fetch("/api/reminders");
      if (!response.ok) return;
      const body = (await response.json()) as { unread?: number };
      if (!ignore) setCount(body.unread ?? 0);
    }
    void load();
    const onChange = () => void load();
    window.addEventListener("inka-reminders", onChange);
    return () => {
      ignore = true;
      window.removeEventListener("inka-reminders", onChange);
    };
  }, []);
  return (
    <Link
      href="/app#reminders"
      className="bell"
      aria-label={count > 0 ? `${count} reminders due` : "Reminders"}
    >
      <BellIcon />
      {count > 0 ? <span className="bell-count">{count}</span> : null}
    </Link>
  );
}
