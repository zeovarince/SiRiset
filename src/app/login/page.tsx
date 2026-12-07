import Link from "next/link";
import { redirect } from "next/navigation";
import { RoleCode } from "@prisma/client";
import { demoLoginAction } from "@/app/actions/auth";
import { BrandMark } from "@/components/brand-mark";
import { getCurrentUser, isDemoMode } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEMO_ACCOUNTS, DEMO_ROLES, ROLE_LABELS } from "@/lib/roles";
import { AuthTabs } from "./auth-tabs";

export const metadata = { title: "Masuk & Daftar Mahasiswa" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; demo?: string; mode?: string }>;
}) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { next, demo, mode } = await searchParams;
  const initialMode: "login" | "register" = mode === "register" ? "register" : "login";

  const demoMode = isDemoMode();
  const [demoUsers, advisors] = await Promise.all([
    demoMode
      ? prisma.user.findMany({
          where: { nimNip: { in: Object.values(DEMO_ACCOUNTS) } },
          select: { nimNip: true, fullName: true },
        })
      : Promise.resolve([]),
    prisma.user.findMany({
      where: { isActive: true, roles: { some: { roleCode: RoleCode.DOSEN_WALI } } },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, nimNip: true },
    }),
  ]);
  const nameOf = new Map(demoUsers.map((u) => [u.nimNip, u.fullName]));

  const demoPanel = demoMode ? (
    <div className="mt-7 rounded-xl border border-gold-200 bg-gold-50/60 p-4">
      <p className="text-xs font-semibold text-navy-800">
        <span className="mr-2 rounded bg-gold-500 px-1.5 py-0.5 text-[10px] text-navy-900">DEMO</span>
        Masuk cepat sebagai
      </p>
      {demo === "missing" && (
        <p className="mt-2 text-xs text-red-700">Akun demo belum tersedia. Jalankan `npm run db:seed`.</p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {DEMO_ROLES.map((role) => {
          const name = nameOf.get(DEMO_ACCOUNTS[role]);
          return (
            <form key={role} action={demoLoginAction}>
              <input type="hidden" name="role" value={role} />
              <button
                type="submit"
                disabled={!name}
                title={name}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-xs transition hover:border-navy-300 hover:bg-navy-50 disabled:opacity-50"
              >
                <span className="block font-semibold text-navy-800">{ROLE_LABELS[role]}</span>
                <span className="block truncate text-slate-500">{name ?? "—"}</span>
              </button>
            </form>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] text-slate-500">Password default seluruh akun seed: password123</p>
    </div>
  ) : null;

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-navy-800 p-12 text-white lg:col-span-5 lg:flex">
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gold-500" aria-hidden />
        <Link href="/" className="w-fit">
          <BrandMark />
        </Link>
        <div>
          <h1 className="text-4xl leading-tight font-bold tracking-tight">
            Satu pintu untuk seluruh siklus <span className="text-gold-400">MBKM Riset</span>.
          </h1>
          <p className="mt-4 max-w-md text-navy-100">
            Lowongan topik &amp; draft kasaran riset, pendaftaran, e-approval simultan, logbook mingguan, monev LPPM,
            hingga konversi nilai 20 SKS — terintegrasi tanpa berkas kertas.
          </p>
        </div>
        <p className="text-xs text-navy-300">
          Program Studi Teknik Informatika · Fakultas Teknik · Universitas Trunodjoyo Madura
        </p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="flex w-full flex-col items-center">
          <Link href="/" className="mb-6 lg:hidden">
            <BrandMark inverted={false} />
          </Link>
          <AuthTabs initialMode={initialMode} next={next} advisors={advisors} demoPanel={demoPanel} />
        </div>
      </section>
    </div>
  );
}
