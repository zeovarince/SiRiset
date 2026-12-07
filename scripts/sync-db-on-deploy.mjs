/**
 * Sinkronisasi otomatis skema Prisma ke Neon PostgreSQL saat deployment Vercel.
 * Hanya berjalan ketika `VERCEL=1` dan koneksi database tersedia agar `npm run build`
 * lokal tetap cepat dan tidak mengubah database secara tak terduga.
 */
import { execSync } from "node:child_process";

const isVercel = process.env.VERCEL === "1";
const hasDb = Boolean(process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim());

if (!isVercel || !hasDb) {
  console.log("ℹ Lewati auto prisma db push (bukan build deployment Vercel).");
  process.exit(0);
}

console.log("🔄 Build Vercel terdeteksi — menyinkronkan skema Prisma ke Neon PostgreSQL…");
execSync("npx prisma db push --skip-generate", { stdio: "inherit" });
console.log("✔ Skema Neon PostgreSQL sinkron dengan prisma/schema.prisma.");
