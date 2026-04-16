"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { firstZodMessage } from "@/lib/validation-errors";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

const settingsSchema = z.object({
  reminder_timezone: z.string().min(2).max(64),
  reminder_include_same_day: z.boolean(),
  reminder_include_overdue: z.boolean(),
  notification_email: z
    .string()
    .max(320)
    .transform((s) => s.trim())
    .refine((s) => s === "" || z.string().email().safeParse(s).success, {
      message: "Enter a valid email or leave blank.",
    })
    .transform((s) => (s === "" ? null : s)),
});

export type OrgReminderActionState =
  | { ok: true }
  | { ok: false; error: string };

export async function updateOrgReminderSettings(
  _prev: OrgReminderActionState | undefined,
  formData: FormData,
): Promise<OrgReminderActionState> {
  const parsed = settingsSchema.safeParse({
    reminder_timezone: formData.get("reminder_timezone"),
    reminder_include_same_day:
      formData.get("reminder_include_same_day") === "on",
    reminder_include_overdue:
      formData.get("reminder_include_overdue") === "on",
    notification_email: String(formData.get("notification_email") ?? ""),
  });

  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: "Sign in required." };
  }

  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    return { ok: false, error: "No workspace found." };
  }

  const supabase = await createClient();
  const { data: role, error: roleErr } = await supabase.rpc("user_org_role", {
    p_organization_id: org.organization_id,
  });

  if (roleErr || !role || (role !== "owner" && role !== "admin")) {
    return {
      ok: false,
      error: "Only owners and admins can change reminder settings.",
    };
  }

  const { error } = await supabase
    .from("organizations")
    .update({
      reminder_timezone: parsed.data.reminder_timezone,
      reminder_include_same_day: parsed.data.reminder_include_same_day,
      reminder_include_overdue: parsed.data.reminder_include_overdue,
      notification_email: parsed.data.notification_email ?? null,
    })
    .eq("id", org.organization_id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/renewals");
  return { ok: true };
}
