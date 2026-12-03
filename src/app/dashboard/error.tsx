"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function DashboardErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto my-10 max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
        <AlertTriangle className="size-6" aria-hidden />
      </div>
      <h2 className="mt-4 text-lg font-bold text-navy-800">Gagal Memuat Halaman Dasbor</h2>
      <p className="mt-1.5 text-sm text-slate-600">
        Terjadi kendala saat mengambil data dari server. Silakan coba ulangi atau kembali ke ringkasan dasbor.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700"
        >
          <RotateCcw className="size-4" /> Muat Ulang
        </button>
        <Link
          href="/dashboard"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Beranda Dasbor
        </Link>
      </div>
    </div>
  );
}
