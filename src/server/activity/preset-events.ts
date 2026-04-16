import type { SupabaseClient } from "@supabase/supabase-js";

import { ACTIVITY } from "@/lib/activity/actions";
import { ENTITY } from "@/lib/activity/entity-types";
import type { Database, Json } from "@/types/database";

import { logActivity } from "./log";

/** Call when a file is attached to a renewal (wire from upload handler). */
export async function logAttachmentUploaded(
  supabase: SupabaseClient<Database>,
  input: {
    organizationId: string;
    actorUserId: string;
    actorEmail?: string | null;
    renewalId: string;
    fileName: string;
  },
): Promise<void> {
  const metadata: Json = {
    file_name: input.fileName,
    renewal_id: input.renewalId,
  };
  await logActivity(supabase, {
    organizationId: input.organizationId,
    actorUserId: input.actorUserId,
    actorEmail: input.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: input.renewalId,
    action: ACTIVITY.attachmentUploaded,
    metadata,
  });
}

export async function logAttachmentRemoved(
  supabase: SupabaseClient<Database>,
  input: {
    organizationId: string;
    actorUserId: string;
    actorEmail?: string | null;
    renewalId: string;
    fileName: string;
  },
): Promise<void> {
  const metadata: Json = {
    file_name: input.fileName,
    renewal_id: input.renewalId,
  };
  await logActivity(supabase, {
    organizationId: input.organizationId,
    actorUserId: input.actorUserId,
    actorEmail: input.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: input.renewalId,
    action: ACTIVITY.attachmentRemoved,
    metadata,
  });
}

export async function logAttachmentReplaced(
  supabase: SupabaseClient<Database>,
  input: {
    organizationId: string;
    actorUserId: string;
    actorEmail?: string | null;
    renewalId: string;
    previousFileName: string;
    newFileName: string;
  },
): Promise<void> {
  const metadata: Json = {
    file_name: input.newFileName,
    previous_file_name: input.previousFileName,
    renewal_id: input.renewalId,
  };
  await logActivity(supabase, {
    organizationId: input.organizationId,
    actorUserId: input.actorUserId,
    actorEmail: input.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: input.renewalId,
    action: ACTIVITY.attachmentReplaced,
    metadata,
  });
}

export async function logUserInvited(
  supabase: SupabaseClient<Database>,
  input: {
    organizationId: string;
    actorUserId: string;
    actorEmail?: string | null;
    inviteId: string;
    email: string;
  },
): Promise<void> {
  const metadata: Json = { email: input.email };
  await logActivity(supabase, {
    organizationId: input.organizationId,
    actorUserId: input.actorUserId,
    actorEmail: input.actorEmail,
    entityType: ENTITY.invitation,
    entityId: input.inviteId,
    action: ACTIVITY.userInvited,
    metadata,
  });
}

export async function logBillingUpdated(
  supabase: SupabaseClient<Database>,
  input: {
    organizationId: string;
    actorUserId: string;
    actorEmail?: string | null;
  },
): Promise<void> {
  await logActivity(supabase, {
    organizationId: input.organizationId,
    actorUserId: input.actorUserId,
    actorEmail: input.actorEmail,
    entityType: ENTITY.billing,
    entityId: input.organizationId,
    action: ACTIVITY.billingUpdated,
    metadata: null,
  });
}
