import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

const links = [
  { href: "/app", label: "Home" },
  { href: "/app/invoices", label: "Invoices" },
  { href: "/app/clients", label: "Clients" },
  { href: "/app/settings", label: "Settings" },
];

export default async function SignedInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[220px_1fr]">
      <aside className="hidden border-r border-stone-200 bg-white md:flex md:flex-col md:px-4 md:py-6">
        <Link href="/app" className="px-2 text-lg font-semibold">
          Inka
        </Link>
        <nav className="mt-8 flex flex-col gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-2 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="pb-20 md:pb-0">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-stone-200 bg-white md:hidden">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex min-h-14 items-center justify-center px-1 text-xs font-semibold text-stone-700"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
