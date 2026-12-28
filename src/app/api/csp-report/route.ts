import { NextResponse } from "next/server";

/**
 * Endpoint pelaporan pelanggaran CSP.
 * Menerima payload CSP report (application/csp-report) dan mencatatnya
 * di server log untuk debugging. Tidak menyimpan ke database (fire-and-forget).
 *
 * Body format: { "csp-report": { ... } } (Chrome) atau
 * { "type": "csp-violation", ... } (Reporting API v1).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (body) {
      const report = body["csp-report"] ?? body;
      console.warn(
        "[CSP-VIOLATION]",
        JSON.stringify(report).slice(0, 500),
      );
    }
    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}

export const runtime = "nodejs";