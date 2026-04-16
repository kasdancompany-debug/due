"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { parseCsvText } from "@/lib/csv/parse";
import { importRenewalsFromCsv } from "@/server/actions/renewals-import";

type FieldKey =
  | "title"
  | "vendor_or_provider"
  | "category_name"
  | "renewal_date"
  | "expiry_date"
  | "cost";

type PreviewRow = {
  title: string;
  vendor_or_provider: string | null;
  category_name: string | null;
  renewal_date: string | null;
  expiry_date: string | null;
  cost: string | null;
  errors: string[];
};

const REQUIRED_FIELDS: FieldKey[] = ["title"];
const FIELD_LABELS: Record<FieldKey, string> = {
  title: "Title",
  vendor_or_provider: "Vendor",
  category_name: "Category",
  renewal_date: "Renewal date",
  expiry_date: "Expiry date",
  cost: "Cost",
};

function normalizeHeader(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

function autoMap(headers: string[]): Record<FieldKey, string> {
  const byNormalized = new Map(headers.map((h) => [normalizeHeader(h), h]));
  return {
    title: byNormalized.get("title") ?? "",
    vendor_or_provider:
      byNormalized.get("vendor") ?? byNormalized.get("provider") ?? "",
    category_name: byNormalized.get("category") ?? "",
    renewal_date: byNormalized.get("renewal date") ?? "",
    expiry_date: byNormalized.get("expiry date") ?? "",
    cost: byNormalized.get("cost") ?? "",
  };
}

export function RenewalsCsvImportWizard() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fileName, setFileName] = useState<string>("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<FieldKey, string>>({
    title: "",
    vendor_or_provider: "",
    category_name: "",
    renewal_date: "",
    expiry_date: "",
    cost: "",
  });
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    inserted: number;
    skipped: number;
    errors: string[];
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const preview = useMemo(() => {
    const mapped: PreviewRow[] = rows.map((raw) => {
      const row: PreviewRow = {
        title: mapping.title ? raw[mapping.title]?.trim() ?? "" : "",
        vendor_or_provider: mapping.vendor_or_provider
          ? raw[mapping.vendor_or_provider]?.trim() || null
          : null,
        category_name: mapping.category_name
          ? raw[mapping.category_name]?.trim() || null
          : null,
        renewal_date: mapping.renewal_date
          ? raw[mapping.renewal_date]?.trim() || null
          : null,
        expiry_date: mapping.expiry_date
          ? raw[mapping.expiry_date]?.trim() || null
          : null,
        cost: mapping.cost ? raw[mapping.cost]?.trim() || null : null,
        errors: [],
      };
      if (!row.title) row.errors.push("Missing title");
      if (!row.renewal_date && !row.expiry_date) {
        row.errors.push("Add renewal date or expiry date");
      }
      return row;
    });
    const validRows = mapped.filter((r) => r.errors.length === 0);
    const invalidRows = mapped.filter((r) => r.errors.length > 0);
    return { mapped, validRows, invalidRows };
  }, [mapping, rows]);

  async function onFileSelected(file: File | null) {
    setGlobalError(null);
    setResult(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setGlobalError("Please upload a CSV file.");
      return;
    }
    const text = await file.text();
    const parsed = parseCsvText(text);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      setGlobalError("CSV appears empty. Add a header row and at least one data row.");
      return;
    }
    setFileName(file.name);
    setHeaders(parsed.headers);
    setRows(parsed.rows);
    setMapping(autoMap(parsed.headers));
    setStep(2);
  }

  function canContinueFromMapping(): boolean {
    return REQUIRED_FIELDS.every((f) => Boolean(mapping[f]));
  }

  function renderStepIndicator() {
    const steps = ["Upload", "Map", "Preview", "Import"];
    return (
      <div className="grid gap-2 sm:grid-cols-4">
        {steps.map((s, i) => (
          <div
            key={s}
            className={`rounded-md border px-3 py-2 text-sm ${
              step >= i + 1
                ? "border-foreground/25 bg-foreground/[0.03] text-foreground"
                : "border-border text-muted-foreground"
            }`}
          >
            {i + 1}. {s}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {renderStepIndicator()}

      {globalError ? (
        <Alert variant="destructive">
          <AlertTitle>Import error</AlertTitle>
          <AlertDescription>{globalError}</AlertDescription>
        </Alert>
      ) : null}

      {step === 1 ? (
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">1. Upload CSV</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => void onFileSelected(e.currentTarget.files?.[0] ?? null)}
            />
            <p className="text-sm text-muted-foreground">
              Optional for bulk loads—day-to-day, use Quick add on the dashboard. CSV
              needs headers; you map columns in the next step.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {step >= 2 ? (
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">2. Map columns</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              File: <span className="font-medium text-foreground">{fileName}</span> ·{" "}
              {rows.length} row(s)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(FIELD_LABELS) as FieldKey[]).map((field) => (
                <label key={field} className="space-y-1.5">
                  <span className="text-sm font-medium">
                    {FIELD_LABELS[field]}
                    {REQUIRED_FIELDS.includes(field) ? " *" : ""}
                  </span>
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    value={mapping[field]}
                    onChange={(e) =>
                      setMapping((prev) => ({ ...prev, [field]: e.target.value }))
                    }
                  >
                    <option value="">Not mapped</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => setStep(3)}
                disabled={!canContinueFromMapping()}
              >
                Review preview
              </Button>
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                Choose another file
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step >= 3 ? (
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">3. Preview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {preview.validRows.length} ready to import, {preview.invalidRows.length} with
              issues.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Renewal date</TableHead>
                  <TableHead>Expiry date</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Validation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.mapped.slice(0, 12).map((row, idx) => (
                  <TableRow key={idx}>
                    <TableCell>{row.title || "—"}</TableCell>
                    <TableCell>{row.vendor_or_provider || "—"}</TableCell>
                    <TableCell>{row.category_name || "—"}</TableCell>
                    <TableCell>{row.renewal_date || "—"}</TableCell>
                    <TableCell>{row.expiry_date || "—"}</TableCell>
                    <TableCell>{row.cost || "—"}</TableCell>
                    <TableCell>
                      {row.errors.length === 0 ? (
                        <span className="text-emerald-700">Ready</span>
                      ) : (
                        <span className="text-destructive">{row.errors.join(", ")}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {preview.mapped.length > 12 ? (
              <p className="text-xs text-muted-foreground">
                Showing first 12 rows in preview.
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => setStep(4)}
                disabled={preview.validRows.length === 0}
              >
                Continue
              </Button>
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                Back to mapping
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 4 ? (
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">4. Confirm import</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              You are about to import {preview.validRows.length} item
              {preview.validRows.length === 1 ? "" : "s"}.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={pending || preview.validRows.length === 0}
                onClick={() => {
                  setGlobalError(null);
                  setResult(null);
                  startTransition(async () => {
                    const response = await importRenewalsFromCsv(
                      preview.validRows.map((r) => ({
                        title: r.title,
                        vendor_or_provider: r.vendor_or_provider,
                        category_name: r.category_name,
                        renewal_date: r.renewal_date,
                        expiry_date: r.expiry_date,
                        cost: r.cost,
                      })),
                    );
                    if (!response.ok) {
                      setGlobalError(response.error);
                      return;
                    }
                    setResult({
                      inserted: response.inserted,
                      skipped: response.skipped,
                      errors: response.errors,
                    });
                  });
                }}
              >
                {pending ? "Importing..." : "Import items"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setStep(3)}>
                Back to preview
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {result ? (
        <Alert>
          <AlertTitle>Import complete</AlertTitle>
          <AlertDescription>
            Imported {result.inserted} item{result.inserted === 1 ? "" : "s"}.
            {result.skipped > 0 ? ` Skipped ${result.skipped}.` : ""}
            <div className="mt-2 flex gap-3">
              <Link href="/renewals" className="underline underline-offset-4">
                Go to list
              </Link>
              <button
                type="button"
                className="underline underline-offset-4"
                onClick={() => {
                  setStep(1);
                  setRows([]);
                  setHeaders([]);
                  setFileName("");
                  setResult(null);
                  setGlobalError(null);
                }}
              >
                Import another file
              </button>
            </div>
            {result.errors.length > 0 ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs">
                {result.errors.map((e, i) => (
                  <li key={`${e}-${i}`}>{e}</li>
                ))}
              </ul>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
