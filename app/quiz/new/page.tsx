import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { IconArrowLeft } from "@/components/Icon";
import { NewQuizForm } from "@/components/NewQuizForm";

export const metadata: Metadata = {
  title: "Buat Kuis Baru",
};

export default async function NewQuizPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <header className="editor-toolbar">
        <Link
          href="/dashboard"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 14,
            fontWeight: 600,
            color: "var(--primary)",
          }}
        >
          <IconArrowLeft size={16} />
          Kembali
        </Link>
        <span
          style={{
            background: "var(--primary-soft)",
            color: "var(--primary)",
            padding: "4px 12px",
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          Langkah 1 dari 2
        </span>
      </header>

      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 640,
          margin: "0 auto",
          padding: "24px 16px 48px",
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <h1 className="h-title" style={{ marginBottom: 4 }}>
            Buat Kuis Baru
          </h1>
          <p className="t-muted" style={{ margin: 0, fontSize: 14 }}>
            Isi info dasar dulu, lalu tambah soal pilihan ganda atau essay di layar berikutnya.
          </p>
        </div>

        <NewQuizForm />

        <div style={{ textAlign: "center", marginTop: 12 }}>
          <Link href="/dashboard" className="btn btn-ghost btn-sm" style={{ width: "auto" }}>
            Batal
          </Link>
        </div>
      </main>
    </div>
  );
}
