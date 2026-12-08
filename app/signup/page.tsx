import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AuthScreen } from "@/components/AuthScreen";

export const metadata: Metadata = {
  title: "Daftar Akun",
};

export default async function SignupPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return <AuthScreen mode="signup" />;
}
