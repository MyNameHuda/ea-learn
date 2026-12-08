"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconChart,
  IconClipboard,
  IconHome,
  IconPlus,
  IconUser,
} from "@/components/Icon";

/**
 * Mobile bottom navigation bar (EaLearn v6):
 * 4 balanced destinations + centered Warm Amber "+" create button.
 * Hidden automatically on desktop (>=1024px) where ParentAppShell renders
 * the left navigation sidebar.
 */
export function BottomNav() {
  const pathname = usePathname() ?? "";

  const isHome = pathname === "/dashboard";
  const isHasil =
    pathname === "/hasil" ||
    (pathname.startsWith("/quiz/") && pathname.includes("/results"));
  const isQuizzes =
    pathname.startsWith("/quiz/") &&
    !pathname.includes("/results") &&
    pathname !== "/quiz/new";
  const isProfile = pathname.startsWith("/profile");

  return (
    <nav className="bottom-nav-v6" aria-label="Navigasi utama">
      <Link
        href="/dashboard"
        className={`bottom-nav-v6__item ${isHome ? "active" : ""}`}
        aria-current={isHome ? "page" : undefined}
      >
        <IconHome size={20} />
        <span>Beranda</span>
      </Link>

      <Link
        href="/hasil"
        className={`bottom-nav-v6__item ${isHasil ? "active" : ""}`}
        aria-current={isHasil ? "page" : undefined}
      >
        <IconChart size={20} />
        <span>Hasil</span>
      </Link>

      <Link
        href="/quiz/new"
        className="bottom-nav-v6__fab"
        aria-label="Buat kuis baru"
        title="Buat Kuis Baru"
      >
        <IconPlus size={22} />
      </Link>

      <Link
        href="/dashboard#daftar-kuis"
        className={`bottom-nav-v6__item ${isQuizzes ? "active" : ""}`}
      >
        <IconClipboard size={20} />
        <span>Kuis</span>
      </Link>

      <Link
        href="/profile"
        className={`bottom-nav-v6__item ${isProfile ? "active" : ""}`}
        aria-current={isProfile ? "page" : undefined}
      >
        <IconUser size={20} />
        <span>Profil</span>
      </Link>
    </nav>
  );
}
