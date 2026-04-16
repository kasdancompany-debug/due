"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ACTIVITY } from "@/lib/activity/actions";
import { ENTITY } from "@/lib/activity/entity-types";
import {
  defaultCategoriesForBusinessType,
  type BusinessTypeId,
} from "@/lib/onboarding/business-types";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import { firstZodMessage } from "@/lib/validation-errors";
import { deriveStoredRenewalStatus } from "@/lib/renewals/display-status";
import { parsePmObligationsJson } from "@/lib/property-manager/parse-obligations";
import {
  buildStarterRenewalRows,
  isPmPortfolioType,
  utcTodayIso,
} from "@/lib/property-manager/starter-portfolio";
import {
  onboardingBusinessSchema,
  onboardingFirstRenewalSchema,
  onboardingNameSchema,
  onboardingPmObligationsSchema,
  onboardingPmPortfolioSchema,
  onboardingTeamSchema,
} from "@/lib/validations/onboarding";
import {
  checkRenewalBatchAllowed,
  checkRenewalCreateAllowed,
} from "@/server/billing/renewal-guard";
import { logActivity } from "@/server/activity/log";
import { getSessionUser } from "@/server/auth/session";
import { reserveUniqueOrganizationSlug } from "@/server/organization/bootstrap";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export type OnboardingActionResult =
  | { ok: true }
  | { ok: false; error: string };

async function getOrgIdForCurrentUser(): Promise<
  { ok: true; organizationId: string } | { ok: false; error: string }
> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    return { ok: false, error: "No workspace found. Try refreshing the page." };
  }
  return { ok: true, organizationId: org.organization_id };
}

export async function saveOnboardingWorkspaceName(
  _prev: OnboardingActionResult | undefined,
  formData: FormData,
): Promise<OnboardingActionResult> {
  const parsed = onboardingNameSchema.safeParse({
    name: formData.get("name"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const ctx = await getOrgIdForCurrentUser();
  if (!ctx.ok) {
    return ctx;
  }

  const base = slugify(parsed.data.name);
  let slug: string;
  try {
    slug = await reserveUniqueOrganizationSlug(base);
  } catch (e) {
    return {
      ok: false,
      error:
        e instanceof Error
          ? e.message
          : "Could not reserve a workspace URL. Check server configuration.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({
      name: parsed.data.name,
      slug,
    })
    .eq("id", ctx.organizationId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/onboarding", "layout");
  redirect("/onboarding");
}

export async function savePmPortfolioType(
  _prev: OnboardingActionResult | undefined,
  formData: FormData,
): Promise<OnboardingActionResult> {
  const parsed = onboardingPmPortfolioSchema.safeParse({
    portfolioType: formData.get("portfolioType"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const ctx = await getOrgIdForCurrentUser();
  if (!ctx.ok) {
    return ctx;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({
      pm_portfolio_type: parsed.data.portfolioType,
      business_type: "property_management",
    })
    .eq("id", ctx.organizationId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/onboarding", "layout");
  redirect("/onboarding/obligations");
}

export async function savePmObligations(
  _prev: OnboardingActionResult | undefined,
  formData: FormData,
): Promise<OnboardingActionResult> {
  const raw = formData.getAll("obligation").map((v) => String(v));
  const parsed = onboardingPmObligationsSchema.safeParse({
    obligations: raw,
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const ctx = await getOrgIdForCurrentUser();
  if (!ctx.ok) {
    return ctx;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({
      pm_obligations: parsed.data.obligations,
    })
    .eq("id", ctx.organizationId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/onboarding", "layout");
  redirect("/onboarding/starter");
}

export async function seedPmStarterPortfolioAndComplete(
  _prev: OnboardingActionResult | undefined,
  _formData: FormData,
): Promise<OnboardingActionResult> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const orgRow = await getPrimaryOrganizationForUser(user.id);
  if (!orgRow) {
    return { ok: false, error: "No workspace found. Try refreshing the page." };
  }

  const organizationId = orgRow.organization_id;

  const supabase = await createClient();
  const { data: org, error: orgErr } = await supabase
    .from("organizations")
    .select("pm_portfolio_type, pm_obligations, onboarding_completed_at")
    .eq("id", organizationId)
    .single();

  if (orgErr || !org) {
    return { ok: false, error: orgErr?.message ?? "Workspace not found." };
  }

  if (org.onboarding_completed_at) {
    redirect("/dashboard");
  }

  const portfolio = org.pm_portfolio_type;
  if (!portfolio || !isPmPortfolioType(portfolio)) {
    return { ok: false, error: "Select a portfolio type first." };
  }

  const obligations = parsePmObligationsJson(org.pm_obligations);
  if (obligations.length === 0) {
    return { ok: false, error: "Select at least one obligation first." };
  }

  const starterRows = buildStarterRenewalRows(obligations, portfolio, utcTodayIso());
  const batch = await checkRenewalBatchAllowed(organizationId, starterRows.length);
  if (!batch.ok) {
    return { ok: false, error: batch.error };
  }

  const { count: catCount, error: catCountErr } = await supabase
    .from("renewal_categories")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", organizationId);

  if (catCountErr) {
    return { ok: false, error: catCountErr.message };
  }

  if ((catCount ?? 0) === 0) {
    const names = defaultCategoriesForBusinessType("property_management");
    const { error: seedCatErr } = await supabase.from("renewal_categories").insert(
      names.map((name) => ({
        organization_id: organizationId,
        name,
      })),
    );
    if (seedCatErr) {
      return { ok: false, error: seedCatErr.message };
    }
    await logActivity(supabase, {
      organizationId,
      actorUserId: user.id,
      actorEmail: user.email ?? null,
      entityType: ENTITY.renewalCategory,
      entityId: organizationId,
      action: ACTIVITY.categoriesSeeded,
      metadata: { count: names.length },
    });
  }

  async function categoryIdFor(name: string): Promise<string | null> {
    const { data: existing } = await supabase
      .from("renewal_categories")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("name", name)
      .maybeSingle();
    if (existing?.id) return existing.id;
    const { data: created, error: cErr } = await supabase
      .from("renewal_categories")
      .insert({
        organization_id: organizationId,
        name,
      })
      .select("id")
      .single();
    if (cErr || !created) {
      return null;
    }
    return created.id;
  }

  const payloads = [];
  for (const r of starterRows) {
    const category_id = await categoryIdFor(r.categoryName);
    const status = deriveStoredRenewalStatus({
      renewal_type: "manual_renew",
      renewal_date: r.renewal_date,
      expiry_date: null,
    });
    payloads.push({
      organization_id: organizationId,
      title: r.title,
      renewal_date: r.renewal_date,
      renewal_type: "manual_renew" as const,
      status,
      notes: r.notes,
      pm_risk_bucket: r.pm_risk_bucket,
      category_id,
      owner_user_id: user.id,
      created_by_user_id: user.id,
    });
  }

  const { data: inserted, error: insErr } = await supabase
    .from("renewal_items")
    .insert(payloads)
    .select("id, title");

  if (insErr || !inserted) {
    return { ok: false, error: insErr?.message ?? "Could not create starter items." };
  }

  for (const row of inserted) {
    await logActivity(supabase, {
      organizationId,
      actorUserId: user.id,
      actorEmail: user.email ?? null,
      entityType: ENTITY.renewalItem,
      entityId: row.id,
      action: ACTIVITY.renewalCreated,
      metadata: { title: row.title },
    });
  }

  const { error: doneErr } = await supabase
    .from("organizations")
    .update({
      onboarding_completed_at: new Date().toISOString(),
      business_type: "property_management",
      team_size: "just_me",
    })
    .eq("id", organizationId);

  if (doneErr) {
    return { ok: false, error: doneErr.message };
  }

  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/renewals");
  revalidatePath("/activity");
  redirect("/dashboard");
}

export async function saveOnboardingBusinessType(
  _prev: OnboardingActionResult | undefined,
  formData: FormData,
): Promise<OnboardingActionResult> {
  const parsed = onboardingBusinessSchema.safeParse({
    businessType: formData.get("businessType"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const ctx = await getOrgIdForCurrentUser();
  if (!ctx.ok) {
    return ctx;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({
      business_type: parsed.data.businessType,
    })
    .eq("id", ctx.organizationId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/onboarding", "layout");
  redirect("/onboarding/team-size");
}

export async function saveOnboardingTeamSize(
  _prev: OnboardingActionResult | undefined,
  formData: FormData,
): Promise<OnboardingActionResult> {
  const parsed = onboardingTeamSchema.safeParse({
    teamSize: formData.get("teamSize"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const ctx = await getOrgIdForCurrentUser();
  if (!ctx.ok) {
    return ctx;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({
      team_size: parsed.data.teamSize,
    })
    .eq("id", ctx.organizationId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/onboarding", "layout");
  redirect("/onboarding/categories");
}

export async function seedOnboardingCategories(): Promise<OnboardingActionResult> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org?.business_type) {
    return { ok: false, error: "Choose a business type first." };
  }

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("renewal_categories")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", org.organization_id);

  if (countError) {
    return { ok: false, error: countError.message };
  }

  if ((count ?? 0) > 0) {
    return { ok: true };
  }

  const names = defaultCategoriesForBusinessType(
    org.business_type as import("@/lib/onboarding/business-types").BusinessTypeId,
  );

  const { error } = await supabase.from("renewal_categories").insert(
    names.map((name) => ({
      organization_id: org.organization_id,
      name,
    })),
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  await logActivity(supabase, {
    organizationId: org.organization_id,
    actorUserId: user.id,
    actorEmail: user.email ?? null,
    entityType: ENTITY.renewalCategory,
    entityId: org.organization_id,
    action: ACTIVITY.categoriesSeeded,
    metadata: { count: names.length },
  });

  revalidatePath("/onboarding", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  return { ok: true };
}

export async function saveOnboardingFirstRenewal(
  _prev: OnboardingActionResult | undefined,
  formData: FormData,
): Promise<OnboardingActionResult> {
  const parsed = onboardingFirstRenewalSchema.safeParse({
    skip: formData.get("skip") === "1",
    title: formData.get("title"),
    vendorOrProvider: formData.get("vendorOrProvider"),
    renewalDate: formData.get("renewalDate"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const ctx = await getOrgIdForCurrentUser();
  if (!ctx.ok) {
    return ctx;
  }

  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  const supabase = await createClient();

  if (parsed.data.skip) {
    revalidatePath("/onboarding", "layout");
    redirect("/onboarding/complete");
  }

  if (parsed.data.title) {
    const guard = await checkRenewalCreateAllowed(ctx.organizationId);
    if (!guard.ok) {
      return { ok: false, error: guard.error };
    }

    const { error } = await supabase.from("renewal_items").insert({
      organization_id: ctx.organizationId,
      title: parsed.data.title,
      vendor_or_provider: parsed.data.vendorOrProvider || null,
      renewal_date: parsed.data.renewalDate || null,
      renewal_type: "manual_renew",
      status: "active",
      owner_user_id: user.id,
      created_by_user_id: user.id,
    });

    if (error) {
      return { ok: false, error: error.message };
    }
  }

  revalidatePath("/onboarding", "layout");
  redirect("/onboarding/complete");
}

export async function completeOnboarding(): Promise<void> {
  const ctx = await getOrgIdForCurrentUser();
  if (!ctx.ok) {
    redirect(`/onboarding?error=${encodeURIComponent(ctx.error)}`);
  }

  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: org, error: orgFetchError } = await supabase
    .from("organizations")
    .select("business_type, team_size")
    .eq("id", ctx.organizationId)
    .single();

  if (orgFetchError || !org) {
    redirect(
      `/onboarding/complete?error=${encodeURIComponent(orgFetchError?.message ?? "Workspace not found.")}`,
    );
  }

  const businessType: BusinessTypeId =
    (org.business_type as BusinessTypeId | null) ?? "general_business";
  const teamSize = org.team_size ?? "just_me";

  const { count, error: countError } = await supabase
    .from("renewal_categories")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", ctx.organizationId);

  if (countError) {
    redirect(
      `/onboarding/complete?error=${encodeURIComponent(countError.message)}`,
    );
  }

  if ((count ?? 0) === 0) {
    const names = defaultCategoriesForBusinessType(businessType);
    const { error: insertErr } = await supabase.from("renewal_categories").insert(
      names.map((name) => ({
        organization_id: ctx.organizationId,
        name,
      })),
    );
    if (insertErr) {
      redirect(
        `/onboarding/complete?error=${encodeURIComponent(insertErr.message)}`,
      );
    }
    await logActivity(supabase, {
      organizationId: ctx.organizationId,
      actorUserId: user.id,
      actorEmail: user.email ?? null,
      entityType: ENTITY.renewalCategory,
      entityId: ctx.organizationId,
      action: ACTIVITY.categoriesSeeded,
      metadata: { count: names.length },
    });
  }

  const { error } = await supabase
    .from("organizations")
    .update({
      onboarding_completed_at: new Date().toISOString(),
      business_type: org.business_type ?? "general_business",
      team_size: org.team_size ?? "just_me",
    })
    .eq("id", ctx.organizationId);

  if (error) {
    redirect(`/onboarding/complete?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
