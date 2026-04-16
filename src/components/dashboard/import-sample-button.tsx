"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { importSampleRenewalData } from "@/server/actions/sample-renewals";
import { Button } from "@/components/ui/button";
import { TableProperties } from "lucide-react";

export function ImportSampleButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-stretch gap-1 sm:items-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="border-dashed"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(() => {
            void (async () => {
              const r = await importSampleRenewalData();
              if (r.ok) {
                router.refresh();
              } else {
                setError(r.error);
              }
            })();
          });
        }}
      >
        <TableProperties className="size-4 opacity-70" aria-hidden />
        {pending ? "Importing…" : "Import sample data"}
      </Button>
      {error ? (
        <p className="max-w-xs text-right text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
