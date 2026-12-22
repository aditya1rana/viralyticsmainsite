"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { attempt, UserError, type ActionResult } from "@/lib/server/result";
import { saveBotConfig, saveMember } from "@/lib/server/bot";
import { clientIp } from "@/lib/server/visits";
import { createClient, deleteClient, resetClientPassword, signInClient, signOutClient, updateClient } from "@/lib/server/clients";

// Admin actions re-check the admin themselves; the page being hidden is not the protection.

export async function saveBotConfigAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    await saveBotConfig(form);
    return { ok: true, message: "Saved. The bot picks up changes within 10 minutes." };
  });
}

export async function saveMemberAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    await saveMember(String(form.get("userId") ?? ""), form);
    return { ok: true, message: "Saved." };
  });
}

type Credentials = { username: string; password: string };

export async function createClientAction(_: unknown, form: FormData): Promise<ActionResult<Credentials & { id: string }>> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const created = await createClient(form, admin.id);
    return { ok: true, message: "Client created.", data: created };
  });
}

export async function updateClientAction(_: unknown, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    await updateClient(String(form.get("id") ?? ""), form);
    return { ok: true, message: "Saved." };
  });
}

export async function resetClientPasswordAction(_: unknown, form: FormData): Promise<ActionResult<Credentials>> {
  return attempt(async () => {
    await requireAdmin();
    const creds = await resetClientPassword(String(form.get("id") ?? ""));
    return { ok: true, message: "New password made. The old one stops working now.", data: creds };
  });
}

export async function deleteClientAction(_: unknown, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const result = await attempt<undefined>(async () => {
    await deleteClient(String(form.get("id") ?? ""));
    return { ok: true };
  });
  if (result.ok) redirect("/admin/clients");
  return result;
}

// ── Client portal ───────────────────────────────────────────────────────────────────────────────────

export async function clientSignInAction(_: unknown, form: FormData): Promise<ActionResult> {
  const result = await attempt<undefined>(async () => {
    const username = String(form.get("username") ?? "");
    const password = String(form.get("password") ?? "");
    if (!username || !password) throw new UserError("Enter your username and password.");
    await signInClient(username, password, clientIp(await headers()));
    return { ok: true };
  });
  if (result.ok) redirect("/client");
  return result;
}

export async function clientSignOutAction() {
  await signOutClient();
  redirect("/client/login");
}
