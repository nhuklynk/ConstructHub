"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form-dialog";
import { ApiError, api } from "@/lib/api";
import { optionalText, percentToRate, text } from "@/lib/parse";
import type { Dossier } from "@/lib/types";

/** Runs an API call and turns its outcome into form state. The API does all authorization. */
async function run(call: () => Promise<unknown>, path: string): Promise<FormState> {
  try {
    await call();
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error; // redirects and unexpected errors
  }
  revalidatePath(path);
  return { ok: Date.now() };
}

function rate(form: FormData, name: string, label: string) {
  const value = percentToRate(text(form, name));
  if (value === null) throw new FieldError(`${label}: nhập phần trăm từ 0 đến 100, tối đa 2 chữ số thập phân.`);
  return value;
}

class FieldError extends Error {}

function validated(build: () => unknown): { body?: unknown; error?: string } {
  try {
    return { body: build() };
  } catch (error) {
    if (error instanceof FieldError) return { error: error.message };
    throw error;
  }
}

export async function createProject(_prev: FormState, form: FormData): Promise<FormState> {
  const body = {
    code: text(form, "code"),
    name: text(form, "name"),
    structureType: text(form, "structureType"),
    workType: text(form, "workType"),
    fundingSource: optionalText(form, "fundingSource"),
    location: optionalText(form, "location"),
    route: optionalText(form, "route"),
    startDate: optionalText(form, "startDate"),
    endDate: optionalText(form, "endDate"),
    managerId: optionalText(form, "managerId"),
  };
  return run(() => api("/projects", { method: "POST", json: body }), "/projects");
}

export async function setMember(projectId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const userId = text(form, "userId");
  if (!userId) return { error: "Chọn người dùng." };
  return run(
    () => api(`/projects/${projectId}/members/${userId}`, { method: "PUT", json: { role: text(form, "role") } }),
    `/projects/${projectId}`,
  );
}

export async function removeMember(projectId: string, userId: string) {
  await api(`/projects/${projectId}/members/${userId}`, { method: "DELETE" });
  revalidatePath(`/projects/${projectId}`);
}

/**
 * Creates a contract from its signed file: the file goes into the dossier item
 * that takes contract documents, then the user lands on the dossier. Contract
 * figures are entered later, when payments need them.
 */
export async function createContract(projectId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const number = text(form, "number");
  if (files.length === 0) return { error: "Chọn file hợp đồng đã ký." };
  if (!number) return { error: "Nhập số hợp đồng." };

  let contractId: string;
  try {
    contractId = (await api<{ id: string }>(`/projects/${projectId}/contracts`, {
      method: "POST",
      json: { number, title: optionalText(form, "title") },
    })).id;
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }

  const path = `/projects/${projectId}/contracts/${contractId}`;
  let uploaded = true;
  try {
    const dossier = await api<Dossier>(`${path}/dossier`);
    const item = dossier.items.find((i) => i.evidenceTypes.includes("CONTRACT"));
    if (!item) throw new ApiError(500, "Checklist không có mục cho hợp đồng.");
    const upload = new FormData();
    for (const file of files) upload.append("files", file, file.name);
    await api(`${path}/dossier/${encodeURIComponent(item.code)}/documents`, { method: "POST", body: upload });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    uploaded = false; // the contract exists; the dossier page tells the user to upload again
  }
  revalidatePath(`/projects/${projectId}`);
  redirect(uploaded ? path : `${path}?upload=failed`);
}

export async function addTerms(projectId: string, contractId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { body, error } = validated(() => {
    const plannedPeriods = optionalText(form, "plannedPeriods");
    return {
      effectiveFrom: text(form, "effectiveFrom"),
      advanceRate: rate(form, "advanceRate", "Tỷ lệ tạm ứng"),
      recoveryRate: rate(form, "recoveryRate", "Tỷ lệ thu hồi tạm ứng"),
      retentionRate: rate(form, "retentionRate", "Tỷ lệ giữ lại"),
      plannedPeriods: plannedPeriods ? Number(plannedPeriods) : undefined,
      note: optionalText(form, "note"),
    };
  });
  if (error) return { error };
  const path = `/projects/${projectId}/contracts/${contractId}`;
  return run(() => api(`${path}/terms`, { method: "POST", json: body }), path);
}

export async function uploadDocuments(projectId: string, contractId: string, itemCode: string, form: FormData): Promise<FormState> {
  const path = `/projects/${projectId}/contracts/${contractId}`;
  return run(() => api(`${path}/dossier/${encodeURIComponent(itemCode)}/documents`, { method: "POST", body: form }), path);
}

export async function removeDocument(projectId: string, contractId: string, documentId: string): Promise<FormState> {
  const path = `/projects/${projectId}/contracts/${contractId}`;
  return run(() => api(`${path}/documents/${documentId}`, { method: "DELETE" }), path);
}

export async function extractDocument(
  projectId: string,
  contractId: string,
  documentId: string,
): Promise<{ error?: string; extracted?: Record<string, string | null> }> {
  const path = `/projects/${projectId}/contracts/${contractId}`;
  try {
    const { extracted } = await api<{ extracted: Record<string, string | null> }>(`${path}/documents/${documentId}/extract`, { method: "POST" });
    revalidatePath(path);
    return { extracted };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

export async function confirmDocument(projectId: string, contractId: string, documentId: string, values: Record<string, string>): Promise<FormState> {
  const path = `/projects/${projectId}/contracts/${contractId}`;
  return run(() => api(`${path}/documents/${documentId}/metadata`, { method: "PUT", json: { values } }), path);
}
