"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, FileText, Loader2, Send, Upload, X } from "lucide-react";
import { uploadProposalAction, type ProposalUploadState } from "@/app/actions/applications";
import { cn } from "@/lib/utils";

const MAX_MB = 4;

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
      Unggah Proposal &amp; Mulai E-Approval 3 Pihak
    </button>
  );
}

/**
 * Formulir tahap pengajuan pasca-seleksi: mahasiswa mengunggah Proposal PDF setelah diterima dosen.
 * Setelah diunggah (magic bytes %PDF- valid), sistem langsung memicu Parallel Fork E-Approval 3 pihak.
 */
export function ProposalUploadForm({
  applicationId,
  proposalTitle,
  includesKp,
}: {
  applicationId: string;
  proposalTitle: string;
  includesKp: boolean;
}) {
  const [state, action] = useActionState<ProposalUploadState, FormData>(
    uploadProposalAction.bind(null, applicationId),
    { nonce: 0 },
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setClientError(null);
    if (f && !f.name.toLowerCase().endsWith(".pdf")) {
      setClientError("Berkas proposal harus berformat .PDF.");
    } else if (f && f.size > MAX_MB * 1024 * 1024) {
      setClientError(`Ukuran berkas melebihi batas ${MAX_MB} MB.`);
    }
    setFile(f);
  }

  function clearFile() {
    if (fileRef.current) fileRef.current.value = "";
    setFile(null);
    setClientError(null);
  }

  const displayError = clientError ?? state.error;

  return (
    <form key={state.nonce} action={action} noValidate className="space-y-4 rounded-xl border border-gold-300 bg-white p-4">
      <div>
        <p className="text-sm font-semibold text-navy-800">Tahap Pengajuan: Unggah Proposal Riset (.PDF)</p>
        <p className="mt-0.5 text-xs text-slate-500">
          Proposal PDF yang diunggah akan divalidasi (format &amp; integritas SHA-256 untuk QR pengesahan) lalu langsung
          diteruskan serentak ke Dosen Wali, Dosen Peneliti, dan Kaprodi.
        </p>
      </div>

      {displayError && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {displayError}
        </p>
      )}

      <div>
        <label htmlFor={`prop-title-${applicationId}`} className="mb-1 block text-xs font-medium text-slate-700">
          Finalisasi Judul Rencana Riset
        </label>
        <input
          id={`prop-title-${applicationId}`}
          name="proposalTitle"
          defaultValue={proposalTitle}
          maxLength={255}
          required
          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-navy-500 focus:ring-2 focus:ring-navy-500/20 focus:outline-none"
        />
      </div>

      <label className="flex items-center gap-2 text-xs text-slate-700">
        <input
          type="checkbox"
          name="includesKpConversion"
          defaultChecked={includesKp}
          className="size-4 rounded border-slate-300 accent-navy-700"
        />
        Sertakan Konversi Kerja Praktik (KP 2 SKS, topik terpisah — BR-02)
      </label>

      <div>
        <p className="mb-1.5 text-xs font-medium text-slate-700">
          Berkas Proposal Riset (.PDF, maks {MAX_MB} MB) <span className="text-red-500">*</span>
        </p>
        <input
          ref={fileRef}
          id={`prop-file-${applicationId}`}
          name="proposal"
          type="file"
          accept="application/pdf,.pdf"
          required
          onChange={onFileChange}
          className="sr-only"
        />
        {file ? (
          <div
            className={cn(
              "flex items-center gap-3 rounded-lg border px-3 py-2.5",
              clientError ? "border-red-300 bg-red-50" : "border-slate-200 bg-slate-50",
            )}
          >
            <FileText className="size-5 shrink-0 text-red-500" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{formatSize(file.size)}</p>
            </div>
            <button
              type="button"
              onClick={clearFile}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
            >
              <X className="size-3.5" /> Hapus
            </button>
          </div>
        ) : (
          <label
            htmlFor={`prop-file-${applicationId}`}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-5 text-center text-sm transition hover:border-navy-400 hover:bg-navy-50/50",
              displayError ? "border-red-300 bg-red-50/40" : "border-slate-300",
            )}
          >
            <Upload className="size-5 text-slate-400" aria-hidden />
            <span className="font-medium text-navy-700">Pilih berkas proposal PDF</span>
            <span className="text-xs text-slate-500">Wajib format .PDF asli, maksimal {MAX_MB} MB</span>
          </label>
        )}
      </div>

      <div className="flex justify-end">
        <SubmitButton disabled={Boolean(clientError)} />
      </div>
    </form>
  );
}
