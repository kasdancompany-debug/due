import { redirect } from "next/navigation";

import { APP_NAME } from "@/lib/constants";
import { getSessionUser } from "@/server/auth/session";
import { ensureUserOrganization } from "@/server/organization/bootstrap";

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const boot = await ensureUserOrganization(user.id);
  if (!boot.ok) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 outline-none"
      >
        <div className="max-w-md rounded-xl border border-destructive/30 bg-card p-6 text-center shadow-card">
          <p className="text-sm font-medium text-destructive">Workspace error</p>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {boot.error}
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4 sm:px-6">
          <span className="text-[15px] font-semibold tracking-[-0.02em]">{APP_NAME}</span>
        </div>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-2xl px-4 py-8 outline-none sm:px-6 sm:py-10 lg:py-12"
      >
        {children}
      </main>
    </div>
  );
}
