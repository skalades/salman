import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getAdminSession,
  requireAdminSession,
  setSessionCookie,
} from "@/lib/auth";
import { getDb, hashPassword, verifyPassword } from "@/lib/db";
import { passwordChangeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      username: session.username,
      mustChangePassword: session.mustChangePassword,
    },
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminSession({ allowPendingPasswordChange: true });
  if (auth.response) {
    return auth.response;
  }
  const { session } = auth;

  try {
    const body = await request.json();
    const parsed = passwordChangeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Kata sandi tidak valid." },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = db
      .prepare("SELECT password_hash FROM admin_users WHERE id = ?")
      .get(session.uid) as { password_hash: string } | undefined;

    if (!user || !verifyPassword(parsed.data.currentPassword, user.password_hash)) {
      return NextResponse.json({ error: "Kata sandi saat ini tidak cocok." }, { status: 400 });
    }

    const newSecret = randomBytes(32).toString("hex");
    db.prepare(
      "UPDATE admin_users SET password_hash = ?, session_secret = ?, must_change_password = 0, updated_at = datetime('now') WHERE id = ?"
    ).run(hashPassword(parsed.data.newPassword), newSecret, session.uid);

    const freshToken = createSessionToken(session.uid, session.username);
    const response = NextResponse.json({
      message: "Kata sandi panitia berhasil diperbarui.",
    });
    setSessionCookie(response, freshToken);
    return response;
  } catch (error) {
    console.error("Password update failed:", error);
    return NextResponse.json({ error: "Gagal memperbarui kata sandi." }, { status: 500 });
  }
}
