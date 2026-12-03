import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="bg-navy-800 px-6 py-4">
        <BrandMark />
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
          <Compass className="size-8" aria-hidden />
        </div>
        <p className="mt-5 text-xs font-semibold tracking-wider text-gold-600 uppercase">Kesalahan 404</p>
        <h1 className="mt-1 text-2xl font-bold text-navy-800">Halaman Tidak Ditemukan</h1>
        <p className="mt-2 text-sm text-slate-600">
          Tautan yang Anda tuju tidak tersedia atau berkas riset tidak dapat diakses.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
          >
            <ArrowLeft className="size-4" /> Kembali ke Dasbor
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Beranda
          </Link>
        </div>
      </main>
    </div>
  );
}
