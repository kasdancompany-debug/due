import Link from "next/link";

import { APP_NAME } from "@/lib/constants";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="text-[15px] font-semibold tracking-[-0.02em] text-foreground"
        >
          {APP_NAME}
        </Link>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 flex-col items-center justify-start px-4 pb-12 pt-8 outline-none sm:px-6 sm:pt-10"
      >
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
