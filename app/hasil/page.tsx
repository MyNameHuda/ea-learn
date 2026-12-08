import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import {
  listQuizResultsRollup,
  listParentAnalyticsAttempts,
  getParentSidebarSummary,
} from "@/lib/queries/data";
import { ParentAppShell } from "@/components/ParentAppShell";
import { HasilClient } from "@/components/HasilClient";

export const metadata: Metadata = {
  title: "Hasil & Analitik",
};

export default async function HasilPage({
  searchParams,
}: {
  searchParams: Promise<{ anak?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [{ anak }, rollups, attempts, summary] = await Promise.all([
    searchParams,
    listQuizResultsRollup(session.user.id),
    listParentAnalyticsAttempts(session.user.id),
    getParentSidebarSummary(session.user.id),
  ]);

  return (
    <ParentAppShell
      userName={session.user.name || "Orang Tua"}
      userEmail={session.user.email || ""}
      pendingEssayCount={summary.pendingEssayCount}
      childrenProgress={summary.childrenProgress}
      mobileTitle="Hasil & Analitik"
    >
      <HasilClient rollups={rollups} attempts={attempts} initialChild={anak} />
    </ParentAppShell>
  );
}
