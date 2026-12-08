// POST /api/account/delete: permanently delete the signed-in account and all owned data.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  deleteUser,
  getUserById,
  listUserQuestionImageUrls,
} from "@/lib/queries/data";
import { deleteCloudinaryImagesByUrls } from "@/lib/cloudinary";
import { hit, KEYS, LIMITS } from "@/lib/rate-limit";

const schema = z.object({
  currentPassword: z.string().min(1, "Masukkan password sekarang untuk konfirmasi"),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
    }

    // Reuse password budget to stop brute-forcing password via the delete endpoint.
    const budget = await hit(
      KEYS.passwordUser(session.user.id),
      LIMITS.password.perUser,
      LIMITS.password.windowMs,
    );
    if (!budget.ok) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(budget.retryAfter / 60)} menit.`,
        },
        { status: 429, headers: { "Retry-After": String(budget.retryAfter) } },
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Permintaan harus berupa JSON." },
        { status: 400 },
      );
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input tidak valid." },
        { status: 400 },
      );
    }

    const user = await getUserById(session.user.id);
    if (!user?.passwordHash) {
      return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
    }

    const ok = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: "Password salah. Penghapusan akun dibatalkan." },
        { status: 400 },
      );
    }

    const imageUrls = await listUserQuestionImageUrls(user.id);
    await deleteUser(user.id);
    await deleteCloudinaryImagesByUrls(imageUrls);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[account delete]", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
