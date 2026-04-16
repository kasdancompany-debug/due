"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { PlanKey } from "@/lib/billing/plans";

export function BillingCheckoutButton({
  planKey,
  disabled,
  label,
  variant = "default",
}: {
  planKey: PlanKey;
  disabled?: boolean;
  label?: string;
  variant?: "default" | "outline" | "secondary";
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout() {
    setError(null);
    setPending(true);
    try {
      const r = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planKey }),
      });
      const j = (await r.json()) as { url?: string; error?: string };
      if (!r.ok) {
        setError(j.error ?? "Could not start checkout.");
        return;
      }
      if (j.url) {
        window.location.href = j.url;
        return;
      }
      setError("Checkout did not return a redirect URL.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-1">
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="button"
        variant={variant}
        disabled={disabled || pending}
        onClick={() => void startCheckout()}
      >
        {pending ? "Redirecting…" : (label ?? "Subscribe")}
      </Button>
    </div>
  );
}

export function BillingPortalButton({
  disabled,
  label = "Open billing portal",
}: {
  disabled?: boolean;
  label?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openPortal() {
    setError(null);
    setPending(true);
    try {
      const r = await fetch("/api/billing/portal", { method: "POST" });
      const j = (await r.json()) as { url?: string; error?: string };
      if (!r.ok) {
        setError(j.error ?? "Could not open portal.");
        return;
      }
      if (j.url) {
        window.location.href = j.url;
        return;
      }
      setError("Portal did not return a URL.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-1">
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        disabled={disabled || pending}
        onClick={() => void openPortal()}
      >
        {pending ? "Opening…" : label}
      </Button>
    </div>
  );
}
