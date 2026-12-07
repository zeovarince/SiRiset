/**
 * PATCH /api/applications/:id/cancel — Mahasiswa membatalkan pendaftaran selama status SUBMITTED.
 */
import { NextResponse, type NextRequest } from "next/server";
import { ApplicationRuleError, cancelApplication } from "@/lib/applications";
import { getCurrentUser, recordAudit } from "@/lib/auth";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, statusCode: 401, message: "Autentikasi diperlukan." }, { status: 401 });
    }
    if (user.activeRole !== "MAHASISWA") {
      return NextResponse.json({ success: false, statusCode: 403, message: "Hanya Mahasiswa yang dapat membatalkan pendaftaran." }, { status: 403 });
    }

    const { id } = await params;
    if (!UUID_RE.test(id)) {
      return NextResponse.json({ success: false, statusCode: 404, message: "Pendaftaran tidak ditemukan." }, { status: 404 });
    }

    let reason: string | undefined;
    try {
      const body = (await req.json()) as { reason?: unknown };
      if (typeof body?.reason === "string") reason = body.reason.trim().slice(0, 500) || undefined;
    } catch {
      // Body JSON opsional
    }

    const result = await cancelApplication({ studentId: user.id, applicationId: id, reason });
    await recordAudit({
      userId: user.id,
      action: "APPLICATION_CANCEL",
      entityName: "applications",
      entityId: result.id,
      payload: { reason: reason ?? null, via: "api" },
    });

    return NextResponse.json({
      success: true,
      statusCode: 200,
      message: "Pendaftaran berhasil dibatalkan.",
      data: { applicationId: result.id, status: result.status },
    });
  } catch (err) {
    if (err instanceof ApplicationRuleError) {
      return NextResponse.json({ success: false, statusCode: 422, message: err.message }, { status: 422 });
    }
    console.error("[api/applications/cancel] gagal membatalkan pendaftaran:", err);
    return NextResponse.json({ success: false, statusCode: 500, message: "Gagal membatalkan pendaftaran." }, { status: 500 });
  }
}
