/** Supabase Storage bucket id (must match migration). */
export const RENEWAL_ATTACHMENTS_BUCKET = "renewal-attachments" as const;

/** Per-file limit (aligned with storage bucket file_size_limit). */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

/** Soft cap per renewal item (keep UX simple). */
export const MAX_ATTACHMENTS_PER_RENEWAL = 15;

export const ALLOWED_ATTACHMENT_TYPES: {
  mime: string;
  ext: string[];
}[] = [
  { mime: "application/pdf", ext: [".pdf"] },
  { mime: "image/png", ext: [".png"] },
  { mime: "image/jpeg", ext: [".jpg", ".jpeg"] },
  { mime: "application/msword", ext: [".doc"] },
  {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ext: [".docx"],
  },
];

export const ALLOWED_MIME_SET = new Set(
  ALLOWED_ATTACHMENT_TYPES.map((t) => t.mime),
);
