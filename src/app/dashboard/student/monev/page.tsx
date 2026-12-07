import Link from "next/link";
import { CalendarClock, CheckCircle2, ClipboardCheck, FileDown, FileText, Hourglass, Lightbulb, Lock } from "lucide-react";
import { MonevResult } from "@/components/monev-result";
import { StatusBadge, type Tone } from "@/components/status-badge";
import { requireRole } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";
import { getStudentResearch } from "@/lib/logbooks";
import { MONEV_WEEK, getReportForApplication, logbookRecap, monevGrade, monevWindow } from "@/lib/monev";
import { cn } from "@/lib/utils";
import { ReportForm } from "./report-form";

export const metadata = { title: "Monev & Laporan Kemajuan" };

const isoLabel = (iso: string) => formatDate(new Date(`${iso}T12:00:00+07:00`));

/** Hub Monev & Laporan Kemajuan Mahasiswa — status, jadwal, unggah laporan, serta skor & rekomendasi Reviewer LPPM (FR-07). */
export default async function StudentMonevPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireRole("MAHASISWA");
  const { saved } = await searchParams;
  const research = await getStudentResearch(user.id);

  if (!research) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <FileText className="mx-auto size-10 text-slate-300" aria-hidden />
        <p className="mt-3 font-semibold text-slate-800">Modul Monev &amp; Laporan Kemajuan belum aktif</p>
        <p className="mt-1 text-sm text-slate-500">
          Tersedia setelah riset Anda berstatus aktif (divalidasi Koordinator MBKM). Anda akan dapat memantau jadwal
          Monev, mengunggah laporan kemajuan minggu ke-8, dan melihat hasil evaluasi Reviewer LPPM di sini.
        </p>
      </div>
    );
  }

  const { app, startDate } = research;
  const monev = monevWindow(startDate);
  const report = await getReportForApplication(app.id);
  const evaluations = report?.monevEvaluations ?? [];
  const recap = logbookRecap(startDate, app.logbooks);
  const hasMajorRevision = evaluations.some((e) => monevGrade(e).majorRevision);

  const monevStatus: { label: string; tone: Tone; description: string } = hasMajorRevision
    ? {
        label: "Evaluasi Selesai · Perlu Revisi Mayor",
        tone: "danger",
        description: "Reviewer LPPM telah memberikan penilaian dengan catatan revisi mayor. Tindak lanjuti bersama dosen pembimbing.",
      }
    : evaluations.length > 0
      ? {
          label: "Sudah Dinilai Reviewer LPPM",
          tone: "success",
          description: "Sesi Monev LPPM telah dievaluasi. Skor, catatan evaluasi, dan rekomendasi tindak lanjut tersedia di bawah.",
        }
      : report
        ? {
            label: "Menunggu Evaluasi Reviewer LPPM",
            tone: "info",
            description: "Laporan kemajuan Anda sudah masuk ke dasbor Reviewer LPPM beserta rekap logbook Minggu 1–8.",
          }
        : monev.open
          ? {
              label: "Jendela Monev Terbuka · Belum Unggah",
              tone: "warning",
              description: "Segera unggah Laporan Kemajuan PDF agar dapat dievaluasi pada Sesi Monev bersama Reviewer LPPM.",
            }
          : {
              label: `Belum Dibuka (Mulai Minggu ke-${MONEV_WEEK})`,
              tone: "neutral",
              description: `Jendela unggah laporan kemajuan akan terbuka pada ${isoLabel(monev.opensOn)} (${monev.weeksUntil} minggu lagi).`,
            };

  const stages = [
    {
      step: "1",
      title: `Jendela Monev (Minggu ke-${MONEV_WEEK})`,
      detail: `Dibuka ${isoLabel(monev.opensOn)}`,
      done: monev.open,
      current: !monev.open,
    },
    {
      step: "2",
      title: "Unggah Laporan Kemajuan",
      detail: report ? `Diunggah ${formatDate(report.submittedAt)}` : "PDF templat LPPM + estimasi capaian",
      done: Boolean(report),
      current: monev.open && !report,
    },
    {
      step: "3",
      title: "Penilaian & Rekomendasi LPPM",
      detail: evaluations.length > 0 ? `${evaluations.length} penilaian reviewer masuk` : "Skor, catatan & rekomendasi",
      done: evaluations.length > 0,
      current: Boolean(report) && evaluations.length === 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-navy-800">Monev &amp; Laporan Kemajuan</h2>
        <p className="mt-1 text-sm text-slate-500">
          Pantau status &amp; jadwal Monev LPPM, unggah laporan kemajuan minggu ke-{MONEV_WEEK}, serta tinjau skor,
          catatan evaluasi, dan rekomendasi tindak lanjut dari Reviewer LPPM — tanpa Google Classroom terpisah.
        </p>
      </div>

      {saved && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          {saved === "created" ? "Laporan kemajuan berhasil diunggah." : "Laporan kemajuan berhasil diperbarui."}
        </div>
      )}

      {/* Panel Status & Jadwal / Jendela Monev */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Status dan jadwal Monev">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Status Monitoring &amp; Evaluasi (Monev) LPPM</p>
            <h3 className="mt-1 font-semibold text-navy-800">{app.vacancy.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{monevStatus.description}</p>
          </div>
          <div className="shrink-0">
            <StatusBadge tone={monevStatus.tone}>{monevStatus.label}</StatusBadge>
          </div>
        </div>

        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 px-3.5 py-2.5">
            <dt className="text-xs text-slate-500">Mulai Pelaksanaan Riset</dt>
            <dd className="mt-0.5 font-semibold text-navy-800">{formatDate(startDate)}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-3.5 py-2.5">
            <dt className="text-xs text-slate-500">Jadwal / Jendela Monev (Minggu ke-{MONEV_WEEK})</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-navy-800">
              {monev.open ? (
                <CalendarClock className="size-4 text-green-600" aria-hidden />
              ) : (
                <Lock className="size-4 text-slate-400" aria-hidden />
              )}
              {isoLabel(monev.opensOn)}
              <span className="text-xs font-normal text-slate-500">
                ({monev.open ? "Terbuka" : `${monev.weeksUntil} mgg lagi`})
              </span>
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-3.5 py-2.5">
            <dt className="text-xs text-slate-500">Dosen Pembimbing</dt>
            <dd className="mt-0.5 font-semibold text-navy-800">{app.vacancy.lecturer.fullName}</dd>
          </div>
        </dl>

        <ol className="mt-4 grid gap-2.5 sm:grid-cols-3" aria-label="Tahapan Monev">
          {stages.map((st) => (
            <li
              key={st.step}
              className={cn(
                "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs",
                st.done
                  ? "border-green-200 bg-green-50/60 text-green-900"
                  : st.current
                    ? "border-gold-300 bg-gold-50/70 text-navy-900"
                    : "border-slate-200 bg-white text-slate-500",
              )}
            >
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                  st.done
                    ? "bg-green-600 text-white"
                    : st.current
                      ? "bg-gold-500 text-navy-900"
                      : "bg-slate-200 text-slate-600",
                )}
              >
                {st.done ? "✓" : st.step}
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{st.title}</p>
                <p className="mt-0.5 opacity-80">{st.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Kesiapan monev">
        {[
          { label: "Minggu berjalan", value: `${Math.min(Math.max(monev.currentWeek, 0), 16)} / 16` },
          { label: "Logbook minggu 1–8", value: `${recap.filled} / ${MONEV_WEEK}` },
          { label: "Kepatuhan logbook (M1–8)", value: recap.compliance.rate === null ? "—" : `${recap.compliance.rate.toFixed(1)}%` },
          { label: "Jam riset tercatat (M1–8)", value: `${recap.totalHours} jam` },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{s.label}</p>
            <p className="mt-1 text-xl font-bold text-navy-800 tabular-nums">{s.value}</p>
          </div>
        ))}
      </section>

      {/* Hasil Penilaian, Catatan Evaluasi & Rekomendasi Reviewer LPPM */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-navy-800">Hasil Penilaian, Catatan Evaluasi &amp; Rekomendasi Reviewer LPPM</h3>
            <p className="text-xs text-slate-500">
              Diisi langsung oleh Reviewer LPPM pada Sesi Monev dan tersinkron otomatis ke akun mahasiswa &amp; dosen pembimbing.
            </p>
          </div>
          {evaluations.length > 0 ? (
            <StatusBadge tone="success">{evaluations.length} Evaluasi Masuk</StatusBadge>
          ) : (
            <StatusBadge tone={report ? "info" : "neutral"}>
              {report ? "Menunggu Penilaian" : "Belum Ada Penilaian"}
            </StatusBadge>
          )}
        </div>

        {evaluations.length > 0 ? (
          <>
            <div className="space-y-6">
              {evaluations.map((e) => (
                <MonevResult key={e.id} evaluation={e} />
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Gunakan catatan evaluasi dan rekomendasi tindak lanjut reviewer sebagai dasar perbaikan pada paruh kedua riset (minggu 9–16).
            </p>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600">
            <div className="flex items-start gap-2.5">
              <Hourglass className="mt-0.5 size-4 shrink-0 text-navy-600" aria-hidden />
              <div>
                <p className="font-medium text-slate-800">
                  {report
                    ? "Laporan Anda sedang menunggu penilaian Reviewer LPPM."
                    : "Belum ada penilaian karena laporan kemajuan belum diunggah."}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Setelah Reviewer LPPM menyelesaikan penilaian pada Sesi Monev, bagian ini akan langsung menampilkan:
                </p>
                <ul className="mt-2 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                  <li className="flex items-center gap-1.5">
                    <ClipboardCheck className="size-3.5 text-navy-600" aria-hidden />
                    Skor Capaian Kemajuan &amp; Penguasaan Metodologi (0–100)
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Lightbulb className="size-3.5 text-gold-600" aria-hidden />
                    Catatan Evaluasi &amp; Rekomendasi Tindak Lanjut Reviewer
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {report && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Laporan Terunggah</p>
              <h3 className="mt-1 font-semibold text-navy-800">{report.reportTitle}</h3>
              <p className="text-xs text-slate-500">Diunggah {formatDateTime(report.submittedAt)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <StatusBadge tone="info" dot={false}>
                Capaian {Number(report.estimatedPercentage).toFixed(0)}%
              </StatusBadge>
              <a
                href={`/api/monev/reports/${report.id}/file`}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-navy-700 ring-1 ring-navy-200 hover:bg-navy-50"
              >
                <FileDown className="size-3.5" /> PDF
              </a>
            </div>
          </div>
          <p className="mt-3 text-sm whitespace-pre-line text-slate-700">{report.researchProgressSummary}</p>
        </section>
      )}

      {monev.open && evaluations.length === 0 && app.status === "IN_PROGRESS" && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-navy-800">{report ? "Perbarui Laporan Kemajuan" : "Formulir Unggah Laporan Kemajuan"}</h3>
          <ReportForm
            key={report?.id ?? "new"}
            applicationId={app.id}
            hasFile={Boolean(report)}
            defaults={{
              reportTitle: report?.reportTitle ?? "",
              researchProgressSummary: report?.researchProgressSummary ?? "",
              estimatedPercentage: report ? String(Number(report.estimatedPercentage)) : "",
            }}
          />
        </section>
      )}

      <p className="text-center text-xs text-slate-500">
        Rekap logbook Anda otomatis tersedia bagi Reviewer LPPM.{" "}
        <Link href="/dashboard/student/logbook" className="font-medium text-navy-600 hover:underline">
          Lihat logbook →
        </Link>
      </p>
    </div>
  );
}
