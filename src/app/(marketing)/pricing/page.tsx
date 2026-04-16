import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PLANS, type PlanKey } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Starter, Pro, and Scale plans for operational deadline control. Stripe billing with clear limits.",
};

const ORDER: PlanKey[] = ["starter", "pro", "scale"];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Simple tiers · Stripe billing
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Pricing built for teams that run on deadlines
        </h1>
        <p className="mt-4 text-muted-foreground leading-relaxed">
          Each tier adds capacity for more items, people, and workspaces without
          losing ownership or audit history. Subscribe from{" "}
          <Link href="/billing" className="font-medium text-foreground underline-offset-4 hover:underline">
            Billing
          </Link>{" "}
          after sign-in; limits update immediately. No surprise add-ons.
        </p>
      </div>

      <div className="mx-auto mt-14 grid max-w-5xl gap-6 md:grid-cols-3">
        {ORDER.map((key) => {
          const tier = PLANS[key];
          return (
            <Card
              key={key}
              className={cn(
                "shadow-card",
                tier.highlight ? "ring-1 ring-foreground/15" : "border-border/60",
              )}
            >
              <CardHeader>
                <CardTitle className="text-lg">{tier.name}</CardTitle>
                <CardDescription>{tier.tagline}</CardDescription>
                <div className="pt-2">
                  <span className="text-3xl font-semibold tracking-tight">
                    {tier.priceLabel}
                  </span>
                  <span className="text-muted-foreground"> / month</span>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {tier.features.map((f) => (
                    <li key={f} className="flex gap-2 leading-snug">
                      <span className="text-foreground">—</span>
                      {f}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter className="flex flex-col gap-2">
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({
                      variant: tier.highlight ? "default" : "outline",
                      className: "w-full",
                    }),
                  )}
                >
                  {tier.highlight ? "Choose Pro" : `Choose ${tier.name}`}
                </Link>
                <Link
                  href={`/login?next=${encodeURIComponent(`/billing?plan=${key}`)}`}
                  className={cn(
                    buttonVariants({ variant: "ghost", className: "w-full text-muted-foreground" }),
                  )}
                >
                  Sign in to continue
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
