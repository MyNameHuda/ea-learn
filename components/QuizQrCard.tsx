"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { IconDownload, IconPrinter } from "@/components/Icon";

export function QuizQrCard({
  shareUrl,
  title,
  subject,
  ageRange,
  questionCount,
}: {
  shareUrl: string;
  title: string;
  subject: string | null;
  ageRange: string;
  questionCount: number;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 560,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#141F33",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  function downloadQrPoster() {
    if (!dataUrl) return;
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // White card background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Navy header
    ctx.fillStyle = "#1B3663";
    ctx.fillRect(0, 0, canvas.width, 168);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 34px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("EaLearn · Kartu Kuis Anak", 360, 78);

    ctx.fillStyle = "#C7D8F4";
    ctx.font = "22px sans-serif";
    ctx.fillText("Scan dari kamera HP atau tablet untuk mulai", 360, 124);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 140, 212, 440, 440);

      ctx.fillStyle = "#141F33";
      ctx.font = "bold 28px sans-serif";
      const safeTitle = title.length > 34 ? `${title.slice(0, 33)}…` : title;
      ctx.fillText(safeTitle, 360, 720);

      ctx.fillStyle = "#4A5872";
      ctx.font = "21px sans-serif";
      ctx.fillText(
        `${questionCount} Soal · ${subject || "Umum"} · ${ageRange}`,
        360,
        764,
      );

      ctx.fillStyle = "#2558B0";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText("Tanpa login anak · Langsung kerjakan", 360, 820);

      const link = document.createElement("a");
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40);
      link.download = `qr-ealearn-${slug || "kuis"}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = dataUrl;
  }

  return (
    <div
      className="card print-qr-card"
      style={{
        padding: 0,
        borderRadius: 20,
        border: "1px solid var(--border-soft)",
        overflow: "hidden",
        boxShadow: "none",
      }}
    >
      <div
        style={{
          background: "var(--brand-navy)",
          color: "#ffffff",
          padding: "20px 24px",
        }}
      >
        <div
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 16,
            fontWeight: 700,
            marginBottom: 4,
          }}
        >
          Kartu QR Kuis
        </div>
        <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>
          Scan langsung dari kamera HP atau tablet anak
        </div>
      </div>

      <div
        style={{
          padding: 24,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 224,
            height: 224,
            borderRadius: 16,
            border: "1.5px solid var(--border)",
            background: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 12,
          }}
        >
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt={`Kode QR untuk kuis ${title}`}
              style={{ width: "100%", height: "100%", display: "block" }}
            />
          ) : (
            <div className="skeleton" style={{ width: "100%", height: "100%" }} />
          )}
        </div>

        <div>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 16,
              fontWeight: 700,
              color: "var(--text)",
              marginBottom: 4,
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-soft)" }}>
            {questionCount} Soal · {subject || "Umum"} · {ageRange} · Tanpa login anak
          </div>
        </div>

        <div
          className="no-print"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
            width: "100%",
          }}
        >
          <button
            type="button"
            onClick={downloadQrPoster}
            disabled={!dataUrl}
            className="btn btn-primary btn-sm"
            style={{ width: "100%", minWidth: 0, minHeight: 42, fontSize: 13 }}
          >
            <IconDownload size={14} />
            Unduh PNG
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-sm"
            style={{
              width: "100%",
              minWidth: 0,
              minHeight: 42,
              background: "var(--bg-soft)",
              color: "var(--brand-navy)",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            <IconPrinter size={14} />
            Cetak Kartu
          </button>
        </div>
      </div>
    </div>
  );
}
