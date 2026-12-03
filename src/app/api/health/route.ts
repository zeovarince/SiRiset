/**
 * GET /api/health — pemeriksaan kesehatan konektivitas basis data & konfigurasi storage.
 * Tidak membocorkan kredensial, versi internal, atau pesan galat mentah.
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStorageDriver, isActiveStorageConfigured } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  let dbOk = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOk = true;
  } catch {
    dbOk = false;
  }

  const driver = getStorageDriver();
  const storageOk = isActiveStorageConfigured();
  const ok = dbOk && storageOk;

  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      checks: {
        database: dbOk ? "ok" : "error",
        storage: storageOk ? driver : "misconfigured",
      },
      timestamp: new Date().toISOString(),
    },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
