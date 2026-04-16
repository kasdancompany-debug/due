import { BillingBanner } from "@/components/billing/billing-banner";
import { AppShell } from "@/components/layout/app-shell";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import { getOrgBillingSnapshot } from "@/server/queries/billing";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  let banner: React.ReactNode = null;
  if (user) {
    const org = await getPrimaryOrganizationForUser(user.id);
    if (org) {
      const snap = await getOrgBillingSnapshot(org.organization_id);
      if (snap) {
        banner = <BillingBanner snapshot={snap} />;
      }
    }
  }

  return (
    <AppShell userEmail={user?.email ?? null} banner={banner}>
      {children}
    </AppShell>
  );
}
