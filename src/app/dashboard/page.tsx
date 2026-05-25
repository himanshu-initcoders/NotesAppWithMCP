import { auth } from "@/lib/auth";
import { getNotesByUser, getNoteStats } from "@/lib/db/queries";
import NotesGrid from "@/components/notes/NotesGrid";
import DashboardHeader from "@/components/layout/DashboardHeader";
import StatsBar from "@/components/layout/StatsBar";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user.id;

  const [notes, stats] = await Promise.all([
    getNotesByUser(userId),
    getNoteStats(userId),
  ]);

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto">
      <DashboardHeader userName={session!.user.name ?? "Friend"} />
      <StatsBar stats={stats} />
      <NotesGrid initialNotes={notes} />
    </div>
  );
}
