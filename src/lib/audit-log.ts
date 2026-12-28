/**
 * Audit logging untuk aksi admin.
 *
 * Setiap mutasi (create/update/delete produk, kategori, testimoni, inquiry,
 * upload) dicatat ke tabel `admin_audit_logs` (service role only).
 * Fire-and-forget: jangan blokir response utama bila log gagal.
 */

import { getServerSupabaseClient } from "@/lib/supabase";

export type AuditAction =
  | "product.create"
  | "product.update"
  | "product.delete"
  | "category.update"
  | "testimonial.approve"
  | "testimonial.delete"
  | "inquiry.status_update"
  | "upload.product_images";

export type AuditResource =
  | "product"
  | "category"
  | "testimonial"
  | "inquiry"
  | "upload";

export interface AuditEntry {
  email: string;
  action: AuditAction;
  resource: AuditResource;
  targetId?: string;
  ip?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Catat satu aksi admin ke database (fire-and-forget).
 * Gagal diam-diam — audit log tidak boleh merusak alur utama.
 */
export async function logAdminAction(entry: AuditEntry): Promise<void> {
  try {
    const client = getServerSupabaseClient();
    const { error } = await client.from("admin_audit_logs").insert({
      email: entry.email,
      action: entry.action,
      resource: entry.resource,
      target_id: entry.targetId ?? null,
      ip: entry.ip ?? null,
      metadata: entry.metadata ?? null,
    });
    if (error) {
      console.error("[audit-log] Gagal menyimpan audit log:", error.message);
    }
  } catch (err) {
    console.error("[audit-log] Error:", err instanceof Error ? err.message : err);
  }
}