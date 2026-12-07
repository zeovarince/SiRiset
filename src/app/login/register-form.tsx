"use client";

import { useActionState, useState } from "react";
import { AlertCircle, Eye, EyeOff, GraduationCap, Loader2, UserPlus } from "lucide-react";
import { registerStudentAction } from "@/app/actions/auth";
import { PROGRAM_STUDIES, type RegisterState } from "@/lib/register-schema";
import { cn } from "@/lib/utils";

export type AdvisorOption = { id: string; fullName: string; nimNip: string };

const inputCls = (hasError?: boolean) =>
  cn(
    "block w-full rounded-lg border px-3 py-2 text-sm shadow-sm placeholder:text-slate-400 focus:ring-2 focus:outline-none",
    hasError
      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
      : "border-slate-300 focus:border-navy-500 focus:ring-navy-500/20",
  );

export function RegisterForm({ advisors }: { advisors: AdvisorOption[] }) {
  const [state, formAction, pending] = useActionState<RegisterState, FormData>(registerStudentAction, {});
  const [showPassword, setShowPassword] = useState(false);
  const v = state.values;
  const err = state.fieldErrors ?? {};
  const defaultAdvisorId = v?.academicAdvisorId ?? advisors[0]?.id ?? "";

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{state.error}</span>
        </div>
      )}

      {/* Bagian 1: Identitas & Akun */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold tracking-wider text-navy-700 uppercase">
          1. Identitas &amp; Akun Mahasiswa
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-nim" className="mb-1 block text-sm font-medium text-slate-700">
              NIM <span className="text-red-500">*</span>
            </label>
            <input
              id="reg-nim"
              name="nim"
              inputMode="numeric"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              required
              defaultValue={v?.nim ?? ""}
              placeholder="contoh: 240411100063"
              className={inputCls(Boolean(err.nim))}
            />
            {err.nim && <p className="mt-1 text-xs text-red-600">{err.nim}</p>}
          </div>

          <div>
            <label htmlFor="reg-fullName" className="mb-1 block text-sm font-medium text-slate-700">
              Nama Lengkap <span className="text-red-500">*</span>
            </label>
            <input
              id="reg-fullName"
              name="fullName"
              autoComplete="name"
              required
              defaultValue={v?.fullName ?? ""}
              placeholder="sesuai KTM / SIAKAD"
              className={inputCls(Boolean(err.fullName))}
            />
            {err.fullName && <p className="mt-1 text-xs text-red-600">{err.fullName}</p>}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-email" className="mb-1 block text-sm font-medium text-slate-700">
              Email Mahasiswa <span className="text-xs font-normal text-slate-400">(opsional)</span>
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              enterKeyHint="next"
              defaultValue={v?.email ?? ""}
              placeholder="kosongkan untuk nim@student.trunojoyo.ac.id"
              className={inputCls(Boolean(err.email))}
            />
            {err.email && <p className="mt-1 text-xs text-red-600">{err.email}</p>}
          </div>

          <div>
            <label htmlFor="reg-phoneNumber" className="mb-1 block text-sm font-medium text-slate-700">
              No. WhatsApp <span className="text-xs font-normal text-slate-400">(opsional)</span>
            </label>
            <input
              id="reg-phoneNumber"
              name="phoneNumber"
              type="tel"
              autoComplete="tel"
              defaultValue={v?.phoneNumber ?? ""}
              placeholder="08xxxxxxxxxx"
              className={inputCls(Boolean(err.phoneNumber))}
            />
            {err.phoneNumber && <p className="mt-1 text-xs text-red-600">{err.phoneNumber}</p>}
          </div>
        </div>
      </fieldset>

      {/* Bagian 2: Profil Akademik (tersimpan di tabel students) */}
      <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <legend className="flex items-center gap-1.5 px-1 text-xs font-semibold tracking-wider text-navy-700 uppercase">
          <GraduationCap className="size-3.5 text-gold-600" aria-hidden />
          2. Data Akademik — SIAKAD (Simulasi / Dummy)
        </legend>
        <p className="text-xs text-slate-500">
          Nilai default (Status <strong>AKTIF</strong>, IPK ≥ 3,00, MK Wajib 100% lulus) langsung terhubung ke verifikasi
          kelayakan SIAKAD Simulasi agar alur pendaftaran bisa langsung diuji.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-programStudy" className="mb-1 block text-sm font-medium text-slate-700">
              Program Studi <span className="text-red-500">*</span>
            </label>
            <select
              id="reg-programStudy"
              name="programStudy"
              defaultValue={v?.programStudy ?? "S1 Teknik Informatika"}
              className={cn(inputCls(Boolean(err.programStudy)), "bg-white")}
            >
              {PROGRAM_STUDIES.map((prodi) => (
                <option key={prodi} value={prodi}>
                  {prodi}
                </option>
              ))}
            </select>
            {err.programStudy && <p className="mt-1 text-xs text-red-600">{err.programStudy}</p>}
          </div>

          <div>
            <label htmlFor="reg-academicAdvisorId" className="mb-1 block text-sm font-medium text-slate-700">
              Dosen Wali
            </label>
            <select
              id="reg-academicAdvisorId"
              name="academicAdvisorId"
              defaultValue={defaultAdvisorId}
              className={cn(inputCls(Boolean(err.academicAdvisorId)), "bg-white")}
            >
              {advisors.map((adv) => (
                <option key={adv.id} value={adv.id}>
                  {adv.fullName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="reg-semester" className="mb-1 block text-sm font-medium text-slate-700">
              Semester <span className="text-red-500">*</span>
            </label>
            <input
              id="reg-semester"
              name="semester"
              type="number"
              min={1}
              max={14}
              required
              defaultValue={v?.semester ?? "5"}
              className={cn(inputCls(Boolean(err.semester)), "bg-white")}
            />
            {err.semester && <p className="mt-1 text-xs text-red-600">{err.semester}</p>}
          </div>

          <div>
            <label htmlFor="reg-gpa" className="mb-1 block text-sm font-medium text-slate-700">
              IPK <span className="text-red-500">*</span>
            </label>
            <input
              id="reg-gpa"
              name="gpa"
              type="number"
              step="0.01"
              min={0}
              max={4}
              required
              defaultValue={v?.gpa ?? "3.65"}
              className={cn(inputCls(Boolean(err.gpa)), "bg-white")}
            />
            {err.gpa && <p className="mt-1 text-xs text-red-600">{err.gpa}</p>}
          </div>

          <div>
            <label htmlFor="reg-totalCredits" className="mb-1 block text-sm font-medium text-slate-700">
              SKS Lulus <span className="text-red-500">*</span>
            </label>
            <input
              id="reg-totalCredits"
              name="totalCredits"
              type="number"
              min={0}
              max={180}
              required
              defaultValue={v?.totalCredits ?? "86"}
              className={cn(inputCls(Boolean(err.totalCredits)), "bg-white")}
            />
            {err.totalCredits && <p className="mt-1 text-xs text-red-600">{err.totalCredits}</p>}
          </div>
        </div>

        <label className="flex items-start gap-2 pt-0.5 text-xs text-slate-600">
          <input
            type="checkbox"
            name="mandatoryPassedAll"
            defaultChecked={v?.mandatoryPassedAll ?? true}
            className="mt-0.5 size-4 rounded border-slate-300 text-navy-700 focus:ring-navy-500"
          />
          <span>
            Seluruh mata kuliah wajib semester 1–4 sudah lulus 100%{" "}
            <span className="text-slate-400">(syarat kelayakan MBKM Riset: IPK ≥ 3,00 &amp; MK wajib 100%)</span>
          </span>
        </label>
      </fieldset>

      {/* Bagian 3: Keamanan Akun */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold tracking-wider text-navy-700 uppercase">
          3. Keamanan Akun
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                Password <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:text-navy-900"
              >
                {showPassword ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
                {showPassword ? "Sembunyikan" : "Tampilkan"}
              </button>
            </div>
            <input
              id="reg-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              enterKeyHint="next"
              minLength={8}
              required
              placeholder="minimal 8 karakter"
              className={inputCls(Boolean(err.password))}
            />
            {err.password && <p className="mt-1 text-xs text-red-600">{err.password}</p>}
          </div>

          <div>
            <label htmlFor="reg-confirmPassword" className="mb-1 block text-sm font-medium text-slate-700">
              Konfirmasi Password <span className="text-red-500">*</span>
            </label>
            <input
              id="reg-confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              enterKeyHint="done"
              minLength={8}
              required
              placeholder="ulangi password"
              className={inputCls(Boolean(err.confirmPassword))}
            />
            {err.confirmPassword && <p className="mt-1 text-xs text-red-600">{err.confirmPassword}</p>}
          </div>
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-navy-700 disabled:opacity-70"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
        Daftar Akun Mahasiswa
      </button>
    </form>
  );
}
