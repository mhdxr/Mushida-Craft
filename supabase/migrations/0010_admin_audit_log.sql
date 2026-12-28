-- ===========================================================================
-- Mushida-Craft: tabel audit log aksi admin
-- Mencatat siapa (email admin), apa (action), target (resource + id),
-- kapan, dan IP. Service role only (RLS tanpa policy public).
-- ===========================================================================

create table if not exists public.admin_audit_logs (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  action      text not null,
  resource    text not null,
  target_id   text,
  ip          text,
  metadata    jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists idx_audit_logs_created
  on public.admin_audit_logs (created_at desc);

create index if not exists idx_audit_logs_email
  on public.admin_audit_logs (email);

create index if not exists idx_audit_logs_resource
  on public.admin_audit_logs (resource, target_id);

alter table public.admin_audit_logs enable row level security;

-- Tidak ada policy public: hanya service role (admin API) yang bisa baca/tulis.
-- Admin UI dapat membaca via service role melalui API route terpisah.

comment on table public.admin_audit_logs is
  'Audit trail aksi admin (create/update/delete produk, kategori, testimoni, inquiry). Service role only.';