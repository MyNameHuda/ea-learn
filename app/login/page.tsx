import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AuthScreen } from "@/components/AuthScreen";

export const metadata: Metadata = {
  title: "Masuk",
};

/**
 * Server component, deliberately thin.
 *
 * It exists as a server component so `searchParams` can be read here and handed
 * down as a plain prop. Reading it inside the client component with
 * `useSearchParams()` would force the page to opt out of static rendering (or
 * wrap the whole tree in Suspense) just to pre-fill one field.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    email?: string;
    passwordChanged?: string;
    accountDeleted?: string;
  }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const { email, passwordChanged, accountDeleted } = await searchParams;
  const notice =
    passwordChanged === "1"
      ? "Password berhasil diubah. Silakan masuk kembali dengan password baru."
      : accountDeleted === "1"
        ? "Akun dan seluruh data berhasil dihapus permanen."
        : null;

  return <AuthScreen mode="login" initialEmail={email ?? ""} notice={notice} />;
}
