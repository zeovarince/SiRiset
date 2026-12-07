/**
 * Catch-all API router SiRiset — mengonsolidasi seluruh 18 endpoint REST/unduh berkas
 * ke dalam satu Serverless Function agar tetap jauh di bawah batas 12 fungsi paket Hobby Vercel
 * tanpa mengubah URL, kontrak HTTP, maupun pemeriksaan RBAC sedikit pun.
 */
import { NextResponse, type NextRequest } from "next/server";
import * as applications from "@/lib/api-handlers/applications";
import * as applicationsCancel from "@/lib/api-handlers/applications-cancel";
import * as applicationsDecision from "@/lib/api-handlers/applications-decision";
import * as applicationsProposal from "@/lib/api-handlers/applications-proposal";
import * as approvalsDecide from "@/lib/api-handlers/approvals-decide";
import * as approvalsPending from "@/lib/api-handlers/approvals-pending";
import * as assessments from "@/lib/api-handlers/assessments";
import * as coordinatorSkDekanExport from "@/lib/api-handlers/coordinator-sk-dekan-export";
import * as health from "@/lib/api-handlers/health";
import * as logbooks from "@/lib/api-handlers/logbooks";
import * as logbooksEvidence from "@/lib/api-handlers/logbooks-evidence";
import * as logbooksReview from "@/lib/api-handlers/logbooks-review";
import * as monevEvaluations from "@/lib/api-handlers/monev-evaluations";
import * as monevReports from "@/lib/api-handlers/monev-reports";
import * as monevReportsFile from "@/lib/api-handlers/monev-reports-file";
import * as outputs from "@/lib/api-handlers/outputs";
import * as outputsFile from "@/lib/api-handlers/outputs-file";
import * as syncSimpelmas from "@/lib/api-handlers/sync-simpelmas";
import * as vacancies from "@/lib/api-handlers/vacancies";
import * as vacanciesDraft from "@/lib/api-handlers/vacancies-draft";

export const dynamic = "force-dynamic";

type RouteCtx = { params: Promise<{ path: string[] }> };

function notFound() {
  return NextResponse.json({ error: "Endpoint API tidak ditemukan." }, { status: 404 });
}

export async function GET(req: NextRequest, { params }: RouteCtx) {
  const seg = (await params).path;

  if (seg.length === 1 && seg[0] === "health") return health.GET();
  if (seg.length === 1 && seg[0] === "vacancies") return vacancies.GET(req);
  if (seg.length === 3 && seg[0] === "vacancies" && seg[2] === "draft") {
    return vacanciesDraft.GET(req, { params: Promise.resolve({ id: seg[1] }) });
  }
  if (seg.length === 2 && seg[0] === "approvals" && seg[1] === "pending") return approvalsPending.GET();
  if (seg.length === 2 && seg[0] === "coordinator" && seg[1] === "sk-dekan-export") {
    return coordinatorSkDekanExport.GET();
  }
  if (seg.length === 3 && seg[0] === "applications" && seg[2] === "proposal") {
    return applicationsProposal.GET(req, { params: Promise.resolve({ id: seg[1] }) });
  }
  if (seg.length === 3 && seg[0] === "logbooks" && seg[2] === "evidence") {
    return logbooksEvidence.GET(req, { params: Promise.resolve({ id: seg[1] }) });
  }
  if (seg.length === 3 && seg[0] === "outputs" && seg[2] === "file") {
    return outputsFile.GET(req, { params: Promise.resolve({ id: seg[1] }) });
  }
  if (seg.length === 4 && seg[0] === "monev" && seg[1] === "reports" && seg[3] === "file") {
    return monevReportsFile.GET(req, { params: Promise.resolve({ id: seg[2] }) });
  }

  return notFound();
}

export async function POST(req: NextRequest, { params }: RouteCtx) {
  const seg = (await params).path;

  if (seg.length === 1 && seg[0] === "vacancies") return vacancies.POST(req);
  if (seg.length === 1 && seg[0] === "applications") return applications.POST(req);
  if (seg.length === 1 && seg[0] === "assessments") return assessments.POST(req);
  if (seg.length === 1 && seg[0] === "logbooks") return logbooks.POST(req);
  if (seg.length === 1 && seg[0] === "outputs") return outputs.POST(req);
  if (seg.length === 2 && seg[0] === "monev" && seg[1] === "evaluations") return monevEvaluations.POST(req);
  if (seg.length === 2 && seg[0] === "monev" && seg[1] === "reports") return monevReports.POST(req);
  if (seg.length === 2 && seg[0] === "sync" && seg[1] === "simpelmas") return syncSimpelmas.POST(req);
  if (seg.length === 3 && seg[0] === "applications" && seg[2] === "proposal") {
    return applicationsProposal.POST(req, { params: Promise.resolve({ id: seg[1] }) });
  }
  if (seg.length === 3 && seg[0] === "approvals" && seg[2] === "decide") {
    return approvalsDecide.POST(req, { params: Promise.resolve({ id: seg[1] }) });
  }
  if (seg.length === 3 && seg[0] === "logbooks" && seg[2] === "review") {
    return logbooksReview.POST(req, { params: Promise.resolve({ id: seg[1] }) });
  }

  return notFound();
}

export async function PATCH(req: NextRequest, { params }: RouteCtx) {
  const seg = (await params).path;

  if (seg.length === 3 && seg[0] === "applications" && seg[2] === "decision") {
    return applicationsDecision.PATCH(req, { params: Promise.resolve({ id: seg[1] }) });
  }
  if (seg.length === 3 && seg[0] === "applications" && seg[2] === "cancel") {
    return applicationsCancel.PATCH(req, { params: Promise.resolve({ id: seg[1] }) });
  }

  return notFound();
}
