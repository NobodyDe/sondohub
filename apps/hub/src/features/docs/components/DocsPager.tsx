import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { getAdjacentDocs } from "../docs-nav.ts";

export function DocsPager({ slug }: { slug: string }) {
  const { prev, next } = getAdjacentDocs(slug);
  if (!prev && !next) return null;

  return (
    <div className="mt-12 grid gap-3 border-t border-line-divider pt-6 sm:grid-cols-2">
      {prev ? (
        <Link
          to={`/docs/${prev.slug}`}
          className="group flex flex-col gap-1 rounded-xl border border-border bg-section p-4 text-foreground no-underline transition hover:border-primary/45"
        >
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <ChevronLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
            Anterior
          </span>
          <span className="text-sm font-semibold group-hover:text-primary transition-colors">
            {prev.title}
          </span>
        </Link>
      ) : (
        <div />
      )}

      {next && (
        <Link
          to={`/docs/${next.slug}`}
          className="group flex flex-col items-end gap-1 rounded-xl border border-border bg-section p-4 text-right text-foreground no-underline transition hover:border-primary/45"
        >
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            Próximo
            <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="text-sm font-semibold group-hover:text-primary transition-colors">
            {next.title}
          </span>
        </Link>
      )}
    </div>
  );
}
