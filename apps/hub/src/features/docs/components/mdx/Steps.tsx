import { Children, isValidElement, type ReactNode } from "react";

export function Steps({ children }: { children: ReactNode }) {
  const items = Children.toArray(children).filter(isValidElement);

  return (
    <ol className="relative my-7 space-y-7 border-l border-border pl-7 [counter-reset:docs-step]">
      {items.map((child, index) => (
        <li key={index} className="relative list-none">
          <span
            aria-hidden
            className="absolute -left-[2.6rem] top-0 flex size-7 items-center justify-center rounded-full border border-border bg-background text-xs font-bold text-foreground shadow-xs"
          >
            {index + 1}
          </span>
          {child}
        </li>
      ))}
    </ol>
  );
}

export function Step({
  title,
  id,
  children,
}: {
  title: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <h3
        id={id}
        className="scroll-mt-20 pt-0.5 text-base font-semibold tracking-tight text-foreground"
      >
        {title}
      </h3>
      <div className="text-sm leading-relaxed text-ink-body [&>p]:my-2.5 [&>pre]:my-3">
        {children}
      </div>
    </div>
  );
}
