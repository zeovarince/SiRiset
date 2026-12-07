"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { AlertCircle, FileCheck2, Loader2, Send } from "lucide-react";
import { submitApplicationAction } from "@/app/actions/applications";
import { CONVERSION_SCHEMES, type ApplicationField, type ApplyFormState } from "@/lib/application-schema";
import { cn } from "@/lib/utils";

const inputCls = (invalid?: boolean) =>
  cn(
    "block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-sm placeholder:text-slate-400 focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50",
    invalid
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
      : "border-slate-300 focus:border-navy-500 focus:ring-navy-500/20",
  );

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
      Daftar Riset Sekarang
    </button>
  );
}

/** Formulir pendaftaran awal — cukup judul/rencana singkat & paket konversi; Proposal PDF diunggah pasca-diterima dosen. */
export function ApplyForm({ vacancyId, disabled }: { vacancyId: string; disabled: boolean }) {
  const [state, formAction] = useActionState<ApplyFormState, FormData>(
    submitApplicationAction.bind(null, vacancyId),
    { nonce: 0 },
  );
  const fe: Partial<Record<ApplicationField, string>> = state.fieldErrors ?? {};
  const v = state.values;

  return (
    <form
      key={state.nonce}
      action={formAction}
      noValidate
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div>
        <h3 className="font-semibold text-navy-800">Formulir Minat &amp; Rencana Awal Riset</h3>
        <p className="text-xs text-slate-500">
          Cukup lengkapi judul rencana riset &amp; paket konversi SKS untuk diseleksi Dosen Peneliti. Proposal PDF baru diunggah pada tahap pengajuan setelah Anda diterima.
        </p>
      </div>

      {state.error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {state.error}
        </div>
      )}

      <fieldset disabled={disabled} className="space-y-5 disabled:opacity-60">
        <div>
          <label htmlFor="proposalTitle" className="mb-1.5 block text-sm font-medium text-slate-700">
            1. Judul / Rencana Singkat Riset Mahasiswa
          </label>
          <input
            id="proposalTitle"
            name="proposalTitle"
            defaultValue={v?.proposalTitle}
            maxLength={255}
            placeholder="contoh: Penerapan Algoritma ViT pada Citra CT-Scan Tumor Otak"
            aria-invalid={Boolean(fe.proposalTitle) || undefined}
            className={inputCls(Boolean(fe.proposalTitle))}
          />
          {fe.proposalTitle && <p className="mt-1 text-xs text-red-600">{fe.proposalTitle}</p>}
        </div>

        <div>
          <label htmlFor="conversionScheme" className="mb-1.5 block text-sm font-medium text-slate-700">
            2. Paket Konversi Mata Kuliah
          </label>
          <select
            id="conversionScheme"
            name="conversionScheme"
            defaultValue={v?.conversionScheme || "MB04"}
            className={inputCls(Boolean(fe.conversionScheme))}
          >
            {Object.entries(CONVERSION_SCHEMES).map(([code, s]) => (
              <option key={code} value={code}>
                {s.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">
            Mencakup: {CONVERSION_SCHEMES.MB04.courses.map((c) => `${c.name} (${c.credits} SKS)`).join(", ")}.
          </p>
          {fe.conversionScheme && <p className="mt-1 text-xs text-red-600">{fe.conversionScheme}</p>}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="includesKpConversion"
              defaultChecked={v?.includesKpConversion}
              className="mt-0.5 size-4 rounded border-slate-300 accent-navy-700"
            />
            <span>
              <span className="font-medium text-slate-800">3. Konversi Kerja Praktik (KP 2 SKS terpisah)</span>
              <span className="block text-xs text-slate-500">
                BR-02: topik &amp; laporan KP wajib berbeda dari proyek utama riset MBKM (no output duplication policy).
              </span>
            </span>
          </label>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-navy-200 bg-navy-50/70 p-4 text-xs text-navy-900">
          <FileCheck2 className="mt-0.5 size-5 shrink-0 text-navy-700" aria-hidden />
          <div>
            <p className="font-semibold text-navy-900">Proposal PDF belum wajib di tahap ini</p>
            <p className="mt-0.5 leading-relaxed text-navy-800">
              Anda tidak perlu mengunggah proposal saat mendaftar awal. Setelah Dosen Peneliti menerima lamaran Anda,
              formulir unggah Proposal PDF (maks 4 MB) akan terbuka otomatis di menu{" "}
              <strong>Status Pendaftaran</strong> sebagai syarat masuk ke E-Approval 3 pihak.
            </p>
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/dashboard/student/vacancies" className="text-center text-sm text-slate-500 hover:text-slate-700">
          Batal
        </Link>
        <SubmitButton disabled={disabled} />
      </div>
    </form>
  );
}
