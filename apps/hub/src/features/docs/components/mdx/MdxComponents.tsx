import { ArrowRight, Check, Copy, Hash } from "lucide-react";
import type { MDXComponents } from "mdx/types";
import { type ComponentPropsWithoutRef, type ReactNode, useRef, useState } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils.ts";
import { Callout } from "./Callout.tsx";
import { CodeTab, CodeTabs } from "./CodeTabs.tsx";
import { EndpointBadge } from "./EndpointBadge.tsx";
import { Step, Steps } from "./Steps.tsx";

function HeadingWithAnchor({
  as: Tag,
  id,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"h2"> & { as: "h2" | "h3" }) {
  return (
    <Tag
      id={id}
      className={cn("group scroll-mt-20 flex items-center gap-2", className)}
      {...props}
    >
      <span>{children}</span>
      {id && (
        <a
          href={`#${id}`}
          aria-label={`Link para ${typeof children === "string" ? children : id}`}
          className="opacity-0 transition-opacity group-hover:opacity-100 text-muted-foreground hover:text-primary"
        >
          <Hash className="size-4" />
        </a>
      )}
    </Tag>
  );
}

function CodeBlock({
  children,
  className,
  ...props
}: ComponentPropsWithoutRef<"pre">) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const text = preRef.current?.innerText ?? "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard indisponível em contextos sem permissão
    }
  }

  return (
    <div className="group relative my-5 overflow-hidden rounded-xl border border-border bg-sunken">
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copiar código"
        className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-md border border-border bg-background/90 px-2 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur-xs transition hover:border-line-hover hover:text-foreground"
      >
        {copied ? (
          <>
            <Check className="size-3.5 text-success" />
            <span>Copiado</span>
          </>
        ) : (
          <>
            <Copy className="size-3.5" />
            <span>Copiar</span>
          </>
        )}
      </button>
      <pre
        ref={preRef}
        className={cn(
          "overflow-x-auto px-4 py-4 pr-20 font-mono text-[13px] leading-relaxed",
          className,
        )}
        {...props}
      >
        {children}
      </pre>
    </div>
  );
}

export function DocCards({ children }: { children: ReactNode }) {
  return <div className="my-6 grid gap-3.5 sm:grid-cols-2">{children}</div>;
}

export function DocCard({
  to,
  title,
  description,
  badge,
}: {
  to: string;
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <Link
      to={to}
      className="group flex flex-col justify-between gap-2.5 rounded-xl border border-border bg-section p-4 text-foreground no-underline transition hover:border-primary/45 hover:shadow-sm"
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-sm tracking-tight text-foreground group-hover:text-primary transition-colors">
            {title}
          </span>
          {badge && (
            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
              {badge}
            </span>
          )}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
        Abrir guia
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export const mdxComponents: MDXComponents = {
  h1: ({ className, ...props }) => (
    <h1
      className={cn(
        "mt-2 mb-4 text-3xl font-extrabold tracking-tight text-foreground",
        className,
      )}
      {...props}
    />
  ),
  h2: ({ className, ...props }) => (
    <HeadingWithAnchor
      as="h2"
      className={cn(
        "mt-10 mb-3.5 border-b border-line-divider pb-2 text-xl font-bold tracking-tight text-foreground",
        className,
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }) => (
    <HeadingWithAnchor
      as="h3"
      className={cn(
        "mt-7 mb-2.5 text-base font-semibold tracking-tight text-foreground",
        className,
      )}
      {...props}
    />
  ),
  p: ({ className, ...props }) => (
    <p
      className={cn("my-3.5 text-[15px] leading-7 text-ink-body", className)}
      {...props}
    />
  ),
  ul: ({ className, ...props }) => (
    <ul
      className={cn(
        "my-4 list-disc space-y-2 pl-6 text-[15px] leading-7 text-ink-body marker:text-muted-foreground",
        className,
      )}
      {...props}
    />
  ),
  ol: ({ className, ...props }) => (
    <ol
      className={cn(
        "my-4 list-decimal space-y-2 pl-6 text-[15px] leading-7 text-ink-body marker:font-semibold marker:text-muted-foreground",
        className,
      )}
      {...props}
    />
  ),
  li: ({ className, ...props }) => <li className={cn("pl-0.5", className)} {...props} />,
  blockquote: ({ className, ...props }) => (
    <blockquote
      className={cn(
        "my-5 border-l-2 border-primary/50 pl-4 text-sm italic text-muted-foreground",
        className,
      )}
      {...props}
    />
  ),
  hr: ({ className, ...props }) => (
    <hr className={cn("my-8 border-line-divider", className)} {...props} />
  ),
  a: ({ href = "", className, children, ...props }) => {
    const isInternal = href.startsWith("/");
    if (isInternal) {
      return (
        <Link
          to={href}
          className={cn(
            "font-medium text-link underline decoration-link/35 underline-offset-4 hover:decoration-link",
            className,
          )}
        >
          {children}
        </Link>
      );
    }
    return (
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noreferrer" : undefined}
        className={cn(
          "font-medium text-link underline decoration-link/35 underline-offset-4 hover:decoration-link",
          className,
        )}
        {...props}
      >
        {children}
      </a>
    );
  },
  table: ({ className, ...props }) => (
    <div className="my-6 w-full overflow-x-auto rounded-xl border border-border">
      <table className={cn("w-full border-collapse text-left text-sm", className)} {...props} />
    </div>
  ),
  thead: ({ className, ...props }) => (
    <thead className={cn("bg-sunken text-xs font-semibold uppercase tracking-wide text-muted-foreground", className)} {...props} />
  ),
  th: ({ className, ...props }) => (
    <th className={cn("border-b border-border px-4 py-2.5 font-semibold", className)} {...props} />
  ),
  td: ({ className, ...props }) => (
    <td className={cn("border-b border-line-divider px-4 py-2.5 align-top text-ink-body last:border-b-0", className)} {...props} />
  ),
  pre: CodeBlock,
  Callout,
  Steps,
  Step,
  CodeTabs,
  CodeTab,
  EndpointBadge,
  DocCards,
  DocCard,
};
