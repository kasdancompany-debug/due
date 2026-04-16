import {
  ALLOWED_ATTACHMENT_TYPES,
  MAX_ATTACHMENT_BYTES,
} from "@/lib/attachments/constants";
import { sanitizeStoredFileName } from "@/lib/attachments/sanitize";

export type ValidatedAttachment = {
  safeFileName: string;
  contentType: string;
  sizeBytes: number;
};

function extensionLower(name: string): string {
  const i = name.lastIndexOf(".");
  if (i < 0) return "";
  return name.slice(i).toLowerCase();
}

function mimeAllowedForExtension(ext: string, mime: string): boolean {
  for (const t of ALLOWED_ATTACHMENT_TYPES) {
    if (!t.ext.includes(ext)) continue;
    return t.mime === mime;
  }
  return false;
}

/** Resolve MIME from client hint or extension (some browsers send empty/octet-stream). */
function resolveMime(name: string, reported: string): string | null {
  const ext = extensionLower(name);
  const m = reported.trim().toLowerCase();
  if (m && mimeAllowedForExtension(ext, m)) return m;
  for (const t of ALLOWED_ATTACHMENT_TYPES) {
    if (t.ext.includes(ext)) return t.mime;
  }
  return null;
}

/**
 * Server-side validation for uploads (size, type, extension alignment).
 */
export function validateAttachmentInput(input: {
  name: string;
  size: number;
  type: string;
}):
  | { ok: true; value: ValidatedAttachment }
  | { ok: false; error: string } {
  if (!Number.isFinite(input.size) || input.size <= 0) {
    return { ok: false, error: "Invalid file size." };
  }
  if (input.size > MAX_ATTACHMENT_BYTES) {
    return {
      ok: false,
      error: `File is too large (max ${Math.floor(MAX_ATTACHMENT_BYTES / (1024 * 1024))} MB).`,
    };
  }

  const ext = extensionLower(input.name);
  if (!ext) {
    return { ok: false, error: "Add a file extension (e.g. .pdf)." };
  }

  const mime = resolveMime(input.name, input.type || "");
  if (!mime) {
    return {
      ok: false,
      error:
        "Unsupported file type. Use PDF, Word (.doc, .docx), PNG, or JPEG.",
    };
  }

  return {
    ok: true,
    value: {
      safeFileName: sanitizeStoredFileName(input.name),
      contentType: mime,
      sizeBytes: input.size,
    },
  };
}
