"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-16 text-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle className="size-7" aria-hidden />
        </div>
        <h1 className="mt-4 text-xl font-bold text-navy-800">Terjadi Gangguan Sementara</h1>
        <p className="mt-2 text-sm text-slate-600">
          Permintaan Anda tidak dapat diproses saat ini. Silakan coba muat ulang beberapa saat lagi.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
          >
            <RotateCcw className="size-4" /> Coba Lagi
          </button>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
