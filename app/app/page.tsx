import { CommandBox } from "@/components/command-box";
import { DashboardCards } from "@/components/dashboard-cards";
import { DraftCard } from "@/components/draft-card";
import { ReminderList } from "@/components/reminder-list";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <DashboardCards />
      <CommandBox />
      <DraftCard draft={null} />
      <ReminderList />
    </main>
  );
}
