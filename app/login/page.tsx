import { signIn } from "@/auth";
import { Button } from "@/components/button";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
        Inka
      </p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">
        Sign in
      </h1>
      <p className="mt-3 text-base leading-7 text-stone-600">
        Google is the only sign-in. Inka never sends email.
      </p>
      <form
        className="mt-8"
        action={async () => {
          "use server";
          await signIn("google", { redirectTo: "/app" });
        }}
      >
        <Button type="submit">Continue with Google</Button>
      </form>
    </main>
  );
}
