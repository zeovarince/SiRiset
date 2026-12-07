"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AcademicStatus, RoleCode } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  authenticate,
  createSession,
  destroySession,
  getCurrentUser,
  isDemoMode,
  recordAudit,
} from "@/lib/auth";
import { checkLoginRateLimit, clearLoginFailures, recordLoginFailure } from "@/lib/rate-limit";
import {
  inferEntryYearFromNim,
  registerStudentSchema,
  type RegisterField,
  type RegisterFormValues,
  type RegisterState,
} from "@/lib/register-schema";
import { DEMO_ACCOUNTS, QUICK_DEMO_ACCOUNTS, canAccessPath, isDemoRole, isRole } from "@/lib/roles";

export type LoginState = { error?: string; nimNip?: string };

const loginSchema = z.object({
  nimNip: z
    .string()
    .trim()
    .regex(/^\d{8,20}$/, "NIM/NIP harus berupa 8–20 digit angka."),
  password: z.string().min(1, "Password wajib diisi."),
  next: z.string().optional(),
});

function safeNext(next: string | undefined): string {
  return next && /^\/dashboard(\/[\w\-/]*)?$/.test(next) ? next : "/dashboard";
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    nimNip: formData.get("nimNip"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  const nimNip = String(formData.get("nimNip") ?? "");
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Input tidak valid.", nimNip };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "local";
  const rateKey = `${ip}:${parsed.data.nimNip}`;
  const memLimit = checkLoginRateLimit(rateKey);
  let blockedRetrySec = memLimit.allowed ? 0 : memLimit.retryAfterSec;

  // Lapisan-2 (lintas serverless instance): cek kegagalan login 15 menit terakhir pada PostgreSQL audit_logs.
  if (blockedRetrySec === 0) {
    const windowStart = new Date(Date.now() - 15 * 60 * 1000);
    const recentFails = await prisma.auditLog.count({
      where: {
        actionName: "LOGIN_FAILED",
        entityId: parsed.data.nimNip,
        createdAt: { gte: windowStart },
      },
    });
    if (recentFails >= 10) {
      blockedRetrySec = 15 * 60;
    }
  }

  if (blockedRetrySec > 0) {
    await recordAudit({
      userId: null,
      action: "LOGIN_RATE_LIMITED",
      entityName: "users",
      entityId: parsed.data.nimNip,
      payload: { retryAfterSec: blockedRetrySec },
    });
    const minutes = Math.max(1, Math.ceil(blockedRetrySec / 60));
    return {
      error: `Terlalu banyak percobaan masuk gagal. Coba lagi dalam ${minutes} menit.`,
      nimNip,
    };
  }

  const user = await authenticate(parsed.data.nimNip, parsed.data.password);
  if (!user || user.roles.length === 0) {
    recordLoginFailure(rateKey);
    await recordAudit({
      userId: null,
      action: "LOGIN_FAILED",
      entityName: "users",
      entityId: parsed.data.nimNip,
    });
    return { error: "NIM/NIP atau password salah.", nimNip };
  }

  clearLoginFailures(rateKey);
  await createSession(user.id, user.roles[0]);
  await recordAudit({
    userId: user.id,
    action: "LOGIN",
    entityName: "users",
    entityId: user.id,
    payload: { role: user.roles[0] },
  });
  redirect(safeNext(parsed.data.next));
}

export async function logoutAction() {
  const user = await getCurrentUser();
  if (user) {
    await recordAudit({ userId: user.id, action: "LOGOUT", entityName: "users", entityId: user.id });
  }
  await destroySession();
  redirect("/login");
}

/** Ganti peran aktif di antara peran yang dimiliki pengguna saat ini. */
export async function switchRoleAction(formData: FormData) {
  const role = formData.get("role");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isRole(role) || !user.roles.includes(role)) redirect("/dashboard?denied=1");

  if (role !== user.activeRole) {
    await createSession(user.id, role);
    await recordAudit({
      userId: user.id,
      action: "SWITCH_ROLE",
      entityName: "users",
      entityId: user.id,
      payload: { from: user.activeRole, to: role },
    });
  }
  // Kembali ke halaman asal bila peran baru berhak mengaksesnya (mis. pintasan di halaman E-Approval).
  const next = String(formData.get("next") ?? "");
  redirect(next && safeNext(next) === next && canAccessPath(role, next) ? next : "/dashboard");
}

/**
 * Quick Demo Bar: ganti akun demo 1-klik tanpa logout-login (hanya DEMO_MODE & daftar putih).
 * Tetap di halaman yang sama bila peran baru berhak mengaksesnya.
 */
export async function quickSwitchAction(formData: FormData) {
  if (!isDemoMode()) redirect("/dashboard");
  const nimNip = String(formData.get("nimNip") ?? "");
  const role = formData.get("role");
  const entry = QUICK_DEMO_ACCOUNTS.find((a) => a.nimNip === nimNip && a.role === role);
  if (!entry) redirect("/dashboard");

  const target = await prisma.user.findUnique({ where: { nimNip: entry.nimNip }, include: { roles: true } });
  if (!target || !target.isActive || !target.roles.some((r) => r.roleCode === entry.role)) redirect("/login?demo=missing");

  const previous = await getCurrentUser();
  await createSession(target.id, entry.role);
  await recordAudit({
    userId: target.id,
    action: "DEMO_QUICK_SWITCH",
    entityName: "users",
    entityId: target.id,
    payload: { role: entry.role, fromUserId: previous?.id ?? null },
  });
  const next = String(formData.get("next") ?? "");
  redirect(next && safeNext(next) === next && canAccessPath(entry.role, next) ? next : "/dashboard");
}

/** Mode Demo: masuk sebagai akun representatif untuk peran tertentu (tanpa password). */
export async function demoLoginAction(formData: FormData) {
  if (!isDemoMode()) redirect("/login");

  const demoRole = formData.get("role");
  if (!isDemoRole(demoRole)) redirect("/login");

  const target = await prisma.user.findUnique({
    where: { nimNip: DEMO_ACCOUNTS[demoRole] },
    include: { roles: true },
  });
  if (!target || !target.isActive || !target.roles.some((r) => r.roleCode === demoRole)) {
    redirect("/login?demo=missing");
  }

  const previous = await getCurrentUser();
  await createSession(target.id, demoRole);
  await recordAudit({
    userId: target.id,
    action: "DEMO_LOGIN",
    entityName: "users",
    entityId: target.id,
    payload: { role: demoRole, fromUserId: previous?.id ?? null },
  });
  redirect("/dashboard");
}

/**
 * Registrasi akun mahasiswa baru (public /register).
 * Selalu menetapkan peran tunggal `MAHASISWA` (tidak pernah menerima peran dari klien)
 * dan membuat baris profil akademik pada tabel `students` secara atomik.
 */
export async function registerStudentAction(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const rawValues: RegisterFormValues = {
    nim: String(formData.get("nim") ?? "").trim(),
    fullName: String(formData.get("fullName") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    phoneNumber: String(formData.get("phoneNumber") ?? "").trim(),
    programStudy: String(formData.get("programStudy") ?? "S1 Teknik Informatika").trim() || "S1 Teknik Informatika",
    semester: String(formData.get("semester") ?? "5").trim(),
    gpa: String(formData.get("gpa") ?? "3.50").trim().replace(",", "."),
    totalCredits: String(formData.get("totalCredits") ?? "86").trim(),
    mandatoryPassedAll: formData.get("mandatoryPassedAll") === "on",
    academicAdvisorId: String(formData.get("academicAdvisorId") ?? "").trim(),
  };

  const parsed = registerStudentSchema.safeParse({
    ...rawValues,
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });

  if (!parsed.success) {
    const fieldErrors: Partial<Record<RegisterField, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as RegisterField | undefined;
      if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return {
      error: parsed.error.issues[0]?.message ?? "Periksa kembali data pendaftaran Anda.",
      fieldErrors,
      values: rawValues,
    };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "local";
  const rateKey = `register:${ip}`;
  const memLimit = checkLoginRateLimit(rateKey);
  if (!memLimit.allowed) {
    const minutes = Math.max(1, Math.ceil(memLimit.retryAfterSec / 60));
    return {
      error: `Terlalu banyak pendaftaran dari perangkat ini. Coba lagi dalam ${minutes} menit.`,
      values: rawValues,
    };
  }

  const windowStart = new Date(Date.now() - 15 * 60 * 1000);
  const recentRegs = await prisma.auditLog.count({
    where: {
      actionName: "REGISTER_STUDENT",
      ipAddress: ip,
      createdAt: { gte: windowStart },
    },
  });
  if (recentRegs >= 10) {
    return {
      error: "Batas pendaftaran sementara tercapai. Silakan coba lagi dalam 15 menit.",
      values: rawValues,
    };
  }

  const data = parsed.data;
  const resolvedEmail = data.email ?? `${data.nim}@student.trunojoyo.ac.id`;
  const [existingNim, existingEmail] = await Promise.all([
    prisma.user.findUnique({ where: { nimNip: data.nim }, select: { id: true } }),
    prisma.user.findUnique({ where: { email: resolvedEmail }, select: { id: true } }),
  ]);

  if (existingNim) {
    return {
      error: "NIM tersebut sudah terdaftar di SiRiset. Silakan masuk melalui halaman Login.",
      fieldErrors: { nim: "NIM sudah terdaftar." },
      values: rawValues,
    };
  }
  if (existingEmail) {
    return {
      error: "Alamat email tersebut sudah digunakan oleh akun lain.",
      fieldErrors: { email: "Email sudah digunakan." },
      values: rawValues,
    };
  }

  // Validasi Dosen Wali yang dipilih (harus user aktif ber-peran DOSEN_WALI), fallback ke default.
  let advisorId: string | null = null;
  if (data.academicAdvisorId) {
    const chosenAdvisor = await prisma.user.findFirst({
      where: {
        id: data.academicAdvisorId,
        isActive: true,
        roles: { some: { roleCode: RoleCode.DOSEN_WALI } },
      },
      select: { id: true },
    });
    advisorId = chosenAdvisor?.id ?? null;
  }
  if (!advisorId) {
    const defaultAdvisor = await prisma.user.findFirst({
      where: { isActive: true, roles: { some: { roleCode: RoleCode.DOSEN_WALI } } },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    advisorId = defaultAdvisor?.id ?? null;
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const entryYear = inferEntryYearFromNim(data.nim);
  const failedMandatoryCodes = data.mandatoryPassedAll ? [] : ["TIF301"];

  let createdUserId: string;
  try {
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          nimNip: data.nim,
          fullName: data.fullName,
          email: resolvedEmail,
          passwordHash,
          phoneNumber: data.phoneNumber ?? null,
          academicAdvisorId: advisorId,
          isActive: true,
        },
        select: { id: true },
      });

      await tx.userRole.create({
        data: {
          userId: user.id,
          roleCode: RoleCode.MAHASISWA,
        },
      });

      await tx.student.create({
        data: {
          userId: user.id,
          nim: data.nim,
          programStudy: data.programStudy,
          semester: data.semester,
          academicStatus: AcademicStatus.AKTIF,
          gpa: data.gpa.toFixed(2),
          totalCredits: data.totalCredits,
          failedMandatoryCodes,
          entryYear,
        },
      });

      return user;
    });
    createdUserId = created.id;
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "P2002") {
      return {
        error: "NIM atau email sudah terdaftar sebelumnya. Silakan periksa kembali.",
        values: rawValues,
      };
    }
    throw err;
  }

  recordLoginFailure(rateKey);
  await createSession(createdUserId, "MAHASISWA");
  await recordAudit({
    userId: createdUserId,
    action: "REGISTER_STUDENT",
    entityName: "students",
    entityId: createdUserId,
    payload: {
      nim: data.nim,
      programStudy: data.programStudy,
      semester: data.semester,
      gpa: Number(data.gpa.toFixed(2)),
    },
  });

  redirect("/dashboard?registered=1");
}
