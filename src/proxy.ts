/**
 * Backwards-compat re-export. Next.js 16 aktifkan Edge middleware melalui
 * `src/middleware.ts`. File ini dipertahankan agar impor lama (jika ada)
 * tidak error; logika aktual tinggal di `src/middleware.ts`.
 */
export { middleware, config } from "./middleware";
