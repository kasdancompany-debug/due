"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MAX_ATTACHMENT_BYTES } from "@/lib/attachments/constants";
import { cn } from "@/lib/utils";
import {
  removeRenewalAttachment,
  replaceRenewalAttachment,
  uploadRenewalAttachment,
  type AttachmentActionState,
} from "@/server/actions/renewal-attachments";
import type { RenewalAttachmentRow } from "@/types/database";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const initialOk: AttachmentActionState = { ok: true };

type Props = {
  renewalId: string;
  attachments: RenewalAttachmentRow[];
  canManage: boolean;
};

export function RenewalAttachmentsPanel({
  renewalId,
  attachments,
  canManage,
}: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const [uploadState, uploadAction, uploadPending] = useActionState(
    uploadRenewalAttachment,
    initialOk,
  );
  const [replaceState, replaceAction, replacePending] = useActionState(
    replaceRenewalAttachment,
    initialOk,
  );

  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removePending, startRemove] = useTransition();

  const uploadError =
    uploadState.ok === false ? uploadState.error : null;
  const replaceError =
    replaceState.ok === false ? replaceState.error : null;

  const uploadWasPending = useRef(false);
  useEffect(() => {
    if (uploadPending) uploadWasPending.current = true;
    else if (uploadWasPending.current) {
      uploadWasPending.current = false;
      if (uploadState.ok) {
        formRef.current?.reset();
        router.refresh();
      }
    }
  }, [uploadPending, uploadState.ok, router]);

  const replaceWasPending = useRef(false);
  useEffect(() => {
    if (replacePending) replaceWasPending.current = true;
    else if (replaceWasPending.current) {
      replaceWasPending.current = false;
      if (replaceState.ok) {
        router.refresh();
      }
    }
  }, [replacePending, replaceState.ok, router]);

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (!canManage || uploadPending) return;
    const f = e.dataTransfer.files?.[0];
    if (!f) return;
    const input = formRef.current?.querySelector(
      'input[name="file"]',
    ) as HTMLInputElement | undefined;
    if (!input) return;
    const dt = new DataTransfer();
    dt.items.add(f);
    input.files = dt.files;
    formRef.current?.requestSubmit();
  }

  return (
    <Card className="border-border/60 shadow-card">
      <CardHeader>
        <CardTitle className="text-base">Attachments</CardTitle>
        <CardDescription>
          Attach documents so they’re never lost again. Store contracts, certificates,
          and policies with this renewal record (max{" "}
          {Math.floor(MAX_ATTACHMENT_BYTES / (1024 * 1024))} MB per file).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {canManage ? (
          <form ref={formRef} action={uploadAction} className="space-y-2">
            <input type="hidden" name="renewalId" value={renewalId} />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={cn(
                "rounded-lg border border-dashed px-4 py-8 text-center transition-colors",
                dragOver
                  ? "border-primary/50 bg-primary/5"
                  : "border-border/80 bg-muted/15",
              )}
            >
              <Upload
                className="mx-auto mb-2 h-8 w-8 text-muted-foreground opacity-70"
                aria-hidden
              />
              <p className="text-sm text-muted-foreground">
                Drag a file here, or choose one
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                PDF, Word, PNG, or JPEG
              </p>
              <div className="mt-4 flex justify-center">
                <label className="cursor-pointer">
                  <input
                    type="file"
                    name="file"
                    className="sr-only"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,application/pdf,image/*"
                    disabled={uploadPending}
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        formRef.current?.requestSubmit();
                      }
                    }}
                  />
                  <span
                    className={cn(
                      "inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium shadow-sm",
                      uploadPending && "pointer-events-none opacity-60",
                    )}
                  >
                    {uploadPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    Choose file
                  </span>
                </label>
              </div>
            </div>
            {uploadError ? (
              <p className="text-sm text-destructive" role="alert">
                {uploadError}
              </p>
            ) : null}
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            Unarchive or reopen this renewal to manage attachments.
          </p>
        )}

        {attachments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No files attached yet.</p>
        ) : (
          <ul className="space-y-3">
            {attachments.map((a) => (
              <li
                key={a.id}
                className="flex flex-col gap-3 rounded-lg border border-border/70 bg-muted/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <FileText
                    className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {a.file_name}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatBytes(a.file_size_bytes)} ·{" "}
                      {new Date(a.created_at).toLocaleDateString(undefined, {
                        dateStyle: "medium",
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <a
                    href={`/api/renewals/${renewalId}/attachments/${a.id}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                    )}
                  >
                    Download
                  </a>
                  {canManage ? (
                    <>
                      <form action={replaceAction} className="inline-flex">
                        <input type="hidden" name="renewalId" value={renewalId} />
                        <input
                          type="hidden"
                          name="attachmentId"
                          value={a.id}
                        />
                        <input
                          type="file"
                          name="file"
                          id={`replace-file-${a.id}`}
                          className="sr-only"
                          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,application/pdf,image/*"
                          disabled={replacePending}
                          onChange={(e) => {
                            if (e.currentTarget.files?.length) {
                              e.currentTarget.form?.requestSubmit();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={replacePending}
                          onClick={() =>
                            document
                              .getElementById(`replace-file-${a.id}`)
                              ?.click()
                          }
                        >
                          Replace
                        </Button>
                      </form>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={removePending}
                        onClick={() => {
                          setRemoveError(null);
                          startRemove(async () => {
                            const r = await removeRenewalAttachment({
                              renewalId,
                              attachmentId: a.id,
                            });
                            if (r.ok) router.refresh();
                            else setRemoveError(r.error);
                          });
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Remove {a.file_name}</span>
                      </Button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}

        {replaceError ? (
          <p className="text-sm text-destructive" role="alert">
            {replaceError}
          </p>
        ) : null}
        {removeError ? (
          <p className="text-sm text-destructive" role="alert">
            {removeError}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
