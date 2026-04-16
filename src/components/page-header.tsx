import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  description?: string;
  /** Stable id for the page title (skip targets, `aria-describedby` for the description). */
  titleId?: string;
  className?: string;
  children?: React.ReactNode;
};

export function PageHeader({
  title,
  description,
  titleId,
  className,
  children,
}: PageHeaderProps) {
  const descId = titleId && description ? `${titleId}-desc` : undefined;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1
          id={titleId}
          className="text-2xl font-semibold tracking-tight text-foreground"
          {...(descId ? { "aria-describedby": descId } : {})}
        >
          {title}
        </h1>
        {description ? (
          <p
            id={descId}
            className="max-w-2xl text-sm leading-relaxed text-muted-foreground"
          >
            {description}
          </p>
        ) : null}
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
      ) : null}
    </div>
  );
}
