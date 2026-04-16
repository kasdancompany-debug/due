"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  MAX_ATTACHMENTS_PER_RENEWAL,
  RENEWAL_ATTACHMENTS_BUCKET,
} from "@/lib/attachments/constants";
import { buildRenewalAttachmentStoragePath } from "@/lib/attachments/storage-path";
import { validateAttachmentInput } from "@/lib/attachments/validate";
import { createClient } from "@/lib/supabase/server";
import {
  logAttachmentReplaced,
  logAttachmentRemoved,
  logAttachmentUploaded,
} from "@/server/activity/preset-events";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export type AttachmentActionState =
  | { ok: true }
  | { ok: false; error: string };

async function getOrgContext(): Promise<
  | {
      ok: true;
      organizationId: string;
      userId: string;
      actorEmail: string | null;
    }
  | { ok: false; error: string }
> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    return { ok: false, error: "No workspace found." };
  }
  return {
    ok: true,
    organizationId: org.organization_id,
    userId: user.id,
    actorEmail: user.email ?? null,
  };
}

async function assertRenewalAllowsEdit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  organizationId: string,
  renewalId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: row, error } = await supabase
    .from("renewal_items")
    .select("status")
    .eq("organization_id", organizationId)
    .eq("id", renewalId)
    .maybeSingle();

  if (error || !row) {
    return { ok: false, error: "Renewal not found." };
  }
  if (row.status === "archived" || row.status === "completed") {
    return {
      ok: false,
      error: "Attachments cannot be changed for archived or completed renewals.",
    };
  }
  return { ok: true };
}

function revalidateRenewalPaths(renewalId: string) {
  revalidatePath(`/renewals/${renewalId}`);
  revalidatePath("/activity");
  revalidatePath("/dashboard");
}

export async function uploadRenewalAttachment(
  _prev: AttachmentActionState | undefined,
  formData: FormData,
): Promise<AttachmentActionState> {
  const renewalId = String(formData.get("renewalId") ?? "");
  const file = formData.get("file");

  if (!renewalId) {
    return { ok: false, error: "Missing renewal." };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Choose a file to upload." };
  }

  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  const supabase = await createClient();
  const canEdit = await assertRenewalAllowsEdit(
    supabase,
    ctx.organizationId,
    renewalId,
  );
  if (!canEdit.ok) return canEdit;

  const validated = validateAttachmentInput({
    name: file.name,
    size: file.size,
    type: file.type,
  });
  if (!validated.ok) return validated;

  const { count, error: countErr } = await supabase
    .from("renewal_attachments")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", ctx.organizationId)
    .eq("renewal_item_id", renewalId);

  if (countErr) {
    return { ok: false, error: countErr.message };
  }
  if ((count ?? 0) >= MAX_ATTACHMENTS_PER_RENEWAL) {
    return {
      ok: false,
      error: `You can attach up to ${MAX_ATTACHMENTS_PER_RENEWAL} files per renewal.`,
    };
  }

  const attachmentId = crypto.randomUUID();
  const storagePath = buildRenewalAttachmentStoragePath({
    organizationId: ctx.organizationId,
    renewalItemId: renewalId,
    attachmentId,
    originalFileName: file.name,
  });

  const { error: upErr } = await supabase.storage
    .from(RENEWAL_ATTACHMENTS_BUCKET)
    .upload(storagePath, file, {
      contentType: validated.value.contentType,
      upsert: false,
    });

  if (upErr) {
    return { ok: false, error: upErr.message };
  }

  const { error: insErr } = await supabase.from("renewal_attachments").insert({
    id: attachmentId,
    organization_id: ctx.organizationId,
    renewal_item_id: renewalId,
    storage_path: storagePath,
    file_name: validated.value.safeFileName,
    content_type: validated.value.contentType,
    file_size_bytes: validated.value.sizeBytes,
    created_by_user_id: ctx.userId,
  });

  if (insErr) {
    await supabase.storage
      .from(RENEWAL_ATTACHMENTS_BUCKET)
      .remove([storagePath]);
    return { ok: false, error: insErr.message };
  }

  await logAttachmentUploaded(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    renewalId,
    fileName: validated.value.safeFileName,
  });

  revalidateRenewalPaths(renewalId);
  return { ok: true };
}

export async function removeRenewalAttachment(input: {
  renewalId: string;
  attachmentId: string;
}): Promise<AttachmentActionState> {
  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  const supabase = await createClient();
  const canEdit = await assertRenewalAllowsEdit(
    supabase,
    ctx.organizationId,
    input.renewalId,
  );
  if (!canEdit.ok) return canEdit;

  const { data: row, error: fetchErr } = await supabase
    .from("renewal_attachments")
    .select("*")
    .eq("id", input.attachmentId)
    .eq("renewal_item_id", input.renewalId)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (fetchErr || !row) {
    return { ok: false, error: "Attachment not found." };
  }

  const { error: rmErr } = await supabase.storage
    .from(RENEWAL_ATTACHMENTS_BUCKET)
    .remove([row.storage_path]);

  if (rmErr) {
    console.error("removeRenewalAttachment storage", rmErr.message);
  }

  const { error: delErr } = await supabase
    .from("renewal_attachments")
    .delete()
    .eq("id", input.attachmentId)
    .eq("organization_id", ctx.organizationId);

  if (delErr) {
    return { ok: false, error: delErr.message };
  }

  await logAttachmentRemoved(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    renewalId: input.renewalId,
    fileName: row.file_name,
  });

  revalidateRenewalPaths(input.renewalId);
  return { ok: true };
}

export async function replaceRenewalAttachment(
  _prev: AttachmentActionState | undefined,
  formData: FormData,
): Promise<AttachmentActionState> {
  const renewalId = String(formData.get("renewalId") ?? "");
  const attachmentId = String(formData.get("attachmentId") ?? "");
  const file = formData.get("file");

  if (!renewalId || !attachmentId) {
    return { ok: false, error: "Missing renewal or attachment." };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Choose a file to upload." };
  }

  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  const supabase = await createClient();
  const canEdit = await assertRenewalAllowsEdit(
    supabase,
    ctx.organizationId,
    renewalId,
  );
  if (!canEdit.ok) return canEdit;

  const { data: oldRow, error: oldErr } = await supabase
    .from("renewal_attachments")
    .select("*")
    .eq("id", attachmentId)
    .eq("renewal_item_id", renewalId)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (oldErr || !oldRow) {
    return { ok: false, error: "Attachment not found." };
  }

  const validated = validateAttachmentInput({
    name: file.name,
    size: file.size,
    type: file.type,
  });
  if (!validated.ok) return validated;

  const newAttachmentId = crypto.randomUUID();
  const storagePath = buildRenewalAttachmentStoragePath({
    organizationId: ctx.organizationId,
    renewalItemId: renewalId,
    attachmentId: newAttachmentId,
    originalFileName: file.name,
  });

  const { error: upErr } = await supabase.storage
    .from(RENEWAL_ATTACHMENTS_BUCKET)
    .upload(storagePath, file, {
      contentType: validated.value.contentType,
      upsert: false,
    });

  if (upErr) {
    return { ok: false, error: upErr.message };
  }

  const { error: insErr } = await supabase.from("renewal_attachments").insert({
    id: newAttachmentId,
    organization_id: ctx.organizationId,
    renewal_item_id: renewalId,
    storage_path: storagePath,
    file_name: validated.value.safeFileName,
    content_type: validated.value.contentType,
    file_size_bytes: validated.value.sizeBytes,
    created_by_user_id: ctx.userId,
  });

  if (insErr) {
    await supabase.storage
      .from(RENEWAL_ATTACHMENTS_BUCKET)
      .remove([storagePath]);
    return { ok: false, error: insErr.message };
  }

  await supabase.storage
    .from(RENEWAL_ATTACHMENTS_BUCKET)
    .remove([oldRow.storage_path]);

  const { error: delErr } = await supabase
    .from("renewal_attachments")
    .delete()
    .eq("id", attachmentId)
    .eq("organization_id", ctx.organizationId);

  if (delErr) {
    return { ok: false, error: delErr.message };
  }

  await logAttachmentReplaced(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    renewalId,
    previousFileName: oldRow.file_name,
    newFileName: validated.value.safeFileName,
  });

  revalidateRenewalPaths(renewalId);
  return { ok: true };
}
