"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { CloseIcon, MenuIcon } from "@/components/icons";

const links = [
  { href: "/#desk", label: "Desk" },
  { href: "/#reminders", label: "Reminders" },
  { href: "/#invoice", label: "Invoice" },
];

export function SiteHeader() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="site-nav" data-scrolled={scrolled ? "true" : "false"}>
      <div className="site nav-inner">
        <Link href="/" className="wordmark">
          Inka
        </Link>
        <nav className="nav-links" aria-label="Page">
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="nav-actions">
          <Link href="/demo" className="nav-login">
            View demo
          </Link>
          <Link href="/login" className="nav-login">
            Log in
          </Link>
          <Button href="/login" size="xl">
            Get started
          </Button>
        </div>
        <button
          type="button"
          className="menu-button"
          aria-label="Open menu"
          onClick={() => dialogRef.current?.showModal()}
        >
          <MenuIcon />
        </button>
      </div>
      <dialog ref={dialogRef} className="nav-sheet">
        <form method="dialog" className="nav-sheet-top">
          <button type="submit" className="menu-button" aria-label="Close menu">
            <CloseIcon />
          </button>
        </form>
        <nav className="nav-sheet-links" aria-label="Page">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => dialogRef.current?.close()}>
              {link.label}
            </Link>
          ))}
          <Link href="/demo" onClick={() => dialogRef.current?.close()}>
            View demo
          </Link>
          <Link href="/login" onClick={() => dialogRef.current?.close()}>
            Log in
          </Link>
        </nav>
        <div className="nav-sheet-foot">
          <Button href="/login" size="xl" block>
            Get started
          </Button>
        </div>
      </dialog>
    </header>
  );
}
