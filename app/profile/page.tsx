import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import {
  getParentSidebarSummary,
  getUserById,
  getUserSettings,
  listQuizzesWithStats,
} from "@/lib/queries/data";
import { ParentAppShell } from "@/components/ParentAppShell";
import { LogoutButton } from "@/components/LogoutButton";
import {
  IconArrowRight,
  IconBell,
  IconHelpCircle,
  IconShield,
  IconUser,
  type IconComponent,
} from "@/components/Icon";

export const metadata = {
  title: "Profil & Pengaturan",
};

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [user, settings, quizzes, summary] = await Promise.all([
    getUserById(session.user.id),
    getUserSettings(session.user.id),
    listQuizzesWithStats(session.user.id),
    getParentSidebarSummary(session.user.id),
  ]);

  const displayName = user?.displayName || session.user.name || "Orang Tua";
  const email = user?.email || session.user.email || "";
  const totalAttempts = quizzes.reduce((s, q) => s + q.attemptCount, 0);
  const joined = user?.createdAt ? new Date(user.createdAt) : null;
  const joinedLabel =
    joined && !Number.isNaN(joined.getTime())
      ? joined.toLocaleDateString("id-ID", { month: "short", year: "numeric" })
      : null;

  const initials = (() => {
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return displayName.slice(0, 2).toUpperCase() || "OT";
  })();

  const menuItems: {
    icon: IconComponent;
    title: string;
    desc: string;
    descTone?: string;
    href: string;
  }[] = [
    {
      icon: IconUser,
      title: "Akun & Keamanan",
      desc: "Edit nama tampilan, ubah password, hapus akun",
      href: "/profile/akun",
    },
    {
      icon: IconShield,
      title: "Privasi & Data",
      desc: settings.anonymousShare
        ? "Berbagi anonim aktif · Preferensi data"
        : "Atur mode berbagi anonim & kebijakan data",
      descTone: settings.anonymousShare ? "var(--success-ink)" : undefined,
      href: "/profile/privasi",
    },
    {
      icon: IconBell,
      title: "Notifikasi Orang Tua",
      desc: "Status kanal notifikasi (segera hadir)",
      href: "/profile/notifikasi",
    },
    {
      icon: IconHelpCircle,
      title: "Bantuan & Panduan Orang Tua",
      desc: "FAQ, tips membuat soal, & kontak dukungan",
      href: "/profile/bantuan",
    },
    {
      icon: IconShield,
      title: "Tentang & Kebijakan Legal",
      desc: "Cara kerja EaLearn, /privasi & /syarat",
      href: "/profile/tentang",
    },
  ];

  return (
    <ParentAppShell
      userName={displayName}
      userEmail={email}
      pendingEssayCount={summary.pendingEssayCount}
      childrenProgress={summary.childrenProgress}
      mobileTitle="Profil & Pengaturan"
    >
      <div style={{ maxWidth: 680, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
        <h1 className="h-title" style={{ margin: 0 }}>
          Profil &amp; Pengaturan
        </h1>

        {/* Deep Navy Profile Card */}
        <section
          style={{
            background: "var(--brand-navy)",
            color: "#ffffff",
            borderRadius: 20,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 999,
                background: "var(--accent)",
                color: "var(--brand-navy)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--font-display)",
                fontSize: 22,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 22,
                  fontWeight: 700,
                  margin: "0 0 2px",
                }}
              >
                {displayName}
              </h2>
              <div style={{ fontSize: 13, color: "var(--sky-muted)", wordBreak: "break-all" }}>
                {email}
                {joinedLabel ? ` · Aktif sejak ${joinedLabel}` : ""}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>
                {quizzes.length}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>Kuis Dibuat</div>
            </div>
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "#6ee7b7" }}>
                {totalAttempts}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>Pengerjaan Anak</div>
            </div>
          </div>
        </section>

        {/* Grouped Menu Card */}
        <section
          className="card"
          style={{
            padding: 0,
            borderRadius: 20,
            border: "1px solid var(--border-soft)",
            boxShadow: "none",
            overflow: "hidden",
          }}
        >
          {menuItems.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                padding: 16,
                display: "flex",
                alignItems: "center",
                gap: 14,
                borderBottom:
                  i < menuItems.length - 1
                    ? "1px solid var(--border-soft)"
                    : "none",
              }}
            >
              <span
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: "var(--primary-soft)",
                  color: "var(--primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <item.icon size={18} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>
                  {item.title}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: item.descTone ?? "var(--text-muted)",
                    fontWeight: item.descTone ? 600 : 400,
                    marginTop: 2,
                  }}
                >
                  {item.desc}
                </div>
              </div>
              <span style={{ color: "var(--primary)", flexShrink: 0 }}>
                <IconArrowRight size={16} />
              </span>
            </Link>
          ))}
        </section>

        {/* Legal quick links + Logout */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 20, fontSize: 12 }}>
            <Link href="/privasi" className="text-link">
              Kebijakan Privasi
            </Link>
            <Link href="/syarat" className="text-link">
              Syarat &amp; Ketentuan
            </Link>
          </div>
          <LogoutButton />
        </div>
      </div>
    </ParentAppShell>
  );
}
