"use client";

import {
  Activity,
  CalendarDays,
  CreditCard,
  FileStack,
  LayoutDashboard,
  Menu,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { APP_NAME, appNav } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/server/actions/auth";

const navIcons = [
  LayoutDashboard,
  FileStack,
  CalendarDays,
  Activity,
  Settings,
  CreditCard,
] as const;

function NavLinks({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <nav className={cn("flex flex-col gap-0.5", className)}>
      {appNav.map((item, i) => {
        const Icon = navIcons[i];
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/80 hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4 shrink-0 opacity-70" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({
  children,
  userEmail,
  banner,
}: {
  children: React.ReactNode;
  userEmail: string | null;
  banner?: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-dvh w-full bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar md:flex md:flex-col">
        <div className="flex h-14 items-center border-b border-sidebar-border px-4">
          <Link
            href="/dashboard"
            className="text-[15px] font-semibold tracking-[-0.02em] text-sidebar-foreground"
          >
            {APP_NAME}
          </Link>
        </div>
        <ScrollArea className="flex-1 px-3 py-4">
          <NavLinks />
        </ScrollArea>
        <div className="border-t border-sidebar-border p-3">
          {userEmail ? (
            <p className="truncate px-3 text-xs text-muted-foreground" title={userEmail}>
              {userEmail}
            </p>
          ) : null}
          <form action={signOutAction} className="mt-2 px-3">
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="h-auto w-full justify-start px-0 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              Sign out
            </Button>
          </form>
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0" showCloseButton>
          <SheetHeader className="border-b border-border px-4 py-4 text-left">
            <SheetTitle className="text-[15px] font-semibold tracking-[-0.02em]">
              {APP_NAME}
            </SheetTitle>
          </SheetHeader>
          <div className="p-3">
            <NavLinks onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="shrink-0"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-4" />
          </Button>
          <span className="truncate text-[15px] font-semibold tracking-[-0.02em]">
            {APP_NAME}
          </span>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6 lg:px-8 lg:py-10"
        >
          {banner}
          {children}
        </main>
      </div>
    </div>
  );
}
