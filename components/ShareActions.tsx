"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  IconCheck,
  IconCopy,
  IconMail,
  IconMessageCircle,
  IconSend,
  IconShare,
} from "@/components/Icon";

type Props = {
  shareUrl: string;
  title: string;
};

const MESSAGE = (title: string) =>
  `Hai! Aku baru buat kuis "${title}". Coba kerjakan ya, lewat link ini:`;

export default function ShareActions({ shareUrl, title }: Props) {
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setCopied(false);
      setNotice(null);
    }, 2400);
  }, []);

  const legacyCopy = useCallback((text: string) => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }, []);

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      flash("Link tersalin");
      return;
    } catch {
      // fall through
    }
    if (legacyCopy(shareUrl)) {
      setCopied(true);
      flash("Link tersalin");
      return;
    }
    setCopied(false);
    flash("Browser menolak copy otomatis, blok link di bawah lalu salin manual.");
  }, [shareUrl, flash, legacyCopy]);

  const nativeShare = useCallback(async () => {
    const nav = navigator as Navigator & {
      share?: (data: { title: string; text: string; url: string }) => Promise<void>;
    };
    if (!nav.share) {
      await copyLink();
      return;
    }
    try {
      await nav.share({ title, text: title, url: shareUrl });
    } catch {
      // dismissed
    }
  }, [title, shareUrl, copyLink]);

  const message = `${MESSAGE(title)} ${shareUrl}`;

  const channels = [
    {
      name: "WhatsApp",
      desc: "Kirim ke chat anak / grup keluarga",
      icon: IconMessageCircle,
      bg: "var(--success-soft)",
      border: "var(--success-border)",
      fg: "var(--success-ink)",
      href: `https://wa.me/?text=${encodeURIComponent(message)}`,
      external: true,
    },
    {
      name: "Telegram",
      desc: "Bagikan cepat dengan pesan otomatis",
      icon: IconSend,
      bg: "var(--info-soft)",
      border: "var(--info-border)",
      fg: "var(--info-ink)",
      href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`,
      external: true,
    },
    {
      name: "Email",
      desc: "Kirim ke email perangkat belajar",
      icon: IconMail,
      bg: "var(--primary-soft)",
      border: "#c7d8f4",
      fg: "var(--primary-ink)",
      href: `mailto:?subject=${encodeURIComponent(`Kuis latihan: ${title}`)}&body=${encodeURIComponent(message)}`,
      external: false,
    },
    {
      name: "SMS / Pesan",
      desc: "Cocok untuk HP tanpa chat app",
      icon: IconShare,
      bg: "var(--bg)",
      border: "var(--border)",
      fg: "var(--text)",
      href: `sms:?&body=${encodeURIComponent(`${title}: ${shareUrl}`)}`,
      external: false,
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Link Copy Card */}
      <div
        className="card"
        style={{
          padding: 24,
          borderRadius: 20,
          border: "1px solid var(--border-soft)",
          boxShadow: "none",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div>
          <h2 className="h-title" style={{ fontSize: 20, marginBottom: 4 }}>
            Tautan Kuis Siap Dibagikan
          </h2>
          <p className="t-muted" style={{ margin: 0, fontSize: 14 }}>
            Anak cukup klik tautan ini, isi nama panggilan, lalu langsung mengerjakan
            tanpa perlu daftar akun.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div
            style={{
              flex: 1,
              minWidth: 220,
              minHeight: 46,
              padding: "10px 14px",
              borderRadius: 12,
              background: "var(--bg)",
              border: "1.5px solid var(--border)",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 13,
              fontWeight: 600,
              color: "var(--text)",
              display: "flex",
              alignItems: "center",
              wordBreak: "break-all",
              userSelect: "all",
            }}
          >
            {shareUrl}
          </div>

          <button
            type="button"
            onClick={copyLink}
            aria-live="polite"
            className="btn"
            style={{
              width: "auto",
              minWidth: 132,
              minHeight: 46,
              padding: "10px 18px",
              background: copied ? "var(--success)" : "var(--primary)",
              color: "#ffffff",
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
            {copied ? "Tersalin" : "Salin Link"}
          </button>
        </div>

        {notice && !copied && (
          <p role="status" className="t-soft" style={{ margin: 0 }}>
            {notice}
          </p>
        )}

        <div>
          <button
            type="button"
            onClick={nativeShare}
            className="btn btn-accent btn-sm"
            style={{ width: "auto", minHeight: 40, padding: "8px 16px" }}
          >
            <IconShare size={15} />
            Bagikan lewat Menu Perangkat
          </button>
        </div>
      </div>

      {/* 2x2 Channel Tiles */}
      <div
        className="card"
        style={{
          padding: 24,
          borderRadius: 20,
          border: "1px solid var(--border-soft)",
          boxShadow: "none",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: "var(--text)" }}>
          Kirim Cepat Lewat Aplikasi Pesan
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 12,
          }}
        >
          {channels.map((c) => (
            <a
              key={c.name}
              href={c.href}
              {...(c.external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              style={{
                padding: 16,
                borderRadius: 14,
                background: c.bg,
                border: `1px solid ${c.border}`,
                display: "flex",
                flexDirection: "column",
                gap: 4,
                textDecoration: "none",
                transition: "opacity 0.15s ease",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  color: c.fg,
                }}
              >
                <c.icon size={16} />
                {c.name}
              </span>
              <span style={{ fontSize: 12, color: "var(--text-soft)" }}>{c.desc}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
