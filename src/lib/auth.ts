import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAdminSigningSecret, getDb } from "./db";
import { BASE_PATH } from "./paths";

export const SESSION_COOKIE_NAME = "assalman_panitia_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

export interface AdminSession {
  uid: number;
  username: string;
  mustChangePassword: boolean;
}

interface SessionPayload {
  uid: number;
  username: string;
  exp: number;
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getAdminSigningSecret()).update(encodedPayload).digest("base64url");
}

export function createSessionToken(uid: number, username: string): string {
  const payload: SessionPayload = {
    uid,
    username,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = signPayload(encoded);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: BASE_PATH || "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: BASE_PATH || "/",
    maxAge: 0,
  });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = getDb();
  const row = db
    .prepare("SELECT id, username, must_change_password FROM admin_users WHERE id = ?")
    .get(payload.uid) as { id: number; username: string; must_change_password: number } | undefined;
  if (!row) return null;

  return {
    uid: Number(row.id),
    username: String(row.username),
    mustChangePassword: Number(row.must_change_password) === 1,
  };
}

export async function requireAdminSession(options?: {
  allowPendingPasswordChange?: boolean;
}): Promise<{ session: AdminSession; response: null } | { session: null; response: NextResponse }> {
  const session = await getAdminSession();
  if (!session) {
    return {
      session: null,
      response: NextResponse.json({ error: "Autentikasi panitia diperlukan." }, { status: 401 }),
    };
  }
  if (!options?.allowPendingPasswordChange && session.mustChangePassword) {
    return {
      session: null,
      response: NextResponse.json(
        {
          error: "Wajib mengganti kata sandi awal sebelum mengakses panel panitia.",
          code: "PASSWORD_CHANGE_REQUIRED",
        },
        { status: 403 }
      ),
    };
  }
  return { session, response: null };
}
