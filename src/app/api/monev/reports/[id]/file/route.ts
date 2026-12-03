/** GET /api/monev/reports/:id/file — unduh PDF Laporan Kemajuan dengan pemeriksaan hak akses (FR-07.2). */
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { canAccessReport } from "@/lib/monev";
import { readStoredFile } from "@/lib/storage";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, statusCode: 401, message: "Autentikasi diperlukan." }, { status: 401 });

    const { id } = await params;
    if (!UUID_RE.test(id)) return NextResponse.json({ success: false, statusCode: 404, message: "Berkas tidak ditemukan." }, { status: 404 });

    const report = await canAccessReport(user, id);
    const file = report ? await readStoredFile(report.reportFileUrl) : null;
    if (!report || !file) {
      return NextResponse.json({ success: false, statusCode: 404, message: "Berkas tidak ditemukan." }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(file.length),
        "Content-Disposition": `inline; filename="Laporan_Kemajuan_${report.application.student.nimNip}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[api/monev/reports/file] gagal mengunduh laporan:", err);
    return NextResponse.json({ success: false, statusCode: 500, message: "Gagal mengambil berkas." }, { status: 500 });
  }
}
