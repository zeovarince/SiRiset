import Link from "next/link";
import type { ApplicationStatus } from "@prisma/client";
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CheckCircle2,
  FileDown,
  FileUp,
  MessageSquareText,
  QrCode,
  RotateCcw,
  Route,
  UserCheck,
  XCircle,
} from "lucide-react";
import { quickSwitchAction } from "@/app/actions/auth";
import { AutoRefresh } from "@/components/auto-refresh";
import { SlaBadge } from "@/components/sla-badge";
import { ApplicationStatusBadge, StatusBadge } from "@/components/status-badge";
import { StatusStepper, type Step, type StepState } from "@/components/status-stepper";
import { CONVERSION_SCHEMES, type ConversionScheme } from "@/lib/application-schema";
import { listStudentApplications } from "@/lib/applications";
import { APPROVAL_ROLE_LABELS, APPROVED_STATUSES, backfillApprovalForks } from "@/lib/approvals";
import { CancelDialog } from "./cancel-dialog";
import { ProposalUploadForm } from "./proposal-upload-form";
import { RevisionForm } from "./revision-form";
import { isDemoMode, requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { QUICK_DEMO_ACCOUNTS } from "@/lib/roles";
import { slaLabel, slaStatus } from "@/lib/sla";
import { cn } from "@/lib/utils";

export const metadata = { title: "Status Pendaftaran" };

type TrackedApplication = Awaited<ReturnType<typeof listStudentApplications>>[number];

const ROLE_LABEL: Record<string, string> = APPROVAL_ROLE_LABELS;

function currentStatusText(a: TrackedApplication): string {
  if (a.status === "DOSEN_ACCEPTED" && !a.proposalFileUrl) {
    return "Diterima Dosen Peneliti — unggah Proposal PDF untuk memulai E-Approval 3 pihak";
  }
  const map: Record<ApplicationStatus, string> = {
    SUBMITTED: "Menunggu seleksi oleh Dosen Peneliti",
    DOSEN_ACCEPTED: "Proposal terunggah — menunggu E-Approval 3 pihak",
    APPROVAL_PENDING: "E-Approval simultan sedang berjalan",
    REVISION_REQUIRED: "Berkas perlu revisi — perbaiki sesuai catatan approver",
    APPROVAL_COMPLETE: "E-Approval lengkap — menunggu validasi Koordinator MBKM",
    IN_PROGRESS: "Riset aktif berjalan",
    COMPLETED: "Riset selesai",
    REJECTED: "Pendaftaran ditolak Dosen Peneliti",
    CANCELLED: "Pendaftaran dibatalkan oleh mahasiswa",
  };
  return map[a.status];
}

/** Indeks tahap yang sedang berjalan (0..5, 6 = selesai semua). */
function currentStepIndex(a: TrackedApplication): number {
  switch (a.status) {
    case "SUBMITTED":
    case "REJECTED":
    case "CANCELLED":
      return 1;
    case "DOSEN_ACCEPTED":
      return a.proposalFileUrl ? 3 : 2;
    case "APPROVAL_PENDING":
    case "REVISION_REQUIRED":
      return 3;
    case "APPROVAL_COMPLETE":
      return 4;
    case "IN_PROGRESS":
      return 5;
    case "COMPLETED":
      return 6;
  }
}

function buildSteps(a: TrackedApplication): Step[] {
  const current = currentStepIndex(a);
  const approved = a.approvals.filter((x) => x.status === "APPROVED").length;
  const stateOf = (i: number): StepState => {
    if (a.status === "REJECTED" && i === 1) return "failed";
    if (a.status === "CANCELLED" && i === 1) return "cancelled";
    if (a.status === "REVISION_REQUIRED" && i === 3) return "revision";
    if (i < current) return "done";
    if (i === current) return "current";
    return "pending";
  };

  const selectionCaption =
    a.status === "SUBMITTED"
      ? slaLabel(slaStatus(a.slaDeadline))
      : a.status === "REJECTED"
        ? `Ditolak ${a.selectionDecidedAt ? formatDate(a.selectionDecidedAt) : ""}`
        : a.status === "CANCELLED"
          ? `Dibatalkan ${a.selectionDecidedAt ? formatDate(a.selectionDecidedAt) : ""}`
          : `Diterima ${a.selectionDecidedAt ? formatDate(a.selectionDecidedAt) : ""}`;

  const proposalCaption = a.proposalFileUrl
    ? "Proposal PDF terunggah"
    : a.status === "DOSEN_ACCEPTED"
      ? "Wajib unggah PDF"
      : "Pasca-seleksi dosen";

  return [
    { title: "Submitted", caption: formatDate(a.createdAt), state: stateOf(0) },
    { title: "Seleksi Dosen", caption: `Maks. 7 hari kerja · ${selectionCaption}`, state: stateOf(1) },
    { title: "Unggah Proposal", caption: proposalCaption, state: stateOf(2) },
    {
      title: "E-Approval 3 Pihak",
      caption:
        a.status === "REVISION_REQUIRED"
          ? "Dikembalikan untuk revisi"
          : a.approvals.length
            ? `${approved}/3 disetujui`
            : "Dosen Wali · Peneliti · Kaprodi",
      state: stateOf(3),
    },
    { title: "Validasi Koordinator", caption: "Prodi TI & sinkron LPPM", state: stateOf(4) },
    { title: "Riset Aktif", caption: "16 minggu · konversi 20 SKS", state: stateOf(5) },
  ];
}

function ApplicationCard({ a, highlight, demoMode }: { a: TrackedApplication; highlight: boolean; demoMode: boolean }) {
  const scheme = CONVERSION_SCHEMES[a.conversionScheme as ConversionScheme];
  const needsProposal = a.status === "DOSEN_ACCEPTED" && !a.proposalFileUrl;
  const canDemoSwitchLecturer =
    demoMode &&
    a.status === "SUBMITTED" &&
    QUICK_DEMO_ACCOUNTS.some((acc) => acc.nimNip === a.vacancy.lecturer.nimNip && acc.role === "DOSEN_PENELITI");
  return (
    <article
      className={cn(
        "overflow-hidden rounded-xl border bg-white shadow-sm",
        highlight ? "border-gold-400 ring-2 ring-gold-200" : "border-slate-200",
      )}
    >
      <header className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Status saat ini</p>
          <p className="mt-0.5 font-semibold text-navy-800">{currentStatusText(a)}</p>
          <p className="mt-1 line-clamp-2 text-sm text-slate-600">
            {a.vacancy.title} · <span className="text-slate-500">{a.vacancy.lecturer.fullName}</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {a.status === "SUBMITTED" && <SlaBadge deadline={a.slaDeadline} />}
          <ApplicationStatusBadge status={a.status} hasProposal={Boolean(a.proposalFileUrl)} />
        </div>
      </header>

      <div className="px-5 py-6">
        <StatusStepper steps={buildSteps(a)} />
      </div>

      {a.status === "SUBMITTED" && (
        <div className="mx-5 mb-5 flex flex-col gap-3 rounded-xl border border-navy-200 bg-navy-50/70 px-4 py-3 text-sm text-navy-900 sm:flex-row sm:items-center">
          <UserCheck className="size-5 shrink-0 text-navy-700" aria-hidden />
          <p className="flex-1">
            Lamaran Anda sudah masuk ke dasbor <strong>{a.vacancy.lecturer.fullName}</strong> (peran{" "}
            <strong>Dosen Peneliti</strong>). Anda dapat membatalkan pendaftaran selama belum diseleksi, atau menunggu
            keputusan (SLA maks. 7 hari kerja).
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <CancelDialog applicationId={a.id} vacancyTitle={a.vacancy.title} />
            {canDemoSwitchLecturer && (
              <form action={quickSwitchAction}>
                <input type="hidden" name="nimNip" value={a.vacancy.lecturer.nimNip} />
                <input type="hidden" name="role" value="DOSEN_PENELITI" />
                <input type="hidden" name="next" value="/dashboard/lecturer/applicants" />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-navy-900 shadow-sm transition hover:bg-gold-400"
                >
                  Seleksi sekarang (Mode Demo) <ArrowRight className="size-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {needsProposal && (
        <div className="mx-5 mb-5 space-y-3 rounded-xl border border-gold-300 bg-gold-50/70 p-4">
          <div className="flex gap-3 text-sm text-navy-900">
            <FileUp className="mt-0.5 size-5 shrink-0 text-gold-700" aria-hidden />
            <div>
              <p className="font-semibold">Selamat! Anda diterima oleh Dosen Peneliti.</p>
              <p className="mt-0.5 text-xs text-slate-700">
                Lengkapi tahap pengajuan dengan mengunggah <strong>Proposal Riset (.PDF)</strong> agar berkas Anda
                otomatis masuk ke antrean E-Approval 3 pihak (Dosen Wali, Dosen Peneliti, dan Kaprodi).
              </p>
            </div>
          </div>
          <ProposalUploadForm applicationId={a.id} proposalTitle={a.proposalTitle} includesKp={a.includesKpConversion} />
        </div>
      )}

      {a.status === "REJECTED" && (
        <div className="mx-5 mb-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-900 sm:flex-row sm:items-start">
          <MessageSquareText className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold">Pendaftaran Ditolak oleh Dosen Peneliti</p>
            <p className="mt-1 text-red-800">
              <strong>Alasan:</strong>{" "}
              {a.selectionNotes || "Tidak ada catatan tambahan dari Dosen Peneliti."}
            </p>
            <p className="mt-1 text-xs text-red-700">
              Anda tidak lagi terikat pada topik ini dan diperbolehkan langsung melamar ke topik riset dosen lain.
            </p>
            <Link
              href="/dashboard/student/vacancies"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-navy-700"
            >
              Cari Topik Dosen Lain <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}

      {a.status === "CANCELLED" && (
        <div className="mx-5 mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-800 sm:flex-row sm:items-center">
          <Ban className="size-5 shrink-0 text-slate-500" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold text-slate-800">Pendaftaran Dibatalkan</p>
            <p className="mt-0.5 text-xs text-slate-600">
              {a.selectionNotes || "Anda telah membatalkan pendaftaran sebelum diseleksi dosen."}
            </p>
          </div>
          <Link
            href="/dashboard/student/vacancies"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-navy-700"
          >
            Cari Topik Dosen Lain <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}

      {a.selectionNotes && a.status !== "REJECTED" && a.status !== "CANCELLED" && (
        <div className="mx-5 mb-5 flex gap-3 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
          <MessageSquareText className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold">Catatan Dosen Peneliti</p>
            <p className="mt-0.5">{a.selectionNotes}</p>
          </div>
        </div>
      )}

      {a.status === "REVISION_REQUIRED" && (
        <div className="mx-5 mb-5 space-y-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
          <div className="flex gap-3 text-sm text-orange-900">
            <RotateCcw className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">Catatan revisi dari approver</p>
              <ul className="mt-1 space-y-1">
                {a.approvals
                  .filter((ap) => ap.status === "REJECTED")
                  .map((ap) => (
                    <li key={ap.id}>
                      <strong>{ROLE_LABEL[ap.approverRole]}</strong> ({ap.approver.fullName}): {ap.notes}
                    </li>
                  ))}
              </ul>
              <p className="mt-2 text-xs text-orange-800">Perbaiki dalam 2×24 jam agar jadwal KRS tidak terlewat (bpmn-tobe §8).</p>
            </div>
          </div>
          <RevisionForm applicationId={a.id} proposalTitle={a.proposalTitle} includesKp={a.includesKpConversion} />
        </div>
      )}

      {APPROVED_STATUSES.includes(a.status) && (
        <div className="mx-5 mb-5 flex flex-col gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900 sm:flex-row sm:items-center">
          <QrCode className="size-5 shrink-0" aria-hidden />
          <p className="flex-1">
            <strong>E-Approval 3 pihak lengkap.</strong> Lembar pengesahan digital ber-QR telah terbit — 100% paperless,
            tanpa tanda tangan basah.
          </p>
          <Link
            href={`/dashboard/applications/${a.id}/pengesahan`}
            className="inline-flex items-center gap-1 font-semibold text-green-800 hover:underline"
          >
            Lihat Lembar Pengesahan <ArrowRight className="size-4" />
          </Link>
        </div>
      )}

      {a.approvals.length > 0 && (
        <div className="mx-5 mb-5">
          <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">E-Approval Simultan</p>
          <ul className="grid gap-2 sm:grid-cols-3">
            {a.approvals.map((ap) => (
              <li key={ap.id} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <p className="text-xs text-slate-500">{ROLE_LABEL[ap.approverRole] ?? ap.approverRole}</p>
                <p className="truncate font-medium text-slate-800">{ap.approver.fullName}</p>
                <p className="mt-1 flex items-center gap-1 text-xs">
                  {ap.status === "APPROVED" ? (
                    <CheckCircle2 className="size-3.5 text-green-600" />
                  ) : ap.status === "REJECTED" ? (
                    <XCircle className="size-3.5 text-red-600" />
                  ) : null}
                  {ap.status === "APPROVED" ? "Disetujui" : ap.status === "REJECTED" ? "Minta revisi" : "Menunggu"}
                  {ap.decidedAt && <span className="text-slate-400">· {formatDate(ap.decidedAt)}</span>}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="grid gap-4 border-t border-slate-100 bg-slate-50/60 px-5 py-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <dt className="text-xs text-slate-500">Judul Rencana Riset</dt>
          <dd className="font-medium text-slate-800">{a.proposalTitle}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Paket Konversi</dt>
          <dd className="flex flex-wrap gap-1 pt-0.5">
            <StatusBadge tone="info" dot={false}>
              {scheme?.label ?? a.conversionScheme}
            </StatusBadge>
            {a.includesKpConversion && (
              <StatusBadge tone="neutral" dot={false}>
                + KP 2 SKS
              </StatusBadge>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">IPK (SIAKAD Simulasi) · Proposal</dt>
          <dd className="flex items-center gap-3">
            <span className="font-semibold tabular-nums">{Number(a.gpaAtApplication).toFixed(2)}</span>
            {a.proposalFileUrl ? (
              <a
                href={`/api/applications/${a.id}/proposal`}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:text-navy-900"
              >
                <FileDown className="size-3.5" /> PDF
              </a>
            ) : (
              <span className="text-xs text-slate-400">
                {a.status === "DOSEN_ACCEPTED" ? "Belum diunggah" : "Diunggah pasca-seleksi"}
              </span>
            )}
          </dd>
        </div>
      </dl>
    </article>
  );
}

export default async function TrackerPage({
  searchParams,
}: {
  searchParams: Promise<{
    submitted?: string;
    resubmitted?: string;
    cancelled?: string;
    proposal_uploaded?: string;
    error?: string;
  }>;
}) {
  const user = await requireRole("MAHASISWA");
  const { submitted, resubmitted, cancelled, proposal_uploaded, error } = await searchParams;
  await backfillApprovalForks();
  const applications = await listStudentApplications(user.id);
  const demoMode = isDemoMode();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-navy-800">Pelacak Status Pendaftaran</h2>
          <p className="mt-1 text-sm text-slate-500">
            Pantau setiap tahap alur To-Be secara transparan — mulai dari seleksi dosen, unggah proposal tahap pengajuan,
            hingga E-Approval dan riset aktif.
          </p>
        </div>
        <AutoRefresh />
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </div>
      )}

      {submitted && applications.some((a) => a.id === submitted) && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          Pendaftaran berhasil dikirim dan lolos verifikasi SIAKAD (Simulasi). Lamaran langsung tampil di akun Dosen Peneliti
          pemilik topik untuk diseleksi (batas maksimal 7 hari kerja). Proposal PDF baru diunggah setelah Anda diterima.
        </div>
      )}

      {cancelled && (
        <div role="status" className="flex flex-col gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-800 sm:flex-row sm:items-center">
          <Ban className="size-4 shrink-0 text-slate-600" aria-hidden />
          <p className="flex-1">Pendaftaran berhasil dibatalkan. Anda kini dapat melamar topik riset dosen lain.</p>
          <Link href="/dashboard/student/vacancies" className="inline-flex items-center gap-1 font-semibold text-navy-700 hover:underline">
            Cari Topik Dosen Lain <ArrowRight className="size-4" />
          </Link>
        </div>
      )}

      {proposal_uploaded && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          Proposal PDF berhasil diunggah dan divalidasi. Permintaan E-Approval paralel telah dikirim otomatis ke Dosen Wali,
          Dosen Peneliti, dan Kaprodi!
        </div>
      )}

      {resubmitted && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          Berkas revisi terkirim. Ketiga approver menerima permintaan persetujuan baru secara bersamaan.
        </div>
      )}

      {applications.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Route className="size-10 text-slate-300" aria-hidden />
          <p className="mt-3 font-medium text-slate-700">Belum ada pendaftaran riset</p>
          <p className="mt-1 text-sm text-slate-500">Jelajahi katalog dan daftar ke lowongan riset yang Anda minati.</p>
          <Link
            href="/dashboard/student/vacancies"
            className="mt-4 inline-flex items-center gap-1 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gold-400"
          >
            Buka Katalog Riset <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : (
        applications.map((a) => <ApplicationCard key={a.id} a={a} highlight={a.id === submitted} demoMode={demoMode} />)
      )}
    </div>
  );
}
