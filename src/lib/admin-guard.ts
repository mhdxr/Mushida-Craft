import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";

/**
 * Guard untuk mutasi admin (POST/PATCH/DELETE).
 *
 * Dua lapis:
 * 1. Origin/Referer harus cocok host situs — mitigasi CSRF (lengkapi SameSite=Strict).
 * 2. Sesi admin valid (cookie HMAC).
 *
 * Header Origin/Referer WAJIB pada mutasi dari browser. Bila tidak ada sama sekali
 * (klien non-browser, atau header stripping), tolak 403 — jangan andalkan hanya cookie.
 * Jika header ADA tapi host beda → tolak 403.
 */
export function isTrustedOrigin(req: Request): boolean {
  const source = req.headers.get("origin") ?? req.headers.get("referer");
  if (!source) return false;

  try {
    const url = new URL(source);
    // Hanya gunakan x-forwarded-host bila di balik proxy tepercaya (Vercel).
    // Di lingkungan non-proxy, pakai host langsung dari request.
    const host = req.headers.get("host") || "";
    return url.host === host;
  } catch {
    return false;
  }
}

/**
 * Return NextResponse bila permintaan ditolak (403 origin / 401 auth),
 * atau null bila lolos — pola: `const denied = await guardAdminRequest(req); if (denied) return denied;`
 */
export async function guardAdminRequest(
  req: Request,
): Promise<NextResponse | null> {
  if (!isTrustedOrigin(req)) {
    return NextResponse.json(
      { ok: false, message: "Permintaan ditolak: origin tidak dikenali." },
      { status: 403 },
    );
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { ok: false, message: "Unauthorized. Silakan login terlebih dahulu." },
      { status: 401 },
    );
  }

  return null;
}
