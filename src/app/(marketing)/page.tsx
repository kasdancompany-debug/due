import type { Metadata } from "next";

import { LandingPage } from "@/components/marketing/landing-page";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `${APP_NAME} — Track what’s due before it slips`,
  description:
    `${APP_NAME} is a clear system for operational deadlines: contracts, insurance, licenses, permits, warranties, and renewals—with owners, reminders, and audit-ready history.`,
  openGraph: {
    title: `${APP_NAME} — A clear system for what’s due`,
    description:
      "Stay ahead of what is due with owners, reminders, attachments, and activity history for operations and finance teams.",
  },
};

export default function HomePage() {
  return <LandingPage />;
}
