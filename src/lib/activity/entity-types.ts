/** Stable `activity_logs.entity_type` values */
export const ENTITY = {
  renewalItem: "renewal_item",
  organization: "organization",
  renewalCategory: "renewal_category",
  billing: "billing",
  invitation: "invitation",
  attachment: "attachment",
} as const;

export type EntityType = (typeof ENTITY)[keyof typeof ENTITY];
