import Link from "next/link";

import { RenewalStatusBadge } from "@/components/renewals/renewal-status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney, formatShortDate } from "@/lib/renewals/format";
import { getRenewalDisplayStatus } from "@/lib/renewals/display-status";
import type { RenewalListItem } from "@/server/queries/renewals";
import { ChevronRight } from "lucide-react";

type Props = { items: RenewalListItem[] };

export function RenewalsList({ items }: Props) {
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Next deadline</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Cost</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((row) => {
              const display = getRenewalDisplayStatus(row);
              return (
                <TableRow key={row.id}>
                  <TableCell className="max-w-[220px] font-medium">
                    <Link
                      href={`/renewals/${row.id}`}
                      className="text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      {row.title}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-[160px] truncate text-muted-foreground">
                    {row.vendor_or_provider ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.category?.name ?? "—"}
                  </TableCell>
                  <TableCell>{formatShortDate(row.next_deadline)}</TableCell>
                  <TableCell>
                    <RenewalStatusBadge status={display} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(row.cost, row.currency)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {items.map((row) => {
          const display = getRenewalDisplayStatus(row);
          return (
            <li key={row.id}>
              <Link
                href={`/renewals/${row.id}`}
                className="flex items-start gap-3 rounded-xl border border-border/60 bg-card/80 p-4 shadow-sm transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium leading-snug">{row.title}</span>
                    <RenewalStatusBadge status={display} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {row.vendor_or_provider ?? "No vendor"}{" "}
                    {row.category?.name ? ` · ${row.category.name}` : ""}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Next: {formatShortDate(row.next_deadline)} ·{" "}
                    {formatMoney(row.cost, row.currency)}
                  </p>
                </div>
                <ChevronRight
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
