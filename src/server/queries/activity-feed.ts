import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { ActivityLogRow } from "@/types/database";

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

export type ActivityFeedParams = {
  organizationId: string;
  page?: number;
  pageSize?: number;
  /** Exact `action` column match; omit or `"all"` for every type */
  action?: string | null;
};

export type ActivityFeedResult = {
  rows: ActivityLogRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export async function listActivityFeed(
  params: ActivityFeedParams,
): Promise<ActivityFeedResult> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, params.pageSize ?? DEFAULT_PAGE_SIZE),
  );
  const action =
    params.action && params.action !== "all" ? params.action : null;

  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let listQuery = supabase
    .from("activity_logs")
    .select("*")
    .eq("organization_id", params.organizationId);

  if (action) {
    listQuery = listQuery.eq("action", action);
  }

  const listFinal = listQuery
    .order("created_at", { ascending: false })
    .range(from, to);

  let countQuery = supabase
    .from("activity_logs")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", params.organizationId);

  if (action) {
    countQuery = countQuery.eq("action", action);
  }

  const [{ data: rows, error: listErr }, { count, error: countErr }] =
    await Promise.all([listFinal, countQuery]);

  if (listErr) {
    console.error("listActivityFeed", listErr.message);
  }
  if (countErr) {
    console.error("listActivityFeed count", countErr.message);
  }

  const total = count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return {
    rows: rows ?? [],
    total,
    page,
    pageSize,
    pageCount,
  };
}

export async function listRecentActivity(
  organizationId: string,
  limit = 8,
): Promise<ActivityLogRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("listRecentActivity", error.message);
    return [];
  }
  return data ?? [];
}
