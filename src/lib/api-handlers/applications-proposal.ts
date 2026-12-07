/**
 * GET  /api/applications/:id/proposal — unduh proposal PDF dengan pemeriksaan hak akses.
 * POST /api/applications/:id/proposal — unggah proposal PDF pasca-diterima dosen (memicu E-Approval 3 pihak).
 */
import { NextResponse, type NextRequest } from "next/server";
import { ApplicationRuleError, canAccessApplication, uploadApplicationProposal } from "@/lib/applications";
import { getCurrentUser, recordAudit } from "@/lib/auth";
import { UploadError, readPdfUpload, readStoredFile } from "@/lib/storage";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, statusCode: 401, message: "Autentikasi diperlukan." }, { status: 401 });

    const { id } = await params;
    if (!UUID_RE.test(id)) return NextResponse.json({ success: false, statusCode: 404, message: "Berkas tidak ditemukan." }, { status: 404 });

    const app = await canAccessApplication(user, id);
    if (!app || !app.proposalFileUrl) {
      return NextResponse.json({ success: false, statusCode: 404, message: "Proposal belum diunggah." }, { status: 404 });
    }

    const file = await readStoredFile(app.proposalFileUrl);
    if (!file) return NextResponse.json({ success: false, statusCode: 404, message: "Berkas tidak ditemukan." }, { status: 404 });

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(file.length),
        "Content-Disposition": `inline; filename="Proposal_${app.student.nimNip}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[api/applications/proposal] gagal mengunduh proposal:", err);
    return NextResponse.json({ success: false, statusCode: 500, message: "Gagal mengambil berkas." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, statusCode: 401, message: "Autentikasi diperlukan." }, { status: 401 });
    if (user.activeRole !== "MAHASISWA") {
      return NextResponse.json({ success: false, statusCode: 403, message: "Hanya Mahasiswa yang dapat mengunggah proposal." }, { status: 403 });
    }

    const { id } = await params;
    if (!UUID_RE.test(id)) {
      return NextResponse.json({ success: false, statusCode: 404, message: "Pendaftaran tidak ditemukan." }, { status: 404 });
    }

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return NextResponse.json({ success: false, statusCode: 400, message: "Body harus berupa multipart/form-data." }, { status: 400 });
    }

    const pdf = await readPdfUpload(form.get("proposal"), "Proposal riset");
    const proposalTitle = String(form.get("proposalTitle") ?? "").trim() || undefined;
    const result = await uploadApplicationProposal({
      studentId: user.id,
      applicationId: id,
      proposalPdf: pdf,
      proposalTitle,
    });

    await recordAudit({
      userId: user.id,
      action: "APPLICATION_UPLOAD_PROPOSAL",
      entityName: "applications",
      entityId: result.id,
      payload: { via: "api", proposalTitle: proposalTitle ?? null },
    });

    return NextResponse.json({
      success: true,
      statusCode: 200,
      message: "Proposal berhasil diunggah dan diteruskan ke proses E-Approval 3 pihak.",
      data: { applicationId: result.id },
    });
  } catch (err) {
    if (err instanceof UploadError || err instanceof ApplicationRuleError) {
      return NextResponse.json({ success: false, statusCode: 422, message: err.message }, { status: 422 });
    }
    console.error("[api/applications/proposal] gagal mengunggah proposal:", err);
    return NextResponse.json({ success: false, statusCode: 500, message: "Gagal mengunggah proposal." }, { status: 500 });
  }
}
