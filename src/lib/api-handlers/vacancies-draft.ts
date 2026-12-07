/**
 * GET /api/vacancies/:id/draft — unduh/lihat berkas draft kasaran riset dosen (PDF/DOCX).
 * Terotorisasi: pengguna harus login; lowongan DRAFT hanya bisa diakses dosen pemilik atau ADMIN.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { CONTENT_TYPES, extOfKey, readStoredFile, sanitizeDisplayFilename } from "@/lib/storage";
import { canAccessVacancyDraft } from "@/lib/vacancies";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, statusCode: 401, message: "Autentikasi diperlukan." }, { status: 401 });
    }

    const { id } = await params;
    if (!UUID_RE.test(id)) {
      return NextResponse.json({ success: false, statusCode: 404, message: "Draft riset tidak ditemukan." }, { status: 404 });
    }

    const vacancy = await canAccessVacancyDraft(user, id);
    if (!vacancy || !vacancy.draftFileUrl) {
      return NextResponse.json({ success: false, statusCode: 404, message: "Draft riset tidak ditemukan." }, { status: 404 });
    }

    const file = await readStoredFile(vacancy.draftFileUrl);
    const ext = extOfKey(vacancy.draftFileUrl);
    if (!file || !ext) {
      return NextResponse.json({ success: false, statusCode: 404, message: "Berkas draft riset tidak ditemukan." }, { status: 404 });
    }

    const filename = sanitizeDisplayFilename(vacancy.draftFileName ?? `Draft_Riset.${ext}`, `Draft_Riset.${ext}`);
    const disposition = ext === "pdf" ? "inline" : "attachment";

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": CONTENT_TYPES[ext],
        "Content-Length": String(file.length),
        "Content-Disposition": `${disposition}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[api/vacancies/draft] gagal mengunduh draft riset:", err);
    return NextResponse.json({ success: false, statusCode: 500, message: "Gagal mengambil berkas draft riset." }, { status: 500 });
  }
}
