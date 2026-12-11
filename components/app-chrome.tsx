"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { signOutAction } from "@/app/sign-out-action";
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

export function AppChrome({
  children,
  userName,
  userImage,
}: {
  children: ReactNode;
  userName: string;
  userImage: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings, ready } = useWorkspace();
  const businessName = ready && settings.businessName ? settings.businessName : "Inka";
  const initial = (userName.trim()[0] ?? "I").toUpperCase();

  useEffect(() => {
    if (!ready || !settings.needsOnboarding) return;
    if (pathname.startsWith("/app/settings")) return;
    router.replace("/app/settings?welcome=1");
  }, [pathname, ready, router, settings.needsOnboarding]);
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
        <div className="account-bar">
          <ReminderBell />
          <span className="account-chip">
            {userImage ? (
              // Google hosts the avatar. The alt text is the name beside it.
              <Image className="avatar" src={userImage} alt="" width={32} height={32} />
            ) : (
              <span className="avatar" aria-hidden="true">
                {initial}
              </span>
            )}
            <span className="side-label">{userName}</span>
          </span>
          <form action={signOutAction}>
            <button className="btn btn-ghost" type="submit">
              Sign out
            </button>
          </form>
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
