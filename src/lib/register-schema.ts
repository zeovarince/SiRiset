/**
 * Skema validasi registrasi akun mahasiswa baru SiRiset.
 * Dipakai bersama oleh Server Action `registerStudentAction` dan komponen formulir `/register`.
 */
import { z } from "zod";

export const PROGRAM_STUDIES = [
  "S1 Teknik Informatika",
  "S1 Sistem Informasi",
  "S1 Teknik Elektro",
  "S1 Teknik Industri",
  "S1 Teknik Mesin",
  "S1 Teknik Mekatronika",
] as const;

export const registerStudentSchema = z
  .object({
    nim: z
      .string({ required_error: "NIM wajib diisi." })
      .trim()
      .regex(/^\d{8,20}$/, "NIM harus berupa 8–20 digit angka (contoh: 240411100063)."),
    fullName: z
      .string({ required_error: "Nama lengkap wajib diisi." })
      .trim()
      .min(3, "Nama lengkap minimal 3 karakter.")
      .max(120, "Nama lengkap maksimal 120 karakter."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(160, "Email terlalu panjang.")
      .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Format email tidak valid.")
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined)),
    phoneNumber: z
      .string()
      .trim()
      .max(25, "Nomor HP/WhatsApp maksimal 25 karakter.")
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined)),
    programStudy: z
      .string()
      .trim()
      .min(3, "Program studi wajib dipilih.")
      .max(100, "Program studi terlalu panjang.")
      .default("S1 Teknik Informatika"),
    semester: z.coerce
      .number({ invalid_type_error: "Semester harus berupa angka." })
      .int("Semester harus berupa bilangan bulat.")
      .min(1, "Semester minimal 1.")
      .max(14, "Semester maksimal 14."),
    gpa: z.coerce
      .number({ invalid_type_error: "IPK harus berupa angka (contoh: 3.75)." })
      .min(0, "IPK minimal 0.00.")
      .max(4, "IPK maksimal 4.00."),
    totalCredits: z.coerce
      .number({ invalid_type_error: "Total SKS lulus harus berupa angka." })
      .int("Total SKS harus berupa bilangan bulat.")
      .min(0, "Total SKS minimal 0.")
      .max(180, "Total SKS maksimal 180."),
    mandatoryPassedAll: z.boolean().default(true),
    academicAdvisorId: z.string().trim().optional(),
    password: z
      .string({ required_error: "Password wajib diisi." })
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password maksimal 72 karakter."),
    confirmPassword: z.string({ required_error: "Konfirmasi password wajib diisi." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok.",
    path: ["confirmPassword"],
  });

export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;
export type RegisterField = keyof RegisterStudentInput;

export type RegisterFormValues = {
  nim: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  programStudy: string;
  semester: string;
  gpa: string;
  totalCredits: string;
  mandatoryPassedAll: boolean;
  academicAdvisorId: string;
};

export type RegisterState = {
  error?: string;
  fieldErrors?: Partial<Record<RegisterField, string>>;
  values?: RegisterFormValues;
};

/** Tebak tahun masuk (angkatan) dari 2 digit awal NIM UTM (mis. 240411100020 → 2024). */
export function inferEntryYearFromNim(nim: string): number | null {
  const prefix = Number.parseInt(nim.slice(0, 2), 10);
  if (!Number.isNaN(prefix) && prefix >= 18 && prefix <= 35) {
    return 2000 + prefix;
  }
  return null;
}
