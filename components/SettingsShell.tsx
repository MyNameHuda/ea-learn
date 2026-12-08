import Link from "next/link";
import { IconArrowLeft } from "@/components/Icon";

/**
 * Shared chrome for the /profile/* sub-pages (Notifikasi, Akun, Privasi).
 * Uses the v6 sticky toolbar header and centered card canvas.
 */
export function SettingsShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg)",
      }}
    >
      <header className="editor-toolbar">
        <Link
          href="/profile"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 700,
            fontSize: 14,
            color: "var(--text)",
            padding: "8px 10px",
            borderRadius: 10,
          }}
          aria-label="Kembali ke profil"
        >
          <IconArrowLeft size={18} />
          <span>Profil</span>
        </Link>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 16,
            fontWeight: 700,
            color: "var(--text)",
            margin: 0,
            textAlign: "center",
            flex: 1,
          }}
        >
          {title}
        </h1>
        <div style={{ width: 72 }} />
      </header>

      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 680,
          margin: "0 auto",
          padding: "24px 16px 48px",
        }}
      >
        {subtitle && (
          <p
            style={{
              marginBottom: 20,
              fontSize: 14,
              lineHeight: 1.6,
              color: "var(--text-soft)",
            }}
          >
            {subtitle}
          </p>
        )}
        {children}
      </main>
    </div>
  );
}

/** One labelled on/off row. */
export function ToggleRow({
  title,
  desc,
  checked,
  onChange,
  disabled,
  comingSoon = false,
  highlightActive = false,
}: {
  title: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  comingSoon?: boolean;
  highlightActive?: boolean;
}) {
  const isDisabled = Boolean(disabled || comingSoon);
  const isActive = !comingSoon && checked;
  return (
    <label
      style={{
        padding: "16px 18px",
        display: "flex",
        alignItems: "center",
        gap: 14,
        cursor: isDisabled ? "not-allowed" : "pointer",
        opacity: isDisabled ? 0.65 : 1,
        background:
          highlightActive && isActive ? "var(--success-soft)" : "transparent",
        transition: "background-color 0.2s ease",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: 14,
            color: "var(--text)",
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <span>{title}</span>
          {comingSoon && (
            <span
              className="t-tag accent"
              style={{ fontSize: 10, fontWeight: 700 }}
            >
              Segera hadir
            </span>
          )}
          {!comingSoon && highlightActive && (
            <span
              className={`t-tag ${isActive ? "success" : ""}`}
              style={{
                fontSize: 10,
                fontWeight: 700,
                background: isActive ? "#ffffff" : "var(--bg-soft)",
                color: isActive ? "var(--success-ink)" : "var(--text-muted)",
              }}
            >
              {isActive ? "Aktif" : "Nonaktif"}
            </span>
          )}
        </div>
        <div
          style={{
            fontSize: 13,
            marginTop: 4,
            lineHeight: 1.5,
            color: "var(--text-soft)",
          }}
        >
          {desc}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={isActive}
        aria-label={comingSoon ? `${title} (segera hadir)` : title}
        disabled={isDisabled}
        onClick={() => {
          if (!isDisabled) onChange(!checked);
        }}
        style={{
          width: 52,
          height: 30,
          borderRadius: 999,
          flexShrink: 0,
          position: "relative",
          border: "none",
          background: isActive ? "var(--success)" : "var(--border)",
          transition: "background-color 0.2s ease",
          cursor: isDisabled ? "not-allowed" : "pointer",
          padding: 0,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 3,
            left: isActive ? 25 : 3,
            width: 24,
            height: 24,
            borderRadius: "50%",
            background: "#fff",
            boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
            transition: "left 0.2s ease",
          }}
        />
      </button>
    </label>
  );
}

/** Card that groups related toggles. */
export function SettingsCard({
  title,
  desc,
  activeBorder = false,
  children,
}: {
  title: string;
  desc?: string;
  activeBorder?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section style={{ marginBottom: 22 }}>
      {title && (
        <h3
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 14,
            fontWeight: 700,
            color: "var(--text)",
            marginBottom: 6,
          }}
        >
          {title}
        </h3>
      )}
      {desc && (
        <p
          style={{
            fontSize: 13,
            marginBottom: 12,
            lineHeight: 1.6,
            color: "var(--text-soft)",
          }}
        >
          {desc}
        </p>
      )}
      <div
        style={{
          background: "var(--card)",
          border: activeBorder
            ? "1.5px solid var(--success)"
            : "1px solid var(--border-soft)",
          borderRadius: 16,
          overflow: "hidden",
          boxShadow: "var(--shadow-sm)",
          transition: "border-color 0.2s ease",
        }}
      >
        {children}
      </div>
    </section>
  );
}
