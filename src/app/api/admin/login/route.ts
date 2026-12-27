import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { getDb, verifyPassword } from "@/lib/db";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  peekRateLimit,
  rateLimitResponse,
  recordRateLimitHit,
} from "@/lib/rate-limit";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_REQUESTS = 20;
const LOGIN_MAX_FAILURES = 5;

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);

  const reqLimit = checkRateLimit("login_req", clientIp, LOGIN_MAX_REQUESTS, LOGIN_WINDOW_MS);
  if (!reqLimit.allowed) {
    return rateLimitResponse(
      reqLimit.retryAfterSeconds,
      "Terlalu banyak permintaan masuk. Silakan coba lagi beberapa menit lagi."
    );
  }

  const failLimit = peekRateLimit("login_fail", clientIp, LOGIN_MAX_FAILURES);
  if (!failLimit.allowed) {
    return rateLimitResponse(
      failLimit.retryAfterSeconds,
      "Terlalu banyak percobaan kata sandi gagal. Silakan tunggu beberapa menit."
    );
  }

  try {
    const body = (await request.json()) as { username?: string; password?: string };
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Nama pengguna dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = db
      .prepare("SELECT id, username, password_hash, must_change_password FROM admin_users WHERE username = ?")
      .get(username) as
      | { id: number; username: string; password_hash: string; must_change_password: number }
      | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      recordRateLimitHit("login_fail", clientIp, LOGIN_WINDOW_MS);
      return NextResponse.json(
        { error: "Nama pengguna atau kata sandi panitia tidak sesuai." },
        { status: 401 }
      );
    }

    clearRateLimit("login_fail", clientIp);

    const token = createSessionToken(Number(user.id), String(user.username));
    const response = NextResponse.json({
      authenticated: true,
      user: {
        username: user.username,
        mustChangePassword: Number(user.must_change_password) === 1,
      },
    });

    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat masuk." }, { status: 500 });
  }
}
