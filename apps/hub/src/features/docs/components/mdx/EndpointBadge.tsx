import { cn } from "@/lib/utils.ts";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const METHOD_COLORS: Record<HttpMethod, string> = {
  GET: "bg-emerald-500/12 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  POST: "bg-primary/12 text-primary border-primary/30",
  PUT: "bg-amber-500/12 text-amber-700 border-amber-500/30 dark:text-amber-300",
  PATCH: "bg-violet-500/12 text-violet-700 border-violet-500/30 dark:text-violet-300",
  DELETE: "bg-destructive/12 text-danger-text border-danger-border/50",
};

export function EndpointBadge({
  method,
  path,
  auth,
}: {
  method: HttpMethod;
  path: string;
  auth?: string;
}) {
  return (
    <div className="my-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-sunken px-3.5 py-2.5 font-mono text-xs">
      <span
        className={cn(
          "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wider",
          METHOD_COLORS[method],
        )}
      >
        {method}
      </span>
      <code className="!border-0 !bg-transparent !p-0 text-xs font-semibold text-foreground">
        {path}
      </code>
      {auth && (
        <span className="ml-auto rounded-full border border-border bg-background px-2.5 py-0.5 font-sans text-[11px] font-medium text-muted-foreground">
          {auth}
        </span>
      )}
    </div>
  );
}
