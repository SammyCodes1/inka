import { signIn } from "@/auth";
import { Button } from "@/components/button";
import { Frame } from "@/components/frame";
import { SiteHeader } from "@/components/site-header";

export default function LoginPage() {
  return (
    <>
      <Frame />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="site" style={{ minHeight: "calc(100svh - 96px)", display: "flex", alignItems: "center" }}>
        <section style={{ maxWidth: 480, paddingBlock: 64 }}>
          <h1 className="display two-tone">
            Sign in. <span>Google is the only door.</span>
          </h1>
          <p className="lede" style={{ marginTop: 20 }}>
            Inka never sends email. Reminders stay on your desk until you copy them.
          </p>
          <form
            style={{ marginTop: 32 }}
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/app" });
            }}
          >
            <Button type="submit" size="xl">
              Continue with Google
            </Button>
          </form>
          <p style={{ marginTop: 16 }}>
            <a className="more-link" href="/demo">
              View demo
            </a>
          </p>
        </section>
      </main>
    </>
  );
}
