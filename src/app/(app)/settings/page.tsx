import type { Metadata } from "next";

import { ReminderSettingsForm } from "@/components/settings/reminder-settings-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { getOrgReminderSettingsForUser } from "@/server/organization/queries";
import { requireSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const user = await requireSessionUser();
  const orgRem = await getOrgReminderSettingsForUser(user.id);
  const canEditReminders =
    orgRem?.role === "owner" || orgRem?.role === "admin";

  return (
    <div className="space-y-10">
      <PageHeader
        title="Settings"
        description="Workspace defaults, team access, and how Due sends reminders."
      />

      <div className="grid max-w-2xl gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Organization</CardTitle>
            <CardDescription>Workspace name and URL slug.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="org-name">Name</Label>
              <Input id="org-name" placeholder="Acme Properties" disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="org-slug">Slug</Label>
              <Input id="org-slug" placeholder="acme-properties" disabled />
            </div>
          </CardContent>
          <CardContent className="border-t border-border/40 pt-6">
            <Button type="button" disabled>
              Save changes
            </Button>
          </CardContent>
        </Card>

        <Card id="reminders" className="shadow-card scroll-mt-8">
          <CardHeader>
            <CardTitle>Email reminders</CardTitle>
            <CardDescription>
              Due sends email when dates match your configured offsets. Each delivery
              is logged in Activity.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {orgRem ? (
              <ReminderSettingsForm
                settings={orgRem}
                canEdit={canEditReminders}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Could not load reminder settings.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Your profile</CardTitle>
            <CardDescription>Synced from authentication and profile data.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="full-name">Full name</Label>
              <Input id="full-name" placeholder="Jordan Lee" disabled />
            </div>
          </CardContent>
        </Card>

        <Separator className="max-w-2xl" />

        <p className="text-sm text-muted-foreground leading-relaxed">
          Billing lives on{" "}
          <Link href="/billing" className="font-medium text-foreground underline-offset-4 hover:underline">
            Billing
          </Link>
          . Member invites and role changes belong here once policies are defined.
        </p>
      </div>
    </div>
  );
}
