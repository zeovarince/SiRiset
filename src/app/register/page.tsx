import Link from "next/link";
import { redirect } from "next/navigation";
import { RoleCode } from "@prisma/client";
import { CheckCircle2 } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Daftar Akun Mahasiswa" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  const advisors = await prisma.user.findMany({
    where: { isActive: true, roles: { some: { roleCode: RoleCode.DOSEN_WALI } } },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, nimNip: true },
  });

  const highlights = [
    "Akun dan profil akademik otomatis tersimpan di database mahasiswa SiRiset.",
    "Langsung dapat mengecek kelayakan SIAKAD dan melamar lowongan riset hibah.",
    "Terhubung ke alur E-Approval 3 pihak (Dosen Wali, Dosen Peneliti, Kaprodi).",
  ];

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-navy-800 p-12 text-white lg:col-span-5 lg:flex">
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gold-500" aria-hidden />
        <Link href="/" className="w-fit">
          <BrandMark />
        </Link>
        <div>
          <p className="text-xs font-semibold tracking-wider text-gold-400 uppercase">
            Registrasi Mahasiswa MBKM Riset
          </p>
          <h1 className="mt-3 text-3xl leading-tight font-bold tracking-tight">
            Buat akun <span className="text-gold-400">Mahasiswa</span> untuk mulai mendaftar riset.
          </h1>
          <ul className="mt-6 space-y-3 text-sm text-navy-100">
            {highlights.map((text) => (
              <li key={text} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gold-400" aria-hidden />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-navy-300">
          Program Studi Teknik Informatika · Fakultas Teknik · Universitas Trunodjoyo Madura
        </p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-xl">
          <Link href="/" className="mb-6 inline-block lg:hidden">
            <BrandMark inverted={false} />
          </Link>
          <h2 className="text-2xl font-bold text-navy-800">Daftar Akun Mahasiswa</h2>
          <p className="mt-1 mb-6 text-sm text-slate-500">
            Lengkapi identitas dan data akademik Anda — setelah mendaftar Anda langsung masuk ke dasbor SiRiset.
          </p>

          <RegisterForm advisors={advisors} />

          <p className="mt-6 text-center text-sm text-slate-600">
            Sudah memiliki akun?{" "}
            <Link href="/login" className="font-semibold text-navy-700 hover:text-navy-900 hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
