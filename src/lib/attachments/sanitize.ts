/** Strip path segments and unsafe characters; keep extension when possible. */
export function sanitizeStoredFileName(originalName: string): string {
  const base = originalName.replace(/[/\\]/g, "").trim();
  if (!base) return "document";
  const cleaned = base
    .replace(/[^\p{L}\p{N}.\- _()[\]]/gu, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  return cleaned || "document";
}
