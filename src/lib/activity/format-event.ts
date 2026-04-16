import type { ActivityLogRow, Json } from "@/types/database";

function metaString(m: Json | null, key: string): string | undefined {
  if (!m || typeof m !== "object" || Array.isArray(m)) return undefined;
  const v = (m as Record<string, Json>)[key];
  return typeof v === "string" ? v : undefined;
}

function metaScalar(m: Json | null, key: string): string | undefined {
  if (!m || typeof m !== "object" || Array.isArray(m)) return undefined;
  const v = (m as Record<string, Json>)[key];
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  return undefined;
}

/** Normalize legacy renewal_item actions to current vocabulary for display. */
function normalizeAction(action: string): string {
  const legacy: Record<string, string> = {
    created: "renewal_created",
    updated: "renewal_updated",
    deleted: "renewal_deleted",
    archived: "renewal_archived",
    unarchived: "renewal_unarchived",
    completed: "renewal_completed",
    renewed: "renewal_recorded",
  };
  return legacy[action] ?? action;
}

/**
 * Primary sentence for the feed (no actor — use `formatActorLabel` separately).
 */
export function formatActivitySummary(action: string, metadata: Json | null): string {
  const a = normalizeAction(action);
  const title = metaString(metadata, "title");
  const suffix = title ? ` — ${title}` : "";

  switch (a) {
    case "renewal_created":
      return `Renewal created${suffix}`;
    case "renewal_updated":
      return `Renewal updated${suffix}`;
    case "renewal_deleted":
      return `Renewal deleted${suffix}`;
    case "renewal_archived":
      return `Renewal archived${suffix}`;
    case "renewal_unarchived":
      return `Renewal restored from archive${suffix}`;
    case "renewal_completed":
      return `Renewal marked complete${suffix}`;
    case "renewal_recorded":
      return `Renewal dates recorded${suffix}`;
    case "renewal_status_changed": {
      const from = metaString(metadata, "from_status");
      const to = metaString(metadata, "to_status");
      if (from && to) return `Status changed (${from} → ${to})${suffix}`;
      return `Status changed${suffix}`;
    }
    case "reminder_email_sent":
      return `Reminder email sent${suffix}`;
    case "attachment_uploaded": {
      const name = metaString(metadata, "file_name");
      return name ? `Attachment uploaded — ${name}` : `Attachment uploaded${suffix}`;
    }
    case "attachment_removed": {
      const name = metaString(metadata, "file_name");
      return name ? `Attachment removed — ${name}` : "Attachment removed";
    }
    case "attachment_replaced": {
      const next = metaString(metadata, "file_name");
      const prev = metaString(metadata, "previous_file_name");
      if (prev && next) return `Attachment replaced (${prev} → ${next})`;
      return next ? `Attachment replaced — ${next}` : "Attachment replaced";
    }
    case "category_created": {
      const n = metaString(metadata, "name");
      return n ? `Category created — ${n}` : "Category created";
    }
    case "categories_seeded": {
      const n = metaScalar(metadata, "count");
      return n ? `Default categories added (${n})` : "Default categories added";
    }
    case "user_invited": {
      const email = metaString(metadata, "email");
      return email ? `User invited — ${email}` : "User invited";
    }
    case "billing_updated":
      return "Billing settings updated";
    case "demo_sample_imported": {
      const n = metaScalar(metadata, "count");
      return n
        ? `Sample renewals imported (${n} items)`
        : "Sample renewals imported";
    }
    default:
      return action.replace(/_/g, " ");
  }
}

export function formatActorLabel(row: ActivityLogRow): string {
  const email = metaString(row.metadata, "actor_email");
  if (email) return email;
  if (row.actor_user_id) {
    return `User ${row.actor_user_id.slice(0, 8)}…`;
  }
  return "System";
}

export function formatActivityTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** Backward-compatible export for renewal detail / older call sites */
export function describeActivity(action: string, metadata: Json | null): string {
  return formatActivitySummary(action, metadata);
}
