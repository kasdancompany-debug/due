import "server-only";

import { renewalNextDeadline } from "@/lib/renewals/next-deadline";
import { createClient } from "@/lib/supabase/server";
import type {
  ActivityLogRow,
  RenewalCategoryRow,
  RenewalItemRow,
  RenewalItemWithDeadlineRow,
  RenewalStatus,
} from "@/types/database";

export type RenewalListSort = "next_date" | "next_date_desc" | "created";

export type RenewalListFilters = {
  q?: string;
  status?: string;
  categoryId?: string;
  sort?: RenewalListSort;
};

export type RenewalListItem = RenewalItemWithDeadlineRow & {
  category: Pick<RenewalCategoryRow, "id" | "name"> | null;
};

function escapeIlike(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

/** Comma breaks PostgREST `or()` — strip for safety */
function sanitizeSearch(s: string): string {
  return s.replace(/,/g, " ").trim();
}

export async function listRenewalCategories(
  organizationId: string,
): Promise<Pick<RenewalCategoryRow, "id" | "name">[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_categories")
    .select("id, name")
    .eq("organization_id", organizationId)
    .order("name", { ascending: true });

  if (error) {
    console.error("listRenewalCategories", error.message);
    return [];
  }
  return data ?? [];
}

export async function listRenewalsForOrg(
  organizationId: string,
  filters: RenewalListFilters,
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  let q = supabase
    .from("renewal_items_with_deadline")
    .select("*")
    .eq("organization_id", organizationId);

  const search = filters.q ? sanitizeSearch(filters.q) : "";
  if (search.length > 0) {
    const pattern = `%${escapeIlike(search)}%`;
    q = q.or(`title.ilike.${pattern},vendor_or_provider.ilike.${pattern}`);
  }

  if (filters.status && filters.status !== "all") {
    q = q.eq("status", filters.status as RenewalStatus);
  }

  if (filters.categoryId === "none") {
    q = q.is("category_id", null);
  } else if (filters.categoryId && filters.categoryId !== "all") {
    q = q.eq("category_id", filters.categoryId);
  }

  const sort = filters.sort ?? "next_date";
  if (sort === "created") {
    q = q.order("created_at", { ascending: false });
  } else {
    q = q.order("next_deadline", {
      ascending: sort === "next_date",
      nullsFirst: false,
    });
  }

  q = q.limit(500);

  const { data: rows, error } = await q;
  if (error) {
    console.error("listRenewalsForOrg", error.message);
    return [];
  }

  const list = (rows ?? []) as RenewalItemWithDeadlineRow[];
  return enrichRenewalRowsWithCategories(organizationId, list);
}

/** Batch-fetch category names for renewal rows (same org). */
export async function enrichRenewalRowsWithCategories(
  organizationId: string,
  rows: RenewalItemWithDeadlineRow[],
): Promise<RenewalListItem[]> {
  const supabase = await createClient();
  const catIds = [
    ...new Set(rows.map((r) => r.category_id).filter(Boolean)),
  ] as string[];

  const catMap = new Map<string, Pick<RenewalCategoryRow, "id" | "name">>();
  if (catIds.length > 0) {
    const { data: cats } = await supabase
      .from("renewal_categories")
      .select("id, name")
      .eq("organization_id", organizationId)
      .in("id", catIds);
    for (const c of cats ?? []) {
      catMap.set(c.id, c);
    }
  }

  return rows.map((row) => ({
    ...row,
    category: row.category_id ? (catMap.get(row.category_id) ?? null) : null,
  }));
}

export type RenewalDetail = {
  renewal: RenewalItemRow & { next_deadline: string | null };
  category: Pick<RenewalCategoryRow, "id" | "name"> | null;
};

export async function getRenewalById(
  organizationId: string,
  renewalId: string,
): Promise<RenewalDetail | null> {
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("renewal_items")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("id", renewalId)
    .maybeSingle();

  if (error || !row) {
    if (error) console.error("getRenewalById", error.message);
    return null;
  }

  const rest = row as RenewalItemRow;

  let category: Pick<RenewalCategoryRow, "id" | "name"> | null = null;
  if (rest.category_id) {
    const { data: cat } = await supabase
      .from("renewal_categories")
      .select("id, name")
      .eq("organization_id", organizationId)
      .eq("id", rest.category_id)
      .maybeSingle();
    category = cat;
  }

  const next_deadline = renewalNextDeadline(
    rest.renewal_type,
    rest.renewal_date,
    rest.expiry_date,
  );

  return {
    renewal: { ...rest, next_deadline },
    category,
  };
}

export async function listRenewalActivity(
  organizationId: string,
  renewalId: string,
  limit = 50,
): Promise<ActivityLogRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("entity_type", "renewal_item")
    .eq("entity_id", renewalId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("listRenewalActivity", error.message);
    return [];
  }
  return data ?? [];
}
