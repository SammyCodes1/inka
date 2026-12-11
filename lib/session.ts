import { auth } from "@/auth";

export async function requireUserId(): Promise<string | null> {
  const session = await auth();
  const id = session?.user?.id;
  return id ?? null;
}
