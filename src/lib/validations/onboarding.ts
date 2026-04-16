import { z } from "zod";

import {
  BUSINESS_TYPES,
  TEAM_SIZES,
  type BusinessTypeId,
  type TeamSizeId,
} from "@/lib/onboarding/business-types";
import {
  PM_OBLIGATION_IDS,
  PM_PORTFOLIO_TYPES,
  type PmObligationId,
  type PmPortfolioType,
} from "@/lib/property-manager/starter-portfolio";

function isBusinessType(v: string): v is BusinessTypeId {
  return BUSINESS_TYPES.some((b) => b.id === v);
}

function isTeamSize(v: string): v is TeamSizeId {
  return TEAM_SIZES.some((t) => t.id === v);
}

function isPmPortfolioType(v: string): v is PmPortfolioType {
  return (PM_PORTFOLIO_TYPES as readonly string[]).includes(v);
}

function isPmObligationId(v: string): v is PmObligationId {
  return (PM_OBLIGATION_IDS as readonly string[]).includes(v);
}

export const onboardingPmPortfolioSchema = z.object({
  portfolioType: z
    .string()
    .refine(isPmPortfolioType, "Select a portfolio type"),
});

export const onboardingPmObligationsSchema = z.object({
  obligations: z
    .array(z.string())
    .min(1, "Select at least one obligation")
    .refine(
      (arr): arr is PmObligationId[] => arr.every(isPmObligationId),
      "Invalid obligation selected",
    ),
});

export const onboardingNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name is too long"),
});

export const onboardingBusinessSchema = z.object({
  businessType: z
    .string()
    .refine(isBusinessType, "Select a business type"),
});

export const onboardingTeamSchema = z.object({
  teamSize: z.string().refine(isTeamSize, "Select a team size"),
});

export const onboardingFirstRenewalSchema = z
  .object({
    skip: z.boolean(),
    title: z.string().trim().max(200).optional(),
    vendorOrProvider: z.string().trim().max(200).optional(),
    renewalDate: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.skip) return;
    if (!data.title || data.title.length < 2) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a title or choose Skip for now",
        path: ["title"],
      });
    }
  });
