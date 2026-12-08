import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import {
  listQuizzesWithStats,
  getParentSidebarSummary,
} from "@/lib/queries/data";
import { ParentAppShell } from "@/components/ParentAppShell";
import { DashboardClient } from "@/components/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [quizzes, summary] = await Promise.all([
    listQuizzesWithStats(session.user.id),
    getParentSidebarSummary(session.user.id),
  ]);

  const displayName = session.user.name ?? "";
  const email = session.user.email ?? "";
  const firstName =
    displayName.trim().split(/\s+/)[0] || email.split("@")[0] || "Orang Tua";

  return (
    <ParentAppShell
      userName={displayName || firstName}
      userEmail={email}
      pendingEssayCount={summary.pendingEssayCount}
      childrenProgress={summary.childrenProgress}
    >
      <DashboardClient
        firstName={firstName}
        quizzes={quizzes}
        summary={summary}
      />
    </ParentAppShell>
  );
}
