import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  verifySessionToken,
} from "@/lib/session-token";

/**
 * Proxy proteksi rute /admin/* untuk Next.js 16.
 *
 * - /admin/login: publik; jika sudah login, redirect ke dashboard
 * - rute admin lain: wajib cookie sesi HMAC valid
 *
 * Operasi tulis tetap dilindungi lagi di API routes.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isLogin =
    pathname === "/admin/login" || pathname.startsWith("/admin/login/");

  const raw = req.cookies.get(SESSION_COOKIE)?.value;
  const secret = process.env.SESSION_SECRET;
  const session =
    raw && secret
      ? await verifySessionToken(raw, secret, SESSION_MAX_AGE)
      : null;

  if (isLogin) {
    if (session) {
      const dashboardUrl = req.nextUrl.clone();
      dashboardUrl.pathname = "/admin";
      dashboardUrl.search = "";
      return NextResponse.redirect(dashboardUrl);
    }
    return NextResponse.next();
  }

  if (!session) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
