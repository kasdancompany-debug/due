/**
 * Stable `activity_logs.action` values (snake_case).
 * Legacy aliases are normalized in `formatActivityEvent`.
 */
export const ACTIVITY = {
  renewalCreated: "renewal_created",
  renewalUpdated: "renewal_updated",
  renewalDeleted: "renewal_deleted",
  renewalArchived: "renewal_archived",
  renewalUnarchived: "renewal_unarchived",
  renewalCompleted: "renewal_completed",
  renewalRecorded: "renewal_recorded",
  renewalStatusChanged: "renewal_status_changed",
  reminderEmailSent: "reminder_email_sent",
  attachmentUploaded: "attachment_uploaded",
  attachmentRemoved: "attachment_removed",
  attachmentReplaced: "attachment_replaced",
  categoryCreated: "category_created",
  categoriesSeeded: "categories_seeded",
  userInvited: "user_invited",
  billingUpdated: "billing_updated",
  demoSampleImported: "demo_sample_imported",
} as const;

export type ActivityAction = (typeof ACTIVITY)[keyof typeof ACTIVITY];

/** Filter dropdown: value + label */
export const ACTIVITY_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All events" },
  { value: ACTIVITY.renewalCreated, label: "Renewal created" },
  { value: ACTIVITY.renewalUpdated, label: "Renewal updated" },
  { value: ACTIVITY.renewalStatusChanged, label: "Status changed" },
  { value: ACTIVITY.renewalArchived, label: "Archived" },
  { value: ACTIVITY.renewalUnarchived, label: "Unarchived" },
  { value: ACTIVITY.renewalCompleted, label: "Completed" },
  { value: ACTIVITY.renewalRecorded, label: "Renewal recorded" },
  { value: ACTIVITY.renewalDeleted, label: "Renewal deleted" },
  { value: ACTIVITY.reminderEmailSent, label: "Reminder sent" },
  { value: ACTIVITY.attachmentUploaded, label: "Attachment uploaded" },
  { value: ACTIVITY.attachmentRemoved, label: "Attachment removed" },
  { value: ACTIVITY.attachmentReplaced, label: "Attachment replaced" },
  { value: ACTIVITY.categoryCreated, label: "Category" },
  { value: ACTIVITY.categoriesSeeded, label: "Categories seeded" },
  { value: ACTIVITY.userInvited, label: "User invited" },
  { value: ACTIVITY.billingUpdated, label: "Billing" },
  { value: ACTIVITY.demoSampleImported, label: "Sample data" },
];
