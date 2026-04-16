import { isPmObligationId, type PmObligationId } from "@/lib/property-manager/starter-portfolio";

/** Parse `organizations.pm_obligations` JSON into a clean list. */
export function parsePmObligationsJson(raw: unknown): PmObligationId[] {
  if (!Array.isArray(raw)) return [];
  const out: PmObligationId[] = [];
  for (const v of raw) {
    if (typeof v === "string" && isPmObligationId(v) && !out.includes(v)) {
      out.push(v);
    }
  }
  return out;
}
