import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { APP_NAME } from "@/lib/constants";
import { PLANS, type PlanKey } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  Check,
  FileStack,
  Shield,
  Users,
} from "lucide-react";

const PLAN_ORDER: PlanKey[] = ["starter", "pro", "scale"];

const faqItems = [
  {
    q: "What can Due track?",
    a: "Anything with a date someone must act on: vendor contracts, insurance certificates and COIs, licenses and permits, property leases, warranties, and software subscriptions. If it can lapse, auto-renew on the wrong terms, or create compliance exposure, it belongs in one list with an owner.",
  },
  {
    q: "Do we need to replace our spreadsheets on day one?",
    a: "No. Most teams copy in the ten or twenty items that would hurt if they slipped—then expand. Keep the sheet as export; Due is where dates and accountability actually live.",
  },
  {
    q: "How do reminders work?",
    a: "Each item can email before the due date, on the day, and when overdue—using offsets you control at the workspace level. Messages include the item name and deadline, not a generic calendar ping.",
  },
  {
    q: "Is Due suitable for multiple locations?",
    a: "Yes. Higher tiers add capacity for more items, seats, and workspaces so multi-site ops and finance still share one system instead of regional tabs no one reconciles.",
  },
  {
    q: "Can we manage billing and plans in-app?",
    a: "Yes. Plans and payment methods go through Stripe Checkout and the Customer Portal—no invoice games or opaque upgrades.",
  },
  {
    q: "How do we justify the cost to finance?",
    a: "Benchmark the subscription against one week of firefighting: rush fees, coverage gaps, permit delays, or a vendor renewal you did not negotiate in time. Due is priced so one avoided incident usually pays for months of the plan.",
  },
] as const;

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-left",
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {eyebrow}
      </p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base text-muted-foreground leading-relaxed">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function ProductProofGallery() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-3">
      {[
        {
          title: "Dashboard",
          caption:
            "See overdue, due soon, and upcoming items in one view before they become escalations.",
          url: "app.example.com/dashboard",
          content: (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border border-red-600/35 bg-red-600/10 p-3">
                <p className="font-semibold text-red-800 dark:text-red-200">
                  Overdue (2) - immediate action
                </p>
                <p className="mt-1 text-muted-foreground">
                  City permit renewal, cyber policy certificate
                </p>
              </div>
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/12 p-3">
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  Due soon (4) - this week
                </p>
                <p className="mt-1 text-muted-foreground">
                  Vendor contract, lease amendment, software subscription
                </p>
              </div>
              <div className="rounded-lg border border-border/80 bg-muted/20 p-3">
                <p className="font-semibold text-foreground">Upcoming (11)</p>
                <p className="mt-1 text-muted-foreground">
                  Warranty schedules and annual insurance certificates
                </p>
              </div>
            </div>
          ),
        },
        {
          title: "Renewals table",
          caption:
            "Track owners, costs, and status for contracts, insurance, permits, leases, warranties, and subscriptions.",
          url: "app.example.com/renewals",
          content: (
            <div className="overflow-hidden rounded-lg border border-border/70 bg-background/80">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/20 text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-3 py-2.5 font-medium">Item</th>
                    <th className="px-3 py-2.5 font-medium">Owner</th>
                    <th className="px-3 py-2.5 font-medium">Cost</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-amber-500/30 bg-amber-500/5">
                    <td className="px-3 py-2.5 font-medium">Vendor contract</td>
                    <td className="px-3 py-2.5 text-muted-foreground">Legal</td>
                    <td className="px-3 py-2.5 tabular-nums text-muted-foreground">
                      $24,000
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        Due soon
                      </span>
                    </td>
                  </tr>
                  <tr className="border-b border-red-600/30 bg-red-600/5">
                    <td className="px-3 py-2.5 font-medium">
                      Insurance certificate
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">Ops</td>
                    <td className="px-3 py-2.5 tabular-nums text-muted-foreground">
                      $12,800
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-full border border-red-600/35 bg-red-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        Overdue
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-medium">Property lease</td>
                    <td className="px-3 py-2.5 text-muted-foreground">
                      Finance
                    </td>
                    <td className="px-3 py-2.5 tabular-nums text-muted-foreground">
                      $78,000
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        Active
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ),
        },
        {
          title: "Renewal detail",
          caption:
            "Store attachments, reminder rules, and full activity history in one defensible record.",
          url: "app.example.com/renewals/vendor-msa",
          content: (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                <p className="font-semibold text-foreground">Attachments</p>
                <p className="mt-1 text-muted-foreground">
                  MSA.pdf, insurance cert, pricing exhibit
                </p>
              </div>
              <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                <p className="font-semibold text-foreground">Reminder schedule</p>
                <p className="mt-1 text-muted-foreground">
                  90, 30, and 7 days before expiry + overdue follow-up
                </p>
              </div>
              <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                <p className="font-semibold text-foreground">Activity</p>
                <p className="mt-1 text-muted-foreground">
                  Owner changed to Finance, reminder sent, date updated
                </p>
              </div>
            </div>
          ),
        },
      ].map((shot) => (
        <div
          key={shot.title}
          className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm ring-1 ring-foreground/[0.03]"
        >
          <div className="flex items-center gap-2 border-b border-border/80 bg-muted/30 px-4 py-3">
            <div className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-foreground/10" />
              <span className="size-2.5 rounded-full bg-foreground/10" />
              <span className="size-2.5 rounded-full bg-foreground/10" />
            </div>
            <p className="truncate text-[10px] text-muted-foreground">{shot.url}</p>
          </div>
          <div className="p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-foreground">{shot.title}</h3>
            <div className="mt-4">{shot.content}</div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              {shot.caption}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function SpreadsheetComparison() {
  const rows = [
    {
      label: "Ownership",
      spreadsheet: "Ownership lives in comments or memory.",
      product: "Each item has a clear owner and accountable team.",
    },
    {
      label: "Reminders",
      spreadsheet: "Manual calendar reminders that get missed.",
      product: "Automatic email reminders by due-date windows.",
    },
    {
      label: "Audit history",
      spreadsheet: "No reliable record of who changed what.",
      product: "Timestamped activity for every key change.",
    },
    {
      label: "Attachments",
      spreadsheet: "Contracts and certificates spread across folders.",
      product: "Files stored directly on the renewal record.",
    },
    {
      label: "Visibility",
      spreadsheet: "Partial visibility, often by team or region.",
      product: "One shared system for operations and finance.",
    },
    {
      label: "Reliability",
      spreadsheet: "Quiet failure when owners change or tabs go stale.",
      product: "Dependable workflows that surface risk early.",
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm ring-1 ring-foreground/[0.03]">
      <div className="grid grid-cols-[1.2fr_1fr_1fr] border-b border-border/70 bg-muted/25 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <p className="px-4 py-3">Category</p>
        <p className="px-4 py-3">Spreadsheet</p>
        <p className="px-4 py-3">{APP_NAME}</p>
      </div>
      {rows.map((row, idx) => (
        <div
          key={row.label}
          className={cn(
            "grid grid-cols-[1.2fr_1fr_1fr]",
            idx < rows.length - 1 ? "border-b border-border/60" : "",
          )}
        >
          <p className="px-4 py-3 text-sm font-medium text-foreground">{row.label}</p>
          <p className="px-4 py-3 text-sm text-muted-foreground">{row.spreadsheet}</p>
          <p className="px-4 py-3 text-sm text-foreground/90">{row.product}</p>
        </div>
      ))}
    </div>
  );
}

function WhatHappensNext() {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm ring-1 ring-foreground/[0.03] sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        What happens next
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          {
            title: "1. Create your Due workspace",
            body: "Name the organization and add people who own deadlines—minutes, not an IT ticket.",
          },
          {
            title: "2. Load what is due",
            body: "Add items by hand or import a CSV so overdue and due-soon reflect real obligations immediately.",
          },
          {
            title: "3. Stay ahead with email",
            body: "Scheduled reminders with the item name and due date—before you are explaining a miss upstream.",
          },
        ].map((step) => (
          <div
            key={step.title}
            className="rounded-xl border border-border/70 bg-background p-4"
          >
            <p className="text-sm font-semibold text-foreground">{step.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {step.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LandingPage() {
  return (
    <div className="overflow-x-hidden">
      {/* Hero */}
      <section className="relative border-b border-border/60 bg-background">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-15%,oklch(0.95_0.01_90),transparent)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pb-24 sm:pt-18 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {APP_NAME} · Risk prevention for property portfolios
            </p>
            <h1 className="mt-5 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
              Stop revenue, compliance, and vendor surprises.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground leading-relaxed">
              Built for property managers who need one accountable system for leases,
              insurance, life-safety inspections, and critical vendor contracts—not
              another generic tracker.
              <span className="text-foreground/90">
                {" "}
                {APP_NAME} surfaces what is at risk, who owns it, and what happens if a
                date slips.
              </span>
            </p>
            <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-border/80 bg-card p-4 shadow-sm ring-1 ring-foreground/[0.03] sm:p-5">
              <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "gap-2 px-8 shadow-sm transition-transform motion-safe:hover:-translate-y-0.5",
                  )}
                >
                  Start tracking what&apos;s at risk
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="/pricing"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "border-border/80 bg-background px-8",
                  )}
                >
                  View pricing
                </Link>
              </div>
              <div className="mt-4 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground sm:flex-row sm:gap-5">
                <span>No credit card required</span>
                <span className="hidden text-border sm:inline">•</span>
                <span>Set up in minutes and start tracking what&apos;s due</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Risk realities */}
      <section className="border-b border-border/60 bg-muted/15 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Operational risk"
            title="What slipping actually costs"
            description="Not theoretical downside. The practical cost of one missed date."
          />
          <div className="mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Missed insurance renewal",
                body: "Coverage lapses before a claim, and the business carries the exposure.",
              },
              {
                title: "Vendor auto-renewal",
                body: "Term rolls over at a higher rate before procurement can renegotiate.",
              },
              {
                title: "Permit expiry",
                body: "Work pauses until filings are corrected and approvals are reinstated.",
              },
              {
                title: "Lost contract window",
                body: "You negotiate from a weaker position after leverage has already passed.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-border/70 bg-card p-5 shadow-sm ring-1 ring-foreground/[0.02]"
              >
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who runs on Due — multi-industry use cases */}
      <section className="border-b border-border/60 bg-background py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Who runs on Due
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-[17px] sm:leading-[1.55]">
              If your team is responsible for deadlines that can&apos;t slip, this is for
              you.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                label: "Operations & facilities",
                lead: "Leases, insurance, permits, and vendor contracts",
                support: "All with clear owners and next dates.",
              },
              {
                label: "Finance & procurement",
                lead: "Renewals, spend, and contract timelines in one place",
                support: "When it’s time to close or renegotiate.",
              },
              {
                label: "Law firms & compliance",
                lead: "Track firm-level obligations—insurance, filings, certifications",
                support: "Outside of case management.",
              },
              {
                label: "Property & asset managers",
                lead: "Never miss a lease renewal, inspection, or compliance deadline",
                support: "Across properties.",
              },
              {
                label: "Multi-location businesses",
                lead: "Standardize deadlines across locations, vendors, and teams",
                support: "Without spreadsheet chaos.",
              },
              {
                label: "Founders & small teams",
                lead: "The system you wish you had",
                support: "Instead of scattered reminders and mental notes.",
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-border/70 bg-card/80 p-5 shadow-sm ring-1 ring-foreground/[0.02] sm:p-6"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {card.label}
                </p>
                <p className="mt-3 text-sm font-semibold leading-snug text-foreground sm:text-[15px] sm:leading-snug">
                  {card.lead}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {card.support}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem / solution */}
      <section className="bg-background py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 lg:items-start">
            <div>
              <SectionHeading
                align="left"
                eyebrow="The problem"
                title="Deadlines don’t fail loudly—they fail quietly."
                description="Tabs go stale. The latest certificate lives in someone’s downloads. A person leaves and nobody knows who was watching the permit. The invoice is not the painful part—the lapse, the scramble, or the auto-renewal you did not catch is."
              />
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-8 shadow-card ring-1 ring-foreground/[0.03]">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                The solution
              </p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-foreground">
                One system of record your team can open every Monday.
              </h3>
              <ul className="mt-6 space-y-4 text-sm text-muted-foreground leading-relaxed">
                <li className="flex gap-3">
                  <Check className="mt-0.5 size-4 shrink-0 text-foreground/70" aria-hidden />
                  <span>
                    <strong className="font-medium text-foreground">
                      Every obligation in one list
                    </strong>{" "}
                    with an owner and a next date—no hunting across folders.
                  </span>
                </li>
                <li className="flex gap-3">
                  <Check className="mt-0.5 size-4 shrink-0 text-foreground/70" aria-hidden />
                  <span>
                    <strong className="font-medium text-foreground">
                      Email that names the renewal
                    </strong>{" "}
                    —before, on, and after the due date, with workspace-level rules.
                  </span>
                </li>
                <li className="flex gap-3">
                  <Check className="mt-0.5 size-4 shrink-0 text-foreground/70" aria-hidden />
                  <span>
                    <strong className="font-medium text-foreground">
                      History when it matters
                    </strong>{" "}
                    —who changed dates, status, and files—so handoffs do not reset the clock.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-border/60 bg-muted/15 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Capabilities"
            title="Built for recurring obligations, not generic tasks"
            description="You are not buying another project board. You are buying a short list of dates that cannot quietly drift."
          />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Renewal pipeline",
                body: "Overdue, due soon, and upcoming in one place—so Monday morning is not a scavenger hunt.",
                Icon: FileStack,
              },
              {
                title: "Calendar-aligned deadlines",
                body: "Next date follows how the item actually renews—manual, auto, or expiry-only—without you doing mental math.",
                Icon: Calendar,
              },
              {
                title: "Email reminders",
                body: "Offsets you set once; recipients get the item name and due date, not a mystery task.",
                Icon: Bell,
              },
              {
                title: "Team & roles",
                body: "Owner on every record—so when someone is out, the obligation does not disappear with them.",
                Icon: Users,
              },
              {
                title: "Attachments",
                body: "COIs, MSAs, and permits live on the renewal—so audit prep is not a separate archaeology project.",
                Icon: Shield,
              },
              {
                title: "Multi-location ready",
                body: "Higher tiers add capacity as sites and vendors multiply—without splitting into siloed files.",
                Icon: Building2,
              },
            ].map(({ title, body, Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm ring-1 ring-foreground/[0.02] transition-shadow motion-safe:duration-300 hover:shadow-md"
              >
                <div className="flex size-10 items-center justify-center rounded-lg border border-border/80 bg-muted/40">
                  <Icon className="size-5 text-foreground/80" aria-hidden />
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mockup */}
      <section className="bg-background py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Inside the product"
            title="What you see after your data is in"
            description="Dashboard, list, and record views that mirror how ops and finance actually work—without a training manual."
          />
          <div className="mt-14">
            <ProductProofGallery />
          </div>
        </div>
      </section>

      {/* Spreadsheet comparison */}
      <section className="border-y border-border/60 bg-muted/20 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Comparison"
            title="Spreadsheets break quietly. Due keeps dates visible."
            description={`${APP_NAME} replaces hidden ownership and stale tabs with one clear system for contracts, permits, insurance certificates, leases, warranties, and subscriptions.`}
          />
          <div className="mt-12">
            <SpreadsheetComparison />
          </div>
        </div>
      </section>

      {/* ROI */}
      <section className="border-y border-border/60 bg-foreground/[0.02] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Why teams pay for this"
            title="What you stop paying for in silence"
            description="Each card is a cost you already pay—and the operating model Due replaces."
          />
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                before:
                  "Renewal dates and certificates buried in email threads and one-off forwards.",
                after:
                  "One list: overdue, due soon, next date—owner and files on the same record.",
              },
              {
                before:
                  "A spreadsheet or folder only one person keeps honest—then they roll off or go on leave.",
                after:
                  "One system ops and finance both open: owners, dates, and scheduled reminders.",
              },
              {
                before:
                  "Legal or audit asks who changed the deadline—and the trail lives in memory.",
                after:
                  "Per-item activity: who changed dates, status, and files, with timestamps.",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border/70 bg-card p-6 ring-1 ring-foreground/[0.02]"
              >
                <p className="text-sm leading-snug text-muted-foreground">
                  <span className="font-semibold text-foreground">Before: </span>
                  {item.before}
                </p>
                <p className="mt-3 text-sm leading-snug text-foreground">
                  <span className="font-semibold">After: </span>
                  {item.after}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-border/60 bg-background py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border/80 bg-card px-5 py-5 ring-1 ring-foreground/[0.03] sm:px-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Trusted foundation
            </p>
            <div className="mt-4 grid gap-3 text-sm text-foreground/90 sm:grid-cols-2 lg:grid-cols-5">
              <p>Billing through Stripe—you know where money moves</p>
              <p>Activity on changes that matter for handoffs</p>
              <p>Roles so not everyone edits every field</p>
              <p>Reminder delivery you can trace per item</p>
              <p>Language and workflows built for operations and finance teams</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing preview */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Pricing"
            title="Pricing built for operational control"
            description={`Monthly billing through Stripe. Choose a tier based on what you track in ${APP_NAME}—clear limits, no add-on noise.`}
          />
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {PLAN_ORDER.map((key) => {
              const p = PLANS[key];
              return (
                <div
                  key={key}
                  className={cn(
                    "flex flex-col rounded-2xl border bg-card p-6 ring-1 transition-shadow motion-safe:duration-300 hover:shadow-md",
                    p.highlight
                      ? "border-foreground/15 ring-foreground/10 shadow-md"
                      : "border-border/70 ring-foreground/[0.02]",
                  )}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">{p.name}</h3>
                    {p.highlight ? (
                      <span className="rounded-full bg-foreground/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Popular
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{p.tagline}</p>
                  <p className="mt-6 text-3xl font-semibold tracking-tight">
                    {p.priceLabel}
                    <span className="text-base font-normal text-muted-foreground">
                      {" "}
                      / mo
                    </span>
                  </p>
                  <ul className="mt-6 flex-1 space-y-2 text-sm text-muted-foreground">
                    {p.features.slice(0, 4).map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-foreground/60" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/signup"
                    className={cn(
                      buttonVariants({
                        variant: p.highlight ? "default" : "outline",
                        className: "mt-8 w-full",
                      }),
                    )}
                  >
                    Get {p.name}
                  </Link>
                </div>
              );
            })}
          </div>
          <p className="mt-10 text-center text-sm text-muted-foreground">
            <Link
              href="/pricing"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Compare plans in detail
            </Link>
          </p>
        </div>
      </section>

      {/* Onboarding next steps */}
      <section className="border-t border-border/60 bg-muted/15 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <WhatHappensNext />
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border/60 bg-muted/15 py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="FAQ"
            title="What buyers ask before they trust a new system"
          />
          <div className="mt-12 divide-y divide-border/70 rounded-2xl border border-border/80 bg-card px-2 ring-1 ring-foreground/[0.02]">
            {faqItems.map((item) => (
              <details
                key={item.q}
                className="group px-4 py-4 sm:px-5 sm:py-5 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-foreground">
                  {item.q}
                  <span className="text-muted-foreground transition-transform group-open:rotate-180">
                    ↓
                  </span>
                </summary>
                <p className="mt-3 pb-1 text-sm text-muted-foreground leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA footer */}
      <section className="border-t border-border/60 bg-foreground text-background">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              A clear system for what&apos;s due next
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-background/80">
              Move contracts, certificates, permits, and subscriptions into {APP_NAME} so
              accountability survives every handoff. Start with a free workspace and
              add billing when you need higher limits.
            </p>
            <div className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "border-0 bg-background text-foreground hover:bg-background/90",
                )}
              >
                Get control of your deadlines
              </Link>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({
                    variant: "outline",
                    size: "lg",
                    className:
                      "border-background/40 bg-transparent text-background hover:bg-background/10 hover:text-background",
                  }),
                )}
              >
                Log in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
