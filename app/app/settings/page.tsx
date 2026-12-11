import { SettingsForm } from "@/components/settings-form";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const params = await searchParams;
  return <SettingsForm welcome={params.welcome === "1"} />;
}
