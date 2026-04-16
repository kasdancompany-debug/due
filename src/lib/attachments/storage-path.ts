import { sanitizeStoredFileName } from "@/lib/attachments/sanitize";

import { RENEWAL_ATTACHMENTS_BUCKET } from "./constants";

export { RENEWAL_ATTACHMENTS_BUCKET };

/** Stable path: org / renewal / attachmentId + sanitized filename (RLS matches first two segments). */
export function buildRenewalAttachmentStoragePath(input: {
  organizationId: string;
  renewalItemId: string;
  attachmentId: string;
  originalFileName: string;
}): string {
  const safe = sanitizeStoredFileName(input.originalFileName);
  return `${input.organizationId}/${input.renewalItemId}/${input.attachmentId}_${safe}`;
}
