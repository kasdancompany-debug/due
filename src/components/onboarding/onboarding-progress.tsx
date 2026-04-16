import { cn } from "@/lib/utils";

type Props = {
  /** 1-based step index (1 = first step). */
  step: 1 | 2 | 3;
  total?: number;
};

/**
 * Server-rendered step header + bar. Kept as RSC (no usePathname) so it does not sit in a
 * client boundary ahead of async page content — that pairing can yield an empty slot in
 * Next.js 15 + React 19 when the page segment streams after the layout.
 */
export function OnboardingProgress({ step, total = 3 }: Props) {
  const current = Math.min(Math.max(step - 1, 0), total - 1);

  return (
    <div className="mb-6 space-y-3">
      <div className="text-center">
        <p className="text-sm font-medium text-foreground">
          Step {Math.min(step, total)} of {total}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Built for property managers—revenue, compliance, and ops in one pass
        </p>
      </div>
      <div
        className="flex gap-1.5"
        role="progressbar"
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label="Onboarding progress"
      >
        {Array.from({ length: total }, (_, i) => (
          <div
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              i <= current ? "bg-foreground/80" : "bg-muted",
            )}
          />
        ))}
      </div>
    </div>
  );
}
