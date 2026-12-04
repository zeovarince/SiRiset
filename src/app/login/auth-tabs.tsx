"use client";

import { useState, type ReactNode } from "react";
import { LogIn, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { LoginForm } from "./login-form";
import { RegisterForm, type AdvisorOption } from "./register-form";

export function AuthTabs({
  initialMode,
  next,
  advisors,
  demoPanel,
}: {
  initialMode: "login" | "register";
  next?: string;
  advisors: AdvisorOption[];
  demoPanel?: ReactNode;
}) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  return (
    <div className={cn("w-full transition-all", mode === "register" ? "max-w-xl" : "max-w-sm")}>
      <div
        role="tablist"
        aria-label="Pilih masuk atau daftar akun mahasiswa"
        className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => setMode("login")}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition",
            mode === "login"
              ? "bg-white text-navy-800 shadow-sm"
              : "text-slate-600 hover:text-navy-800",
          )}
        >
          <LogIn className="size-4" aria-hidden />
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => setMode("register")}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition",
            mode === "register"
              ? "bg-white text-navy-800 shadow-sm"
              : "text-slate-600 hover:text-navy-800",
          )}
        >
          <UserPlus className="size-4" aria-hidden />
          Daftar Mahasiswa
        </button>
      </div>

      {mode === "login" ? (
        <div>
          <h2 className="text-2xl font-bold text-navy-800">Masuk ke SiRiset</h2>
          <p className="mt-1 mb-6 text-sm text-slate-500">Gunakan NIM (mahasiswa) atau NIP (dosen/tendik).</p>

          <LoginForm next={next} />

          <p className="mt-5 text-center text-sm text-slate-600">
            Mahasiswa baru?{" "}
            <button
              type="button"
              onClick={() => setMode("register")}
              className="font-semibold text-navy-700 hover:text-navy-900 hover:underline"
            >
              Daftar akun mahasiswa
            </button>
          </p>

          {demoPanel}
        </div>
      ) : (
        <div>
          <h2 className="text-2xl font-bold text-navy-800">Daftar Akun Mahasiswa</h2>
          <p className="mt-1 mb-5 text-sm text-slate-500">
            Data tersimpan di database mahasiswa SiRiset dan langsung aktif untuk mendaftar lowongan riset.
          </p>

          <RegisterForm advisors={advisors} />

          <p className="mt-5 text-center text-sm text-slate-600">
            Sudah memiliki akun?{" "}
            <button
              type="button"
              onClick={() => setMode("login")}
              className="font-semibold text-navy-700 hover:text-navy-900 hover:underline"
            >
              Masuk di sini
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
