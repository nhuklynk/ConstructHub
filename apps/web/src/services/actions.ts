"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form-dialog";
import { ApiError, api } from "@/services/api";
import { setToken } from "@/services/session";
import { optionalText, percentToRate, text } from "@/lib/parse";
import type { Assessment, Dossier, Finding } from "@/types";
import type { MessageKey, T } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";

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

function rate(t: T, form: FormData, name: string, label: MessageKey) {
  const value = percentToRate(text(form, name));
  if (value === null) throw new FieldError(t("terms.percentInvalid", { label: t(label) }));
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
    memberId: optionalText(form, "memberId"),
  };
  return run(() => api("/projects", { method: "POST", json: body }), "/projects");
}

export async function removeProject(projectId: string): Promise<FormState> {
  return run(() => api(`/projects/${projectId}`, { method: "DELETE" }), "/projects");
}

export async function addMember(projectId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const t = await getT();
  const userId = text(form, "userId");
  if (!userId) return { error: t("member.required") };
  return run(() => api(`/projects/${projectId}/members/${userId}`, { method: "PUT" }), `/projects/${projectId}`);
}

export async function removeMember(projectId: string, userId: string) {
  await api(`/projects/${projectId}/members/${userId}`, { method: "DELETE" });
  revalidatePath(`/projects/${projectId}`);
}

/** Creates a contract. Its signed files are uploaded next, by the browser, under the item that takes contract documents. */
export async function createContract(projectId: string, form: FormData): Promise<{ error?: string; contractId?: string; itemCode?: string }> {
  const t = await getT();
  const number = text(form, "number");
  if (!number) return { error: t("contract.numberRequired") };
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
  revalidatePath(`/projects/${projectId}`);
  try {
    const dossier = await api<Dossier>(`/projects/${projectId}/contracts/${contractId}/dossier`);
    return { contractId, itemCode: dossier.items.find((i) => i.evidenceTypes.includes("CONTRACT"))?.code };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { contractId }; // the contract exists; the dossier page tells the user to upload again
  }
}

export async function addTerms(projectId: string, contractId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const t = await getT();
  const { body, error } = validated(() => {
    const plannedPeriods = optionalText(form, "plannedPeriods");
    return {
      effectiveFrom: text(form, "effectiveFrom"),
      advanceRate: rate(t, form, "advanceRate", "terms.advanceRate"),
      recoveryRate: rate(t, form, "recoveryRate", "terms.recoveryRate"),
      retentionRate: rate(t, form, "retentionRate", "terms.retentionRate"),
      plannedPeriods: plannedPeriods ? Number(plannedPeriods) : undefined,
      note: optionalText(form, "note"),
    };
  });
  if (error) return { error };
  const path = `/projects/${projectId}/contracts/${contractId}`;
  return run(() => api(`${path}/terms`, { method: "POST", json: body }), path);
}

export async function requestUploads(
  projectId: string,
  contractId: string,
  itemCode: string,
  files: { fileName: string; size: number }[],
): Promise<{ error?: string; uploads?: { id: string; url: string }[] }> {
  try {
    const path = `/projects/${projectId}/contracts/${contractId}`;
    const uploads = await api<{ id: string; url: string }[]>(`${path}/dossier/${encodeURIComponent(itemCode)}/uploads`, { method: "POST", json: { files } });
    revalidatePath(path);
    return { uploads };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

export async function removeDocument(projectId: string, contractId: string, documentId: string): Promise<FormState> {
  const path = `/projects/${projectId}/contracts/${contractId}`;
  return run(() => api(`${path}/documents/${documentId}`, { method: "DELETE" }), path);
}

/** Puts the document in line for AI; the draft shows up on the page when it is done. */
export async function extractDocument(projectId: string, contractId: string, documentId: string): Promise<FormState> {
  const path = `/projects/${projectId}/contracts/${contractId}`;
  return run(() => api(`${path}/documents/${documentId}/extract`, { method: "POST" }), path);
}

export async function confirmDocument(projectId: string, contractId: string, documentId: string, values: Record<string, string>): Promise<FormState> {
  const path = `/projects/${projectId}/contracts/${contractId}`;
  return run(() => api(`${path}/documents/${documentId}/metadata`, { method: "PUT", json: { values } }), path);
}

export async function reviewDocument(projectId: string, contractId: string, documentId: string): Promise<{ error?: string; findings?: Finding[] }> {
  try {
    const { findings } = await api<{ findings: Finding[] }>(`/projects/${projectId}/contracts/${contractId}/documents/${documentId}/review`, { method: "POST" });
    return { findings };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

export async function reviewDossier(projectId: string, contractId: string): Promise<{ error?: string; findings?: Finding[] }> {
  try {
    const { findings } = await api<{ findings: Finding[] }>(`/projects/${projectId}/contracts/${contractId}/dossier/review`, { method: "POST" });
    return { findings };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

export async function checkDrawing(form: FormData): Promise<{ error?: string; findings?: Finding[] }> {
  try {
    const { findings } = await api<{ findings: Finding[] }>("/drawings/check", { method: "POST", body: form });
    return { findings };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

export async function assessFiles(form: FormData): Promise<{ error?: string; assessment?: Assessment }> {
  try {
    return { assessment: await api<Assessment>("/sandbox/assess", { method: "POST", body: form }) };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

export async function createUser(_prev: FormState, form: FormData): Promise<FormState> {
  const body = {
    name: text(form, "name"),
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
    isAdmin: form.get("isAdmin") === "on",
    roleId: text(form, "roleId"),
  };
  return run(() => api("/users", { method: "POST", json: body }), "/users");
}

export async function updateUser(userId: string, change: { active?: boolean; isAdmin?: boolean; roleId?: string }): Promise<FormState> {
  return run(() => api(`/users/${userId}`, { method: "PATCH", json: change }), "/users");
}

export async function resetPassword(userId: string, _prev: FormState, form: FormData): Promise<FormState> {
  return run(() => api(`/users/${userId}/password`, { method: "PUT", json: { password: String(form.get("password") ?? "") } }), "/users");
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const t = await getT();
  const newPassword = String(form.get("newPassword") ?? "");
  if (newPassword !== form.get("repeatPassword")) return { error: t("account.passwordMismatch") };
  return run(async () => {
    const json = { currentPassword: String(form.get("currentPassword") ?? ""), newPassword };
    // The change ended every session, this one included; the new token keeps the user signed in here.
    await setToken((await api<{ accessToken: string }>("/auth/password", { method: "POST", json })).accessToken);
  }, "/");
}

export async function createRole(_prev: FormState, form: FormData): Promise<FormState> {
  const body = { name: text(form, "name"), permissions: form.getAll("permission") };
  return run(() => api("/roles", { method: "POST", json: body }), "/permissions");
}

export async function updateRole(roleId: string, _prev: FormState, form: FormData): Promise<FormState> {
  // A default role's form has no name field: its name cannot change.
  const body = { name: form.has("name") ? text(form, "name") : undefined, permissions: form.getAll("permission") };
  return run(() => api(`/roles/${roleId}`, { method: "PATCH", json: body }), "/permissions");
}

export async function deleteRole(roleId: string): Promise<FormState> {
  return run(() => api(`/roles/${roleId}`, { method: "DELETE" }), "/permissions");
}
