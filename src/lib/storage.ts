/**
 * Penyimpanan berkas privat (NFR-06) dengan multi-driver:
 * - Vercel Blob Private Store (`STORAGE_DRIVER="vercel-blob"`, otomatis aktif bila `BLOB_READ_WRITE_TOKEN` / `BLOB_STORE_ID` tersedia)
 * - Supabase Private Bucket   (`STORAGE_DRIVER="supabase"`)
 * - Lokal offline             (`STORAGE_DRIVER="local"`, di luar `public/`)
 *
 * Keamanan:
 * - Seluruh store cloud bersifat PRIVATE; berkas hanya diakses server-side via route handler terotorisasi (RBAC + anti-IDOR).
 * - Nama berkas diacak dengan UUIDv4 → mencegah path traversal & overwrite.
 * - Validasi ganda: ekstensi/MIME dan magic bytes (PDF "%PDF-", PNG, JPEG).
 * - Batas default PDF 4 MB agar aman di bawah limit keras 4.5 MB Vercel Serverless Functions.
 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { del as blobDel, get as blobGet, put as blobPut } from "@vercel/blob";

export const MAX_PDF_MB = Math.max(1, Number(process.env.MAX_FILE_SIZE_MB ?? 4) || 4);
export const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // NFR-06: 2 MB untuk gambar/bukti logbook

const DEFAULT_BUCKET = "siriset-uploads";
const KEY_PATTERN = /^[a-z-]+\/[0-9a-f-]{36}\.(pdf|png|jpg|docx)$/;

function localRoot(): string {
  const custom = process.env["UPLOAD_DIR"]?.trim();
  const base = globalThis.process.cwd();
  return custom ? path.resolve(base, custom) : path.join(base, "storage", "uploads");
}

export type StorageDriver = "vercel-blob" | "supabase" | "local";
export type StorageCategory = "proposals" | "reports" | "outputs" | "logbooks" | "vacancy-drafts";
export type StoredExt = "pdf" | "png" | "jpg" | "docx";

export const CONTENT_TYPES: Record<StoredExt, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export class UploadError extends Error {}

export function storageBucketName(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || DEFAULT_BUCKET;
}

export function isVercelBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim() || process.env.BLOB_STORE_ID?.trim());
}

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export function getStorageDriver(): StorageDriver {
  const explicit = process.env.STORAGE_DRIVER?.trim().toLowerCase();
  if (explicit === "vercel-blob" || explicit === "blob") return "vercel-blob";
  if (explicit === "supabase") return "supabase";
  if (explicit === "local") return "local";
  if (isVercelBlobConfigured()) return "vercel-blob";
  if (isSupabaseStorageConfigured()) return "supabase";
  return "local";
}

export function isActiveStorageConfigured(): boolean {
  const driver = getStorageDriver();
  if (driver === "vercel-blob") return isVercelBlobConfigured();
  if (driver === "supabase") return isSupabaseStorageConfigured();
  return true;
}

const globalForStorage = globalThis as unknown as { sirisetSupabaseStorage?: SupabaseClient };

function getSupabaseAdmin(): SupabaseClient {
  if (!globalForStorage.sirisetSupabaseStorage) {
    const url = process.env.SUPABASE_URL?.trim();
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!url || !key) {
      throw new Error("SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diset saat menggunakan Supabase Storage.");
    }
    globalForStorage.sirisetSupabaseStorage = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return globalForStorage.sirisetSupabaseStorage;
}

/** Validasi berkas PDF dari FormData; melempar UploadError dengan pesan ramah pengguna. */
export async function readPdfUpload(value: FormDataEntryValue | null, label = "Berkas"): Promise<Buffer> {
  if (!(value instanceof File) || value.size === 0) throw new UploadError(`${label} (.PDF) wajib diunggah.`);
  if (value.size > MAX_PDF_BYTES) {
    throw new UploadError(`${label} melebihi batas ${MAX_PDF_MB} MB.`);
  }
  if (!value.name.toLowerCase().endsWith(".pdf") || (value.type && value.type !== "application/pdf")) {
    throw new UploadError(`${label} harus berformat .PDF.`);
  }
  const bytes = Buffer.from(await value.arrayBuffer());
  if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new UploadError(`${label} bukan dokumen PDF yang valid.`);
  }
  return bytes;
}

/** Deteksi jenis berkas dari magic bytes (bukan dari nama/ekstensi yang bisa dipalsukan). */
function sniff(bytes: Buffer): StoredExt | null {
  if (bytes.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  // DOCX adalah arsip ZIP (PK\x03\x04) yang memuat entri XML OpenXML (word/ & [Content_Types].xml)
  if (
    bytes.length >= 30 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04 &&
    bytes.includes(Buffer.from("[Content_Types].xml", "latin1")) &&
    bytes.includes(Buffer.from("word/", "latin1"))
  ) {
    return "docx";
  }
  return null;
}

/** Bersihkan nama berkas asli untuk tampilan & Content-Disposition agar aman dari karakter kontrol/path traversal. */
export function sanitizeDisplayFilename(name: string, fallback: string): string {
  const base = path.basename(name).replace(/[^\w.\- ()]/g, "_").replace(/\s+/g, " ").trim();
  return base.length > 0 ? base.slice(0, 120) : fallback;
}

/**
 * Validasi berkas draft kasaran / gambaran riset dosen: PDF atau DOCX (maks MAX_PDF_MB, default 4 MB).
 * Mengembalikan null bila tidak ada berkas yang dipilih (opsional).
 */
export async function readVacancyDraftUpload(
  value: FormDataEntryValue | null,
  label = "Draft kasaran riset",
): Promise<{ bytes: Buffer; ext: "pdf" | "docx"; originalName: string } | null> {
  if (!(value instanceof File) || value.size === 0) return null;
  if (value.size > MAX_PDF_BYTES) {
    throw new UploadError(`${label} melebihi batas ${MAX_PDF_MB} MB.`);
  }
  const lower = value.name.toLowerCase();
  if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
    throw new UploadError(`${label} harus berformat .PDF atau .DOCX.`);
  }
  const bytes = Buffer.from(await value.arrayBuffer());
  const detected = sniff(bytes);
  if (detected !== "pdf" && detected !== "docx") {
    throw new UploadError(`${label} bukan dokumen PDF atau DOCX yang valid.`);
  }
  if ((lower.endsWith(".pdf") && detected !== "pdf") || (lower.endsWith(".docx") && detected !== "docx")) {
    throw new UploadError(`Isi berkas ${label.toLowerCase()} tidak sesuai dengan ekstensinya.`);
  }
  return {
    bytes,
    ext: detected,
    originalName: sanitizeDisplayFilename(value.name, `Draft_Riset.${detected}`),
  };
}

/**
 * Validasi berkas bukti logbook/luaran: JPG/PNG (maks 2 MB) atau PDF (maks MAX_PDF_MB, default 4 MB).
 * Mengembalikan null bila tidak ada berkas yang dipilih (bukti bersifat opsional per-field).
 */
export async function readEvidenceUpload(
  value: FormDataEntryValue | null,
  label = "Berkas bukti",
): Promise<{ bytes: Buffer; ext: StoredExt } | null> {
  if (!(value instanceof File) || value.size === 0) return null;
  if (value.size > MAX_PDF_BYTES) throw new UploadError(`${label} melebihi batas ${MAX_PDF_MB} MB.`);
  const name = value.name.toLowerCase();
  if (!/\.(pdf|png|jpe?g)$/.test(name)) throw new UploadError(`${label} harus berformat JPG, PNG, atau PDF.`);
  const bytes = Buffer.from(await value.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext || ext === "docx") throw new UploadError(`${label} bukan gambar JPG/PNG atau PDF yang valid.`);
  if (ext !== "pdf" && bytes.length > MAX_IMAGE_BYTES) {
    throw new UploadError(`Gambar ${label.toLowerCase()} melebihi batas 2 MB.`);
  }
  return { bytes, ext };
}

export function extOfKey(key: string): StoredExt | null {
  const m = key.match(/\.(pdf|png|jpg|docx)$/);
  return m ? (m[1] as StoredExt) : null;
}

function resolveLocalKey(key: string): string | null {
  if (!KEY_PATTERN.test(key)) return null;
  const root = localRoot();
  const target = path.join(root, key);
  return target.startsWith(root + path.sep) ? target : null;
}

async function writeToDriver(key: string, bytes: Buffer, ext: StoredExt, overwrite: boolean): Promise<string> {
  const driver = getStorageDriver();
  if (driver === "vercel-blob") {
    await blobPut(key, bytes, {
      access: "private",
      contentType: CONTENT_TYPES[ext],
      addRandomSuffix: false,
      allowOverwrite: overwrite,
    });
    return key;
  }
  if (driver === "supabase") {
    const { error } = await getSupabaseAdmin()
      .storage.from(storageBucketName())
      .upload(key, bytes, { contentType: CONTENT_TYPES[ext], upsert: overwrite });
    if (error) throw new Error(`Gagal mengunggah berkas ke Supabase Storage: ${error.message}`);
    return key;
  }
  const target = resolveLocalKey(key);
  if (!target) throw new Error(`Storage key tidak valid: ${key}`);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes, overwrite ? undefined : { flag: "wx" });
  return key;
}

/** Simpan berkas ke kategori pada driver aktif, kembalikan storage key (mis. "logbooks/<uuid>.png"). */
export async function saveUpload(category: StorageCategory, bytes: Buffer, ext: StoredExt): Promise<string> {
  const key = `${category}/${randomUUID()}.${ext}`;
  return writeToDriver(key, bytes, ext, false);
}

/** Simpan berkas pada key deterministik (dipakai prisma/seed.ts untuk berkas demo idempoten). */
export async function saveUploadAtKey(key: string, bytes: Buffer, ext: StoredExt): Promise<string> {
  if (!KEY_PATTERN.test(key)) throw new Error(`Storage key tidak valid: ${key}`);
  return writeToDriver(key, bytes, ext, true);
}

/** Simpan PDF ke folder kategori, kembalikan storage key (mis. "proposals/<uuid>.pdf"). */
export async function savePdf(category: StorageCategory, bytes: Buffer): Promise<string> {
  return saveUpload(category, bytes, "pdf");
}

/** Baca berkas berdasarkan storage key; null bila key tidak valid atau berkas tidak ada. */
export async function readStoredFile(key: string): Promise<Buffer | null> {
  if (!KEY_PATTERN.test(key)) return null;
  const driver = getStorageDriver();
  if (driver === "vercel-blob") {
    try {
      const res = await blobGet(key, { access: "private", useCache: false });
      if (!res || res.statusCode !== 200) return null;
      return Buffer.from(await new Response(res.stream).arrayBuffer());
    } catch {
      return null;
    }
  }
  if (driver === "supabase") {
    try {
      const { data, error } = await getSupabaseAdmin().storage.from(storageBucketName()).download(key);
      if (error || !data) return null;
      return Buffer.from(await data.arrayBuffer());
    } catch {
      return null;
    }
  }
  const target = resolveLocalKey(key);
  if (!target) return null;
  try {
    return await readFile(target);
  } catch {
    return null;
  }
}

/** Hapus berkas (mis. berkas yatim saat penyimpanan data gagal). Mengabaikan error. */
export async function deleteStoredFile(key: string): Promise<void> {
  if (!KEY_PATTERN.test(key)) return;
  const driver = getStorageDriver();
  if (driver === "vercel-blob") {
    await blobDel(key).catch(() => {});
    return;
  }
  if (driver === "supabase") {
    await getSupabaseAdmin()
      .storage.from(storageBucketName())
      .remove([key])
      .catch(() => {});
    return;
  }
  const target = resolveLocalKey(key);
  if (target) await unlink(target).catch(() => {});
}
