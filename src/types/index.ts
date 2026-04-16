/**
 * Domain-facing types (camelCase) for app code.
 * Prefer `database.ts` for Supabase client typing (snake_case rows).
 */

export type {
  ActivityLogRow,
  Database,
  Json,
  OrgDashboardStatsRow,
  OrganizationMemberRow,
  OrganizationRow,
  OrgRole,
  RenewalCategoryRow,
  RenewalItemRow,
  RenewalItemWithDeadlineRow,
  ReminderChannel,
  RenewalReminderRow,
  RenewalStatus,
  RenewalType,
} from "./database";

export type { OrgRole as OrganizationRole } from "./database";

/** Activity log actions (DB stores free-text action; these are conventions) */
export type ActivityAction =
  | "created"
  | "updated"
  | "deleted"
  | "completed"
  | "reminder_sent";
