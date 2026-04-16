export const BUSINESS_TYPES = [
  { id: "general_business", label: "General business" },
  { id: "property_management", label: "Property management" },
  { id: "dealership", label: "Dealership" },
  { id: "construction", label: "Construction" },
  { id: "healthcare", label: "Healthcare" },
  { id: "other", label: "Other" },
] as const;

export type BusinessTypeId = (typeof BUSINESS_TYPES)[number]["id"];

export const TEAM_SIZES = [
  { id: "just_me", label: "Just me" },
  { id: "2-10", label: "2–10" },
  { id: "11-50", label: "11–50" },
  { id: "51-200", label: "51–200" },
  { id: "201+", label: "201+" },
] as const;

export type TeamSizeId = (typeof TEAM_SIZES)[number]["id"];

/** Default category names per business type (prefilled on onboarding step 4) */
export function defaultCategoriesForBusinessType(
  businessType: BusinessTypeId,
): string[] {
  const map: Record<BusinessTypeId, string[]> = {
    general_business: [
      "Insurance",
      "Software & subscriptions",
      "Licenses & permits",
      "Contracts",
    ],
    property_management: [
      "Property insurance",
      "Vendor contracts",
      "Compliance & safety",
      "HOA / municipal",
    ],
    dealership: [
      "Floor plan & financing",
      "Dealer licenses",
      "Insurance",
      "Warranties & OEM programs",
    ],
    construction: [
      "Bonds & insurance",
      "Equipment leases",
      "Licenses & permits",
      "Subcontractor agreements",
    ],
    healthcare: [
      "Malpractice & liability",
      "Licenses & certifications",
      "Equipment service",
      "Software (EHR, etc.)",
    ],
    other: ["Insurance", "Licenses", "Contracts", "Subscriptions"],
  };
  return map[businessType] ?? map.other;
}
