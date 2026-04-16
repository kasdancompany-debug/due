import type { PmRiskBucket } from "@/types/database";

export const PM_PORTFOLIO_TYPES = ["residential", "commercial", "mixed"] as const;
export type PmPortfolioType = (typeof PM_PORTFOLIO_TYPES)[number];

export const PM_OBLIGATION_IDS = [
  "leases",
  "insurance",
  "fire_inspections",
  "vendor_contracts",
] as const;
export type PmObligationId = (typeof PM_OBLIGATION_IDS)[number];

export const PM_OBLIGATION_OPTIONS: {
  id: PmObligationId;
  label: string;
  hint: string;
}[] = [
  {
    id: "leases",
    label: "Leases & rent actions",
    hint: "Renewal windows, options, and rent steps that hit revenue if missed.",
  },
  {
    id: "insurance",
    label: "Insurance & certificates",
    hint: "Property, liability, and COI cycles—coverage gaps become balance-sheet risk.",
  },
  {
    id: "fire_inspections",
    label: "Fire & life-safety inspections",
    hint: "Code-driven dates where delay means shut doors or failed audits.",
  },
  {
    id: "vendor_contracts",
    label: "Vendor & service contracts",
    hint: "HVAC, elevators, security, and other ops vendors where lapse stops the building.",
  },
];

function addDaysUtc(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function utcTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isPmObligationId(v: string): v is PmObligationId {
  return (PM_OBLIGATION_IDS as readonly string[]).includes(v);
}

export function isPmPortfolioType(v: string): v is PmPortfolioType {
  return (PM_PORTFOLIO_TYPES as readonly string[]).includes(v);
}

type StarterRow = {
  title: string;
  renewal_date: string;
  pm_risk_bucket: PmRiskBucket;
  categoryName: string;
  notes: string;
};

function leaseTitle(portfolio: PmPortfolioType): string {
  if (portfolio === "residential") return "Residential lease renewals & notices";
  if (portfolio === "commercial") return "Commercial tenant lease renewal window";
  return "Mixed portfolio — lease renewals & rent actions";
}

export function buildStarterRenewalRows(
  obligationIds: PmObligationId[],
  portfolio: PmPortfolioType,
  todayIso: string,
): StarterRow[] {
  const rows: StarterRow[] = [];
  const seen = new Set<PmObligationId>();
  for (const id of obligationIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    switch (id) {
      case "leases":
        rows.push({
          title: leaseTitle(portfolio),
          renewal_date: addDaysUtc(todayIso, 44),
          pm_risk_bucket: "revenue",
          categoryName: "Leases & rent",
          notes:
            "Revenue risk: missed notice dates can forfeit options or trigger default rent steps.",
        });
        rows.push({
          title: "CAM / operating expense reconciliation deadline",
          renewal_date: addDaysUtc(todayIso, 118),
          pm_risk_bucket: "revenue",
          categoryName: "Leases & rent",
          notes:
            "Operational accountability: align finance and property before year-end true-ups.",
        });
        break;
      case "insurance":
        rows.push({
          title: "Property insurance renewal",
          renewal_date: addDaysUtc(todayIso, 62),
          pm_risk_bucket: "compliance",
          categoryName: "Insurance & COI",
          notes:
            "Compliance risk: lapse creates an uncovered loss period and covenant exposure.",
        });
        break;
      case "fire_inspections":
        rows.push({
          title: "Annual fire / life-safety inspection",
          renewal_date: addDaysUtc(todayIso, 27),
          pm_risk_bucket: "compliance",
          categoryName: "Life safety & inspections",
          notes:
            "Compliance risk: overdue inspections can block occupancy certificates and renewals.",
        });
        break;
      case "vendor_contracts":
        rows.push({
          title: "Critical vendor contract (e.g. elevators / HVAC)",
          renewal_date: addDaysUtc(todayIso, 76),
          pm_risk_bucket: "operational",
          categoryName: "Vendor contracts",
          notes:
            "Operational risk: vendor lapse shows up as outages, fines, or emergency spend.",
        });
        break;
      default:
        break;
    }
  }
  return rows;
}
