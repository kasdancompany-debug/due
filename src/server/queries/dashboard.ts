import "server-only";

import { inferRenewalRiskBucket } from "@/lib/property-manager/risk-bucket";
import { createClient } from "@/lib/supabase/server";
import {
  enrichRenewalRowsWithCategories,
  listRenewalCategories,
  type RenewalListItem,
} from "@/server/queries/renewals";
import type { RenewalItemWithDeadlineRow } from "@/types/database";

const OPEN_STATUSES = ["active", "due_soon", "overdue"] as const;

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function utcTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export type TrackedSpendSlice = {
  currency: string;
  total: number;
};

export type CategorySlice = {
  categoryId: string | null;
  name: string;
  count: number;
  pct: number;
};

export type TimelineDay = {
  date: string;
  weekday: string;
  items: { id: string; title: string; vendor: string | null }[];
};

export type RiskLensBuckets = {
  revenue: RenewalListItem[];
  compliance: RenewalListItem[];
  operational: RenewalListItem[];
};

export type DashboardData = {
  orgName: string;
  riskLens: RiskLensBuckets;
  kpis: {
    dueNext30Days: number;
    dueNext7Days: number;
    dueIn30To90Days: number;
    overdue: number;
    trackedSpend: TrackedSpendSlice[];
  };
  upcoming: RenewalListItem[];
  upcoming30To90: RenewalListItem[];
  overdueList: RenewalListItem[];
  recentlyAdded: RenewalListItem[];
  recentlyUpdated: RenewalListItem[];
  highCost: RenewalListItem[];
  withoutOwner: RenewalListItem[];
  missingAttachments: RenewalListItem[];
  categorySlices: CategorySlice[];
  timeline: TimelineDay[];
  totalRenewalCount: number;
};

type StatsViewRow = {
  renewals_upcoming_30d: number;
  renewals_overdue: number;
};

async function fetchStatsView(organizationId: string): Promise<StatsViewRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v_org_dashboard_stats")
    .select("renewals_upcoming_30d, renewals_overdue")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) {
    console.error("fetchStatsView", error.message);
    return null;
  }
  return data as StatsViewRow | null;
}

async function countUpcomingRange(
  organizationId: string,
  startDays: number,
  endDays: number,
): Promise<number> {
  const today = utcTodayIso();
  const start = addDaysIso(today, startDays);
  const endExclusive = addDaysIso(today, endDays);
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("renewal_items_with_deadline")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .in("status", [...OPEN_STATUSES])
    .not("next_deadline", "is", null)
    .gte("next_deadline", start)
    .lt("next_deadline", endExclusive);

  if (error) {
    console.error("countUpcomingRange", error.message);
    return 0;
  }
  return count ?? 0;
}

async function countAllRenewals(organizationId: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("renewal_items")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", organizationId);

  if (error) {
    console.error("countAllRenewals", error.message);
    return 0;
  }
  return count ?? 0;
}

async function fetchTrackedSpend(
  organizationId: string,
): Promise<TrackedSpendSlice[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_items")
    .select("cost, currency")
    .eq("organization_id", organizationId)
    .in("status", [...OPEN_STATUSES])
    .not("cost", "is", null);

  if (error || !data) {
    if (error) console.error("fetchTrackedSpend", error.message);
    return [];
  }

  const byCurrency = new Map<string, number>();
  for (const row of data) {
    const c = row.currency?.trim() || "USD";
    const n = Number(row.cost);
    if (Number.isNaN(n)) continue;
    byCurrency.set(c, (byCurrency.get(c) ?? 0) + n);
  }

  return [...byCurrency.entries()]
    .map(([currency, total]) => ({ currency, total }))
    .sort((a, b) => b.total - a.total);
}

async function fetchUpcoming(
  organizationId: string,
  limit: number,
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v_renewals_upcoming_30d")
    .select("*")
    .eq("organization_id", organizationId)
    .order("next_deadline", { ascending: true, nullsFirst: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error("fetchUpcoming", error.message);
    return [];
  }
  return enrichRenewalRowsWithCategories(
    organizationId,
    data as RenewalItemWithDeadlineRow[],
  );
}

async function fetchUpcomingWindow(
  organizationId: string,
  startDays: number,
  endDays: number,
  limit: number,
): Promise<RenewalListItem[]> {
  const today = utcTodayIso();
  const start = addDaysIso(today, startDays);
  const endExclusive = addDaysIso(today, endDays);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_items_with_deadline")
    .select("*")
    .eq("organization_id", organizationId)
    .in("status", [...OPEN_STATUSES])
    .not("next_deadline", "is", null)
    .gte("next_deadline", start)
    .lt("next_deadline", endExclusive)
    .order("next_deadline", { ascending: true, nullsFirst: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error("fetchUpcomingWindow", error.message);
    return [];
  }
  return enrichRenewalRowsWithCategories(
    organizationId,
    data as RenewalItemWithDeadlineRow[],
  );
}

async function fetchOverdueList(
  organizationId: string,
  limit: number,
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v_renewals_overdue")
    .select("*")
    .eq("organization_id", organizationId)
    .order("next_deadline", { ascending: true, nullsFirst: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error("fetchOverdueList", error.message);
    return [];
  }
  return enrichRenewalRowsWithCategories(
    organizationId,
    data as RenewalItemWithDeadlineRow[],
  );
}

async function fetchRecentlyAdded(
  organizationId: string,
  limit: number,
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_items_with_deadline")
    .select("*")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error("fetchRecentlyAdded", error.message);
    return [];
  }
  return enrichRenewalRowsWithCategories(
    organizationId,
    data as RenewalItemWithDeadlineRow[],
  );
}

async function fetchRecentlyUpdated(
  organizationId: string,
  limit: number,
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_items_with_deadline")
    .select("*")
    .eq("organization_id", organizationId)
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error("fetchRecentlyUpdated", error.message);
    return [];
  }
  return enrichRenewalRowsWithCategories(
    organizationId,
    data as RenewalItemWithDeadlineRow[],
  );
}

async function fetchHighCost(
  organizationId: string,
  limit: number,
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_items_with_deadline")
    .select("*")
    .eq("organization_id", organizationId)
    .in("status", [...OPEN_STATUSES])
    .not("cost", "is", null)
    .order("cost", { ascending: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error("fetchHighCost", error.message);
    return [];
  }
  return enrichRenewalRowsWithCategories(
    organizationId,
    data as RenewalItemWithDeadlineRow[],
  );
}

async function fetchWithoutOwner(
  organizationId: string,
  limit: number,
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_items_with_deadline")
    .select("*")
    .eq("organization_id", organizationId)
    .in("status", [...OPEN_STATUSES])
    .is("owner_user_id", null)
    .order("next_deadline", { ascending: true, nullsFirst: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error("fetchWithoutOwner", error.message);
    return [];
  }
  return enrichRenewalRowsWithCategories(
    organizationId,
    data as RenewalItemWithDeadlineRow[],
  );
}

async function fetchMissingAttachments(
  organizationId: string,
  limit: number,
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_items_with_deadline")
    .select("*")
    .eq("organization_id", organizationId)
    .in("status", [...OPEN_STATUSES])
    .is("attachment_url", null)
    .order("next_deadline", { ascending: true, nullsFirst: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error("fetchMissingAttachments", error.message);
    return [];
  }
  return enrichRenewalRowsWithCategories(
    organizationId,
    data as RenewalItemWithDeadlineRow[],
  );
}

async function buildCategorySlices(
  organizationId: string,
): Promise<CategorySlice[]> {
  const supabase = await createClient();
  const [{ data: rows, error }, categories] = await Promise.all([
    supabase
      .from("renewal_items")
      .select("category_id")
      .eq("organization_id", organizationId)
      .in("status", [...OPEN_STATUSES]),
    listRenewalCategories(organizationId),
  ]);

  if (error || !rows) {
    if (error) console.error("buildCategorySlices", error.message);
    return [];
  }

  const nameById = new Map(categories.map((c) => [c.id, c.name]));
  const counts = new Map<string | null, number>();
  for (const r of rows) {
    const k = r.category_id;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }

  const total = rows.length;
  if (total === 0) {
    return [];
  }

  const slices: CategorySlice[] = [];
  for (const [categoryId, count] of counts) {
    const name =
      categoryId === null
        ? "Uncategorized"
        : (nameById.get(categoryId) ?? "Unknown");
    slices.push({
      categoryId,
      name,
      count,
      pct: Math.round((count / total) * 1000) / 10,
    });
  }
  slices.sort((a, b) => b.count - a.count);
  return slices;
}

async function buildTimeline(
  organizationId: string,
  horizonDays: number,
): Promise<TimelineDay[]> {
  const today = utcTodayIso();
  const end = addDaysIso(today, horizonDays);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_items_with_deadline")
    .select("id, title, vendor_or_provider, next_deadline")
    .eq("organization_id", organizationId)
    .in("status", [...OPEN_STATUSES])
    .not("next_deadline", "is", null)
    .gte("next_deadline", today)
    .lte("next_deadline", end)
    .order("next_deadline", { ascending: true });

  if (error || !data) {
    if (error) console.error("buildTimeline", error.message);
    return [];
  }

  const byDate = new Map<
    string,
    { id: string; title: string; vendor: string | null }[]
  >();
  for (const row of data) {
    const d = row.next_deadline;
    if (!d) continue;
    const list = byDate.get(d) ?? [];
    list.push({
      id: row.id,
      title: row.title,
      vendor: row.vendor_or_provider,
    });
    byDate.set(d, list);
  }

  const days: TimelineDay[] = [];
  const previewDays = Math.min(horizonDays, 14);
  for (let i = 0; i <= previewDays; i++) {
    const date = addDaysIso(today, i);
    const items = byDate.get(date) ?? [];
    const wd = new Date(`${date}T12:00:00.000Z`).toLocaleDateString(undefined, {
      weekday: "short",
    });
    days.push({ date, weekday: wd, items });
  }

  return days;
}

async function buildRiskLensBuckets(organizationId: string): Promise<RiskLensBuckets> {
  const [overdue, window] = await Promise.all([
    fetchOverdueList(organizationId, 40),
    fetchUpcomingWindow(organizationId, 0, 61, 50),
  ]);
  const map = new Map<string, RenewalListItem>();
  for (const it of overdue) {
    map.set(it.id, it);
  }
  for (const it of window) {
    map.set(it.id, it);
  }

  const buckets: RiskLensBuckets = {
    revenue: [],
    compliance: [],
    operational: [],
  };

  for (const item of map.values()) {
    const key = inferRenewalRiskBucket({
      pm_risk_bucket: item.pm_risk_bucket,
      title: item.title,
      categoryName: item.category?.name ?? null,
    });
    buckets[key].push(item);
  }

  const byDeadline = (a: RenewalListItem, b: RenewalListItem) => {
    const da = a.next_deadline ?? "\uFFFF";
    const db = b.next_deadline ?? "\uFFFF";
    return da.localeCompare(db);
  };

  buckets.revenue.sort(byDeadline);
  buckets.compliance.sort(byDeadline);
  buckets.operational.sort(byDeadline);

  return {
    revenue: buckets.revenue.slice(0, 6),
    compliance: buckets.compliance.slice(0, 6),
    operational: buckets.operational.slice(0, 6),
  };
}

export async function getDashboardData(
  organizationId: string,
  orgName: string,
): Promise<DashboardData> {
  const [
    statsFromView,
    dueNext7Days,
    dueIn30To90Days,
    totalRenewalCount,
    trackedSpend,
    upcoming,
    upcoming30To90,
    overdueList,
    recentlyAdded,
    recentlyUpdated,
    highCost,
    withoutOwner,
    missingAttachments,
    categorySlices,
    timeline,
    riskLens,
  ] = await Promise.all([
    fetchStatsView(organizationId),
    countUpcomingRange(organizationId, 0, 8),
    countUpcomingRange(organizationId, 30, 91),
    countAllRenewals(organizationId),
    fetchTrackedSpend(organizationId),
    fetchUpcoming(organizationId, 8),
    fetchUpcomingWindow(organizationId, 30, 91, 8),
    fetchOverdueList(organizationId, 8),
    fetchRecentlyAdded(organizationId, 6),
    fetchRecentlyUpdated(organizationId, 6),
    fetchHighCost(organizationId, 5),
    fetchWithoutOwner(organizationId, 5),
    fetchMissingAttachments(organizationId, 5),
    buildCategorySlices(organizationId),
    buildTimeline(organizationId, 21),
    buildRiskLensBuckets(organizationId),
  ]);

  const dueNext30Days = statsFromView?.renewals_upcoming_30d ?? 0;
  const overdue = statsFromView?.renewals_overdue ?? 0;

  return {
    orgName,
    riskLens,
    kpis: {
      dueNext30Days,
      dueNext7Days,
      dueIn30To90Days,
      overdue,
      trackedSpend,
    },
    upcoming,
    upcoming30To90,
    overdueList,
    recentlyAdded,
    recentlyUpdated,
    highCost,
    withoutOwner,
    missingAttachments,
    categorySlices,
    timeline,
    totalRenewalCount,
  };
}
