"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle, Ban, Loader2, X } from "lucide-react";
import { cancelApplicationAction } from "@/app/actions/applications";

function ConfirmCancelButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Ban className="size-4" aria-hidden />}
      Ya, Batalkan Pendaftaran
    </button>
  );
}

/**
 * Tombol "Batalkan Pendaftaran" + dialog konfirmasi native `<dialog>`.
 * Hanya ditampilkan selama status pendaftaran masih SUBMITTED (menunggu seleksi dosen).
 */
export function CancelDialog({
  applicationId,
  vacancyTitle,
}: {
  applicationId: string;
  vacancyTitle: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = `cancel-app-${applicationId}`;

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    const dialog = dialogRef.current;
    if (!dialog || e.target !== dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const r = dialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) dialog.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 shadow-sm transition hover:bg-red-50"
      >
        <Ban className="size-3.5" aria-hidden />
        Batalkan Pendaftaran
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={handleBackdropClick}
        {...({ closedby: "any" } as Record<string, string>)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 shadow-2xl backdrop:bg-navy-950/60"
      >
        <form action={cancelApplicationAction} className="space-y-4 p-6 text-left">
          <input type="hidden" name="applicationId" value={applicationId} />

          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h1 id={titleId} className="text-base font-bold text-navy-800">
                Batalkan Pendaftaran Riset?
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Pendaftaran Anda pada topik <strong>{vacancyTitle}</strong> akan dibatalkan (status{" "}
                <code>CANCELLED</code>). Setelah dibatalkan, Anda dapat langsung memilih topik riset dosen lain.
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Tutup dialog"
            >
              <X className="size-4" />
            </button>
          </div>

          <div>
            <label htmlFor={`cancel-reason-${applicationId}`} className="mb-1 block text-xs font-medium text-slate-600">
              Alasan pembatalan <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              id={`cancel-reason-${applicationId}`}
              name="reason"
              rows={2}
              maxLength={500}
              placeholder="contoh: Ingin beralih ke topik riset lain yang lebih sesuai peminatan."
              className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-500 focus:ring-2 focus:ring-navy-500/20 focus:outline-none"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Kembali
            </button>
            <ConfirmCancelButton />
          </div>
        </form>
      </dialog>
    </>
  );
}
