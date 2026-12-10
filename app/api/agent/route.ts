import { auth } from "@/auth";

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }
  // TODO: pass the command to handleCommand and return a draft. Never send a message.
  return Response.json({ error: "Not implemented" }, { status: 501 });
}
