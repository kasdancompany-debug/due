import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Json } from "@/types/database";

export type LogActivityInput = {
  organizationId: string;
  actorUserId: string | null;
  /** Denormalized for feed display without auth.admin lookups */
  actorEmail?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  metadata?: Json | null;
};

/**
 * Append-only activity row. Call from server actions or trusted jobs (service role).
 */
export async function logActivity(
  supabase: SupabaseClient<Database>,
  input: LogActivityInput,
): Promise<void> {
  const meta: Json | null =
    input.metadata === undefined || input.metadata === null
      ? input.actorEmail
        ? { actor_email: input.actorEmail }
        : null
      : {
          ...(typeof input.metadata === "object" &&
          input.metadata !== null &&
          !Array.isArray(input.metadata)
            ? (input.metadata as Record<string, Json>)
            : {}),
          ...(input.actorEmail ? { actor_email: input.actorEmail } : {}),
        };

  const { error } = await supabase.from("activity_logs").insert({
    organization_id: input.organizationId,
    actor_user_id: input.actorUserId,
    entity_type: input.entityType,
    entity_id: input.entityId,
    action: input.action,
    metadata: meta,
  });

  if (error) {
    console.error("[activity] log failed", error.message, input.action);
  }
}
