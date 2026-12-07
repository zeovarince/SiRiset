"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { recordAudit, requireRole } from "@/lib/auth";
import {
  applicationInputSchema,
  decisionSchema,
  type ApplicationField,
  type ApplyFormState,
} from "@/lib/application-schema";
import {
  ApplicationRuleError,
  cancelApplication,
  decideApplication,
  submitApplication,
  uploadApplicationProposal,
} from "@/lib/applications";
import { UploadError, readPdfUpload } from "@/lib/storage";

const uuid = z.string().uuid();

/** Mahasiswa: kirim formulir pendaftaran awal (FR-03) — proposal PDF diunggah di tahap pengajuan pasca-seleksi. */
export async function submitApplicationAction(
  vacancyId: string,
  prev: ApplyFormState,
  formData: FormData,
): Promise<ApplyFormState> {
  const user = await requireRole("MAHASISWA");
  const nonce = prev.nonce + 1;
  const values = {
    proposalTitle: String(formData.get("proposalTitle") ?? ""),
    conversionScheme: String(formData.get("conversionScheme") ?? ""),
    includesKpConversion: formData.get("includesKpConversion") === "on",
  };
  if (!uuid.safeParse(vacancyId).success) return { nonce, values, error: "Lowongan riset tidak ditemukan." };

  const fieldErrors: Partial<Record<ApplicationField, string>> = {};
  const parsed = applicationInputSchema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) fieldErrors[issue.path[0] as ApplicationField] ??= issue.message;
  }

  // Proposal PDF tidak wajib saat pendaftaran awal; bila diunggah tetap divalidasi magic bytes.
  let pdf: Buffer | null = null;
  const rawFile = formData.get("proposal");
  if (rawFile instanceof File && rawFile.size > 0) {
    try {
      pdf = await readPdfUpload(rawFile, "Proposal ringkas");
    } catch (err) {
      if (!(err instanceof UploadError)) throw err;
      fieldErrors.proposal = err.message;
    }
  }

  if (!parsed.success || fieldErrors.proposal) {
    return { nonce, values, fieldErrors, error: "Periksa kembali isian yang ditandai." };
  }

  let result;
  try {
    result = await submitApplication({ student: user, vacancyId, input: parsed.data, proposalPdf: pdf });
  } catch (err) {
    if (err instanceof ApplicationRuleError) return { nonce, values, error: err.message };
    throw err;
  }

  await recordAudit({
    userId: user.id,
    action: "APPLICATION_SUBMIT",
    entityName: "applications",
    entityId: result.id,
    payload: {
      vacancyId,
      ...parsed.data,
      hasInitialProposal: Boolean(pdf),
      siakad: { gpa: result.eligibility.record.gpa, mandatoryPercent: result.eligibility.mandatory.percent },
      slaDeadline: result.slaDeadline.toISOString(),
    },
  });

  revalidatePath("/dashboard/student/vacancies");
  revalidatePath("/dashboard/lecturer/applicants");
  redirect(`/dashboard/student/tracker?submitted=${result.id}`);
}

/** Mahasiswa: batalkan pendaftaran selama masih menunggu keputusan seleksi dosen (SUBMITTED → CANCELLED). */
export async function cancelApplicationAction(formData: FormData) {
  const user = await requireRole("MAHASISWA");
  const applicationId = String(formData.get("applicationId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500) || undefined;
  const back = (q: string): never => redirect(`/dashboard/student/tracker?${q}`);

  if (!uuid.safeParse(applicationId).success) back("error=" + encodeURIComponent("Pendaftaran tidak ditemukan."));

  let result;
  try {
    result = await cancelApplication({ studentId: user.id, applicationId, reason });
  } catch (err) {
    if (err instanceof ApplicationRuleError) back("error=" + encodeURIComponent(err.message));
    throw err;
  }

  await recordAudit({
    userId: user.id,
    action: "APPLICATION_CANCEL",
    entityName: "applications",
    entityId: result!.id,
    payload: { reason: reason ?? null, vacancyTitle: result!.vacancyTitle },
  });

  revalidatePath("/dashboard/student/vacancies");
  revalidatePath("/dashboard/student/tracker");
  revalidatePath("/dashboard/lecturer/applicants");
  revalidatePath("/dashboard/lecturer/vacancies");
  back("cancelled=1");
}

export type ProposalUploadState = { nonce: number; error?: string };

/** Mahasiswa: unggah Proposal PDF pada tahap pengajuan setelah diterima Dosen Peneliti (memicu Fork E-Approval 3 pihak). */
export async function uploadProposalAction(
  applicationId: string,
  prev: ProposalUploadState,
  formData: FormData,
): Promise<ProposalUploadState> {
  const user = await requireRole("MAHASISWA");
  const nonce = prev.nonce + 1;
  if (!uuid.safeParse(applicationId).success) return { nonce, error: "Pendaftaran tidak ditemukan." };

  const parsed = applicationInputSchema.safeParse({
    proposalTitle: formData.get("proposalTitle"),
    conversionScheme: "MB04",
    includesKpConversion: formData.get("includesKpConversion") === "on",
  });
  if (!parsed.success) return { nonce, error: parsed.error.issues[0]?.message ?? "Periksa kembali isian judul rencana riset." };

  let pdf: Buffer;
  try {
    pdf = await readPdfUpload(formData.get("proposal"), "Proposal riset");
  } catch (err) {
    if (err instanceof UploadError) return { nonce, error: err.message };
    throw err;
  }

  try {
    await uploadApplicationProposal({
      studentId: user.id,
      applicationId,
      proposalPdf: pdf,
      proposalTitle: parsed.data.proposalTitle,
      includesKpConversion: parsed.data.includesKpConversion,
    });
  } catch (err) {
    if (err instanceof ApplicationRuleError) return { nonce, error: err.message };
    throw err;
  }

  await recordAudit({
    userId: user.id,
    action: "APPLICATION_UPLOAD_PROPOSAL",
    entityName: "applications",
    entityId: applicationId,
    payload: {
      proposalTitle: parsed.data.proposalTitle,
      includesKpConversion: parsed.data.includesKpConversion,
    },
  });

  revalidatePath("/dashboard/student/tracker");
  revalidatePath("/dashboard/approvals");
  revalidatePath("/dashboard/lecturer/applicants");
  redirect("/dashboard/student/tracker?proposal_uploaded=1");
}

/** Dosen Peneliti: terima / tolak pelamar (api-spec §4.2). */
export async function decideApplicationAction(formData: FormData) {
  const user = await requireRole("DOSEN_PENELITI");
  const applicationId = String(formData.get("applicationId") ?? "");
  const back = (q: string) => {
    const vacancy = formData.get("vacancyFilter");
    const vq = typeof vacancy === "string" && uuid.safeParse(vacancy).success ? `vacancy=${vacancy}&` : "";
    redirect(`/dashboard/lecturer/applicants?${vq}${q}`);
  };

  if (!uuid.safeParse(applicationId).success) back("error=" + encodeURIComponent("Pendaftaran tidak ditemukan."));
  const parsed = decisionSchema.safeParse({
    decision: formData.get("decision"),
    notes: formData.get("notes") ?? undefined,
  });
  if (!parsed.success) back("error=" + encodeURIComponent(parsed.error.issues[0]?.message ?? "Input tidak valid."));
  const input = parsed.data!;

  let result;
  try {
    result = await decideApplication({ actor: user, applicationId, input });
  } catch (err) {
    if (err instanceof ApplicationRuleError) back("error=" + encodeURIComponent(err.message));
    throw err;
  }

  await recordAudit({
    userId: user.id,
    action: input.decision === "ACCEPT" ? "APPLICATION_ACCEPT" : "APPLICATION_REJECT",
    entityName: "applications",
    entityId: result!.id,
    payload: { notes: input.notes ?? null, vacancyClosed: result!.vacancyClosed },
  });

  revalidatePath("/dashboard/lecturer/vacancies");
  revalidatePath("/dashboard/student/vacancies");
  revalidatePath("/dashboard/student/tracker");
  back(
    `decided=${input.decision === "ACCEPT" ? "accepted" : "rejected"}&name=${encodeURIComponent(result!.studentName)}` +
      (result!.vacancyClosed ? "&closed=1" : "") +
      (result!.needsProposal ? "&needs_proposal=1" : ""),
  );
}
