import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Hourglass,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { switchRoleAction } from "@/app/actions/auth";
import { NavIcon } from "@/components/nav-icon";
import { countPendingApplicantsForLecturer } from "@/lib/applications";
import { countPendingApprovals } from "@/lib/approvals";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, navItemsForRole } from "@/lib/roles";

export const metadata = { title: "Beranda" };

export default async function DashboardHomePage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string; registered?: string }>;
}) {
  const { denied, registered } = await searchParams;
  const user = await requireUser();

  const [
    publishedVacancies,
    totalApplications,
    activeParticipants,
    pendingApprovals,
    pendingOwnApplicants,
    studentProfile,
  ] = await Promise.all([
    prisma.researchVacancy.count({ where: { status: "PUBLISHED" } }),
    prisma.application.count(),
    prisma.application.count({ where: { status: "IN_PROGRESS" } }),
    countPendingApprovals(user),
    user.roles.includes("DOSEN_PENELITI") ? countPendingApplicantsForLecturer(user.id) : Promise.resolve(0),
    user.activeRole === "MAHASISWA"
      ? prisma.student.findUnique({
          where: { userId: user.id },
          select: { programStudy: true, semester: true, gpa: true, totalCredits: true, academicStatus: true },
        })
      : Promise.resolve(null),
  ]);

  const stats = [
    { label: "Lowongan riset dibuka", value: publishedVacancies, icon: Briefcase },
    { label: "Total pendaftaran", value: totalApplications, icon: Users },
    { label: "Peserta riset aktif", value: activeParticipants, icon: BadgeCheck },
    { label: "Menunggu approval Anda", value: pendingApprovals, icon: Hourglass },
  ];

  const modules = navItemsForRole(user.activeRole);

  return (
    <div className="space-y-6">
      {registered && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900 sm:flex-row sm:items-center"
        >
          <CheckCircle2 className="size-4 shrink-0 text-green-700" aria-hidden />
          <p className="flex-1">
            <strong>Registrasi berhasil!</strong> Akun dan profil akademik Anda sudah tersimpan di database mahasiswa
            SiRiset. Anda dapat langsung menelusuri dan melamar lowongan riset.
          </p>
          <Link
            href="/dashboard/student/vacancies"
            className="inline-flex items-center gap-1 font-semibold text-green-800 hover:underline"
          >
            Buka Katalog Riset <ArrowRight className="size-4" />
          </Link>
        </div>
      )}

      {denied && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Halaman tersebut tidak dapat diakses oleh peran <strong>{ROLE_LABELS[user.activeRole]}</strong>. Ganti
            peran melalui Role Switcher bila Anda memiliki akses lain.
          </p>
        </div>
      )}

      {pendingOwnApplicants > 0 && user.activeRole === "DOSEN_PENELITI" && (
        <div className="flex flex-col gap-3 rounded-xl border border-gold-300 bg-gold-50 px-4 py-3 text-sm text-navy-900 sm:flex-row sm:items-center">
          <UserCheck className="size-4 shrink-0 text-gold-700" aria-hidden />
          <p className="flex-1">
            Ada <strong>{pendingOwnApplicants} pelamar riset baru</strong> yang menunggu keputusan seleksi Anda pada
            lowongan riset Anda.
          </p>
          <Link
            href="/dashboard/lecturer/applicants"
            className="inline-flex items-center gap-1 font-semibold text-navy-800 hover:underline"
          >
            Buka Seleksi Pelamar <ArrowRight className="size-4" />
          </Link>
        </div>
      )}

      {pendingOwnApplicants > 0 && user.activeRole !== "DOSEN_PENELITI" && user.roles.includes("DOSEN_PENELITI") && (
        <form
          action={switchRoleAction}
          className="flex flex-col gap-3 rounded-xl border border-navy-200 bg-navy-50 px-4 py-3 text-sm text-navy-900 sm:flex-row sm:items-center"
        >
          <ArrowLeftRight className="size-4 shrink-0 text-navy-700" aria-hidden />
          <p className="flex-1">
            Anda juga memiliki <strong>{pendingOwnApplicants} pelamar riset baru</strong> yang menunggu seleksi pada peran{" "}
            <strong>Dosen Peneliti</strong>.
          </p>
          <input type="hidden" name="role" value="DOSEN_PENELITI" />
          <input type="hidden" name="next" value="/dashboard/lecturer/applicants" />
          <button type="submit" className="font-semibold text-navy-700 hover:text-navy-900 hover:underline">
            Beralih ke Dosen Peneliti &amp; Seleksi →
          </button>
        </form>
      )}

      <section className="relative overflow-hidden rounded-2xl bg-navy-800 px-6 py-7 text-white sm:px-8">
        <div className="absolute inset-y-0 right-0 w-1.5 bg-gold-500" aria-hidden />
        <p className="text-sm font-medium text-gold-400">Selamat datang kembali,</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{user.fullName}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-gold-500 px-3 py-0.5 font-semibold text-navy-900">
            {ROLE_LABELS[user.activeRole]}
          </span>
          <span className="text-navy-200">
            {user.nimNip.length > 12 ? "NIP" : "NIM"} {user.nimNip}
          </span>
          {studentProfile && (
            <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs font-medium text-navy-100">
              {studentProfile.programStudy} · Sem {studentProfile.semester} · IPK {Number(studentProfile.gpa).toFixed(2)} ·{" "}
              {studentProfile.totalCredits} SKS ({studentProfile.academicStatus})
            </span>
          )}
        </div>
        <p className="mt-4 max-w-2xl text-sm text-navy-100">{ROLE_DESCRIPTIONS[user.activeRole]}</p>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Ringkasan">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">{s.label}</p>
              <s.icon className="size-4 text-navy-400" aria-hidden />
            </div>
            <p className="mt-2 text-3xl font-bold text-navy-800 tabular-nums">{s.value}</p>
          </div>
        ))}
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Modul untuk peran {ROLE_LABELS[user.activeRole]}</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-navy-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-lg bg-navy-50 text-navy-700">
                  <NavIcon name={m.icon} className="size-5" />
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                  Fase {m.phase}
                </span>
              </div>
              <p className="mt-4 font-semibold text-navy-800">{m.label}</p>
              <p className="mt-1 flex-1 text-sm text-slate-500">{m.description}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-navy-600 group-hover:text-navy-800">
                Buka modul <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
