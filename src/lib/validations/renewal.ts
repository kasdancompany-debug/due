import { z } from "zod";

import { fieldErrorsFromZod, firstZodMessage } from "@/lib/validation-errors";

const renewalTypeEnum = z.enum(["auto_renew", "manual_renew", "expiry_only"]);

const emptyToNull = (v: unknown) => {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
};

function optionalUuid(v: unknown): string | null {
  const n = emptyToNull(v);
  if (!n) return null;
  const r = z.string().uuid().safeParse(n);
  return r.success ? r.data : null;
}

export const renewalFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title is too long"),
    vendor_or_provider: z.preprocess(emptyToNull, z.string().max(200).nullable()),
    category_id: z.preprocess(optionalUuid, z.string().uuid().nullable()),
    renewal_type: renewalTypeEnum,
    start_date: z.preprocess(emptyToNull, z.string().nullable()),
    renewal_date: z.preprocess(emptyToNull, z.string().nullable()),
    expiry_date: z.preprocess(emptyToNull, z.string().nullable()),
    cost: z.preprocess(emptyToNull, z.string().nullable()),
    currency: z.preprocess(
      (v) =>
        v === undefined || v === null || String(v).trim() === ""
          ? "USD"
          : String(v).trim(),
      z
        .string()
        .length(3, "Use a 3-letter currency code")
        .transform((c) => c.toUpperCase()),
    ),
    owner_user_id: z.preprocess(optionalUuid, z.string().uuid().nullable()),
    notes: z.preprocess(emptyToNull, z.string().max(8000).nullable()),
  })
  .superRefine((data, ctx) => {
    const rd = data.renewal_date;
    const ed = data.expiry_date;

    if (!rd && !ed) {
      ctx.addIssue({
        code: "custom",
        message:
          "Add a renewal date, an expiry date, or both—at least one deadline is required.",
        path: ["renewal_date"],
      });
    }

    if (data.renewal_type === "expiry_only") {
      if (!ed) {
        ctx.addIssue({
          code: "custom",
          message: "Expiry-only items need an expiry date.",
          path: ["expiry_date"],
        });
      }
    } else {
      if (!rd) {
        ctx.addIssue({
          code: "custom",
          message:
            data.renewal_type === "auto_renew"
              ? "Auto-renew items need a renewal date (next renewal or billing date)."
              : "Add a renewal date for manual renewals.",
          path: ["renewal_date"],
        });
      }
    }

    if (data.cost !== null && data.cost !== undefined) {
      const n = Number(data.cost);
      if (Number.isNaN(n) || n < 0) {
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid cost or leave it blank.",
          path: ["cost"],
        });
      }
    }

    const dateRe = /^\d{4}-\d{2}-\d{2}$/;
    for (const [key, label] of [
      ["start_date", "Start date"],
      ["renewal_date", "Renewal date"],
      ["expiry_date", "Expiry date"],
    ] as const) {
      const v = data[key];
      if (v && !dateRe.test(v)) {
        ctx.addIssue({
          code: "custom",
          message: `${label} must be YYYY-MM-DD.`,
          path: [key],
        });
      }
    }
  });

export type RenewalFormInput = z.infer<typeof renewalFormSchema>;

export function parseRenewalForm(
  formData: FormData,
):
  | { ok: true; data: RenewalFormInput }
  | { ok: false; error: string; fieldErrors: Record<string, string> } {
  const raw = {
    title: formData.get("title"),
    vendor_or_provider: formData.get("vendor_or_provider"),
    category_id: formData.get("category_id"),
    renewal_type: formData.get("renewal_type"),
    start_date: formData.get("start_date"),
    renewal_date: formData.get("renewal_date"),
    expiry_date: formData.get("expiry_date"),
    cost: formData.get("cost"),
    currency: formData.get("currency") ?? "USD",
    owner_user_id: formData.get("owner_user_id"),
    notes: formData.get("notes"),
  };

  const parsed = renewalFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: firstZodMessage(parsed.error),
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  return { ok: true, data: parsed.data };
}

export function recordRenewalSchemaForType(renewalType: import("@/types/database").RenewalType) {
  return z
    .object({
      renewal_date: z.preprocess(emptyToNull, z.string().nullable()),
      expiry_date: z.preprocess(emptyToNull, z.string().nullable()),
    })
    .superRefine((data, ctx) => {
      const rd = data.renewal_date;
      const ed = data.expiry_date;
      if (rd && !/^\d{4}-\d{2}-\d{2}$/.test(rd)) {
        ctx.addIssue({
          code: "custom",
          message: "Renewal date must be YYYY-MM-DD.",
          path: ["renewal_date"],
        });
      }
      if (ed && !/^\d{4}-\d{2}-\d{2}$/.test(ed)) {
        ctx.addIssue({
          code: "custom",
          message: "Expiry must be YYYY-MM-DD.",
          path: ["expiry_date"],
        });
      }
      if (renewalType === "expiry_only") {
        if (!ed) {
          ctx.addIssue({
            code: "custom",
            message: "Enter the next expiry date.",
            path: ["expiry_date"],
          });
        }
      } else if (!rd) {
        ctx.addIssue({
          code: "custom",
          message: "Enter the next renewal date.",
          path: ["renewal_date"],
        });
      }
    });
}

export type RecordRenewalInput = {
  renewal_date: string | null;
  expiry_date: string | null;
};

export function parseRecordRenewalForm(
  formData: FormData,
  renewalType: import("@/types/database").RenewalType,
):
  | { ok: true; data: RecordRenewalInput }
  | { ok: false; error: string; fieldErrors: Record<string, string> } {
  const raw = {
    renewal_date: formData.get("renewal_date"),
    expiry_date: formData.get("expiry_date"),
  };
  const parsed = recordRenewalSchemaForType(renewalType).safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: firstZodMessage(parsed.error),
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  return { ok: true, data: parsed.data };
}
