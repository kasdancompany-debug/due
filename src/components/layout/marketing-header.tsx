import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

const links = [
  { href: "/pricing", label: "Pricing" },
] as const;

export function MarketingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="text-[15px] font-semibold tracking-[-0.02em] text-foreground"
        >
          {APP_NAME}
        </Link>
        <nav className="flex items-center gap-3 text-sm sm:gap-6">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline"
          >
            Log in
          </Link>
          <Link href="/signup" className={cn(buttonVariants({ size: "sm" }))}>
            Create workspace
          </Link>
        </nav>
      </div>
    </header>
  );
}
