"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/LogoMark";
import { BottomNav } from "@/components/BottomNav";
import {
  IconChart,
  IconHelpCircle,
  IconHome,
  IconPlus,
  IconUser,
} from "@/components/Icon";

export type ChildProgressChip = {
  name: string;
  avgPct: number | null;
  attemptCount: number;
};

type ParentAppShellProps = {
  userName: string;
  userEmail: string;
  pendingEssayCount?: number;
  childrenProgress?: ChildProgressChip[];
  mobileTitle?: string;
  mobileRight?: React.ReactNode;
  children: React.ReactNode;
};

function initialsOf(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (email.slice(0, 2) || "OT").toUpperCase();
}

export function ParentAppShell({
  userName,
  userEmail,
  pendingEssayCount = 0,
  childrenProgress = [],
  mobileTitle,
  mobileRight,
  children,
}: ParentAppShellProps) {
  const pathname = usePathname() ?? "";
  const initials = initialsOf(userName, userEmail);

  const isDashboard = pathname === "/dashboard";
  const isHasil =
    pathname === "/hasil" ||
    (pathname.startsWith("/quiz/") && pathname.includes("/results"));
  const isProfile =
    pathname === "/profile" ||
    pathname.startsWith("/profile/akun") ||
    pathname.startsWith("/profile/notifikasi") ||
    pathname.startsWith("/profile/privasi") ||
    pathname.startsWith("/profile/tentang");
  const isHelp = pathname.startsWith("/profile/bantuan");

  return (
    <div className="app-shell">
      {/* Desktop Left Sidebar (>=1024px) */}
      <aside className="app-sidebar" aria-label="Menu utama desktop">
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <Link href="/dashboard" className="brand-logo" style={{ color: "var(--brand-navy)" }}>
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "var(--primary-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 4,
              }}
            >
              <LogoMark size={30} />
            </span>
            <span style={{ fontSize: 20, fontWeight: 700 }}>EaLearn</span>
          </Link>

          <Link
            href="/quiz/new"
            className="btn btn-primary"
            style={{ width: "100%", minHeight: 44, padding: "10px 16px", fontSize: 14, borderRadius: 12 }}
          >
            <IconPlus size={16} />
            Buat Kuis Baru
          </Link>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "var(--text-muted)",
                letterSpacing: "0.06em",
                padding: "0 12px 4px",
              }}
            >
              MENU UTAMA
            </div>
            <Link
              href="/dashboard"
              className={`sidebar-nav-link ${isDashboard ? "active" : ""}`}
              aria-current={isDashboard ? "page" : undefined}
            >
              <IconHome size={18} />
              <span>Beranda</span>
            </Link>
            <Link
              href="/hasil"
              className={`sidebar-nav-link ${isHasil ? "active" : ""}`}
              aria-current={isHasil ? "page" : undefined}
              style={{ justifyContent: "space-between" }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
                <IconChart size={18} />
                <span>Hasil &amp; Analitik</span>
              </span>
              {pendingEssayCount > 0 && (
                <span
                  style={{
                    background: "var(--accent)",
                    color: "var(--accent-on-solid)",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 999,
                  }}
                >
                  {pendingEssayCount}
                </span>
              )}
            </Link>
            <Link
              href="/profile"
              className={`sidebar-nav-link ${isProfile ? "active" : ""}`}
              aria-current={isProfile ? "page" : undefined}
            >
              <IconUser size={18} />
              <span>Profil &amp; Pengaturan</span>
            </Link>
            <Link
              href="/profile/bantuan"
              className={`sidebar-nav-link ${isHelp ? "active" : ""}`}
              aria-current={isHelp ? "page" : undefined}
            >
              <IconHelpCircle size={18} />
              <span>Bantuan &amp; FAQ</span>
            </Link>
          </div>

          {childrenProgress.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--text-muted)",
                  letterSpacing: "0.06em",
                  padding: "0 12px 2px",
                }}
              >
                PROGRES ANAK
              </div>
              {childrenProgress.slice(0, 3).map((kid, idx) => {
                const bg = idx % 2 === 0 ? "var(--primary-soft)" : "var(--accent-soft)";
                const fg = idx % 2 === 0 ? "var(--primary)" : "var(--accent-ink)";
                return (
                  <Link
                    key={kid.name}
                    href={`/hasil?anak=${encodeURIComponent(kid.name)}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: "var(--bg)",
                      transition: "background-color 0.15s ease",
                    }}
                  >
                    <span
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 999,
                        background: bg,
                        color: fg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {kid.name.charAt(0).toUpperCase()}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span
                        style={{
                          display: "block",
                          fontSize: 13,
                          fontWeight: 700,
                          color: "var(--text)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {kid.name}
                      </span>
                      <span
                        style={{
                          display: "block",
                          fontSize: 11,
                          fontWeight: 600,
                          color:
                            kid.avgPct !== null && kid.avgPct >= 70
                              ? "var(--success-ink)"
                              : "var(--text-muted)",
                        }}
                      >
                        {kid.avgPct !== null
                          ? `Rata-rata ${kid.avgPct}%`
                          : `${kid.attemptCount} pengerjaan`}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <Link
          href="/profile"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: 12,
            borderRadius: 14,
            background: "var(--bg)",
            border: "1px solid var(--border-soft)",
            marginTop: 20,
          }}
        >
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 999,
              background: "var(--brand-navy)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {initials}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span
              style={{
                display: "block",
                fontSize: 13,
                fontWeight: 700,
                color: "var(--text)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {userName || "Orang Tua"}
            </span>
            <span
              style={{
                display: "block",
                fontSize: 11,
                color: "var(--text-muted)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {userEmail}
            </span>
          </span>
        </Link>
      </aside>

      {/* Mobile Top Bar (<1024px) */}
      <header className="app-mobile-bar">
        <Link href="/dashboard" className="brand-logo" style={{ color: "var(--brand-navy)", fontSize: 18 }}>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "var(--primary-soft)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 3,
            }}
          >
            <LogoMark size={26} />
          </span>
          <span>{mobileTitle ?? "EaLearn"}</span>
        </Link>
        {mobileRight ?? (
          <Link
            href="/profile"
            aria-label="Profil saya"
            style={{
              width: 36,
              height: 36,
              borderRadius: 999,
              background: "var(--brand-navy)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {initials}
          </Link>
        )}
      </header>

      <main className="app-main animate-fade-in">{children}</main>

      <BottomNav />
    </div>
  );
}
