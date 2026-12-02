import { AlertTriangle, Info, Lightbulb, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";

type CalloutVariant = "info" | "tip" | "warning" | "danger";

const STYLES: Record<
  CalloutVariant,
  { container: string; iconColor: string; defaultTitle: string; Icon: typeof Info }
> = {
  info: {
    container: "border-primary/25 bg-primary-soft/55 dark:bg-primary/10",
    iconColor: "text-primary",
    defaultTitle: "Nota",
    Icon: Info,
  },
  tip: {
    container: "border-success/30 bg-success/8 dark:bg-success/12",
    iconColor: "text-success",
    defaultTitle: "Dica",
    Icon: Lightbulb,
  },
  warning: {
    container: "border-amber-500/35 bg-amber-500/10 dark:bg-amber-500/12",
    iconColor: "text-amber-600 dark:text-amber-400",
    defaultTitle: "Atenção",
    Icon: AlertTriangle,
  },
  danger: {
    container: "border-danger-border/60 bg-danger-hover/55 dark:bg-destructive/15",
    iconColor: "text-danger-text",
    defaultTitle: "Importante",
    Icon: ShieldAlert,
  },
};

export function Callout({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: CalloutVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const { container, iconColor, defaultTitle, Icon } = STYLES[variant];

  return (
    <div
      role="note"
      className={cn(
        "my-6 flex gap-3 rounded-xl border px-4 py-3.5 text-sm leading-relaxed",
        container,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", iconColor)} aria-hidden />
      <div className="min-w-0 flex-1 space-y-1 text-foreground">
        <p className="font-semibold tracking-tight">{title ?? defaultTitle}</p>
        <div className="text-ink-body [&>p:last-child]:mb-0">{children}</div>
      </div>
    </div>
  );
}
