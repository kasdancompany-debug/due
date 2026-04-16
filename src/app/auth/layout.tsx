import Link from "next/link";

import { APP_NAME } from "@/lib/constants";

export default function AuthFlowLayout({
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
        className="flex flex-1 flex-col items-center justify-center px-4 py-12 outline-none sm:px-6"
      >
        {children}
      </main>
    </div>
  );
}
