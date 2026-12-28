import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { guardAdminRequest } from "@/lib/admin-guard";
import {
  approveTestimonial,
  deleteTestimonial,
} from "@/lib/testimonial-api";
import { consumeAdminWrite } from "@/lib/rate-limit";
import { logAdminAction } from "@/lib/audit-log";
import { getAdminSessionFromCookie } from "@/lib/auth";

function revalidatePublicTestimonials() {
  try {
    // Homepage SSR first paint + admin shell
    revalidatePath("/");
    revalidatePath("/admin");
  } catch {
    // ignore
  }
}

function getClientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/**
 * PATCH /api/admin/testimonials/[id] — setujui testimoni (admin only).
 * Body opsional: { action: "approve" } (default).
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const denied = await guardAdminRequest(req);
    if (denied) return denied;

    const ip = getClientIp(req);
    const { allowed } = await consumeAdminWrite(ip);
    if (!allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak operasi. Coba lagi nanti." },
        { status: 429 },
      );
    }

    const { id } = await params;
    let action = "approve";
    try {
      const body = (await req.json()) as { action?: string };
      if (body?.action) action = body.action;
    } catch {
      // Body kosong = approve.
    }

    if (action !== "approve") {
      return NextResponse.json(
        { ok: false, message: "Aksi tidak dikenali." },
        { status: 400 },
      );
    }

    const testimonial = await approveTestimonial(id);
    if (!testimonial) {
      return NextResponse.json(
        { ok: false, message: "Testimoni tidak ditemukan." },
        { status: 404 },
      );
    }

    revalidatePublicTestimonials();

    // Audit log (fire-and-forget).
    const session = await getAdminSessionFromCookie();
    if (session) {
      void logAdminAction({
        email: session.email,
        action: "testimonial.approve",
        resource: "testimonial",
        targetId: id,
        ip,
        metadata: { name: testimonial.name, rating: testimonial.rating },
      });
    }

    return NextResponse.json({ ok: true, testimonial });
  } catch (err) {
    console.error("Gagal menyetujui testimoni:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan pada server." },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/admin/testimonials/[id] — hapus testimoni (admin only).
 */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const denied = await guardAdminRequest(req);
    if (denied) return denied;

    const ip = getClientIp(req);
    const { allowed } = await consumeAdminWrite(ip);
    if (!allowed) {
      return NextResponse.json(
        { ok: false, message: "Terlalu banyak operasi. Coba lagi nanti." },
        { status: 429 },
      );
    }

    const { id } = await params;
    await deleteTestimonial(id);
    revalidatePublicTestimonials();

    // Audit log (fire-and-forget).
    const session = await getAdminSessionFromCookie();
    if (session) {
      void logAdminAction({
        email: session.email,
        action: "testimonial.delete",
        resource: "testimonial",
        targetId: id,
        ip,
      });
    }

    return NextResponse.json({ ok: true, message: "Testimoni dihapus." });
  } catch (err) {
    console.error("Gagal menghapus testimoni:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan pada server." },
      { status: 500 },
    );
  }
}
