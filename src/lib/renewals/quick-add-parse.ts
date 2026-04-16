/**
 * Parse a single-line "quick add" string into a title and YYYY-MM-DD due date.
 * Examples: "Insurance renewal June 12", "Permit 2026-08-01", "COI 3/15/2026"
 */

const ISO = /\b(\d{4})-(\d{2})-(\d{2})\b/;

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const MONTH_WORD = new RegExp(
  `\\b(${Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?\\b`,
  "i",
);

/** US-style M/D or M/D/YYYY */
const US_MDY = /\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function startOfTodayLocal(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

/** If date is strictly before today (local calendar), roll forward by one year. */
function adjustYearIfPast(iso: string, now: Date): string {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(y!, m! - 1, d!).getTime();
  if (t < startOfTodayLocal(now)) {
    const next = toIso(y! + 1, m!, d!);
    return next ?? iso;
  }
  return iso;
}

export type QuickAddParseResult =
  | { ok: true; title: string; renewal_date: string; matchedSpan: string }
  | { ok: false; error: string };

export function parseQuickAddInput(
  input: string,
  now: Date = new Date(),
): QuickAddParseResult {
  const raw = input.trim();
  if (!raw) {
    return { ok: false, error: "Describe what is due and include a date." };
  }

  const yNow = now.getFullYear();

  const tryIso = raw.match(ISO);
  if (tryIso) {
    const span = tryIso[0];
    const iso = toIso(
      Number(tryIso[1]),
      Number(tryIso[2]),
      Number(tryIso[3]),
    );
    if (!iso) {
      return { ok: false, error: "That date is not valid." };
    }
    let title = (raw.replace(span, " ") || "").replace(/\s+/g, " ").trim();
    if (!title) title = "Due item";
    return { ok: true, title, renewal_date: iso, matchedSpan: span };
  }

  const tryWord = raw.match(MONTH_WORD);
  if (tryWord) {
    const span = tryWord[0];
    const mon = MONTHS[tryWord[1]!.toLowerCase()];
    const day = Number(tryWord[2]);
    const year = tryWord[3] ? Number(tryWord[3]) : yNow;
    if (!mon || !Number.isFinite(day)) {
      return { ok: false, error: "Could not read that date." };
    }
    let iso = toIso(year, mon, day);
    if (!iso) {
      return { ok: false, error: "That date is not valid." };
    }
    iso = adjustYearIfPast(iso, now);
    let title = (raw.replace(span, " ") || "").replace(/\s+/g, " ").trim();
    if (!title) title = "Due item";
    return { ok: true, title, renewal_date: iso, matchedSpan: span };
  }

  const tryUs = raw.match(US_MDY);
  if (tryUs) {
    const span = tryUs[0];
    const month = Number(tryUs[1]);
    const day = Number(tryUs[2]);
    let year = tryUs[3] ? Number(tryUs[3]) : yNow;
    if (tryUs[3] && tryUs[3]!.length === 2) {
      year = 2000 + year;
    }
    let iso = toIso(year, month, day);
    if (!iso) {
      return { ok: false, error: "That date is not valid." };
    }
    iso = adjustYearIfPast(iso, now);
    let title = (raw.replace(span, " ") || "").replace(/\s+/g, " ").trim();
    if (!title) title = "Due item";
    return { ok: true, title, renewal_date: iso, matchedSpan: span };
  }

  return {
    ok: false,
    error:
      "Add a date (e.g. “Insurance renewal June 12” or “Permit 2026-08-01”).",
  };
}
