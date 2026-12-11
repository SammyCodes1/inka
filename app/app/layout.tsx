import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppChrome } from "@/components/app-chrome";
import { WorkspaceProvider } from "@/components/workspace";

export const dynamic = "force-dynamic";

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
    <WorkspaceProvider>
      <AppChrome userName={session.user.name ?? session.user.email ?? "You"} userImage={session.user.image ?? null}>
        <main id="main" tabIndex={-1}>
          <p className="mobile-help">
            Email is off. <Link href="/app#reminders">Reminders stay in the app.</Link>
          </p>
          {children}
        </main>
      </AppChrome>
    </WorkspaceProvider>
  );
}
