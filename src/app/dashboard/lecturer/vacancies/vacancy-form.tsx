"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { AlertCircle, ChevronDown, FileDown, FilePlus2, FileText, Loader2, Pencil, Upload, X } from "lucide-react";
import { SkillTagInput } from "@/components/skill-tag-input";
import {
  QUOTA_MAX,
  QUOTA_MIN,
  type VacancyField,
  type VacancyFormState,
  type VacancyFormValues,
} from "@/lib/vacancy-schema";
import { cn } from "@/lib/utils";
import { saveVacancyAction } from "./actions";

const MAX_DRAFT_MB = 4;

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

const inputCls = (invalid?: boolean) =>
  cn(
    "block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-sm placeholder:text-slate-400 focus:ring-2 focus:outline-none",
    invalid
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
      : "border-slate-300 focus:border-navy-500 focus:ring-navy-500/20",
  );

function Field({
  id,
  label,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function SubmitButton({
  intent,
  variant,
  children,
}: {
  intent: "publish" | "draft" | "save";
  variant: "primary" | "secondary";
  children: React.ReactNode;
}) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("intent") === intent;
  return (
    <button
      type="submit"
      name="intent"
      value={intent}
      disabled={pending}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60",
        variant === "primary"
          ? "bg-navy-800 text-white hover:bg-navy-700"
          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
      )}
    >
      {mine && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export type EditingVacancy = VacancyFormValues & {
  id: string;
  status: string;
  applicantCount: number;
  draftFileName?: string | null;
  hasDraft?: boolean;
};

/**
 * Formulir publikasi / edit lowongan riset (FR-02.1).
 * Dibungkus panel yang dapat dibuka-tutup; otomatis terbuka saat edit atau saat belum ada lowongan.
 */
export function VacancyForm({
  editing,
  defaults,
  defaultOpen,
}: {
  editing?: EditingVacancy;
  defaults: VacancyFormValues;
  defaultOpen: boolean;
}) {
  const [state, formAction] = useActionState<VacancyFormState, FormData>(saveVacancyAction, { nonce: 0 });
  const [open, setOpen] = useState(defaultOpen || Boolean(editing));
  const draftInputRef = useRef<HTMLInputElement>(null);
  const [draftFile, setDraftFile] = useState<File | null>(null);
  const [draftClientError, setDraftClientError] = useState<string | null>(null);
  const v = state.values ?? editing ?? defaults;
  const fe = state.fieldErrors ?? {};
  const err = (k: VacancyField) => (k === "draftFile" ? draftClientError ?? fe.draftFile : fe[k]);
  const aria = (k: VacancyField) => ({
    "aria-invalid": Boolean(err(k)) || undefined,
    "aria-describedby": `${k}-msg`,
  });

  function onDraftChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setDraftClientError(null);
    if (f) {
      const lower = f.name.toLowerCase();
      if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
        setDraftClientError("Draft kasaran harus berformat .PDF atau .DOCX.");
      } else if (f.size > MAX_DRAFT_MB * 1024 * 1024) {
        setDraftClientError(`Ukuran berkas melebihi batas ${MAX_DRAFT_MB} MB.`);
      }
    }
    setDraftFile(f);
  }

  function clearDraft() {
    if (draftInputRef.current) draftInputRef.current.value = "";
    setDraftFile(null);
    setDraftClientError(null);
  }

  const isOpen = open || Boolean(state.error);

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-3 px-5 py-4 text-left"
      >
        <span className="grid size-9 place-items-center rounded-lg bg-gold-50 text-gold-600 ring-1 ring-gold-200">
          {editing ? <Pencil className="size-4" /> : <FilePlus2 className="size-4" />}
        </span>
        <span className="flex-1">
          <span className="block font-semibold text-navy-800">
            {editing ? "Edit Lowongan Riset" : "Publikasikan Lowongan Riset Baru"}
          </span>
          <span className="block text-xs text-slate-500">
            {editing
              ? editing.title
              : "Publikasikan topik riset MBKM lengkap dengan silabus & draft kasaran — menggantikan pengumuman informal di grup WhatsApp."}
          </span>
        </span>
        <ChevronDown className={cn("size-5 text-slate-400 transition-transform", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <form key={state.nonce} action={formAction} className="space-y-5 border-t border-slate-100 px-5 py-5" noValidate>
          {editing && <input type="hidden" name="vacancyId" value={editing.id} />}

          {state.error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {state.error}
            </div>
          )}

          <Field id="title" label="Judul Topik Riset" error={err("title")}>
            <input
              id="title"
              name="title"
              defaultValue={v.title}
              placeholder="contoh: Pengembangan Model Klasifikasi Citra Medis Berbasis Vision Transformer"
              className={inputCls(Boolean(err("title")))}
              {...aria("title")}
            />
          </Field>

          <Field
            id="description"
            label="Deskripsi Riset & Silabus Tugas Mahasiswa"
            hint="Jelaskan tujuan riset, ruang lingkup, dan rincian tugas teknis mahasiswa (minimal 50 karakter)."
            error={err("description")}
          >
            <textarea
              id="description"
              name="description"
              rows={6}
              defaultValue={v.description}
              placeholder={
                "Tujuan riset …\n\nTugas mahasiswa:\n1. Kurasi & augmentasi dataset\n2. Pelatihan dan fine-tuning model\n3. Evaluasi metrik & penulisan artikel"
              }
              className={inputCls(Boolean(err("description")))}
              {...aria("description")}
            />
          </Field>

          <Field
            id="draftFile"
            label="Unggah Draft Kasaran / Gambaran Riset (Opsional — PDF atau DOCX, maks 4 MB)"
            hint="Lampirkan gambaran awal topik, kerangka riset, atau ringkasan metodologi agar mahasiswa mudah memahami proyek sebelum mendaftar."
            error={err("draftFile")}
          >
            <input
              ref={draftInputRef}
              id="draftFile"
              name="draftFile"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={onDraftChange}
              className="sr-only"
              {...aria("draftFile")}
            />

            {editing?.hasDraft && !draftFile && (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-200 bg-navy-50/60 px-3 py-2 text-xs text-navy-900">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <FileText className="size-4 text-navy-700" aria-hidden />
                  Draft tersimpan: <strong className="truncate">{editing.draftFileName ?? "Draft_Riset"}</strong>
                </span>
                <div className="flex items-center gap-3">
                  <a
                    href={`/api/vacancies/${editing.id}/draft`}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1 font-semibold text-navy-700 hover:underline"
                  >
                    <FileDown className="size-3.5" /> Lihat / Unduh
                  </a>
                  <label className="inline-flex items-center gap-1.5 text-red-700">
                    <input type="checkbox" name="removeDraft" className="size-3.5 rounded accent-red-600" />
                    Hapus draft
                  </label>
                </div>
              </div>
            )}

            {draftFile ? (
              <div
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-2.5",
                  err("draftFile") ? "border-red-300 bg-red-50" : "border-slate-200 bg-white",
                )}
              >
                <FileText className="size-5 shrink-0 text-navy-600" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{draftFile.name}</p>
                  <p className="text-xs text-slate-500">{formatSize(draftFile.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={clearDraft}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  <X className="size-3.5" /> Hapus
                </button>
              </div>
            ) : (
              <label
                htmlFor="draftFile"
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-5 text-center text-sm transition hover:border-navy-400 hover:bg-navy-50/50",
                  err("draftFile") ? "border-red-300 bg-red-50/50" : "border-slate-300",
                )}
              >
                <Upload className="size-5 text-slate-400" aria-hidden />
                <span className="font-medium text-navy-700">
                  {editing?.hasDraft ? "Pilih berkas baru untuk mengganti draft kasaran" : "Pilih berkas draft kasaran riset"}
                </span>
                <span className="text-xs text-slate-500">Format .PDF atau .DOCX, maksimal {MAX_DRAFT_MB} MB</span>
              </label>
            )}
          </Field>

          <Field
            id="requiredSkills"
            label="Kualifikasi Keahlian"
            hint="Tekan Enter atau koma untuk menambah tag, atau pilih dari saran."
            error={err("requiredSkills")}
          >
            <SkillTagInput
              name="requiredSkills"
              defaultValue={v.requiredSkills}
              invalid={Boolean(err("requiredSkills"))}
              describedBy="requiredSkills-msg"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-3">
            <Field id="quota" label="Kuota Mahasiswa" hint={`${QUOTA_MIN}–${QUOTA_MAX} orang`} error={err("quota")}>
              <select
                id="quota"
                name="quota"
                defaultValue={v.quota}
                className={inputCls(Boolean(err("quota")))}
                {...aria("quota")}
              >
                {Array.from({ length: QUOTA_MAX - QUOTA_MIN + 1 }, (_, i) => QUOTA_MIN + i).map((n) => (
                  <option key={n} value={n}>
                    {n} mahasiswa
                  </option>
                ))}
              </select>
            </Field>

            <Field id="applicationStartDate" label="Tanggal Buka Pendaftaran" error={err("applicationStartDate")}>
              <input
                id="applicationStartDate"
                name="applicationStartDate"
                type="date"
                defaultValue={v.applicationStartDate}
                className={inputCls(Boolean(err("applicationStartDate")))}
                {...aria("applicationStartDate")}
              />
            </Field>

            <Field id="applicationEndDate" label="Tanggal Tutup Pendaftaran" error={err("applicationEndDate")}>
              <input
                id="applicationEndDate"
                name="applicationEndDate"
                type="date"
                defaultValue={v.applicationEndDate}
                className={inputCls(Boolean(err("applicationEndDate")))}
                {...aria("applicationEndDate")}
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            {editing ? (
              <>
                <Link href="/dashboard/lecturer/vacancies" className="mr-auto text-sm text-slate-500 hover:text-slate-700">
                  Batal
                </Link>
                {editing.status === "DRAFT" ? (
                  <>
                    <SubmitButton intent="draft" variant="secondary">
                      Simpan Draf
                    </SubmitButton>
                    <SubmitButton intent="publish" variant="primary">
                      Simpan & Publikasikan
                    </SubmitButton>
                  </>
                ) : (
                  <SubmitButton intent="save" variant="primary">
                    Simpan Perubahan
                  </SubmitButton>
                )}
              </>
            ) : (
              <>
                <SubmitButton intent="draft" variant="secondary">
                  Simpan sebagai Draf
                </SubmitButton>
                <SubmitButton intent="publish" variant="primary">
                  Publikasikan Lowongan
                </SubmitButton>
              </>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
