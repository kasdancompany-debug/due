import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const steps = [
  {
    title: "Capture what can hurt",
    body: "Leases, COIs, inspections, and vendor renewals—each with an owner and a deadline.",
  },
  {
    title: "Import from CSV",
    body: "Bring in a slice of your portfolio so revenue and compliance risk show up immediately.",
  },
  {
    title: "Invite a teammate",
    body: "Split accountability between property and finance so nothing relies on one inbox.",
  },
];

export function NewUserGuide({
  orgName,
  showImportSample,
}: {
  orgName: string;
  showImportSample: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm ring-1 ring-foreground/[0.03]">
      <div className="border-b border-border/50 bg-gradient-to-br from-muted/40 to-muted/10 px-5 py-5 sm:px-8 sm:py-6">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Start here
        </p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">
          {orgName} needs its risk picture
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Use <strong className="font-medium text-foreground">Quick add</strong> above
          to log the dates that would hurt if they slipped—then watch revenue, compliance,
          and operational buckets populate at the top of the dashboard.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/renewals/new" className={cn(buttonVariants())}>
            Add an item
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link
            href="/renewals/import"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Import from CSV
          </Link>
          <Link
            href="/settings"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Invite a teammate
          </Link>
        </div>
        {showImportSample ? (
          <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
            Or use <strong className="font-medium text-foreground">Import sample data</strong> beside
            the header to preview Due with realistic records while your list is empty.
          </p>
        ) : null}
      </div>
      <ul className="divide-y divide-border/40 px-5 py-2 sm:px-8">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 py-4">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background text-xs font-semibold text-muted-foreground">
              {i + 1}
            </div>
            <div>
              <p className="font-medium leading-snug text-foreground">{s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
            <CheckCircle2
              className="ml-auto size-4 shrink-0 text-muted-foreground/30"
              aria-hidden
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
