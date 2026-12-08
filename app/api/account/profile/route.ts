// PATCH /api/account/profile: update the signed-in parent's display name.
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { updateUserDisplayName } from "@/lib/queries/data";

const schema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(60, "Nama maksimal 60 karakter"),
});

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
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
        { error: parsed.error.issues[0]?.message ?? "Nama tidak valid." },
        { status: 400 },
      );
    }

    await updateUserDisplayName(session.user.id, parsed.data.displayName);
    return NextResponse.json({ ok: true, displayName: parsed.data.displayName });
  } catch (e) {
    console.error("[account profile]", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
